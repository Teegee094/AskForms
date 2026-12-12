import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadEnv } from './env.js';
loadEnv();

import {
  addCustomDomain,
  db,
  deleteCustomDomain,
  deleteSetting,
  getAccountByEmail,
  getAccountById,
  getAdminSessionVersion,
  getDomainByHostname,
  getFormByIdOrSlug,
  getFormWithCounts,
  getGlobalStats,
  getOrCreateSessionSecret,
  getSetting,
  getSubscriptionByAccountId,
  getWorkspaceConfig,
  hasFreeAccountForDomain,
  hydrateFormRow,
  incrementAdminSessionVersion,
  incrementHostedSubmissionCount,
  listDomainsByAccount,
  listFormsWithCounts,
  recordStatelessForwardStats,
  setHostedAccountResetNonce,
  setSetting,
  updateHostedAccountPassword,
  updateSubscriptionBranding,
  updateSubscriptionByStripeCustomer,
  upsertHostedAccount,
  upsertSubscription,
} from './db.js';
import { dispatchSingleChannel, NOTIFICATION_CHANNEL_DEFS, parseChannelsConfig } from './channels.js';
import { MCP_TOOLS_MANIFEST, parseNaturalLanguageForm, runScopedAssistant } from './mcp.js';
import { issueLicenseKey, normalizeDomain, verifyLicenseKey } from './license.js';
import { renderCommercialSitePage } from './site-page.js';
import { renderPasswordResetDocsPage, renderSelfHostedGuidePage } from './docs-pages.js';
import { seedIfEmpty } from './seed.js';
import { getShowcaseTemplate } from './templates.js';

import {
  buildAdminSessionCookie,
  buildClearAdminCookie,
  checkCloudflareAccessHeader,
  createAdminSessionToken,
  createEmailResetToken,
  isEmergencyResetActive,
  readAdminSessionCookie,
  verifyEmailResetToken,
  verifyEmergencyResetToken,
} from '../core/auth.js';
import {
  renderAdminForgotPage,
  renderAdminLoginPage,
  renderAdminResetPage,
  renderAdminSetupPage,
} from '../core/admin-pages.js';
import {
  createMagicLinkToken,
  evaluateHostedPolicy,
  extractEmailDomain,
  getHostedPlanConfig,
  isDisposableEmailDomain,
  validateCustomHostname,
  verifyMagicLinkToken,
} from '../core/hosted.js';
import {
  createDeliveryToken,
  createStripeCheckoutSession,
  provisionPrivateRepoCopy,
  verifyDeliveryToken,
  verifyStripeWebhookSignature,
} from '../core/delivery.js';
import {
  hashSecret,
  parseCookiesHeader,
  randomId,
  signToken,
  timingSafeEqual,
  verifySecret,
  verifyToken,
} from '../core/crypto.js';
import {
  buildWebhookPayload,
  dispatchEmailStateless,
  dispatchWebhookWithRetry,
  processStatelessSubmission,
  renderNotificationEmailHtml,
  renderNotificationEmailText,
} from '../core/ingest.js';
import { generateSubmissionPdf, pdfBytesToBase64 } from '../core/pdf.js';
import { generateQrSvg } from '../core/qr.js';
import { renderPasswordGatePage, renderPublicFormPage, renderThanksPage } from '../core/renderer.js';
import { mergeFormConfigUpdate, normalizeFormConfig, slugifySlug } from '../core/schema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const PORT = Number(process.env.PORT || 3840);
const HOST = process.env.HOST || '127.0.0.1';
const BASE_URL = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');

function isHostedMode() {
  return String(process.env.ASKFORMS_MODE || '').trim().toLowerCase() === 'hosted';
}

function isSetupCompleted() {
  if (String(process.env.ADMIN_PASSWORD || '').trim()) return true;
  if (getSetting('admin_setup_completed', getSetting('setup_completed', 'false')) === 'true') return true;
  return Boolean(String(getSetting('admin_password_hash', '') || '').trim());
}

if (String(process.env.SEED_DEMO || 'true').toLowerCase() !== 'false') {
  seedIfEmpty(BASE_URL);
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(payload));
}

function sendHtml(res, statusCode, html, extraHeaders = {}) {
  res.writeHead(statusCode, { 'Content-Type': 'text/html; charset=utf-8', ...extraHeaders });
  res.end(html);
}

function readRawBuffer(req, maxBytes = 20 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload exceeds maximum 20 MB limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const buf = await readRawBuffer(req, 4 * 1024 * 1024);
  const raw = buf.toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON body');
  }
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type, X-Requested-With',
    Vary: 'Origin',
  };
}

function extractPrefill(url) {
  const prefill = {};
  url.searchParams.forEach((v, k) => {
    if (!['theme', 'demo', 'view', 'form'].includes(k)) prefill[k] = v;
  });
  return prefill;
}

async function isFormUnlocked(req, form, config) {
  if (!config.security?.passwordEnabled || !config.security?.passwordHash) return true;
  const cookies = parseCookiesHeader(req.headers.cookie || '');
  const cookieVal = cookies[`af_unlock_${config.slug}`] || cookies[`af_unlock_${form.id}`] || '';
  if (!cookieVal) return false;
  const payload = await verifyToken(cookieVal, getOrCreateSessionSecret());
  return Boolean(payload && (payload.formId === form.id || payload.slug === config.slug));
}

function serveFile(res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', BASE_URL);
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // Legacy zero-retention removed routes -> 410 Gone
    if (
      pathname === '/manage' ||
      pathname.startsWith('/uploads/') ||
      pathname.startsWith('/api/manage/') ||
      pathname.startsWith('/api/submissions/') ||
      pathname === '/api/mail-logs' ||
      pathname === '/api/webhook-logs' ||
      /^\/api\/forms\/[a-zA-Z0-9_-]+\/(submissions|export\.(csv|json))$/.test(pathname)
    ) {
      return sendJson(res, 410, { error: 'Removed: AskForms uses zero-retention pass-through ingestion.' });
    }

    // Phase 3 Marketing & Documentation Pages
    if ((pathname === '/' || pathname === '/site') && method === 'GET') {
      const firstForm = db.prepare('SELECT id FROM forms ORDER BY created_at ASC LIMIT 1').get();
      return sendHtml(res, 200, renderCommercialSitePage(getWorkspaceConfig(), firstForm?.id || 'template-quote', BASE_URL));
    }

    if ((pathname === '/self-hosted-guide' || pathname === '/setup') && method === 'GET') {
      return sendHtml(
        res,
        200,
        renderSelfHostedGuidePage({ baseUrl: BASE_URL, query: Object.fromEntries(url.searchParams.entries()), env: process.env })
      );
    }

    if (pathname === '/docs/password-reset' && method === 'GET') {
      return sendHtml(res, 200, renderPasswordResetDocsPage({ baseUrl: BASE_URL }));
    }

    // Session & Environment Context (shared across Admin UI + API routes)
    const sessionSecret = getOrCreateSessionSecret();
    const setupCompleted = isSetupCompleted();
    const hostedMode = isHostedMode();

    async function resolveNodeSession() {
      const cookieHeader = req.headers.cookie || '';
      const tokenPayload = await readAdminSessionCookie(cookieHeader, sessionSecret);
      if (tokenPayload && tokenPayload.role) {
        if (tokenPayload.role === 'tenant' && tokenPayload.accountId) {
          const acc = getAccountById(tokenPayload.accountId);
          if (acc && Number(tokenPayload.sv || 1) === Number(acc.session_version || 1)) {
            return {
              role: 'tenant',
              accountId: acc.id,
              email: acc.email,
              holder: acc.org_name || acc.email,
              domain: '',
              sv: Number(acc.session_version || 1),
            };
          }
          return null;
        }
        if (tokenPayload.role === 'admin') {
          const expectedSv = getAdminSessionVersion();
          if (Number(tokenPayload.sv || 1) === expectedSv) {
            return {
              role: 'admin',
              email: tokenPayload.email || getSetting('admin_email', ''),
              holder: tokenPayload.holder || 'AskForms',
              domain: tokenPayload.domain || '',
              sv: expectedSv,
            };
          }
          return null;
        }
        if (tokenPayload.role === 'partner' || tokenPayload.role === 'client') {
          return tokenPayload;
        }
      }

      const adminEmail = getSetting('admin_email', '');
      const cfAccess = checkCloudflareAccessHeader(req.headers, process.env, adminEmail);
      if (cfAccess) {
        return {
          role: 'admin',
          email: cfAccess.email,
          holder: 'Cloudflare Access',
          domain: '',
          source: 'cf_access',
          sv: getAdminSessionVersion(),
        };
      }
      return null;
    }

    const nodeSession = await resolveNodeSession();
    const isNodeAuthed = Boolean(nodeSession);

    function getScopedWorkspace() {
      const base = getWorkspaceConfig();
      const { resend_api_key: _drop, ...safe } = base;
      if (!nodeSession) {
        return { ...safe, brand_name: 'AskForms', logo_url: '', auth_enabled: true };
      }
      if (nodeSession.role === 'tenant') {
        return {
          ...safe,
          brand_name: nodeSession.holder || 'AskForms',
          license_holder: nodeSession.holder || 'Hosted Workspace',
          auth_enabled: true,
          session_role: 'tenant',
          account_id: nodeSession.accountId,
        };
      }
      if (nodeSession.role === 'client') {
        return {
          ...safe,
          brand_name: nodeSession.holder || 'AskForms',
          license_holder: nodeSession.holder || '',
          website_url: nodeSession.domain ? `https://${nodeSession.domain}` : safe.website_url,
          auth_enabled: true,
          session_role: 'client',
        };
      }
      return { ...safe, auth_enabled: true, session_role: nodeSession.role || 'admin' };
    }

    // Phase 2 Admin UI Pages
    if (pathname === '/admin/setup' && method === 'GET') {
      return sendHtml(
        res,
        setupCompleted ? 403 : 200,
        renderAdminSetupPage({ workspace: getWorkspaceConfig(), locked: setupCompleted })
      );
    }

    if (pathname === '/admin/login' && method === 'GET') {
      if (!hostedMode && !setupCompleted) {
        res.writeHead(302, { Location: '/admin/setup' });
        res.end();
        return;
      }
      const infoMsg =
        url.searchParams.get('reset') === '1'
          ? 'Your password has been updated. Sign in with your new credentials.'
          : url.searchParams.get('subscribed') === '1'
            ? 'Subscription confirmed. Sign in with your workspace email.'
            : '';
      return sendHtml(res, 200, renderAdminLoginPage({ workspace: getWorkspaceConfig(), infoMsg, hostedMode }));
    }

    if (pathname === '/admin/forgot' && method === 'GET') {
      return sendHtml(res, 200, renderAdminForgotPage({ workspace: getWorkspaceConfig() }));
    }

    if (pathname === '/admin/reset' && method === 'GET') {
      const rawTok = (url.searchParams.get('token') || '').trim();
      if (rawTok) {
        const unverified = await verifyToken(rawTok, sessionSecret);
        let validPayload = null;
        if (unverified && unverified.purpose === 'admin_pw_reset') {
          if (unverified.accountId) {
            const acc = getAccountById(unverified.accountId);
            validPayload = acc ? await verifyEmailResetToken(rawTok, sessionSecret, acc.session_version, acc.reset_nonce) : null;
          } else {
            const expectedSv = getAdminSessionVersion();
            const expectedNonce = getSetting('admin_reset_nonce', '');
            validPayload = await verifyEmailResetToken(rawTok, sessionSecret, expectedSv, expectedNonce);
          }
        }
        const ws = getWorkspaceConfig();
        if (!validPayload) {
          return sendHtml(res, 400, renderAdminResetPage({ workspace: ws, mode: 'invalid', errorMsg: 'Reset link is invalid, expired, or has already been used.' }));
        }
        return sendHtml(res, 200, renderAdminResetPage({ workspace: ws, mode: 'email', token: rawTok }));
      }

      if (!isEmergencyResetActive(process.env)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      return sendHtml(res, 200, renderAdminResetPage({ workspace: getWorkspaceConfig(), mode: 'emergency' }));
    }

    if ((pathname === '/admin' || pathname === '/app') && method === 'GET') {
      if (url.searchParams.get('demo') !== '1' && !isNodeAuthed) {
        const target = !hostedMode && !setupCompleted ? '/admin/setup' : '/admin/login';
        res.writeHead(302, { Location: target });
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, no-cache, must-revalidate' });
      fs.createReadStream(path.join(PUBLIC_DIR, 'app.html')).pipe(res);
      return;
    }

    if (pathname === '/thanks' && method === 'GET') {
      const formId = url.searchParams.get('form');
      const form = formId ? getFormByIdOrSlug(formId) : null;
      return sendHtml(res, 200, renderThanksPage(form, getWorkspaceConfig()));
    }

    // Per-form password unlock endpoint: POST /f/:slug/unlock
    const unlockMatch = pathname.match(/^\/f\/([a-zA-Z0-9_-]+)\/unlock\/?$/);
    if (unlockMatch && method === 'POST') {
      const slugOrId = unlockMatch[1];
      const domRow = getDomainByHostname(req.headers.host || '');
      const form = getFormByIdOrSlug(slugOrId, domRow?.account_id || '');
      if (!form) return sendJson(res, 404, { error: 'Form not found' });
      const hydrated = hydrateFormRow(form, true);
      const config = hydrated.config;
      const rawBuf = await readRawBuffer(req, 1024 * 1024);
      const ct = req.headers['content-type'] || '';
      let password = '';
      let redirect = `/f/${encodeURIComponent(config.slug)}`;
      if (ct.includes('application/json')) {
        const b = JSON.parse(rawBuf.toString('utf8') || '{}');
        password = String(b.password || '');
        if (b.redirect) redirect = String(b.redirect);
      } else {
        const params = new URLSearchParams(rawBuf.toString('utf8'));
        password = String(params.get('password') || '');
        if (params.get('redirect')) redirect = String(params.get('redirect'));
      }

      const ok = await verifySecret(password, config.security?.passwordHash || '');
      const wantsJson = (req.headers.accept || '').includes('application/json') || ct.includes('application/json');

      if (!ok) {
        if (wantsJson) return sendJson(res, 401, { ok: false, error: 'Incorrect password.' });
        return sendHtml(
          res,
          401,
          renderPasswordGatePage({
            form,
            slug: config.slug,
            baseUrl: BASE_URL,
            workspace: getWorkspaceConfig(),
            embedded: redirect.startsWith('/embed/'),
            errorMsg: 'Incorrect password. Please try again.',
            redirectAfter: redirect,
          })
        );
      }

      const token = await signToken({ formId: form.id, slug: config.slug }, getOrCreateSessionSecret(), 86400);
      const cookieHeader = `af_unlock_${config.slug}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`;
      if (wantsJson) {
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader });
      }
      const safeRedirect = redirect.startsWith('/') ? redirect : `/f/${encodeURIComponent(config.slug)}`;
      res.writeHead(303, { Location: safeRedirect, 'Set-Cookie': cookieHeader });
      res.end();
      return;
    }

    // Public Form Page & Stateless Pass-Through Ingestion: GET/POST/OPTIONS /f/:slug
    const formRouteMatch = pathname.match(/^\/f\/([a-zA-Z0-9_-]+)\/?$/);
    if (formRouteMatch) {
      const slugOrId = formRouteMatch[1];
      const origin = req.headers.origin || '';
      const referer = req.headers.referer || '';

      if (method === 'OPTIONS') {
        res.writeHead(204, corsHeaders(origin));
        res.end();
        return;
      }

      const domRow = getDomainByHostname(req.headers.host || '');
      const preferredAccountId = domRow?.account_id || '';

      if (method === 'GET') {
        const showcaseTpl = getShowcaseTemplate(slugOrId);
        const form = showcaseTpl || getFormByIdOrSlug(slugOrId, preferredAccountId);
        if (!form) return sendJson(res, 404, { error: 'Form not found' });
        const hydrated = showcaseTpl
          ? { ...form, config: normalizeFormConfig(form) }
          : hydrateFormRow(form, true);
        const ws = getWorkspaceConfig(origin || referer);
        const sub = form.account_id ? getSubscriptionByAccountId(form.account_id) : null;
        const policy = evaluateHostedPolicy({ formAccountId: form.account_id, subscription: sub, workspace: ws });
        const unlocked = showcaseTpl ? true : await isFormUnlocked(req, form, hydrated.config);
        return sendHtml(
          res,
          200,
          renderPublicFormPage({
            form,
            config: hydrated.config,
            workspace: ws,
            baseUrl: BASE_URL,
            embedded: false,
            unlocked,
            prefill: extractPrefill(url),
            removeBranding: policy.removeBranding,
          })
        );
      }

      if (method === 'POST') {
        const showcaseTpl = getShowcaseTemplate(slugOrId);
        if (showcaseTpl) {
          await readRawBuffer(req).catch(() => {});
          return sendJson(res, 200, { ok: true, isDemoTemplate: true, submissionId: `demo_${crypto.randomBytes(4).toString('hex')}` }, corsHeaders(origin));
        }

        const form = getFormByIdOrSlug(slugOrId, preferredAccountId);
        if (!form) return sendJson(res, 404, { ok: false, error: 'Form not found.' }, corsHeaders(origin));
        const hydrated = hydrateFormRow(form, true);
        const ws = { ...getWorkspaceConfig(origin || referer), resend_api_key: getSetting('resend_api_key', process.env.RESEND_API_KEY || '') };
        const sub = form.account_id ? getSubscriptionByAccountId(form.account_id) : null;
        const policy = evaluateHostedPolicy({ formAccountId: form.account_id, subscription: sub, workspace: ws });

        if (policy.isHosted && policy.quotaExceeded) {
          return sendJson(
            res,
            429,
            { ok: false, error: 'Monthly hosted submission limit reached for this workspace.' },
            corsHeaders(origin)
          );
        }

        const rawBuf = await readRawBuffer(req);
        const webReq = new Request(url.toString(), {
          method: 'POST',
          headers: req.headers,
          body: rawBuf,
        });

        const result = await processStatelessSubmission({
          request: webReq,
          form,
          config: hydrated.config,
          workspace: ws,
          env: process.env,
          channelsConfigJson: getSetting('notification_channels_json'),
          baseUrl: BASE_URL,
          unlockSecret: getOrCreateSessionSecret(),
          onStatsUpdate: (stats) => {
            recordStatelessForwardStats(form.id, stats);
            if (!stats.isSpam && form.account_id) {
              incrementHostedSubmissionCount(form.account_id, policy.usageMonth);
            }
          },
        });

        if (result.wantsJson || result.status >= 400) {
          return sendJson(res, result.status, result.body, corsHeaders(origin));
        }
        res.writeHead(303, { Location: result.redirectUrl || '/thanks', ...corsHeaders(origin) });
        res.end();
        return;
      }

      return sendJson(res, 405, { error: 'Use GET or POST.' }, corsHeaders(origin));
    }

    // Embed & Demo routes
    const embedMatch = pathname.match(/^\/(?:embed|demo)\/([a-zA-Z0-9_-]+)\/?$/);
    if (embedMatch && method === 'GET') {
      const slugOrId = embedMatch[1];
      const isDemo = pathname.startsWith('/demo/');
      const domRow = getDomainByHostname(req.headers.host || '');
      const showcaseTpl = getShowcaseTemplate(slugOrId);
      const form = showcaseTpl || getFormByIdOrSlug(slugOrId, domRow?.account_id || '');
      if (!form) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Form not found');
        return;
      }
      const hydrated = showcaseTpl
        ? { ...form, config: normalizeFormConfig(form) }
        : hydrateFormRow(form, true);
      const reqSource = req.headers.origin || req.headers.referer || '';
      const ws = getWorkspaceConfig(reqSource);
      const sub = form.account_id ? getSubscriptionByAccountId(form.account_id) : null;
      const policy = evaluateHostedPolicy({ formAccountId: form.account_id, subscription: sub, workspace: ws });
      const unlocked = showcaseTpl ? true : await isFormUnlocked(req, form, hydrated.config);
      return sendHtml(
        res,
        200,
        renderPublicFormPage({
          form,
          config: hydrated.config,
          workspace: ws,
          baseUrl: BASE_URL,
          embedded: !isDemo,
          unlocked,
          prefill: extractPrefill(url),
          removeBranding: policy.removeBranding,
        })
      );
    }

    // Local test webhook sink (verifies HMAC signatures without storing payloads)
    if (pathname === '/api/webhook-sink' && method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      return sendJson(res, 200, {
        received: true,
        event: req.headers['x-askforms-event'] || 'submission.created',
        signaturePresent: Boolean(req.headers['x-askforms-signature']),
        submissionId: body?.submission?.id || null,
        receivedAt: new Date().toISOString(),
      });
    }

    // Auth & Onboarding API routes
    if (pathname === '/api/auth/status' && method === 'GET') {
      return sendJson(res, 200, {
        authEnabled: true,
        authenticated: isNodeAuthed,
        setupCompleted,
        hostedMode,
        emergencyResetActive: isEmergencyResetActive(process.env),
        session: nodeSession,
        workspace: getScopedWorkspace(),
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const candidate = String(body.password || '');
      const candidateTrim = candidate.trim();
      const reqDomain = normalizeDomain(body.domain || '');
      const reqEmail = String(body.email || '').trim().toLowerCase();

      let nextSession = null;
      if (candidateTrim.startsWith('ASK1.') || candidateTrim.startsWith('ASKP1.')) {
        const verifiedKey = verifyLicenseKey(candidateTrim, reqDomain);
        if (!verifiedKey.valid) return sendJson(res, 401, { error: verifiedKey.reason || 'Invalid license key.' });
        nextSession = {
          role: verifiedKey.keyType === 'partner' ? 'partner' : 'client',
          domain: verifiedKey.domain,
          holder: verifiedKey.holder,
          sv: 1,
        };
      } else if (reqEmail) {
        const acc = getAccountByEmail(reqEmail);
        if (acc && (await verifySecret(candidate, acc.password_hash))) {
          nextSession = {
            role: 'tenant',
            accountId: acc.id,
            email: acc.email,
            holder: acc.org_name || acc.email,
            domain: '',
            sv: Number(acc.session_version || 1),
          };
        }
      }

      if (!nextSession && candidate) {
        const storedAdminEmail = getSetting('admin_email', '').toLowerCase();
        const storedHash = getSetting('admin_password_hash', '');
        const envAdminPass = String(process.env.ADMIN_PASSWORD || '').trim();
        const emailOk = !reqEmail || !storedAdminEmail || reqEmail === storedAdminEmail;

        if (emailOk && storedHash && (await verifySecret(candidate, storedHash))) {
          nextSession = {
            role: 'admin',
            email: storedAdminEmail,
            holder: getSetting('brand_name', 'AskForms'),
            domain: reqDomain || '',
            sv: getAdminSessionVersion(),
          };
        } else if (emailOk && envAdminPass && timingSafeEqual(candidateTrim, envAdminPass)) {
          nextSession = {
            role: 'admin',
            email: storedAdminEmail || reqEmail,
            holder: getSetting('brand_name', 'AskForms'),
            domain: reqDomain || '',
            sv: getAdminSessionVersion(),
          };
        }
      }

      if (nextSession) {
        const token = await createAdminSessionToken(nextSession, sessionSecret);
        return sendJson(
          res,
          200,
          { ok: true, session: nextSession },
          { 'Set-Cookie': buildAdminSessionCookie(token, BASE_URL) }
        );
      }
      return sendJson(res, 401, { error: 'Invalid credentials.' });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildClearAdminCookie(BASE_URL) });
    }

    if (pathname === '/api/admin/setup' && method === 'POST') {
      if (setupCompleted) {
        return sendJson(res, 403, { error: 'Setup is permanently locked.' });
      }
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !email.includes('@')) return sendJson(res, 400, { error: 'Enter a valid admin email address.' });
      if (password.length < 8) return sendJson(res, 400, { error: 'Password must be at least 8 characters.' });

      const pwHash = await hashSecret(password);
      const brandName = String(body.brand_name || 'AskForms').trim() || 'AskForms';
      setSetting('admin_email', email);
      setSetting('admin_password_hash', pwHash);
      setSetting('admin_setup_completed', 'true');
      setSetting('setup_completed', 'true');
      setSetting('admin_session_version', '1');
      setSetting('admin_reset_nonce', '');
      setSetting('brand_name', brandName);

      const provider = String(body.email_provider || '').trim();
      if (provider && provider !== 'none') setSetting('email_provider', provider);
      if (body.mail_from) setSetting('mail_from', String(body.mail_from).trim());
      if (body.email_api_key) setSetting('resend_api_key', String(body.email_api_key).trim());
      if (body.smtp_relay_url) setSetting('smtp_relay_url', String(body.smtp_relay_url).trim());
      if (body.default_webhook_url) setSetting('default_webhook_url', String(body.default_webhook_url).trim());

      const sessionPayload = { role: 'admin', sv: 1, email, holder: brandName, domain: '' };
      const token = await createAdminSessionToken(sessionPayload, sessionSecret);
      return sendJson(
        res,
        200,
        { ok: true, redirect: '/admin', session: sessionPayload },
        { 'Set-Cookie': buildAdminSessionCookie(token, BASE_URL) }
      );
    }

    if (pathname === '/api/admin/forgot-password' && method === 'POST') {
      const body = await readJsonBody(req);
      const reqEmail = String(body.email || '').trim().toLowerCase();
      const genericResp = { ok: true, message: 'If an account matches that email, a 15-minute reset link has been sent.' };
      if (!reqEmail || !reqEmail.includes('@')) return sendJson(res, 200, genericResp);

      let tokenPayload = null;
      const acc = getAccountByEmail(reqEmail);
      if (acc) {
        const nonce = randomId('rst', 12);
        setHostedAccountResetNonce(acc.id, nonce);
        tokenPayload = { email: acc.email, nonce, sv: Number(acc.session_version || 1), accountId: acc.id };
      } else if (!hostedMode) {
        const adminEmail = getSetting('admin_email', '').toLowerCase();
        if (adminEmail && adminEmail === reqEmail) {
          const nonce = randomId('rst', 12);
          setSetting('admin_reset_nonce', nonce);
          tokenPayload = { email: adminEmail, nonce, sv: getAdminSessionVersion(), accountId: '' };
        }
      }

      if (tokenPayload) {
        const resetToken = await createEmailResetToken(tokenPayload, sessionSecret);
        const resetUrl = `${BASE_URL}/admin/reset?token=${encodeURIComponent(resetToken)}`;
        const ws = getWorkspaceConfig();
        const resendKey = getSetting('resend_api_key', process.env.RESEND_API_KEY || '');
        const smtpRelayUrl = getSetting('smtp_relay_url', '');
        const provider =
          ws.email_provider && ws.email_provider !== 'local'
            ? ws.email_provider
            : resendKey
              ? 'resend'
              : smtpRelayUrl
                ? 'smtp_relay'
                : '';
        if (provider) {
          const brandName = ws.brand_name || 'AskForms';
          await dispatchEmailStateless(
            {
              provider,
              apiKey: resendKey,
              smtpRelayUrl,
              from: `${brandName} <${ws.mail_from || 'onboarding@resend.dev'}>`,
              to: tokenPayload.email,
            },
            {
              subject: `Reset your ${brandName} admin password`,
              html: `<div style="font-family:Inter,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#14383e;"><h2>Password reset request</h2><p>Use this single-use link within 15 minutes to reset your ${brandName} password:</p><p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#14383e;color:#ffffff;border-radius:9999px;text-decoration:none;font-weight:600;">Choose New Password</a></p><p style="font-size:13px;color:#5f737d;">Or paste this link: ${resetUrl}</p></div>`,
              text: `Reset your ${brandName} password within 15 minutes: ${resetUrl}`,
            }
          ).catch(() => {});
        }
      }

      return sendJson(res, 200, genericResp);
    }

    if (pathname === '/api/admin/reset' && method === 'POST') {
      const body = await readJsonBody(req);
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 8) return sendJson(res, 400, { error: 'New password must be at least 8 characters.' });

      const rawToken = String(body.token || '').trim();
      if (rawToken) {
        const unverified = await verifyToken(rawToken, sessionSecret);
        if (!unverified || unverified.purpose !== 'admin_pw_reset') {
          return sendJson(res, 400, { error: 'Reset link is invalid or expired.' });
        }
        if (unverified.accountId) {
          const acc = getAccountById(unverified.accountId);
          const verified = acc ? await verifyEmailResetToken(rawToken, sessionSecret, acc.session_version, acc.reset_nonce) : null;
          if (!verified) return sendJson(res, 400, { error: 'Reset link has already been used or expired.' });
          updateHostedAccountPassword(acc.id, await hashSecret(newPassword));
        } else {
          const expectedSv = getAdminSessionVersion();
          const expectedNonce = getSetting('admin_reset_nonce', '');
          const verified = await verifyEmailResetToken(rawToken, sessionSecret, expectedSv, expectedNonce);
          if (!verified) return sendJson(res, 400, { error: 'Reset link has already been used or expired.' });
          setSetting('admin_password_hash', await hashSecret(newPassword));
          setSetting('admin_setup_completed', 'true');
          setSetting('setup_completed', 'true');
          incrementAdminSessionVersion();
          setSetting('admin_reset_nonce', '');
        }
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildClearAdminCookie(BASE_URL) });
      }

      if (!isEmergencyResetActive(process.env)) {
        return sendJson(res, 404, { error: 'Emergency reset endpoint is not enabled.' });
      }
      if (!verifyEmergencyResetToken(body.resetToken, process.env)) {
        return sendJson(res, 401, { error: 'Invalid ADMIN_RESET_TOKEN secret.' });
      }

      setSetting('admin_password_hash', await hashSecret(newPassword));
      setSetting('admin_setup_completed', 'true');
      setSetting('setup_completed', 'true');
      incrementAdminSessionVersion();
      setSetting('admin_reset_nonce', '');

      return sendJson(
        res,
        200,
        {
          ok: true,
          warning: 'Delete ADMIN_RESET_TOKEN from Cloudflare Dashboard > Settings > Variables and Secrets immediately.',
        },
        { 'Set-Cookie': buildClearAdminCookie(BASE_URL) }
      );
    }

    // Phase 4 Public Checkout, Stripe Webhook, GitHub Delivery & Hosted Signup
    if (pathname === '/api/checkout' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = await createStripeCheckoutSession({
        plan: body.plan,
        domain: body.domain,
        holder: body.holder,
        email: body.email,
        removeBranding: Boolean(body.removeBranding),
        baseUrl: BASE_URL,
        env: process.env,
      });
      return sendJson(res, result.status || (result.ok ? 200 : 400), result);
    }

    if (pathname === '/api/webhooks/stripe' && method === 'POST') {
      const rawBuf = await readRawBuffer(req, 2 * 1024 * 1024);
      const rawBody = rawBuf.toString('utf8');
      const sig = req.headers['stripe-signature'] || '';
      const valid = await verifyStripeWebhookSignature(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
      if (!valid) return sendJson(res, 400, { error: 'Invalid Stripe webhook signature.' });

      let event;
      try {
        event = JSON.parse(rawBody);
      } catch {
        return sendJson(res, 400, { error: 'Invalid webhook JSON.' });
      }

      if (event.type === 'checkout.session.completed') {
        const sess = event.data?.object || {};
        const meta = sess.metadata || {};
        if (meta.plan === 'hosted') {
          const email = String(meta.email || sess.customer_details?.email || '').trim().toLowerCase();
          if (email && email.includes('@')) {
            let acc = getAccountByEmail(email);
            if (!acc) {
              acc = upsertHostedAccount({
                email,
                passwordHash: await hashSecret(randomId('pw', 16)),
                orgName: String(meta.holder || email).trim(),
              });
            }
            upsertSubscription({
              accountId: acc.id,
              stripeCustomerId: String(sess.customer || ''),
              stripeSubscriptionId: String(sess.subscription || ''),
              plan: 'hosted_starter',
              status: 'active',
              removeBranding: meta.remove_branding === 'true',
              monthlyLimit: Number(process.env.HOSTED_MONTHLY_LIMIT || 2500),
            });
          }
        } else if (sess.id) {
          setSetting(
            `delivery_session_${sess.id}`,
            JSON.stringify({
              sessionId: sess.id,
              domain: meta.domain || '',
              holder: meta.holder || meta.domain || 'Workspace',
              email: meta.email || sess.customer_details?.email || '',
            })
          );
        }
      } else if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
        const subObj = event.data?.object || {};
        const nextStatus = event.type === 'customer.subscription.deleted' ? 'canceled' : (subObj.status || 'active');
        let removeBranding;
        if (event.type === 'customer.subscription.deleted') {
          removeBranding = false;
        } else if (subObj.metadata && subObj.metadata.remove_branding !== undefined) {
          removeBranding = subObj.metadata.remove_branding === 'true';
        } else if (process.env.STRIPE_PRICE_REMOVE_BRANDING && Array.isArray(subObj.items?.data)) {
          removeBranding = subObj.items.data.some((it) => it?.price?.id === process.env.STRIPE_PRICE_REMOVE_BRANDING);
        }
        let updated = subObj.customer ? updateSubscriptionByStripeCustomer(subObj.customer, { status: nextStatus, removeBranding }) : null;
        if (!updated && subObj.id) {
          updateSubscriptionByStripeCustomer(subObj.id, { status: nextStatus, removeBranding });
        }
      }

      return sendJson(res, 200, { received: true });
    }

    if (pathname === '/api/delivery/session' && method === 'GET') {
      const qDelivery = (url.searchParams.get('delivery') || '').trim();
      if (qDelivery) {
        const payload = await verifyDeliveryToken(qDelivery, sessionSecret);
        if (!payload) return sendJson(res, 400, { error: 'Invalid or expired delivery token.' });
        return sendJson(res, 200, { ok: true, domain: payload.domain, holder: payload.holder, email: payload.email, deliveryToken: qDelivery });
      }

      const sessionId = (url.searchParams.get('session_id') || '').trim();
      if (!sessionId) return sendJson(res, 400, { error: 'Missing session_id or delivery token.' });

      let record = null;
      const storedRaw = getSetting(`delivery_session_${sessionId}`, '');
      if (storedRaw) {
        try {
          record = JSON.parse(storedRaw);
        } catch {}
      }

      if (!record && process.env.STRIPE_API_KEY) {
        const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
          headers: { Authorization: `Bearer ${process.env.STRIPE_API_KEY}` },
        });
        if (stripeRes.ok) {
          const sData = await stripeRes.json().catch(() => ({}));
          if (sData.payment_status === 'paid') {
            record = {
              sessionId: sData.id,
              domain: sData.metadata?.domain || '',
              holder: sData.metadata?.holder || sData.metadata?.domain || 'Workspace',
              email: sData.customer_details?.email || sData.metadata?.email || '',
            };
          }
        }
      }

      if (!record) return sendJson(res, 404, { error: 'Delivery session not found or not paid yet.' });
      const deliveryToken = await createDeliveryToken(record, sessionSecret);
      return sendJson(res, 200, { ok: true, ...record, deliveryToken });
    }

    if (pathname === '/api/github/start' && method === 'GET') {
      const qDelivery = (url.searchParams.get('delivery') || '').trim();
      const payload = await verifyDeliveryToken(qDelivery, sessionSecret);
      if (!payload) return sendJson(res, 400, { error: 'Invalid or expired delivery token.' });
      if (!process.env.GITHUB_CLIENT_ID) {
        return sendJson(res, 503, { error: 'GITHUB_CLIENT_ID is not configured on this server.' });
      }
      const redirectUri = `${BASE_URL}/api/github/callback`;
      const ghAuthUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(process.env.GITHUB_CLIENT_ID)}&scope=repo&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(qDelivery)}`;
      res.writeHead(302, { Location: ghAuthUrl });
      res.end();
      return;
    }

    if (pathname === '/api/github/callback' && method === 'GET') {
      const code = (url.searchParams.get('code') || '').trim();
      const stateTok = (url.searchParams.get('state') || '').trim();
      const payload = await verifyDeliveryToken(stateTok, sessionSecret);
      if (!code || !payload) return sendJson(res, 400, { error: 'Invalid GitHub OAuth callback or delivery state.' });
      if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
        return sendJson(res, 503, { error: 'GitHub OAuth app credentials are not configured.' });
      }
      const tokRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });
      const tokData = await tokRes.json().catch(() => ({}));
      if (!tokRes.ok || !tokData.access_token) {
        return sendJson(res, 400, { error: tokData.error_description || 'GitHub OAuth exchange failed.' });
      }
      const slugRepo = payload.domain
        ? `askforms-${String(payload.domain).split('.')[0].replace(/[^a-z0-9-]+/g, '-')}`
        : 'askforms-self-hosted';
      const copied = await provisionPrivateRepoCopy({
        buyerToken: tokData.access_token,
        repoName: slugRepo,
        description: `Self-hosted AskForms instance for ${payload.domain || payload.holder}`,
        templateOwner: process.env.GITHUB_TEMPLATE_OWNER,
        templateRepo: process.env.GITHUB_TEMPLATE_REPO,
        templateToken: process.env.GITHUB_TEMPLATE_TOKEN,
      });
      res.writeHead(302, {
        Location: `${BASE_URL}/self-hosted-guide?repo=${encodeURIComponent(copied.htmlUrl)}&deploy=${encodeURIComponent(copied.deployUrl)}`,
      });
      res.end();
      return;
    }

    if (pathname === '/api/hosted/signup' && method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const orgName = String(body.orgName || body.holder || 'Hosted Workspace').trim() || 'Hosted Workspace';
      if (!email || !email.includes('@')) return sendJson(res, 400, { error: 'Enter a valid email address.' });
      if (password.length < 8) return sendJson(res, 400, { error: 'Password must be at least 8 characters.' });
      if (getAccountByEmail(email)) return sendJson(res, 409, { error: 'An account with this email already exists.' });

      const acc = upsertHostedAccount({
        email,
        passwordHash: await hashSecret(password),
        orgName,
      });
      const isFreeSignup = String(body.plan || '').trim().toLowerCase() === 'free';
      const planCfg = getHostedPlanConfig(isFreeSignup ? 'free' : body.plan || 'starter');
      const sub = upsertSubscription({
        accountId: acc.id,
        stripeCustomerId: String(body.stripeCustomerId || ''),
        stripeSubscriptionId: String(body.stripeSubscriptionId || ''),
        plan: planCfg.id,
        status: 'active',
        removeBranding: isFreeSignup ? false : Boolean(body.removeBranding ?? body.remove_branding),
        monthlyLimit: isFreeSignup
          ? planCfg.monthlyLimit
          : Math.max(1, Number(body.monthlyLimit || process.env.HOSTED_MONTHLY_LIMIT || planCfg.monthlyLimit)),
      });

      const nextSession = { role: 'tenant', accountId: acc.id, email: acc.email, holder: acc.org_name, domain: '', sv: 1 };
      const token = await createAdminSessionToken(nextSession, sessionSecret);
      return sendJson(
        res,
        201,
        { ok: true, account: { id: acc.id, email: acc.email, org_name: acc.org_name, created_at: acc.created_at }, subscription: sub, session: nextSession },
        { 'Set-Cookie': buildAdminSessionCookie(token, BASE_URL) }
      );
    }

    if (pathname === '/api/hosted/magic-link' && method === 'POST') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const domain = extractEmailDomain(email);
      if (!domain) return sendJson(res, 400, { error: 'Enter a valid email address.' });
      if (isDisposableEmailDomain(domain)) {
        return sendJson(res, 400, { error: 'Please use a real work or personal email address.' });
      }
      const orgFallback = domain.split('.')[0] || 'Workspace';
      const orgName = String(body.orgName || body.holder || orgFallback).trim() || 'Workspace';
      const nonce = randomId('ml', 12);

      let acc = getAccountByEmail(email);
      if (acc) {
        setHostedAccountResetNonce(acc.id, nonce);
      } else {
        if (hasFreeAccountForDomain(domain)) {
          return sendJson(res, 409, {
            error: `A free workspace already exists for @${domain}. Each domain is limited to 1 free account. Sign in with your existing email or choose Starter.`,
          });
        }
        acc = upsertHostedAccount({ email, passwordHash: '', orgName });
        setHostedAccountResetNonce(acc.id, nonce);
        const planCfg = getHostedPlanConfig('free');
        upsertSubscription({
          accountId: acc.id,
          stripeCustomerId: '',
          stripeSubscriptionId: '',
          plan: 'free',
          status: 'active',
          removeBranding: false,
          monthlyLimit: planCfg.monthlyLimit,
        });
      }

      const magicToken = await createMagicLinkToken(
        { email: acc.email, accountId: acc.id, nonce, sv: Number(acc.session_version || 1) },
        sessionSecret
      );
      const magicUrl = `${BASE_URL}/auth/magic?token=${encodeURIComponent(magicToken)}`;
      const ws = getWorkspaceConfig('');
      const smtpRelayUrl = getSetting('smtp_relay_url', process.env.SMTP_RELAY_URL || '');
      const apiKey = getSetting('resend_api_key', process.env.RESEND_API_KEY || '');
      const provider =
        ws.email_provider && ws.email_provider !== 'local'
          ? ws.email_provider
          : apiKey
            ? 'resend'
            : smtpRelayUrl
              ? 'smtp_relay'
              : '';
      let emailed = false;
      if (provider) {
        const brandName = ws.brand_name || 'AskForms';
        const sendRes = await dispatchEmailStateless(
          {
            provider,
            apiKey,
            smtpRelayUrl,
            from: `${brandName} <${ws.mail_from || process.env.MAIL_FROM || 'onboarding@resend.dev'}>`,
            to: acc.email,
          },
          {
            subject: `Sign in to ${brandName}`,
            html: `<p>Sign in to ${brandName}: <a href="${magicUrl}">${magicUrl}</a></p>`,
            text: `Sign in to ${brandName} within 15 minutes: ${magicUrl}`,
          }
        ).catch(() => ({ ok: false }));
        emailed = Boolean(sendRes?.ok);
      }
      return sendJson(res, 200, {
        ok: true,
        emailed,
        message: `We sent a 15-minute sign-in link to ${acc.email}. Check your inbox to open your workspace.`,
        ...(!emailed && (BASE_URL.includes('127.0.0.1') || BASE_URL.includes('localhost')) ? { debugMagicUrl: magicUrl } : {}),
      });
    }

    if (pathname === '/auth/magic' && method === 'GET') {
      const rawToken = String(url.searchParams.get('token') || '').trim();
      let validAccount = null;
      if (rawToken) {
        const unverified = await verifyToken(rawToken, sessionSecret);
        if (unverified?.purpose === 'magic_login' && unverified.accountId) {
          const acc = getAccountById(unverified.accountId);
          if (acc && acc.reset_nonce) {
            const verified = await verifyMagicLinkToken(rawToken, sessionSecret, acc.reset_nonce);
            if (verified && Number(verified.sv || 1) === Number(acc.session_version || 1)) {
              validAccount = acc;
            }
          }
        }
      }
      if (!validAccount) {
        res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>Sign-in link expired</h1><p><a href="/#pricing">Request a new link</a></p>');
        return;
      }
      setHostedAccountResetNonce(validAccount.id, '');
      const nextSession = {
        role: 'tenant',
        accountId: validAccount.id,
        email: validAccount.email,
        holder: validAccount.org_name || validAccount.email,
        domain: '',
        sv: Number(validAccount.session_version || 1),
      };
      const sessionToken = await createAdminSessionToken(nextSession, sessionSecret);
      res.writeHead(302, {
        Location: '/app',
        'Set-Cookie': buildAdminSessionCookie(sessionToken, BASE_URL),
      });
      res.end();
      return;
    }

    // Legacy Checkout endpoints
    if (pathname === '/api/license/checkout' && method === 'POST') {
      const body = await readJsonBody(req);
      const cleanDomain = normalizeDomain(body.domain);
      const holder = String(body.holder || cleanDomain).trim();
      if (!cleanDomain || !cleanDomain.includes('.')) return sendJson(res, 400, { error: 'Enter a valid domain.' });
      const stripeKey = process.env.STRIPE_API_KEY || '';
      if (!stripeKey) return sendJson(res, 400, { error: 'STRIPE_API_KEY is not configured.' });
      const priceAud = Number(process.env.LICENSE_PRICE_AUD || 149);
      const params = new URLSearchParams({
        mode: 'payment',
        success_url: `${BASE_URL}/?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${BASE_URL}/?domain=${encodeURIComponent(cleanDomain)}`,
        'metadata[domain]': cleanDomain,
        'metadata[holder]': holder,
        'line_items[0][price_data][currency]': 'aud',
        'line_items[0][price_data][unit_amount]': String(Math.round(priceAud * 100)),
        'line_items[0][price_data][product_data][name]': `AskForms Lifetime License (${cleanDomain})`,
        'line_items[0][quantity]': '1',
      });
      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });
      const session = await stripeRes.json();
      if (!stripeRes.ok || !session.url) return sendJson(res, 400, { error: session?.error?.message || 'Checkout failed.' });
      return sendJson(res, 200, { checkoutUrl: session.url, sessionId: session.id, domain: cleanDomain });
    }

    if (pathname === '/api/license/verify-session' && method === 'GET') {
      const sessionId = (url.searchParams.get('session_id') || '').trim();
      const stripeKey = process.env.STRIPE_API_KEY || '';
      if (!sessionId || !stripeKey) return sendJson(res, 400, { error: 'Missing session_id or Stripe config.' });
      const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const session = await stripeRes.json();
      if (!stripeRes.ok) return sendJson(res, 400, { error: session?.error?.message || 'Unable to verify session.' });
      if (session.payment_status !== 'paid') return sendJson(res, 402, { paid: false, status: session.payment_status });
      const cleanDomain = normalizeDomain(session.metadata?.domain || '');
      const holder = String(session.metadata?.holder || cleanDomain).trim();
      const { payload } = issueLicenseKey({ domain: cleanDomain, holder });
      return sendJson(res, 200, { paid: true, domain: payload.domain, holder: payload.holder });
    }

    // MCP JSON-RPC
    if (pathname === '/api/mcp' && method === 'POST') {
      const authHeader = req.headers.authorization || '';
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const envAdminPass = String(process.env.ADMIN_PASSWORD || '').trim();
      const isBearerValid = Boolean(bearer && envAdminPass && timingSafeEqual(bearer, envAdminPass));
      if (!isNodeAuthed && !isBearerValid) {
        return sendJson(res, 401, { jsonrpc: '2.0', error: { code: -32001, message: 'Unauthorized MCP request.' } });
      }
      const mcpAccountId = nodeSession?.role === 'tenant' ? String(nodeSession.accountId || '') : null;
      const rpc = await readJsonBody(req).catch(() => ({}));
      const id = rpc.id ?? 1;
      if (rpc.method === 'initialize') {
        return sendJson(res, 200, { jsonrpc: '2.0', id, result: { protocolVersion: '2024-11-05', serverInfo: { name: 'AskForms MCP Server', version: '2.0.0' }, capabilities: { tools: {} } } });
      }
      if (rpc.method === 'tools/list') {
        return sendJson(res, 200, { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS_MANIFEST } });
      }
      if (rpc.method === 'tools/call') {
        const toolName = rpc.params?.name;
        const args = rpc.params?.arguments || {};
        if (toolName === 'list_forms') return sendJson(res, 200, { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(listFormsWithCounts(mcpAccountId), null, 2) }] } });
        if (toolName === 'get_analytics') return sendJson(res, 200, { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(getGlobalStats(mcpAccountId), null, 2) }] } });
        if (toolName === 'get_recent_enquiries') return sendJson(res, 200, { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: 'Zero Form Submission Storage is active.' }] } });
        if (toolName === 'create_form') {
          const draft = parseNaturalLanguageForm(args.prompt || args.name || 'Custom Form');
          const formName = String(args.name || draft.name).trim();
          const clientName = String(args.client_name || draft.client_name).trim();
          const config = normalizeFormConfig({
            id: draft.id,
            slug: draft.id,
            name: formName,
            fields: Array.isArray(args.fields) && args.fields.length > 0 ? args.fields : draft.fields,
            submit_label: draft.submit_label,
            multi_step: draft.multi_step,
          });
          db.prepare(`INSERT INTO forms (id, slug, account_id, name, client_name, theme_preset, allowed_origins, fields_json, config_json, submit_label, multi_step) VALUES (?, ?, ?, ?, ?, 'teagee', '*', ?, ?, ?, ?)`)
            .run(draft.id, config.slug, mcpAccountId || '', formName, clientName, JSON.stringify(config.fields), JSON.stringify(config), config.submitLabel, config.layout === 'card' ? 1 : 0);
          return sendJson(res, 200, { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify({ created: true, id: draft.id, slug: config.slug, url: `${BASE_URL}/f/${config.slug}` }, null, 2) }] } });
        }
      }
      return sendJson(res, 200, { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } });
    }

    // Admin API auth gate
    if (pathname.startsWith('/api/') && !isNodeAuthed) {
      return sendJson(res, 401, { error: 'Authentication required.', authRequired: true });
    }

    const tenantAccountId = nodeSession?.role === 'tenant' ? String(nodeSession.accountId || '') : null;
    const canAccessForm = (form) => tenantAccountId === null || String(form?.account_id || '') === String(tenantAccountId);

    if (pathname === '/api/forms/generate-draft' && method === 'POST') {
      const body = await readJsonBody(req);
      const prompt = String(body.prompt || '').trim();
      if (!prompt) return sendJson(res, 400, { error: 'Enter a description of the form you want to generate.' });
      const draft = parseNaturalLanguageForm(prompt);
      return sendJson(res, 200, { draft });
    }

    // Hosted Multi-Tenant Account Endpoints
    if (pathname === '/api/hosted/account' && method === 'GET') {
      if (nodeSession?.role !== 'tenant' || !nodeSession.accountId) {
        return sendJson(res, 200, { isHosted: false });
      }
      const acc = getAccountById(nodeSession.accountId);
      if (!acc) return sendJson(res, 404, { error: 'Hosted account not found.' });
      const sub = getSubscriptionByAccountId(acc.id);
      const doms = listDomainsByAccount(acc.id);
      const policy = evaluateHostedPolicy({ formAccountId: acc.id, subscription: sub, workspace: getWorkspaceConfig() });
      return sendJson(res, 200, {
        isHosted: true,
        account: { id: acc.id, email: acc.email, org_name: acc.org_name, created_at: acc.created_at, hasPassword: Boolean(acc.password_hash) },
        subscription: sub,
        domains: doms,
        policy,
      });
    }

    if (pathname === '/api/hosted/password' && method === 'POST') {
      if (nodeSession?.role !== 'tenant' || !nodeSession.accountId) {
        return sendJson(res, 403, { error: 'Hosted account required.' });
      }
      const body = await readJsonBody(req);
      const newPassword = String(body.newPassword || body.password || '');
      if (newPassword.length < 8) return sendJson(res, 400, { error: 'Password must be at least 8 characters.' });
      const acc = getAccountById(nodeSession.accountId);
      if (!acc) return sendJson(res, 404, { error: 'Hosted account not found.' });
      const updated = updateHostedAccountPassword(acc.id, await hashSecret(newPassword));
      const nextSession = {
        role: 'tenant',
        accountId: acc.id,
        email: acc.email,
        holder: acc.org_name || acc.email,
        domain: '',
        sv: Number(updated?.session_version || Number(acc.session_version || 1) + 1),
      };
      const token = await createAdminSessionToken(nextSession, sessionSecret);
      return sendJson(res, 200, { ok: true, hasPassword: true }, { 'Set-Cookie': buildAdminSessionCookie(token, BASE_URL) });
    }

    if (pathname === '/api/hosted/domains' && method === 'POST') {
      if (nodeSession?.role !== 'tenant' || !nodeSession.accountId) {
        return sendJson(res, 403, { error: 'Hosted account required.' });
      }
      const body = await readJsonBody(req);
      const hostname = validateCustomHostname(body.hostname || '');
      if (!hostname) return sendJson(res, 400, { error: 'Enter a valid public hostname such as forms.yourcompany.com' });
      if (getDomainByHostname(hostname)) return sendJson(res, 409, { error: 'That custom domain is already registered.' });
      const domain = addCustomDomain({ accountId: nodeSession.accountId, hostname });
      return sendJson(res, 201, { domain });
    }

    const hostedDomMatch = pathname.match(/^\/api\/hosted\/domains\/([a-zA-Z0-9_-]+)$/);
    if (hostedDomMatch && method === 'DELETE') {
      if (nodeSession?.role !== 'tenant' || !nodeSession.accountId) {
        return sendJson(res, 403, { error: 'Hosted account required.' });
      }
      deleteCustomDomain(hostedDomMatch[1], nodeSession.accountId);
      return sendJson(res, 200, { deleted: true });
    }

    if (pathname === '/api/hosted/branding-addon' && method === 'POST') {
      if (nodeSession?.role !== 'tenant' || !nodeSession.accountId) {
        return sendJson(res, 403, { error: 'Hosted account required.' });
      }
      const body = await readJsonBody(req);
      const removeBranding = Boolean(body.remove_branding ?? body.removeBranding);
      const sub = updateSubscriptionBranding(nodeSession.accountId, removeBranding);
      return sendJson(res, 200, { ok: true, subscription: sub });
    }

    if (pathname === '/api/channels' && method === 'GET') {
      return sendJson(res, 200, { definitions: NOTIFICATION_CHANNEL_DEFS, config: parseChannelsConfig(getSetting('notification_channels_json')) });
    }

    if (pathname === '/api/channels' && method === 'PUT') {
      const body = await readJsonBody(req);
      const nextCfg = body.config && typeof body.config === 'object' ? body.config : {};
      setSetting('notification_channels_json', JSON.stringify(nextCfg));
      return sendJson(res, 200, { saved: true, config: nextCfg });
    }

    if (pathname === '/api/assistant' && method === 'POST') {
      const body = await readJsonBody(req);
      const reply = await runScopedAssistant({ message: body.message, forms: listFormsWithCounts(tenantAccountId), submissions: [], stats: getGlobalStats(tenantAccountId), byok: body.byok || {} });
      return sendJson(res, 200, reply);
    }

    if (pathname === '/api/channels/test' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = await dispatchSingleChannel(body.channelId, body.cfg || {}, {
        formName: 'AskForms Test Alert',
        senderName: 'AskForms Verification',
        senderEmail: 'test@askforms.app',
        fields: { message: 'Live test notification from AskForms.' },
        submissionId: 'test_' + Date.now(),
        portalUrl: `${BASE_URL}/admin`,
      });
      return sendJson(res, result.ok ? 200 : 400, result);
    }

    if (pathname === '/api/bootstrap' && method === 'GET') {
      return sendJson(res, 200, {
        baseUrl: BASE_URL,
        stats: getGlobalStats(tenantAccountId),
        forms: listFormsWithCounts(tenantAccountId),
        workspace: getScopedWorkspace(),
      });
    }

    if (pathname === '/api/workspace' && method === 'GET') {
      return sendJson(res, 200, { workspace: getScopedWorkspace() });
    }

    if (pathname === '/api/license/activate' && method === 'POST') {
      if (tenantAccountId !== null) return sendJson(res, 403, { error: 'Workspace settings are managed by the instance owner.' });
      const body = await readJsonBody(req);
      const rawKey = String(body.license_key || '').trim();
      const verified = verifyLicenseKey(rawKey);
      if (!verified.valid) return sendJson(res, 400, { error: verified.reason });
      setSetting('license_key', rawKey);
      setSetting('license_holder', verified.holder);
      setSetting('website_url', `https://${verified.domain}`);
      return sendJson(res, 200, { activated: true, verified, workspace: getScopedWorkspace() });
    }

    if (pathname === '/api/license/remove' && method === 'POST') {
      if (tenantAccountId !== null) return sendJson(res, 403, { error: 'Workspace settings are managed by the instance owner.' });
      deleteSetting('license_key');
      return sendJson(res, 200, { removed: true, workspace: getScopedWorkspace() });
    }

    if (pathname === '/api/workspace' && method === 'PATCH') {
      if (tenantAccountId !== null) return sendJson(res, 403, { error: 'Workspace settings are managed by the instance owner.' });
      const body = await readJsonBody(req);
      const hexRe = /^#[0-9a-fA-F]{6}$/;
      if (body.brand_name !== undefined) setSetting('brand_name', String(body.brand_name).trim() || 'AskForms');
      if (body.website_url !== undefined) setSetting('website_url', String(body.website_url).trim());
      if (body.support_email !== undefined) setSetting('support_email', String(body.support_email).trim());
      if (body.license_holder !== undefined) setSetting('license_holder', String(body.license_holder).trim() || 'Self-Hosted');
      if (body.logo_url !== undefined) setSetting('logo_url', String(body.logo_url).trim());
      if (body.accent_color !== undefined && hexRe.test(String(body.accent_color).trim())) setSetting('accent_color', String(body.accent_color).trim());
      if (body.accent_text_color !== undefined && hexRe.test(String(body.accent_text_color).trim())) setSetting('accent_text_color', String(body.accent_text_color).trim());
      if (body.bg_color !== undefined && hexRe.test(String(body.bg_color).trim())) setSetting('bg_color', String(body.bg_color).trim());
      if (body.surface_color !== undefined && hexRe.test(String(body.surface_color).trim())) setSetting('surface_color', String(body.surface_color).trim());
      if (body.font_preset !== undefined && ['editorial', 'modern', 'minimal', 'classic'].includes(body.font_preset)) setSetting('font_preset', body.font_preset);
      if (body.radius_preset !== undefined && ['sharp', 'balanced', 'soft'].includes(body.radius_preset)) setSetting('radius_preset', body.radius_preset);
      if (body.thanks_heading !== undefined) setSetting('thanks_heading', String(body.thanks_heading).trim() || 'Submission received');
      if (body.thanks_body !== undefined) setSetting('thanks_body', String(body.thanks_body).trim());
      if (body.email_footer !== undefined) setSetting('email_footer', String(body.email_footer).trim());
      if (body.remove_branding !== undefined) setSetting('remove_branding', body.remove_branding ? 'true' : 'false');
      if (body.email_provider !== undefined && ['local', 'resend', 'postmark', 'smtp_relay'].includes(body.email_provider)) {
        setSetting('email_provider', body.email_provider);
      }
      if (body.mail_from !== undefined) setSetting('mail_from', String(body.mail_from).trim() || 'forms@yourdomain.com.au');
      if (body.resend_api_key !== undefined && String(body.resend_api_key).trim() !== '') setSetting('resend_api_key', String(body.resend_api_key).trim());
      if (body.email_api_key !== undefined && String(body.email_api_key).trim() !== '') setSetting('resend_api_key', String(body.email_api_key).trim());
      if (body.smtp_relay_url !== undefined) setSetting('smtp_relay_url', String(body.smtp_relay_url).trim());
      if (body.default_webhook_url !== undefined) setSetting('default_webhook_url', String(body.default_webhook_url).trim());
      if (body.admin_email !== undefined) setSetting('admin_email', String(body.admin_email).trim().toLowerCase());
      if (body.clear_resend_key) deleteSetting('resend_api_key');

      let extraCookie = null;
      if (body.new_admin_password !== undefined && String(body.new_admin_password).trim() !== '') {
        const pw = String(body.new_admin_password).trim();
        if (pw.length < 8) return sendJson(res, 400, { error: 'Admin password must be at least 8 characters.' });
        setSetting('admin_password_hash', await hashSecret(pw));
        setSetting('admin_setup_completed', 'true');
        setSetting('setup_completed', 'true');
        const nextSv = incrementAdminSessionVersion();
        setSetting('admin_reset_nonce', '');
        const tok = await createAdminSessionToken(
          { role: 'admin', sv: nextSv, email: getSetting('admin_email', ''), holder: getSetting('brand_name', 'AskForms'), domain: '' },
          getOrCreateSessionSecret()
        );
        extraCookie = buildAdminSessionCookie(tok, BASE_URL);
      }
      if (body.setup_completed !== undefined) {
        setSetting('setup_completed', body.setup_completed ? 'true' : 'false');
        setSetting('admin_setup_completed', body.setup_completed ? 'true' : 'false');
      }

      return sendJson(res, 200, { workspace: getScopedWorkspace() }, extraCookie ? { 'Set-Cookie': extraCookie } : {});
    }

    if (pathname === '/api/workspace/clear-demo' && method === 'POST') {
      if (tenantAccountId !== null) return sendJson(res, 403, { error: 'Workspace settings are managed by the instance owner.' });
      db.exec('DELETE FROM webhooks; DELETE FROM forms;');
      return sendJson(res, 200, { cleared: true });
    }

    if (pathname === '/api/workspace/backup.json' && method === 'GET') {
      const snapshot = {
        exported_at: new Date().toISOString(),
        zero_retention: true,
        workspace: getScopedWorkspace(),
        forms: listFormsWithCounts(tenantAccountId),
      };
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="askforms-config-${new Date().toISOString().slice(0, 10)}.json"`,
      });
      res.end(JSON.stringify(snapshot, null, 2));
      return;
    }

    if (pathname === '/api/forms' && method === 'GET') {
      return sendJson(res, 200, { forms: listFormsWithCounts(tenantAccountId), stats: getGlobalStats(tenantAccountId) });
    }

    if (pathname === '/api/forms' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Form name is required.' });

      let id = slugifySlug(body.id || body.slug || name, `f_${crypto.randomBytes(4).toString('hex')}`);
      const exists = getFormByIdOrSlug(id);
      if (exists) id = `${id}-${crypto.randomBytes(2).toString('hex')}`;

      const config = await mergeFormConfigUpdate(normalizeFormConfig({ id, slug: id, name }), { ...body, slug: id }, name);
      const ownerAccountId = tenantAccountId || '';
      const defaultClientName = tenantAccountId ? (nodeSession?.holder || 'Hosted Workspace') : 'Website';
      db.prepare(`
        INSERT INTO forms (
          id, slug, account_id, name, client_name, theme_preset, email_recipients, allowed_origins, redirect_url,
          enable_honeypot, send_autoresponse, autoresponse_subject, autoresponse_body, rate_limit_per_hour,
          is_active, fields_json, config_json, submit_label, multi_step, review_gate_url
        ) VALUES (?, ?, ?, ?, ?, 'teagee', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
      `).run(
        id,
        config.slug,
        ownerAccountId,
        name,
        String(body.client_name || defaultClientName).trim() || defaultClientName,
        config.destinations.email.to || '',
        config.security.allowedOrigins || '*',
        config.thankYou.redirectUrl || '',
        config.security.honeypot ? 1 : 0,
        config.destinations.autoresponder.enabled ? 1 : 0,
        config.destinations.autoresponder.subject || '',
        config.destinations.autoresponder.body || '',
        config.security.rateLimitPerHour || 120,
        JSON.stringify(config.fields),
        JSON.stringify(config),
        config.submitLabel,
        config.layout === 'card' || config.fields.some((f) => f.type === 'page_break') ? 1 : 0,
        config.reviewGateUrl || ''
      );

      return sendJson(res, 201, { form: getFormWithCounts(id) });
    }

    if (pathname === '/qr-preview.svg' && method === 'GET') {
      const rawSlug = String(url.searchParams.get('slug') || 'client-intake').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'client-intake';
      const svg = generateQrSvg(`${BASE_URL}/f/${encodeURIComponent(rawSlug)}`, { size: 240 });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(svg);
      return;
    }

    const qrMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/qr\.svg$/);
    if (qrMatch && method === 'GET') {
      const form = getFormByIdOrSlug(qrMatch[1], tenantAccountId || '');
      if (!form || !canAccessForm(form)) return sendJson(res, 404, { error: 'Form not found.' });
      const hydrated = hydrateFormRow(form, false);
      const svg = generateQrSvg(`${BASE_URL}/f/${encodeURIComponent(hydrated.slug)}`, { size: 240 });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      res.end(svg);
      return;
    }

    const previewMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/preview-html$/);
    if (previewMatch && method === 'POST') {
      const form = getFormByIdOrSlug(previewMatch[1], tenantAccountId || '');
      if (!form || !canAccessForm(form)) return sendJson(res, 404, { error: 'Form not found.' });
      const body = await readJsonBody(req);
      const existingHydrated = hydrateFormRow(form, true);
      const mergedCfg = await mergeFormConfigUpdate(existingHydrated.config, body, body.name || form.name);
      const ws = getWorkspaceConfig();
      const sub = form.account_id ? getSubscriptionByAccountId(form.account_id) : null;
      const policy = evaluateHostedPolicy({ formAccountId: form.account_id, subscription: sub, workspace: ws });
      const html = renderPublicFormPage({
        form: { ...form, name: body.name || form.name },
        config: mergedCfg,
        workspace: ws,
        baseUrl: BASE_URL,
        embedded: true,
        unlocked: true,
        removeBranding: policy.removeBranding,
      });
      return sendJson(res, 200, { html });
    }

    const testWhMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/test-webhook$/);
    if (testWhMatch && method === 'POST') {
      const form = getFormByIdOrSlug(testWhMatch[1], tenantAccountId || '');
      if (!form || !canAccessForm(form)) return sendJson(res, 404, { error: 'Form not found.' });
      const body = await readJsonBody(req);
      const hydrated = hydrateFormRow(form, true);
      const hook = body.hook?.url ? body.hook : hydrated.config.destinations.webhooks.find((w) => w.id === body.hookId);
      if (!hook || !hook.url) return sendJson(res, 400, { ok: false, error: 'Missing webhook URL' });
      const samplePayload = buildWebhookPayload(hook.format || 'generic', {
        form: { id: form.id, slug: hydrated.slug, name: form.name },
        submissionId: `test_${crypto.randomBytes(4).toString('hex')}`,
        fields: { name: 'Test Contact', email: 'test@askforms.app', message: 'Connectivity check from AskForms.' },
        meta: { origin: BASE_URL, timestamp: new Date().toISOString() },
      });
      const result = await dispatchWebhookWithRetry(hook, samplePayload, 1);
      return sendJson(res, 200, result);
    }

    const testEmailMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/test-email$/);
    if (testEmailMatch && method === 'POST') {
      const form = getFormByIdOrSlug(testEmailMatch[1], tenantAccountId || '');
      if (!form || !canAccessForm(form)) return sendJson(res, 404, { error: 'Form not found.' });
      const body = await readJsonBody(req);
      const hydrated = hydrateFormRow(form, true);
      const ws = getWorkspaceConfig();
      const resendKey = getSetting('resend_api_key', process.env.RESEND_API_KEY || '');
      const emailCfg = { ...hydrated.config.destinations.email, ...(body.emailCfg || {}) };
      if (!emailCfg.apiKey) emailCfg.apiKey = hydrated.config.destinations.email.apiKey || resendKey;
      if (!emailCfg.from) emailCfg.from = `${ws.brand_name || 'AskForms'} <${ws.mail_from || 'onboarding@resend.dev'}>`;

      const sampleFields = { name: 'Test Contact', email: 'test@askforms.app', message: 'Live destination email test.' };
      const meta = { formName: form.name, submissionId: `test_${crypto.randomBytes(4).toString('hex')}`, origin: BASE_URL, timestamp: new Date().toISOString(), subject: `Test: ${form.name}` };
      const attachments = [];
      if (emailCfg.attachPdf) {
        const pdfBytes = generateSubmissionPdf({ formName: form.name, brandName: ws.brand_name, submittedAt: meta.timestamp, fields: hydrated.config.fields, values: sampleFields });
        attachments.push({ filename: `${hydrated.slug}-test.pdf`, contentType: 'application/pdf', size: pdfBytes.byteLength, base64: pdfBytesToBase64(pdfBytes) });
      }
      const result = await dispatchEmailStateless(emailCfg, {
        subject: meta.subject,
        html: renderNotificationEmailHtml({ form, config: hydrated.config, workspace: ws, fields: sampleFields, attachments, meta }),
        text: renderNotificationEmailText({ form, fields: sampleFields, attachments, meta }),
        replyTo: 'test@askforms.app',
        attachments,
      });
      return sendJson(res, 200, result);
    }

    const formMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)$/);
    if (formMatch) {
      const form = getFormByIdOrSlug(formMatch[1], tenantAccountId || '');
      if (!form || !canAccessForm(form)) return sendJson(res, 404, { error: 'Form not found.' });

      if (method === 'GET') {
        const hydrated = hydrateFormRow(form, false);
        return sendJson(res, 200, { form: hydrated, webhooks: hydrated.config.destinations.webhooks });
      }

      if (method === 'PATCH') {
        const body = await readJsonBody(req);
        const existingHydrated = hydrateFormRow(form, true);
        const nextConfig = await mergeFormConfigUpdate(existingHydrated.config, body, body.name ?? form.name);

        if (nextConfig.slug !== existingHydrated.slug) {
          const clash = db.prepare('SELECT id FROM forms WHERE (slug = ? OR id = ?) AND id != ?').get(nextConfig.slug, nextConfig.slug, form.id);
          if (clash) return sendJson(res, 409, { error: `Slug "${nextConfig.slug}" is already in use.` });
        }

        db.prepare(`
          UPDATE forms SET
            slug = ?, name = ?, client_name = ?, theme_preset = ?, email_recipients = ?, allowed_origins = ?, redirect_url = ?,
            enable_honeypot = ?, send_autoresponse = ?, autoresponse_subject = ?, autoresponse_body = ?, rate_limit_per_hour = ?,
            is_active = ?, is_archived = ?, fields_json = ?, config_json = ?, submit_label = ?, multi_step = ?, review_gate_url = ?
          WHERE id = ?
        `).run(
          nextConfig.slug,
          body.name !== undefined ? String(body.name).trim() || form.name : form.name,
          body.client_name !== undefined ? String(body.client_name).trim() || 'Website' : form.client_name,
          body.theme_preset !== undefined ? String(body.theme_preset) : form.theme_preset,
          nextConfig.destinations.email.to || '',
          nextConfig.security.allowedOrigins || '*',
          nextConfig.thankYou.redirectUrl || '',
          nextConfig.security.honeypot ? 1 : 0,
          nextConfig.destinations.autoresponder.enabled ? 1 : 0,
          nextConfig.destinations.autoresponder.subject || '',
          nextConfig.destinations.autoresponder.body || '',
          nextConfig.security.rateLimitPerHour || 120,
          body.is_active !== undefined ? (body.is_active ? 1 : 0) : form.is_active,
          body.is_archived !== undefined ? (body.is_archived ? 1 : 0) : (form.is_archived || 0),
          JSON.stringify(nextConfig.fields),
          JSON.stringify(nextConfig),
          nextConfig.submitLabel,
          nextConfig.layout === 'card' || nextConfig.fields.some((f) => f.type === 'page_break') ? 1 : 0,
          nextConfig.reviewGateUrl || '',
          form.id
        );
        return sendJson(res, 200, { form: getFormWithCounts(form.id) });
      }

      if (method === 'DELETE') {
        db.prepare('DELETE FROM forms WHERE id = ?').run(form.id);
        return sendJson(res, 200, { deleted: true });
      }
    }

    // Static frontend files
    if (method === 'GET') {
      const safePath = path.normalize(pathname === '/partner' ? '/app.html' : pathname).replace(/^(\.\.[/\\])+/, '');
      const candidate = path.join(PUBLIC_DIR, safePath);
      if (candidate.startsWith(PUBLIC_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return serveFile(res, candidate);
      }
      return serveFile(res, path.join(PUBLIC_DIR, 'app.html'));
    }

    sendJson(res, 404, { error: 'Route not found.' });
  } catch (err) {
    console.error('[AskForms Error]', err);
    sendJson(res, 500, { error: 'Internal server error.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`AskForms running at ${BASE_URL}`);
});
