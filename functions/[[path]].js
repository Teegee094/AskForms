import { renderCommercialSitePage } from '../server/site-page.js';
import { renderPasswordResetDocsPage, renderSelfHostedGuidePage } from '../server/docs-pages.js';
import { getShowcaseTemplate } from '../server/templates.js';
import { dispatchSingleChannel, NOTIFICATION_CHANNEL_DEFS, parseChannelsConfig } from '../server/channels.js';
import {
  ASKFORMS_FORM_ARCHITECT_GUIDE,
  MCP_PROMPTS_MANIFEST,
  MCP_RESOURCES_MANIFEST,
  MCP_TOOLS_MANIFEST,
  parseNaturalLanguageForm,
  runScopedAssistant,
} from '../server/mcp.js';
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
  ADMIN_COOKIE_NAME,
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
  renderOnboardingPage,
} from '../core/admin-pages.js';
import { renderPrivacyPage, renderTermsPage } from '../core/legal-pages.js';
import {
  createMagicLinkToken,
  currentUsageMonth,
  evaluateHostedPolicy,
  extractEmailDomain,
  getHostedPlanConfig,
  isAdminUnlimitedEmail,
  isDisposableEmailDomain,
  validateCustomHostname,
  validateRecipientEmailDomains,
  verifyMagicLinkToken,
} from '../core/hosted.js';
import {
  buildCloudflareDeployUrl,
  createDeliveryToken,
  createStripeCheckoutSession,
  provisionPrivateRepoCopy,
  resolveTierFromStripePriceId,
  verifyDeliveryToken,
  verifyStripeWebhookSignature,
} from '../core/delivery.js';
import {
  buildWebhookPayload,
  dispatchEmailStateless,
  dispatchWebhookWithRetry,
  normalizeDomain,
  processStatelessSubmission,
  renderNotificationEmailHtml,
  renderNotificationEmailText,
} from '../core/ingest.js';
import { generateSubmissionPdf, pdfBytesToBase64 } from '../core/pdf.js';
import { ASKFORMS_LOGO_PNG_BASE64 } from '../core/brand-logo-b64.js';
import { analyzeWebsiteBrand } from '../core/brand-analyzer.js';
import { generateQrSvg } from '../core/qr.js';
import { renderPasswordGatePage, renderPublicFormPage, renderThanksPage } from '../core/renderer.js';
import {
  DEFAULT_FIELDS,
  mergeFormConfigUpdate,
  normalizeFormConfig,
  sanitizeConfigForAdmin,
  slugifySlug,
} from '../core/schema.js';

const PREVIEW_LIMIT = 10;
let schemaEnsured = false;

async function ensureStatelessColumns(db) {
  if (schemaEnsured) return;
  schemaEnsured = true;
  const stmts = [
    `ALTER TABLE forms ADD COLUMN slug TEXT`,
    `ALTER TABLE forms ADD COLUMN account_id TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE forms ADD COLUMN config_json TEXT NOT NULL DEFAULT '{}'`,
    `ALTER TABLE forms ADD COLUMN forwarded_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE forms ADD COLUMN spam_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE forms ADD COLUMN delivery_ok_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE forms ADD COLUMN delivery_fail_count INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE forms ADD COLUMN last_forwarded_at TEXT`,
    `CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      org_name TEXT NOT NULL DEFAULT 'Workspace',
      session_version INTEGER NOT NULL DEFAULT 1,
      reset_nonce TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL UNIQUE,
      stripe_customer_id TEXT NOT NULL DEFAULT '',
      stripe_subscription_id TEXT NOT NULL DEFAULT '',
      plan TEXT NOT NULL DEFAULT 'hosted_starter',
      status TEXT NOT NULL DEFAULT 'active',
      remove_branding INTEGER NOT NULL DEFAULT 0,
      monthly_limit INTEGER NOT NULL DEFAULT 2500,
      submissions_count INTEGER NOT NULL DEFAULT 0,
      usage_month TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS domains (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      hostname TEXT NOT NULL UNIQUE,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_forms_account_id ON forms(account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_domains_account_id ON domains(account_id)`,
    `CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_customer ON subscriptions(stripe_customer_id)`,
    `DROP TABLE IF EXISTS submissions`,
    `DROP TABLE IF EXISTS mail_logs`,
    `DROP TABLE IF EXISTS webhook_logs`,
  ];
  for (const sql of stmts) {
    await db.prepare(sql).run().catch(() => {});
  }
  await db.prepare(`UPDATE forms SET slug = id WHERE slug IS NULL OR slug = ''`).run().catch(() => {});
}

function jsonResp(status, data, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function htmlResp(status, html, extraHeaders = {}) {
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', ...extraHeaders },
  });
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type, X-Requested-With',
    Vary: 'Origin',
  };
}

function parseB64UrlJson(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const std = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(std));
}

function toB64Url(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function parseKeyPayload(rawKey) {
  const raw = String(rawKey || '').trim();
  const parts = raw.split('.');
  const prefix = parts[0];
  if (parts.length !== 3 || (prefix !== 'ASK1' && prefix !== 'ASKP1')) return null;
  try {
    const payload = parseB64UrlJson(parts[1]);
    if (!payload.domain) return null;
    const isPartner = prefix === 'ASKP1' || payload.role === 'partner' || payload.plan === 'partner-reseller';
    return {
      valid: true,
      keyType: isPartner ? 'partner' : 'client',
      licenseId: payload.id || 'ask-lic',
      domain: normalizeDomain(payload.domain),
      holder: payload.holder || payload.domain,
      plan: payload.plan || (isPartner ? 'partner-reseller' : 'lifetime-single-site'),
      issuedAt: payload.issued_at || null,
    };
  } catch {
    return null;
  }
}

async function getUnlockSecret(db, env) {
  if (env.SESSION_SECRET) return String(env.SESSION_SECRET);
  const row = await db.prepare("SELECT value FROM app_settings WHERE key = 'session_secret'").first().catch(() => null);
  if (row?.value) return row.value;
  const generated = randomId('sec', 16);
  await db
    .prepare('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind('session_secret', generated)
    .run()
    .catch(() => {});
  return generated;
}

async function getSetting(db, key, fallback = '') {
  const row = await db.prepare('SELECT value FROM app_settings WHERE key = ? LIMIT 1').bind(key).first().catch(() => null);
  return row && row.value !== undefined && row.value !== null ? row.value : fallback;
}

async function setSetting(db, key, val) {
  await db
    .prepare('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(key, String(val ?? ''))
    .run();
}

function isHostedMode(env = {}) {
  return String(env?.ASKFORMS_MODE || '').trim().toLowerCase() === 'hosted';
}

async function isSetupCompleted(db, env = {}) {
  if (String(env?.ADMIN_PASSWORD || '').trim()) return true;
  const flag = await getSetting(db, 'admin_setup_completed', await getSetting(db, 'setup_completed', 'false'));
  if (flag === 'true') return true;
  const pwHash = await getSetting(db, 'admin_password_hash', '');
  return Boolean(String(pwHash || '').trim());
}

async function getAdminSessionVersion(db) {
  return Math.max(1, Number(await getSetting(db, 'admin_session_version', '1')) || 1);
}

async function incrementAdminSessionVersion(db) {
  const next = (await getAdminSessionVersion(db)) + 1;
  await setSetting(db, 'admin_session_version', String(next));
  return next;
}

async function getWorkspace(db, reqOrigin = '', env = {}) {
  const { results } = await db.prepare('SELECT key, value FROM app_settings').all();
  const map = {};
  for (const r of results || []) map[r.key] = r.value;

  const totalsRow = await db.prepare('SELECT COALESCE(SUM(forwarded_count), 0) AS total_forwarded FROM forms').first().catch(() => ({ total_forwarded: 0 }));
  const used = Number(totalsRow?.total_forwarded || 0);
  const remaining = Math.max(0, PREVIEW_LIMIT - used);
  const rawKey = map.license_key || '';
  const verified = parseKeyPayload(rawKey);
  const reqHost = normalizeDomain(reqOrigin);

  let license;
  if (!verified) {
    license = {
      status: 'preview',
      isLicensed: false,
      domainMismatch: false,
      isPreviewLocked: used >= PREVIEW_LIMIT,
      previewLimit: PREVIEW_LIMIT,
      previewUsed: used,
      previewRemaining: remaining,
      licensedDomain: null,
      holder: null,
      message: `Live Preview Mode (${remaining} of ${PREVIEW_LIMIT} test submissions remaining).`,
    };
  } else {
    const isLocalOrSelf = !reqHost || reqHost === 'localhost' || reqHost === '127.0.0.1' || reqHost === 'askforms.app' || reqHost.endsWith('.askforms.app') || reqHost.endsWith('.pages.dev');
    const matches = isLocalOrSelf || reqHost === verified.domain || reqHost.endsWith(`.${verified.domain}`);
    if (!matches) {
      license = {
        status: 'domain_mismatch',
        isLicensed: false,
        domainMismatch: true,
        isPreviewLocked: true,
        licensedDomain: verified.domain,
        requestDomain: reqHost,
        holder: verified.holder,
        message: `License key is bound exclusively to ${verified.domain} and cannot be used on ${reqHost}.`,
      };
    } else {
      license = {
        status: 'active',
        isLicensed: true,
        domainMismatch: false,
        isPreviewLocked: false,
        licensedDomain: verified.domain,
        holder: verified.holder,
        licenseId: verified.licenseId,
        issuedAt: verified.issuedAt,
        message: `Lifetime Single-Site License active for ${verified.domain}`,
      };
    }
  }

  const removeBrandingRaw =
    map.remove_branding !== undefined && map.remove_branding !== ''
      ? map.remove_branding
      : String(env.REMOVE_BRANDING ?? 'true');
  const setupDone =
    Boolean(String(env.ADMIN_PASSWORD || '').trim()) ||
    map.admin_setup_completed === 'true' ||
    map.setup_completed === 'true' ||
    Boolean(String(map.admin_password_hash || '').trim());

  const rawBrand = String(map.brand_name || '').trim();
  const safeBrand = !rawBrand || rawBrand.toLowerCase() === 'centella' ? 'AskForms' : rawBrand;
  return {
    brand_name: safeBrand,
    website_url: map.website_url || 'https://askforms.app',
    support_email: map.support_email || '',
    license_holder: license.isLicensed ? license.holder : (map.license_holder || 'Self-Hosted'),
    license_key_preview: rawKey ? `${rawKey.slice(0, 14)}••••${rawKey.slice(-8)}` : '',
    has_license_key: Boolean(rawKey),
    license,
    logo_url: map.logo_url || '',
    accent_color: map.accent_color || '#14383e',
    accent_text_color: map.accent_text_color || '#ffffff',
    bg_color: map.bg_color || '#eef4f6',
    surface_color: map.surface_color || '#ffffff',
    font_preset: map.font_preset || 'minimal',
    radius_preset: map.radius_preset || 'balanced',
    thanks_heading: map.thanks_heading || 'Submission received',
    thanks_body: map.thanks_body || 'Thank you for getting in touch. Your submission has been forwarded directly to our team.',
    email_footer: map.email_footer || '',
    remove_branding: removeBrandingRaw === 'true',
    use_custom_portal_logo: map.use_custom_portal_logo === 'true',
    email_provider: map.email_provider || 'local',
    mail_from: map.mail_from || env.MAIL_FROM || 'noreply@askforms.app',
    smtp_relay_url: map.smtp_relay_url || '',
    default_webhook_url: map.default_webhook_url || '',
    admin_email: map.admin_email || '',
    has_resend_key: Boolean(map.resend_api_key || env.RESEND_API_KEY),
    resend_api_key: map.resend_api_key || env.RESEND_API_KEY || '',
    resend_api_key_preview: (map.resend_api_key || env.RESEND_API_KEY) ? `${(map.resend_api_key || env.RESEND_API_KEY).slice(0, 7)}••••` : '',
    auth_enabled: true,
    auth_from_env: Boolean(String(env.ADMIN_PASSWORD || '').trim()),
    setup_completed: setupDone,
  };
}

async function getWorkspaceForAccount(db, accountId = '', reqOrigin = '', env = {}) {
  const base = await getWorkspace(db, reqOrigin, env);
  if (!accountId) return base;
  let tenantBrand = {};
  try {
    const row = await db.prepare('SELECT value FROM app_settings WHERE key = ? LIMIT 1').bind(`tenant_brand:${accountId}`).first();
    if (row?.value) tenantBrand = JSON.parse(row.value) || {};
  } catch {}
  const acct = await db.prepare('SELECT org_name, email FROM accounts WHERE id = ? LIMIT 1').bind(accountId).first().catch(() => null);
  return {
    brand_name: tenantBrand.brand_name || acct?.org_name || 'AskForms',
    website_url: tenantBrand.website_url || '',
    support_email: tenantBrand.support_email || '',
    license_holder: tenantBrand.license_holder || acct?.org_name || 'Hosted Workspace',
    license_key_preview: '',
    has_license_key: false,
    license: { status: 'hosted', isLicensed: false, licensedDomain: null, holder: acct?.org_name || null },
    logo_url: tenantBrand.logo_url || '',
    header_color: tenantBrand.header_color || tenantBrand.accent_color || '#14383e',
    header_text_color: tenantBrand.header_text_color || '#ffffff',
    accent_color: tenantBrand.accent_color || '#14383e',
    accent_text_color: tenantBrand.accent_text_color || '#ffffff',
    field_color: tenantBrand.field_color || '#ffffff',
    bg_color: tenantBrand.bg_color || '#eef4f6',
    surface_color: tenantBrand.surface_color || '#ffffff',
    brand_palette: Array.isArray(tenantBrand.brand_palette) ? tenantBrand.brand_palette : [],
    font_preset: tenantBrand.font_preset || 'minimal',
    heading_weight: tenantBrand.heading_weight || '700',
    type_scale: tenantBrand.type_scale || 'standard',
    input_style: tenantBrand.input_style || 'outlined',
    field_radius: tenantBrand.field_radius || 'soft',
    field_density: tenantBrand.field_density || 'standard',
    button_shape: tenantBrand.button_shape || 'pill',
    button_style: tenantBrand.button_style || 'solid',
    button_width: tenantBrand.button_width || 'full',
    radius_preset: tenantBrand.radius_preset || 'balanced',
    thanks_heading: tenantBrand.thanks_heading || 'Submission received',
    thanks_body: tenantBrand.thanks_body || 'Thank you for getting in touch. Your submission has been forwarded directly to our team.',
    email_footer: tenantBrand.email_footer || '',
    remove_branding: Boolean(tenantBrand.remove_branding),
    use_custom_portal_logo: Boolean(tenantBrand.use_custom_portal_logo),
    email_provider: tenantBrand.email_provider || 'local',
    mail_from: tenantBrand.mail_from || '',
    smtp_relay_url: '',
    default_webhook_url: '',
    admin_email: '',
    has_resend_key: Boolean(tenantBrand.resend_api_key),
    resend_api_key: tenantBrand.resend_api_key || '',
    resend_api_key_preview: tenantBrand.resend_api_key ? `${String(tenantBrand.resend_api_key).slice(0, 7)}••••` : '',
    auth_enabled: true,
    auth_from_env: false,
    setup_completed: true,
  };
}

async function evaluateAccountPolicy(db, accountId = '', env = {}, workspace = {}) {
  const accId = String(accountId || '').trim();
  if (!accId) {
    return evaluateHostedPolicy({ formAccountId: '', subscription: null, workspace, adminEmails: env.ADMIN_UNLIMITED_EMAILS || '' });
  }
  const [acct, subRow] = await Promise.all([
    db.prepare('SELECT email FROM accounts WHERE id = ? LIMIT 1').bind(accId).first().catch(() => null),
    db.prepare('SELECT * FROM subscriptions WHERE account_id = ? LIMIT 1').bind(accId).first().catch(() => null),
  ]);
  return evaluateHostedPolicy({
    formAccountId: accId,
    accountEmail: acct?.email || '',
    subscription: subRow,
    workspace,
    adminEmails: env.ADMIN_UNLIMITED_EMAILS || '',
  });
}

function sanitizeWorkspaceForClient(ws) {
  const { resend_api_key: _drop, ...safe } = ws;
  return safe;
}

function escapeHtml(str = '') {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderBrandedAuthEmailHtml({ brandName = 'AskForms', logoUrl = '', title = '', body = '', ctaLabel = '', ctaUrl = '' }) {
  const safeBrand = escapeHtml(brandName);
  const safeTitle = escapeHtml(title);
  const safeBody = escapeHtml(body);
  const safeCta = escapeHtml(ctaLabel);
  const safeUrl = escapeHtml(ctaUrl);
  const safeLogo = escapeHtml(logoUrl);
  return `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f4f8f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif;color:#14383e;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f8f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #d8e3e8;border-radius:16px;padding:28px 28px 24px;">
          <tr>
            <td style="padding-bottom:18px;border-bottom:1px solid #e6eff2;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  ${safeLogo ? `<td style="padding-right:10px;vertical-align:middle;"><img src="${safeLogo}" alt="${safeBrand}" width="32" height="32" style="display:block;width:32px;height:32px;border-radius:8px;border:0;" /></td>` : ''}
                  <td style="vertical-align:middle;font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#0c262b;">${safeBrand}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding-top:22px;">
              <h2 style="margin:0 0 10px;font-size:21px;line-height:1.25;letter-spacing:-0.02em;color:#0c262b;">${safeTitle}</h2>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#3e525c;">${safeBody}</p>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 22px;">
                <tr>
                  <td style="background:#14383e;border-radius:10px;">
                    <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;color:#ffffff;text-decoration:none;font-size:14.5px;font-weight:600;">${safeCta}</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:12.5px;line-height:1.55;color:#5f737d;word-break:break-all;">Or paste this link into your browser:<br /><a href="${safeUrl}" style="color:#0d9488;text-decoration:underline;">${safeUrl}</a></p>
            </td>
          </tr>
          <tr>
            <td style="padding-top:20px;margin-top:20px;border-top:1px solid #eef4f6;font-size:12px;color:#7a8e98;">
              Sent by ${safeBrand} &middot; If you did not request this email, you can safely ignore it.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function hydrateForm(db, form, includeSecrets = false) {
  if (!form) return null;
  const legacyHooks = (await db.prepare('SELECT * FROM webhooks WHERE form_id = ? ORDER BY created_at DESC').bind(form.id).all().catch(() => ({ results: [] }))).results || [];
  const fullConfig = normalizeFormConfig(form, legacyHooks);
  const configOut = includeSecrets ? fullConfig : sanitizeConfigForAdmin(fullConfig);
  const activeHooks = (fullConfig.destinations?.webhooks || []).filter((w) => w.enabled !== false).length;
  return {
    ...form,
    slug: fullConfig.slug,
    fields: configOut.fields,
    config: configOut,
    submission_count: Number(form.forwarded_count || 0),
    forwarded_count: Number(form.forwarded_count || 0),
    spam_count: Number(form.spam_count || 0),
    delivery_ok_count: Number(form.delivery_ok_count || 0),
    delivery_fail_count: Number(form.delivery_fail_count || 0),
    last_submission_at: form.last_forwarded_at || null,
    last_forwarded_at: form.last_forwarded_at || null,
    active_webhooks: activeHooks,
  };
}

async function getFormByIdOrSlug(db, idOrSlug, preferredAccountId = '') {
  if (preferredAccountId) {
    const owned = await db
      .prepare('SELECT * FROM forms WHERE (id = ? OR slug = ?) AND account_id = ? LIMIT 1')
      .bind(idOrSlug, idOrSlug, preferredAccountId)
      .first()
      .catch(() => null);
    if (owned) return owned;
  }
  return await db.prepare('SELECT * FROM forms WHERE id = ? OR slug = ? LIMIT 1').bind(idOrSlug, idOrSlug).first();
}

async function listFormsWithCounts(db, accountId = null) {
  const stmt =
    accountId !== null && accountId !== undefined
      ? db.prepare('SELECT * FROM forms WHERE account_id = ? ORDER BY created_at ASC').bind(String(accountId))
      : db.prepare('SELECT * FROM forms ORDER BY created_at ASC');
  const { results } = await stmt.all();
  return Promise.all((results || []).map((f) => hydrateForm(db, f, false)));
}

async function getStats(db, accountId = null) {
  const whereClause = accountId !== null && accountId !== undefined ? 'WHERE account_id = ?' : '';
  const query = `
    SELECT
      SUM(CASE WHEN is_active = 1 AND COALESCE(is_archived, 0) = 0 THEN 1 ELSE 0 END) AS activeForms,
      SUM(CASE WHEN COALESCE(is_archived, 0) = 1 THEN 1 ELSE 0 END) AS archivedForms,
      COUNT(*) AS totalForms,
      COALESCE(SUM(forwarded_count), 0) AS forwardedTotal,
      COALESCE(SUM(spam_count), 0) AS spamBlocked,
      COALESCE(SUM(delivery_ok_count), 0) AS deliveryOk,
      COALESCE(SUM(delivery_fail_count), 0) AS deliveryFail
    FROM forms
    ${whereClause}
  `;
  const stmt = accountId !== null && accountId !== undefined ? db.prepare(query).bind(String(accountId)) : db.prepare(query);
  const row = await stmt.first();

  const deliveryOk = Number(row?.deliveryOk || 0);
  const deliveryFail = Number(row?.deliveryFail || 0);
  const totalDeliveries = deliveryOk + deliveryFail;

  return {
    activeForms: Number(row?.activeForms || 0),
    archivedForms: Number(row?.archivedForms || 0),
    totalForms: Number(row?.totalForms || 0),
    validSubmissions: Number(row?.forwardedTotal || 0),
    forwardedTotal: Number(row?.forwardedTotal || 0),
    spamBlocked: Number(row?.spamBlocked || 0),
    deliveryOk,
    deliveryFail,
    deliveryRate: totalDeliveries > 0 ? Math.round((deliveryOk / totalDeliveries) * 100) : 100,
  };
}

function extractPrefill(url) {
  const prefill = {};
  url.searchParams.forEach((v, k) => {
    if (!['theme', 'demo', 'view', 'form'].includes(k)) prefill[k] = v;
  });
  return prefill;
}

async function isFormUnlocked(request, form, config, db, env) {
  if (!config.security?.passwordEnabled || !config.security?.passwordHash) return true;
  const cookies = parseCookiesHeader(request.headers.get('Cookie') || '');
  const cookieVal = cookies[`af_unlock_${config.slug}`] || cookies[`af_unlock_${form.id}`] || '';
  if (!cookieVal) return false;
  const secret = await getUnlockSecret(db, env);
  const payload = await verifyToken(cookieVal, secret);
  return Boolean(payload && (payload.formId === form.id || payload.slug === config.slug));
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();
  const baseUrl = url.origin;
  const db = env.DB;

  if (!db) {
    return next();
  }

  await ensureStatelessColumns(db);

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
    return jsonResp(410, { error: 'Removed: AskForms uses zero-retention pass-through ingestion.' });
  }

  const reqHostname = url.hostname.toLowerCase();
  const isDemoHost = reqHostname === 'demo.askforms.app';
  const isWorkspaceHost = reqHostname === 'workspace.askforms.app';
  const isMarketingHost = reqHostname === 'askforms.app' || reqHostname === 'www.askforms.app';
  const workspaceBaseUrl = isMarketingHost || isWorkspaceHost || isDemoHost ? 'https://workspace.askforms.app' : baseUrl;

  if (isDemoHost && (pathname === '/' || pathname === '/app' || pathname === '/admin') && method === 'GET') {
    const assetRes = await env.ASSETS.fetch(new URL('/app.html', request.url));
    const headers = new Headers(assetRes.headers);
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return new Response(assetRes.body, { status: assetRes.status, headers });
  }

  // Phase 3 Marketing & Documentation Pages (only on marketing / non-workspace hosts)
  if (!isWorkspaceHost && (pathname === '/' || pathname === '/site') && method === 'GET') {
    const first = await db.prepare('SELECT id FROM forms ORDER BY created_at ASC LIMIT 1').first();
    return htmlResp(200, renderCommercialSitePage(await getWorkspace(db, '', env), first?.id || 'template-quote', baseUrl));
  }

  if ((pathname === '/self-hosted-guide' || pathname === '/setup') && method === 'GET') {
    return htmlResp(200, renderSelfHostedGuidePage({ baseUrl, query: Object.fromEntries(url.searchParams.entries()), env }));
  }

  if (pathname === '/docs/password-reset' && method === 'GET') {
    return htmlResp(200, renderPasswordResetDocsPage({ baseUrl }));
  }

  if (pathname === '/privacy' && method === 'GET') {
    return htmlResp(200, renderPrivacyPage());
  }

  if (pathname === '/terms' && method === 'GET') {
    return htmlResp(200, renderTermsPage());
  }

  // Session & Environment Context (shared across Admin UI + API routes)
  const cookieHeader = request.headers.get('Cookie') || '';
  const sessionSecret = await getUnlockSecret(db, env);
  const setupCompleted = await isSetupCompleted(db, env);
  const hostedMode = isHostedMode(env);

  async function resolveAdminSession() {
    const tokenPayload = await readAdminSessionCookie(cookieHeader, sessionSecret);
    if (tokenPayload && tokenPayload.role) {
      if (tokenPayload.role === 'tenant' && tokenPayload.accountId) {
        const acc = await db
          .prepare('SELECT id, email, org_name, session_version FROM accounts WHERE id = ? LIMIT 1')
          .bind(tokenPayload.accountId)
          .first()
          .catch(() => null);
        if (!acc) return null;

        // If this is a Super-Admin support impersonation session, verify the admin account is STILL a valid super-admin
        if (tokenPayload.impersonatedBy?.adminAccountId) {
          const adminAcc = await db
            .prepare('SELECT id, email, session_version FROM accounts WHERE id = ? LIMIT 1')
            .bind(tokenPayload.impersonatedBy.adminAccountId)
            .first()
            .catch(() => null);
          if (
            !adminAcc ||
            Number(tokenPayload.impersonatedBy.adminSv || 0) !== Number(adminAcc.session_version || 1) ||
            !isAdminUnlimitedEmail(adminAcc.email, env.ADMIN_UNLIMITED_EMAILS || '')
          ) {
            return null;
          }
          return {
            role: 'tenant',
            accountId: acc.id,
            email: acc.email,
            holder: acc.org_name || acc.email,
            domain: '',
            sv: Number(acc.session_version || 1),
            impersonatedBy: {
              adminAccountId: adminAcc.id,
              adminEmail: adminAcc.email,
              adminSv: Number(adminAcc.session_version || 1),
            },
          };
        }

        if (Number(tokenPayload.sv || 1) === Number(acc.session_version || 1)) {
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
        const expectedSv = await getAdminSessionVersion(db);
        if (Number(tokenPayload.sv || 1) === expectedSv) {
          return {
            role: 'admin',
            email: tokenPayload.email || (await getSetting(db, 'admin_email', '')),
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

    const adminEmail = await getSetting(db, 'admin_email', '');
    const cfAccess = checkCloudflareAccessHeader(request.headers, env, adminEmail);
    if (cfAccess) {
      return {
        role: 'admin',
        email: cfAccess.email,
        holder: 'Cloudflare Access',
        domain: '',
        source: 'cf_access',
        sv: await getAdminSessionVersion(db),
      };
    }

    return null;
  }

  const edgeSession = await resolveAdminSession();
  const isEdgeAuthed = Boolean(edgeSession);
  const isSuperAdmin = Boolean(
    edgeSession?.role === 'tenant' &&
      !edgeSession.impersonatedBy &&
      isAdminUnlimitedEmail(edgeSession.email, env.ADMIN_UNLIMITED_EMAILS || '')
  );

  // Phase 2 Admin UI Pages: /admin, /app, /partner, /admin/setup, /admin/login, /admin/forgot, /admin/reset
  if (pathname === '/admin/setup' && method === 'GET') {
    const ws = await getWorkspace(db, '', env);
    return htmlResp(setupCompleted ? 403 : 200, renderAdminSetupPage({ workspace: ws, locked: setupCompleted }));
  }

  if (pathname === '/onboarding' && method === 'GET') {
    if (!isEdgeAuthed) {
      return Response.redirect(`${baseUrl}/admin/login`, 302);
    }
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return Response.redirect(`${baseUrl}/app`, 302);
    }
    const acc = await db.prepare('SELECT id, email, org_name, password_hash FROM accounts WHERE id = ? LIMIT 1').bind(edgeSession.accountId).first().catch(() => null);
    if (!acc) {
      return Response.redirect(`${baseUrl}/admin/login`, 302);
    }
    const ws = await getWorkspace(db, '', env);
    return htmlResp(200, renderOnboardingPage({ workspace: ws, account: acc }));
  }

  if (pathname === '/admin/login' && method === 'GET') {
    if (!hostedMode && !setupCompleted) {
      return Response.redirect(`${baseUrl}/admin/setup`, 302);
    }
    const ws = await getWorkspace(db, '', env);
    const infoMsg =
      url.searchParams.get('reset') === '1'
        ? 'Your password has been updated. Sign in with your new credentials.'
        : url.searchParams.get('subscribed') === '1'
          ? 'Subscription confirmed. Sign in with your workspace email.'
          : '';
    return htmlResp(200, renderAdminLoginPage({ workspace: ws, infoMsg, hostedMode }));
  }

  if (pathname === '/admin/forgot' && method === 'GET') {
    return htmlResp(200, renderAdminForgotPage({ workspace: await getWorkspace(db, '', env), emergencyResetActive: isEmergencyResetActive(env) }));
  }

  if (pathname === '/admin/reset' && method === 'GET') {
    const rawTok = (url.searchParams.get('token') || '').trim();
    if (rawTok) {
      const unverified = await verifyToken(rawTok, sessionSecret);
      let validPayload = null;
      if (unverified && unverified.purpose === 'admin_pw_reset') {
        if (unverified.accountId) {
          const acc = await db.prepare('SELECT id, session_version, reset_nonce FROM accounts WHERE id = ? LIMIT 1').bind(unverified.accountId).first();
          validPayload = acc ? await verifyEmailResetToken(rawTok, sessionSecret, acc.session_version, acc.reset_nonce) : null;
        } else {
          const expectedSv = await getAdminSessionVersion(db);
          const expectedNonce = await getSetting(db, 'admin_reset_nonce', '');
          validPayload = await verifyEmailResetToken(rawTok, sessionSecret, expectedSv, expectedNonce);
        }
      }
      const ws = await getWorkspace(db, '', env);
      if (!validPayload) {
        return htmlResp(400, renderAdminResetPage({ workspace: ws, mode: 'invalid', errorMsg: 'Reset link is invalid, expired, or has already been used.' }));
      }
      return htmlResp(200, renderAdminResetPage({ workspace: ws, mode: 'email', token: rawTok }));
    }

    if (!isEmergencyResetActive(env)) {
      return new Response('Not Found', { status: 404 });
    }
    return htmlResp(200, renderAdminResetPage({ workspace: await getWorkspace(db, '', env), mode: 'emergency' }));
  }

  if (((isWorkspaceHost && pathname === '/') || pathname === '/admin' || pathname === '/app') && method === 'GET') {
    if (isMarketingHost) {
      if (url.searchParams.get('demo') === '1') {
        return Response.redirect('https://demo.askforms.app/', 302);
      }
      return Response.redirect(`https://workspace.askforms.app/${url.search}`, 302);
    }
    if (url.searchParams.get('demo') !== '1' && !isEdgeAuthed) {
      const target = !hostedMode && !setupCompleted ? `${baseUrl}/admin/setup` : `${baseUrl}/admin/login`;
      return Response.redirect(target, 302);
    }
    const assetRes = await env.ASSETS.fetch(new URL('/app.html', request.url));
    const headers = new Headers(assetRes.headers);
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return new Response(assetRes.body, { status: assetRes.status, headers });
  }

  if (pathname === '/partner' && method === 'GET') {
    const assetRes = await env.ASSETS.fetch(new URL('/app.html', request.url));
    const headers = new Headers(assetRes.headers);
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return new Response(assetRes.body, { status: assetRes.status, headers });
  }

  if (pathname === '/thanks' && method === 'GET') {
    const formId = url.searchParams.get('form');
    const form = formId ? await getFormByIdOrSlug(db, formId) : null;
    return htmlResp(200, renderThanksPage(form, await getWorkspace(db, '', env)));
  }

  if (pathname === '/qr-preview.svg' && method === 'GET') {
    const rawSlug = String(url.searchParams.get('slug') || 'client-intake').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'client-intake';
    const svg = generateQrSvg(`${baseUrl}/f/${encodeURIComponent(rawSlug)}`, { size: 240 });
    return new Response(svg, {
      status: 200,
      headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  // Per-form password unlock endpoint: POST /f/:slug/unlock
  const unlockMatch = pathname.match(/^\/f\/([a-zA-Z0-9_-]+)\/unlock\/?$/);
  if (unlockMatch && method === 'POST') {
    const slugOrId = unlockMatch[1];
    const reqHost = String(request.headers.get('Host') || url.host || '').trim().toLowerCase().split(':')[0];
    const domRow = reqHost ? await db.prepare('SELECT account_id FROM domains WHERE LOWER(hostname) = ? LIMIT 1').bind(reqHost).first().catch(() => null) : null;
    const form = await getFormByIdOrSlug(db, slugOrId, domRow?.account_id || '');
    if (!form) return jsonResp(404, { error: 'Form not found' });
    const hydrated = await hydrateForm(db, form, true);
    const config = hydrated.config;
    const ct = request.headers.get('Content-Type') || '';
    let password = '';
    let redirect = `/f/${encodeURIComponent(config.slug)}`;
    if (ct.includes('application/json')) {
      const b = await request.json().catch(() => ({}));
      password = String(b.password || '');
      if (b.redirect) redirect = String(b.redirect);
    } else {
      const fd = await request.formData();
      password = String(fd.get('password') || '');
      if (fd.get('redirect')) redirect = String(fd.get('redirect'));
    }

    const ok = await verifySecret(password, config.security?.passwordHash || '');
    const accept = request.headers.get('Accept') || '';
    const wantsJson = accept.includes('application/json') || ct.includes('application/json');

    if (!ok) {
      if (wantsJson) return jsonResp(401, { ok: false, error: 'Incorrect password.' });
      return htmlResp(
        401,
        renderPasswordGatePage({
          form,
          slug: config.slug,
          baseUrl,
          workspace: await getWorkspace(db, '', env),
          embedded: redirect.startsWith('/embed/'),
          errorMsg: 'Incorrect password. Please try again.',
          redirectAfter: redirect,
        })
      );
    }

    const secret = await getUnlockSecret(db, env);
    const token = await signToken({ formId: form.id, slug: config.slug }, secret, 86400);
    const cookieHeaderOut = `af_unlock_${config.slug}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`;
    if (wantsJson) {
      return jsonResp(200, { ok: true }, { 'Set-Cookie': cookieHeaderOut });
    }
    const safeRedirect = redirect.startsWith('/') ? redirect : `/f/${encodeURIComponent(config.slug)}`;
    return new Response(null, {
      status: 303,
      headers: { Location: `${baseUrl}${safeRedirect}`, 'Set-Cookie': cookieHeaderOut },
    });
  }

  // Public Live Form Hub Manifest: GET/OPTIONS /api/public/hub/:workspaceId
  const hubApiMatch = pathname.match(/^\/api\/public\/hub\/([a-zA-Z0-9_-]+)\/?$/);
  if (hubApiMatch) {
    const origin = request.headers.get('Origin') || '*';
    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (method === 'GET') {
      const requestedId = hubApiMatch[1];
      const isDefault = requestedId === 'default' || requestedId === 'self';
      const targetAccountId = isDefault ? '' : requestedId;

      let wsBrand = sanitizeWorkspaceForClient(await getWorkspace(db, '', env));
      let removeBranding = Boolean(wsBrand.remove_branding);

      if (!isDefault) {
        const acct = await db.prepare('SELECT id, org_name FROM accounts WHERE id = ? LIMIT 1').bind(targetAccountId).first().catch(() => null);
        if (!acct) {
          return jsonResp(404, { error: 'Workspace hub not found.' }, corsHeaders(origin));
        }
        const tenantWs = await getWorkspaceForAccount(db, targetAccountId, origin, env);
        const policy = await evaluateAccountPolicy(db, targetAccountId, env, tenantWs);
        if (policy.plan === 'free') {
          return jsonResp(
            403,
            { ok: false, error: 'Website Contact Hub requires Starter or Unlimited.' },
            corsHeaders(origin)
          );
        }
        removeBranding = Boolean(policy.removeBranding);
        wsBrand = {
          ...tenantWs,
          brand_name: tenantWs.brand_name || acct.org_name || 'AskForms',
          remove_branding: removeBranding,
        };
      }

      const rawForms = await listFormsWithCounts(db, targetAccountId);
      const publicOrigin = baseUrl.replace(/^https:\/\/(workspace|demo)\.askforms\.app$/i, 'https://askforms.app');
      const activeForms = rawForms
        .filter((f) => !f.is_archived && f.is_active !== 0 && f.config?.hubVisible !== false)
        .map((f) => {
          const cfg = f.config || {};
          const slug = cfg.slug || f.slug || f.id;
          const visibleFields = Array.isArray(cfg.fields)
            ? cfg.fields.filter((fld) => !['heading', 'paragraph', 'page_break'].includes(fld.type)).length
            : 0;
          return {
            id: f.id,
            slug,
            name: f.name || cfg.name || 'Form',
            category: f.client_name || 'General',
            description: cfg.description || '',
            layout: cfg.layout || 'classic',
            submit_label: cfg.submitLabel || f.submit_label || 'Submit',
            field_count: visibleFields,
            url: `${publicOrigin}/f/${encodeURIComponent(slug)}`,
            embed_url: `${publicOrigin}/embed/${encodeURIComponent(slug)}`,
          };
        });

      return jsonResp(
        200,
        {
          ok: true,
          workspace: {
            id: isDefault ? 'default' : targetAccountId,
            brand_name: wsBrand.brand_name || 'AskForms',
            logo_url: wsBrand.logo_url || '',
            header_color: wsBrand.header_color || wsBrand.accent_color || '#14383e',
            header_text_color: wsBrand.header_text_color || '#ffffff',
            accent_color: wsBrand.accent_color || '#14383e',
            bg_color: wsBrand.bg_color || '#f7f9fa',
            font_preset: wsBrand.font_preset || 'minimal',
            radius_preset: wsBrand.radius_preset || 'soft',
            remove_branding: removeBranding,
          },
          forms: activeForms,
        },
        { ...corsHeaders(origin), 'Cache-Control': 'public, max-age=30' }
      );
    }
  }

  // Public Form Page & Stateless Ingestion: GET/POST/OPTIONS /f/:slug
  const formRouteMatch = pathname.match(/^\/f\/([a-zA-Z0-9_-]+)\/?$/);
  if (formRouteMatch) {
    const slugOrId = formRouteMatch[1];
    const origin = request.headers.get('Origin') || '';
    const referer = request.headers.get('Referer') || '';

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const reqHost = String(request.headers.get('Host') || url.host || '').trim().toLowerCase().split(':')[0];
    const domRow = reqHost ? await db.prepare('SELECT account_id FROM domains WHERE LOWER(hostname) = ? LIMIT 1').bind(reqHost).first().catch(() => null) : null;
    const preferredAccountId = domRow?.account_id || '';

    if (method === 'GET') {
      const showcaseTpl = getShowcaseTemplate(slugOrId);
      const form = showcaseTpl || (await getFormByIdOrSlug(db, slugOrId, preferredAccountId));
      if (!form) return new Response('Form not found', { status: 404 });
      const hydrated = showcaseTpl
        ? { ...form, config: normalizeFormConfig(form) }
        : await hydrateForm(db, form, true);
      const ws = await getWorkspaceForAccount(db, form.account_id || '', origin || referer, env);
      const policy = await evaluateAccountPolicy(db, form.account_id || '', env, ws);
      const unlocked = showcaseTpl ? true : await isFormUnlocked(request, form, hydrated.config, db, env);
      return htmlResp(
        200,
        renderPublicFormPage({
          form,
          config: hydrated.config,
          workspace: ws,
          baseUrl,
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
        return jsonResp(200, { ok: true, isDemoTemplate: true, submissionId: `demo_${crypto.randomUUID().slice(0, 8)}` }, corsHeaders(origin));
      }

      const form = await getFormByIdOrSlug(db, slugOrId, preferredAccountId);
      if (!form) return jsonResp(404, { ok: false, error: 'Form not found' }, corsHeaders(origin));

      const hydrated = await hydrateForm(db, form, true);
      const ws = await getWorkspaceForAccount(db, form.account_id || '', origin || referer, env);
      const policy = await evaluateAccountPolicy(db, form.account_id || '', env, ws);

      if (policy.isHosted && policy.quotaExceeded) {
        return jsonResp(
          429,
          { ok: false, error: 'Monthly hosted submission limit reached for this workspace.' },
          corsHeaders(origin)
        );
      }

      const channelsKey = form.account_id ? `notification_channels_json:${form.account_id}` : 'notification_channels_json';
      const chRow = await db.prepare('SELECT value FROM app_settings WHERE key = ? LIMIT 1').bind(channelsKey).first();
      const unlockSecret = await getUnlockSecret(db, env);

      const result = await processStatelessSubmission({
        request,
        form,
        config: hydrated.config,
        workspace: ws,
        env,
        channelsConfigJson: chRow?.value || null,
        baseUrl,
        unlockSecret,
        onStatsUpdate: async ({ isSpam, deliveryOkCount, deliveryFailCount, timestamp }) => {
          if (isSpam) {
            await db.prepare('UPDATE forms SET spam_count = COALESCE(spam_count, 0) + 1 WHERE id = ?').bind(form.id).run();
          } else {
            await db
              .prepare(`
                UPDATE forms SET
                  forwarded_count = COALESCE(forwarded_count, 0) + 1,
                  delivery_ok_count = COALESCE(delivery_ok_count, 0) + ?,
                  delivery_fail_count = COALESCE(delivery_fail_count, 0) + ?,
                  last_forwarded_at = ?
                WHERE id = ?
              `)
              .bind(deliveryOkCount, deliveryFailCount, timestamp, form.id)
              .run();
            if (form.account_id) {
              await db
                .prepare(`
                  UPDATE subscriptions SET
                    submissions_count = CASE WHEN usage_month = ? THEN COALESCE(submissions_count, 0) + 1 ELSE 1 END,
                    usage_month = ?,
                    updated_at = datetime('now')
                  WHERE account_id = ?
                `)
                .bind(policy.usageMonth, policy.usageMonth, form.account_id)
                .run();
            }
          }
        },
      });

      if (result.wantsJson || result.status >= 400) {
        return jsonResp(result.status, result.body, corsHeaders(origin));
      }
      const redirectTo = result.redirectUrl?.startsWith('http') ? result.redirectUrl : `${baseUrl}${result.redirectUrl || '/thanks'}`;
      return Response.redirect(redirectTo, 303);
    }

    return jsonResp(405, { error: 'Method not allowed' }, corsHeaders(origin));
  }

  // Embed & Demo routes
  const embedMatch = pathname.match(/^\/(?:embed|demo)\/([a-zA-Z0-9_-]+)\/?$/);
  if (embedMatch && method === 'GET') {
    const slugOrId = embedMatch[1];
    const isDemo = pathname.startsWith('/demo/');
    const reqHost = String(request.headers.get('Host') || url.host || '').trim().toLowerCase().split(':')[0];
    const domRow = reqHost ? await db.prepare('SELECT account_id FROM domains WHERE LOWER(hostname) = ? LIMIT 1').bind(reqHost).first().catch(() => null) : null;
    const showcaseTpl = getShowcaseTemplate(slugOrId);
    const form = showcaseTpl || (await getFormByIdOrSlug(db, slugOrId, domRow?.account_id || ''));
    if (!form) return new Response('Form not found', { status: 404 });
    const hydrated = showcaseTpl
      ? { ...form, config: normalizeFormConfig(form) }
      : await hydrateForm(db, form, true);
    const reqSource = request.headers.get('Origin') || request.headers.get('Referer') || '';
    const ws = await getWorkspaceForAccount(db, form.account_id || '', reqSource, env);
    const policy = await evaluateAccountPolicy(db, form.account_id || '', env, ws);
    const unlocked = showcaseTpl ? true : await isFormUnlocked(request, form, hydrated.config, db, env);
    return htmlResp(
      200,
      renderPublicFormPage({
        form,
        config: hydrated.config,
        workspace: ws,
        baseUrl,
        embedded: !isDemo,
        unlocked,
        prefill: extractPrefill(url),
        removeBranding: Boolean(policy.removeBranding || url.searchParams.get('hub') === '1'),
      })
    );
  }

  if (pathname === '/api/webhook-sink' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    return jsonResp(200, {
      received: true,
      event: request.headers.get('X-AskForms-Event') || 'submission.created',
      signaturePresent: Boolean(request.headers.get('X-AskForms-Signature')),
      submissionId: body?.submission?.id || null,
      receivedAt: new Date().toISOString(),
    });
  }

  async function getScopedWorkspace() {
    const base = sanitizeWorkspaceForClient(await getWorkspace(db, '', env));
    if (!edgeSession) {
      return { ...base, brand_name: 'AskForms', logo_url: '', auth_enabled: true };
    }
    if (edgeSession.role === 'tenant') {
      const tenantWs = sanitizeWorkspaceForClient(await getWorkspaceForAccount(db, edgeSession.accountId, '', env));
      return {
        ...tenantWs,
        brand_name: tenantWs.brand_name || edgeSession.holder || 'AskForms',
        license_holder: tenantWs.license_holder || edgeSession.holder || 'Hosted Workspace',
        auth_enabled: true,
        session_role: 'tenant',
        account_id: edgeSession.accountId,
      };
    }
    if (edgeSession.role === 'client') {
      return {
        ...base,
        brand_name: edgeSession.holder || 'AskForms',
        license_holder: edgeSession.holder || '',
        website_url: `https://${edgeSession.domain}`,
        auth_enabled: true,
        session_role: 'client',
        impersonated_by: edgeSession.impersonatedBy || null,
        license: {
          ...base.license,
          isLicensed: true,
          licensedDomain: edgeSession.domain,
          holder: edgeSession.holder,
        },
      };
    }
    if (edgeSession.role === 'partner') {
      return {
        ...base,
        brand_name: edgeSession.holder || 'AskForms',
        license_holder: edgeSession.holder || 'AskForms Partner',
        website_url: edgeSession.domain ? `https://${edgeSession.domain}` : base.website_url,
        auth_enabled: true,
        session_role: 'partner',
        impersonated_by: null,
      };
    }
    return {
      ...base,
      auth_enabled: true,
      session_role: 'admin',
      impersonated_by: null,
    };
  }

  if (pathname === '/api/auth/status' && method === 'GET') {
    return jsonResp(200, {
      authEnabled: true,
      authenticated: isEdgeAuthed,
      setupCompleted,
      hostedMode,
      emergencyResetActive: isEmergencyResetActive(env),
      session: edgeSession,
      workspace: await getScopedWorkspace(),
    });
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const candidate = String(body.password || '');
    const candidateTrim = candidate.trim();
    const reqDomain = normalizeDomain(body.domain || '');
    const reqEmail = String(body.email || '').trim().toLowerCase();

    let nextSession = null;
    if (candidateTrim.startsWith('ASK1.') || candidateTrim.startsWith('ASKP1.')) {
      const verifiedKey = parseKeyPayload(candidateTrim);
      if (!verifiedKey) return jsonResp(401, { error: 'Invalid license key.' });
      if (!reqDomain) return jsonResp(400, { error: 'Enter your website domain.' });
      if (reqDomain !== normalizeDomain(verifiedKey.domain)) {
        return jsonResp(401, { error: 'Domain does not match this license key.' });
      }
      nextSession = {
        role: verifiedKey.keyType === 'partner' ? 'partner' : 'client',
        domain: verifiedKey.domain,
        holder: verifiedKey.holder,
        sv: 1,
      };
    } else if (reqEmail) {
      const acc = await db.prepare('SELECT * FROM accounts WHERE LOWER(email) = ? LIMIT 1').bind(reqEmail).first().catch(() => null);
      if (acc && !acc.password_hash) {
        return jsonResp(401, { error: "No password is set on this account yet. Click 'Email me a sign-in link' below to sign in." });
      }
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
      const storedAdminEmail = (await getSetting(db, 'admin_email', '')).toLowerCase();
      const storedHash = await getSetting(db, 'admin_password_hash', '');
      const envAdminPass = String(env.ADMIN_PASSWORD || '').trim();
      const emailOk = !reqEmail || !storedAdminEmail || reqEmail === storedAdminEmail;

      if (emailOk && storedHash && (await verifySecret(candidate, storedHash))) {
        nextSession = {
          role: 'admin',
          email: storedAdminEmail,
          holder: await getSetting(db, 'brand_name', 'AskForms'),
          domain: reqDomain || '',
          sv: await getAdminSessionVersion(db),
        };
      } else if (emailOk && envAdminPass && timingSafeEqual(candidateTrim, envAdminPass)) {
        nextSession = {
          role: 'admin',
          email: storedAdminEmail || reqEmail,
          holder: await getSetting(db, 'brand_name', 'AskForms'),
          domain: reqDomain || '',
          sv: await getAdminSessionVersion(db),
        };
      }
    }

    if (nextSession) {
      const token = await createAdminSessionToken(nextSession, sessionSecret);
      return jsonResp(
        200,
        { ok: true, session: nextSession },
        { 'Set-Cookie': buildAdminSessionCookie(token, baseUrl) }
      );
    }
    return jsonResp(401, { error: 'Invalid credentials.' });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    return jsonResp(
      200,
      { ok: true },
      { 'Set-Cookie': buildClearAdminCookie(baseUrl) }
    );
  }

  if (pathname === '/api/admin/setup' && method === 'POST') {
    if (setupCompleted) {
      return jsonResp(403, { error: 'Setup is permanently locked.' });
    }
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !email.includes('@')) {
      return jsonResp(400, { error: 'Enter a valid admin email address.' });
    }
    if (password.length < 8) {
      return jsonResp(400, { error: 'Password must be at least 8 characters.' });
    }
    const pwHash = await hashSecret(password);
    const brandName = String(body.brand_name || 'AskForms').trim() || 'AskForms';

    await setSetting(db, 'admin_email', email);
    await setSetting(db, 'admin_password_hash', pwHash);
    await setSetting(db, 'admin_setup_completed', 'true');
    await setSetting(db, 'setup_completed', 'true');
    await setSetting(db, 'admin_session_version', '1');
    await setSetting(db, 'admin_reset_nonce', '');
    await setSetting(db, 'brand_name', brandName);

    const provider = String(body.email_provider || '').trim();
    if (provider && provider !== 'none') await setSetting(db, 'email_provider', provider);
    if (body.mail_from) await setSetting(db, 'mail_from', String(body.mail_from).trim());
    if (body.email_api_key) await setSetting(db, 'resend_api_key', String(body.email_api_key).trim());
    if (body.smtp_relay_url) await setSetting(db, 'smtp_relay_url', String(body.smtp_relay_url).trim());
    if (body.default_webhook_url) await setSetting(db, 'default_webhook_url', String(body.default_webhook_url).trim());

    const sessionPayload = { role: 'admin', sv: 1, email, holder: brandName, domain: '' };
    const token = await createAdminSessionToken(sessionPayload, sessionSecret);
    return jsonResp(
      200,
      { ok: true, redirect: '/admin', session: sessionPayload },
      { 'Set-Cookie': buildAdminSessionCookie(token, baseUrl) }
    );
  }

  if (pathname === '/api/admin/forgot-password' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const reqEmail = String(body.email || '').trim().toLowerCase();
    const genericResp = { ok: true, message: 'If an account matches that email, a 15-minute reset link has been sent.' };
    if (!reqEmail || !reqEmail.includes('@')) {
      return jsonResp(200, genericResp);
    }

    let tokenPayload = null;
    const acc = await db.prepare('SELECT id, email, session_version FROM accounts WHERE LOWER(email) = ? LIMIT 1').bind(reqEmail).first().catch(() => null);
    if (acc) {
      const nonce = randomId('rst', 12);
      await db.prepare('UPDATE accounts SET reset_nonce = ? WHERE id = ?').bind(nonce, acc.id).run();
      tokenPayload = { email: acc.email, nonce, sv: Number(acc.session_version || 1), accountId: acc.id };
    } else if (!hostedMode) {
      const adminEmail = (await getSetting(db, 'admin_email', '')).toLowerCase();
      if (adminEmail && adminEmail === reqEmail) {
        const nonce = randomId('rst', 12);
        await setSetting(db, 'admin_reset_nonce', nonce);
        tokenPayload = { email: adminEmail, nonce, sv: await getAdminSessionVersion(db), accountId: '' };
      }
    }

    if (tokenPayload) {
      const resetToken = await createEmailResetToken(tokenPayload, sessionSecret);
      const resetUrl = `${baseUrl}/admin/reset?token=${encodeURIComponent(resetToken)}`;
      const ws = await getWorkspace(db, '', env);
      const smtpRelayUrl = await getSetting(db, 'smtp_relay_url', env.SMTP_RELAY_URL || '');
      const smtpHost = String(env.SMTP_HOST || '').trim();
      const smtpPort = Number(env.SMTP_PORT || 465);
      const smtpUser = String(env.SMTP_USER || '').trim();
      const smtpPass = String(env.SMTP_PASS || '').trim();
      const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass);
      const apiKey = ws.resend_api_key || env.RESEND_API_KEY || '';
      const provider =
        ws.email_provider && ws.email_provider !== 'local'
          ? ws.email_provider
          : apiKey
            ? 'resend'
            : smtpRelayUrl
              ? 'smtp_relay'
              : hasSmtp
                ? 'smtp'
                : '';
      if (provider) {
        const brandName = ws.brand_name || 'AskForms';
        const useCidLogo = provider === 'smtp' && !ws.logo_url;
        const emailLogo = useCidLogo ? 'cid:askforms-logo@askforms.app' : (ws.logo_url || `${baseUrl}/apple-touch-icon.png?v=3`);
        await dispatchEmailStateless(
          {
            provider,
            apiKey,
            smtpRelayUrl,
            smtpHost,
            smtpPort,
            smtpUser,
            smtpPass,
            from: `${brandName} <${ws.mail_from || env.MAIL_FROM || 'noreply@askforms.app'}>`,
            to: tokenPayload.email,
          },
          {
            subject: `Reset your ${brandName} admin password`,
            html: renderBrandedAuthEmailHtml({
              brandName,
              logoUrl: emailLogo,
              title: 'Password reset request',
              body: `Use this single-use link within 15 minutes to reset your ${brandName} password.`,
              ctaLabel: 'Choose New Password',
              ctaUrl: resetUrl,
            }),
            text: `Reset your ${brandName} password within 15 minutes: ${resetUrl}`,
            ...(useCidLogo
              ? {
                  inlineImages: [
                    {
                      cid: 'askforms-logo@askforms.app',
                      filename: 'askforms-logo.png',
                      contentType: 'image/png',
                      base64: ASKFORMS_LOGO_PNG_BASE64,
                    },
                  ],
                }
              : {}),
          }
        ).catch(() => {});
      }
    }

    return jsonResp(200, genericResp);
  }

  if (pathname === '/api/admin/reset' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 8) {
      return jsonResp(400, { error: 'New password must be at least 8 characters.' });
    }

    const rawToken = String(body.token || '').trim();
    if (rawToken) {
      const unverified = await verifyToken(rawToken, sessionSecret);
      if (!unverified || unverified.purpose !== 'admin_pw_reset') {
        return jsonResp(400, { error: 'Reset link is invalid or expired.' });
      }
      if (unverified.accountId) {
        const acc = await db.prepare('SELECT id, session_version, reset_nonce FROM accounts WHERE id = ? LIMIT 1').bind(unverified.accountId).first();
        const verified = acc ? await verifyEmailResetToken(rawToken, sessionSecret, acc.session_version, acc.reset_nonce) : null;
        if (!verified) return jsonResp(400, { error: 'Reset link has already been used or expired.' });
        const pwHash = await hashSecret(newPassword);
        await db.prepare(`UPDATE accounts SET password_hash = ?, session_version = COALESCE(session_version, 1) + 1, reset_nonce = '' WHERE id = ?`).bind(pwHash, acc.id).run();
      } else {
        const expectedSv = await getAdminSessionVersion(db);
        const expectedNonce = await getSetting(db, 'admin_reset_nonce', '');
        const verified = await verifyEmailResetToken(rawToken, sessionSecret, expectedSv, expectedNonce);
        if (!verified) return jsonResp(400, { error: 'Reset link has already been used or expired.' });
        const pwHash = await hashSecret(newPassword);
        await setSetting(db, 'admin_password_hash', pwHash);
        await setSetting(db, 'admin_setup_completed', 'true');
        await setSetting(db, 'setup_completed', 'true');
        await incrementAdminSessionVersion(db);
        await setSetting(db, 'admin_reset_nonce', '');
      }
      return jsonResp(200, { ok: true }, { 'Set-Cookie': buildClearAdminCookie(baseUrl) });
    }

    if (!isEmergencyResetActive(env)) {
      return jsonResp(404, { error: 'Emergency reset endpoint is not enabled.' });
    }
    if (!verifyEmergencyResetToken(body.resetToken, env)) {
      return jsonResp(401, { error: 'Invalid ADMIN_RESET_TOKEN secret.' });
    }

    const pwHash = await hashSecret(newPassword);
    await setSetting(db, 'admin_password_hash', pwHash);
    await setSetting(db, 'admin_setup_completed', 'true');
    await setSetting(db, 'setup_completed', 'true');
    await incrementAdminSessionVersion(db);
    await setSetting(db, 'admin_reset_nonce', '');

    return jsonResp(
      200,
      {
        ok: true,
        warning: 'Delete ADMIN_RESET_TOKEN from Cloudflare Dashboard > Settings > Variables and Secrets immediately.',
      },
      { 'Set-Cookie': buildClearAdminCookie(baseUrl) }
    );
  }

  // Phase 4 Public Checkout, Stripe Webhook, GitHub Delivery & Hosted Signup
  if (pathname === '/api/checkout' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    // If an already-paid subscriber clicks Upgrade in-app, route them directly to Stripe's
    // prorated subscription_update flow instead of creating a duplicate second subscription.
    if (body.plan !== 'self_hosted' && edgeSession?.role === 'tenant' && edgeSession.accountId) {
      const existingSub = await db
        .prepare('SELECT plan, status, stripe_customer_id, stripe_subscription_id FROM subscriptions WHERE account_id = ? LIMIT 1')
        .bind(edgeSession.accountId)
        .first()
        .catch(() => null);
      const stripeKey = env.STRIPE_API_KEY || env.STRIPE_SECRET_KEY || '';
      if (
        stripeKey &&
        existingSub?.stripe_customer_id &&
        existingSub?.stripe_subscription_id &&
        existingSub.plan !== 'free' &&
        existingSub.status === 'active'
      ) {
        const portalParams = new URLSearchParams();
        portalParams.set('customer', String(existingSub.stripe_customer_id));
        portalParams.set('return_url', `${baseUrl}/`);
        portalParams.set('configuration', String(env.STRIPE_PORTAL_CONFIGURATION_ID || 'bpc_1UlwiXIDAHKytyqVPw10pkx9').trim());
        portalParams.set('flow_data[type]', 'subscription_update');
        portalParams.set('flow_data[subscription_update][subscription]', String(existingSub.stripe_subscription_id));
        const pRes = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: portalParams.toString(),
        });
        const pSession = await pRes.json().catch(() => ({}));
        if (pRes.ok && pSession?.url) {
          return jsonResp(200, { ok: true, embedded: false, checkoutUrl: pSession.url, portalUpgrade: true });
        }
      }
    }
    const result = await createStripeCheckoutSession({
      plan: body.plan,
      interval: body.interval,
      domain: body.domain,
      holder: body.holder,
      email: body.email,
      removeBranding: Boolean(body.removeBranding),
      embedded: Boolean(body.embedded),
      baseUrl,
      env,
    });
    return jsonResp(result.status || (result.ok ? 200 : 400), result);
  }

  if (pathname === '/api/webhooks/stripe' && method === 'POST') {
    const rawBody = await request.text();
    const sig = request.headers.get('Stripe-Signature') || '';
    const valid = await verifyStripeWebhookSignature(rawBody, sig, env.STRIPE_WEBHOOK_SECRET || '');
    if (!valid) {
      return jsonResp(400, { error: 'Invalid Stripe webhook signature.' });
    }

    let event;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return jsonResp(400, { error: 'Invalid webhook JSON.' });
    }

    if (event.type === 'checkout.session.completed') {
      const sess = event.data?.object || {};
      const meta = sess.metadata || {};
      if (meta.plan === 'hosted' || meta.plan === 'starter' || meta.plan === 'unlimited') {
        const email = String(meta.email || sess.customer_details?.email || '').trim().toLowerCase();
        if (email && email.includes('@')) {
          let acc = await db.prepare('SELECT * FROM accounts WHERE LOWER(email) = ? LIMIT 1').bind(email).first().catch(() => null);
          if (!acc) {
            const accId = randomId('acc', 6);
            const pwHash = await hashSecret(randomId('pw', 16));
            await db
              .prepare(`INSERT INTO accounts (id, email, password_hash, org_name, session_version, reset_nonce) VALUES (?, ?, ?, ?, 1, '')`)
              .bind(accId, email, pwHash, String(meta.holder || email).trim())
              .run();
            acc = await db.prepare('SELECT * FROM accounts WHERE id = ?').bind(accId).first();
          }
          const planCfg = getHostedPlanConfig(meta.tier || meta.plan);
          const subId = randomId('sub', 6);
          const month = currentUsageMonth();
          const rbFlag = meta.remove_branding !== undefined
            ? (meta.remove_branding === 'true' ? 1 : 0)
            : (planCfg.removeBranding ? 1 : 0);
          await db
            .prepare(`
              INSERT INTO subscriptions (
                id, account_id, stripe_customer_id, stripe_subscription_id, plan, status,
                remove_branding, monthly_limit, submissions_count, usage_month, updated_at
              ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, 0, ?, datetime('now'))
              ON CONFLICT(account_id) DO UPDATE SET
                stripe_customer_id = CASE WHEN excluded.stripe_customer_id != '' THEN excluded.stripe_customer_id ELSE subscriptions.stripe_customer_id END,
                stripe_subscription_id = CASE WHEN excluded.stripe_subscription_id != '' THEN excluded.stripe_subscription_id ELSE subscriptions.stripe_subscription_id END,
                plan = excluded.plan,
                status = 'active',
                remove_branding = excluded.remove_branding,
                monthly_limit = excluded.monthly_limit,
                updated_at = datetime('now')
            `)
            .bind(
              subId,
              acc.id,
              String(sess.customer || ''),
              String(sess.subscription || ''),
              planCfg.id,
              rbFlag,
              planCfg.monthlyLimit,
              month
            )
            .run();
        }
      } else if (sess.id) {
        await setSetting(
          db,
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
      let rbVal = null;
      let nextPlan = null;
      let nextLimit = null;
      if (event.type === 'customer.subscription.deleted') {
        rbVal = 0;
        nextPlan = 'free';
        nextLimit = 250;
      } else {
        const activePriceId = Array.isArray(subObj.items?.data) ? subObj.items.data[0]?.price?.id : '';
        const resolvedTier = resolveTierFromStripePriceId(activePriceId, env);
        if (resolvedTier) {
          const cfg = getPlanConfig(resolvedTier);
          nextPlan = cfg.id;
          nextLimit = cfg.monthlyLimit;
        }
        if (subObj.metadata && subObj.metadata.remove_branding !== undefined) {
          rbVal = subObj.metadata.remove_branding === 'true' ? 1 : 0;
        } else if (env.STRIPE_PRICE_REMOVE_BRANDING && Array.isArray(subObj.items?.data)) {
          rbVal = subObj.items.data.some((it) => it?.price?.id === env.STRIPE_PRICE_REMOVE_BRANDING) ? 1 : 0;
        }
      }
      const custId = String(subObj.customer || '__none__');
      const subStripeId = String(subObj.id || '__none__');
      await db
        .prepare(`
          UPDATE subscriptions SET
            plan = COALESCE(?, plan),
            monthly_limit = COALESCE(?, monthly_limit),
            status = COALESCE(?, status),
            remove_branding = COALESCE(?, remove_branding),
            updated_at = datetime('now')
          WHERE (stripe_customer_id != '' AND stripe_customer_id = ?)
             OR (stripe_subscription_id != '' AND stripe_subscription_id = ?)
        `)
        .bind(nextPlan, nextLimit, nextStatus, rbVal, custId, subStripeId)
        .run();
    }

    return jsonResp(200, { received: true });
  }

  if (pathname === '/api/delivery/session' && method === 'GET') {
    const qDelivery = (url.searchParams.get('delivery') || '').trim();
    if (qDelivery) {
      const payload = await verifyDeliveryToken(qDelivery, sessionSecret);
      if (!payload) return jsonResp(400, { error: 'Invalid or expired delivery token.' });
      return jsonResp(200, {
        ok: true,
        domain: payload.domain,
        holder: payload.holder,
        email: payload.email,
        deliveryToken: qDelivery,
      });
    }

    const sessionId = (url.searchParams.get('session_id') || '').trim();
    if (!sessionId) return jsonResp(400, { error: 'Missing session_id or delivery token.' });

    const storedRaw = await getSetting(db, `delivery_session_${sessionId}`, '');
    let record = null;
    if (storedRaw) {
      try {
        record = JSON.parse(storedRaw);
      } catch {}
    }

    if (!record && env.STRIPE_API_KEY) {
      const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Bearer ${env.STRIPE_API_KEY}` },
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

    if (!record) return jsonResp(404, { error: 'Delivery session not found or not paid yet.' });
    const deliveryToken = await createDeliveryToken(record, sessionSecret);
    return jsonResp(200, { ok: true, ...record, deliveryToken });
  }

  if (pathname === '/api/github/start' && method === 'GET') {
    const qDelivery = (url.searchParams.get('delivery') || '').trim();
    const payload = await verifyDeliveryToken(qDelivery, sessionSecret);
    if (!payload) return jsonResp(400, { error: 'Invalid or expired delivery token.' });
    if (!env.GITHUB_CLIENT_ID) {
      return jsonResp(503, { error: 'GITHUB_CLIENT_ID is not configured on this server.' });
    }
    const redirectUri = `${baseUrl}/api/github/callback`;
    const ghAuthUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(env.GITHUB_CLIENT_ID)}&scope=repo&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(qDelivery)}`;
    return Response.redirect(ghAuthUrl, 302);
  }

  if (pathname === '/api/github/callback' && method === 'GET') {
    const code = (url.searchParams.get('code') || '').trim();
    const stateTok = (url.searchParams.get('state') || '').trim();
    const payload = await verifyDeliveryToken(stateTok, sessionSecret);
    if (!code || !payload) {
      return jsonResp(400, { error: 'Invalid GitHub OAuth callback or delivery state.' });
    }
    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
      return jsonResp(503, { error: 'GitHub OAuth app credentials are not configured.' });
    }
    const tokRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
      }),
    });
    const tokData = await tokRes.json().catch(() => ({}));
    if (!tokRes.ok || !tokData.access_token) {
      return jsonResp(400, { error: tokData.error_description || 'GitHub OAuth exchange failed.' });
    }
    const slugRepo = payload.domain
      ? `askforms-${String(payload.domain).split('.')[0].replace(/[^a-z0-9-]+/g, '-')}`
      : 'askforms-self-hosted';
    const copied = await provisionPrivateRepoCopy({
      buyerToken: tokData.access_token,
      repoName: slugRepo,
      description: `Self-hosted AskForms instance for ${payload.domain || payload.holder}`,
      templateOwner: env.GITHUB_TEMPLATE_OWNER,
      templateRepo: env.GITHUB_TEMPLATE_REPO,
      templateToken: env.GITHUB_TEMPLATE_TOKEN,
    });
    const dest = `${baseUrl}/self-hosted-guide?repo=${encodeURIComponent(copied.htmlUrl)}&deploy=${encodeURIComponent(copied.deployUrl)}`;
    return Response.redirect(dest, 302);
  }

  if (pathname === '/api/hosted/signup' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const orgName = String(body.orgName || body.holder || 'Hosted Workspace').trim() || 'Hosted Workspace';
    if (!email || !email.includes('@')) {
      return jsonResp(400, { error: 'Enter a valid email address.' });
    }
    if (password.length < 8) {
      return jsonResp(400, { error: 'Password must be at least 8 characters.' });
    }
    const existing = await db.prepare('SELECT id FROM accounts WHERE LOWER(email) = ? LIMIT 1').bind(email).first().catch(() => null);
    if (existing) {
      return jsonResp(409, { error: 'An account with this email already exists.' });
    }

    const accId = randomId('acc', 6);
    const pwHash = await hashSecret(password);
    await db
      .prepare(`INSERT INTO accounts (id, email, password_hash, org_name, session_version, reset_nonce) VALUES (?, ?, ?, ?, 1, '')`)
      .bind(accId, email, pwHash, orgName)
      .run();

    const subId = randomId('sub', 6);
    const isFreeSignup = String(body.plan || '').trim().toLowerCase() === 'free';
    const planCfg = getHostedPlanConfig(isFreeSignup ? 'free' : body.plan || 'starter');
    const monthlyLimit = isFreeSignup
      ? planCfg.monthlyLimit
      : Math.max(1, Number(body.monthlyLimit || env.HOSTED_MONTHLY_LIMIT || planCfg.monthlyLimit));
    const removeBranding = isFreeSignup ? false : Boolean(body.removeBranding ?? body.remove_branding);
    const month = currentUsageMonth();
    await db
      .prepare(`
        INSERT INTO subscriptions (
          id, account_id, stripe_customer_id, stripe_subscription_id, plan, status,
          remove_branding, monthly_limit, submissions_count, usage_month, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, 0, ?, datetime('now'))
      `)
      .bind(
        subId,
        accId,
        String(body.stripeCustomerId || ''),
        String(body.stripeSubscriptionId || ''),
        planCfg.id,
        removeBranding ? 1 : 0,
        monthlyLimit,
        month
      )
      .run();

    const account = await db.prepare('SELECT id, email, org_name, created_at FROM accounts WHERE id = ?').bind(accId).first();
    const subscription = await db.prepare('SELECT * FROM subscriptions WHERE id = ?').bind(subId).first();
    const nextSession = { role: 'tenant', accountId: accId, email, holder: orgName, domain: '', sv: 1 };
    const token = await createAdminSessionToken(nextSession, sessionSecret);

    return jsonResp(
      201,
      { ok: true, account, subscription, session: nextSession },
      { 'Set-Cookie': buildAdminSessionCookie(token, baseUrl) }
    );
  }

  if (pathname === '/api/hosted/magic-link' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const domain = extractEmailDomain(email);
    if (!domain) {
      return jsonResp(400, { error: 'Enter a valid email address.' });
    }
    if (isDisposableEmailDomain(domain)) {
      return jsonResp(400, { error: 'Please use a real work or personal email address.' });
    }

    const orgFallback = domain.split('.')[0] || 'Workspace';
    const orgName = String(body.orgName || body.holder || orgFallback).trim() || 'Workspace';
    const nonce = randomId('ml', 12);

    let acc = await db.prepare('SELECT * FROM accounts WHERE LOWER(email) = ? LIMIT 1').bind(email).first().catch(() => null);
    if (acc) {
      await db.prepare('UPDATE accounts SET reset_nonce = ? WHERE id = ?').bind(nonce, acc.id).run();
    } else if (body.loginOnly) {
      return jsonResp(404, { error: 'No account found for that email. Create a free workspace from our pricing page first.' });
    } else {
      // Enforce 1 Free account per email domain
      const domainFreeExists = await db
        .prepare(`
          SELECT a.id FROM accounts a
          JOIN subscriptions s ON s.account_id = a.id
          WHERE LOWER(a.email) LIKE ? AND LOWER(s.plan) = 'free'
          LIMIT 1
        `)
        .bind(`%@${domain}`)
        .first()
        .catch(() => null);
      if (domainFreeExists) {
        return jsonResp(409, {
          error: `A free workspace already exists for @${domain}. Each domain is limited to 1 free account. Sign in with your existing email or choose Starter.`,
        });
      }

      const accId = randomId('acc', 6);
      await db
        .prepare(`INSERT INTO accounts (id, email, password_hash, org_name, session_version, reset_nonce) VALUES (?, ?, '', ?, 1, ?)`)
        .bind(accId, email, orgName, nonce)
        .run();

      const planCfg = getHostedPlanConfig('free');
      const subId = randomId('sub', 6);
      const month = currentUsageMonth();
      await db
        .prepare(`
          INSERT INTO subscriptions (
            id, account_id, stripe_customer_id, stripe_subscription_id, plan, status,
            remove_branding, monthly_limit, submissions_count, usage_month, updated_at
          ) VALUES (?, ?, '', '', 'free', 'active', 0, ?, 0, ?, datetime('now'))
        `)
        .bind(subId, accId, planCfg.monthlyLimit, month)
        .run();

      acc = await db.prepare('SELECT * FROM accounts WHERE id = ?').bind(accId).first();
    }

    const magicToken = await createMagicLinkToken(
      { email: acc.email, accountId: acc.id, nonce, sv: Number(acc.session_version || 1) },
      sessionSecret
    );
    const magicUrl = `${workspaceBaseUrl}/auth/magic?token=${encodeURIComponent(magicToken)}`;

    const ws = await getWorkspace(db, '', env);
    const smtpRelayUrl = await getSetting(db, 'smtp_relay_url', env.SMTP_RELAY_URL || '');
    const smtpHost = String(env.SMTP_HOST || '').trim();
    const smtpPort = Number(env.SMTP_PORT || 465);
    const smtpUser = String(env.SMTP_USER || '').trim();
    const smtpPass = String(env.SMTP_PASS || '').trim();
    const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass);
    const apiKey = ws.resend_api_key || env.RESEND_API_KEY || '';
    const provider =
      ws.email_provider && ws.email_provider !== 'local'
        ? ws.email_provider
        : apiKey
          ? 'resend'
          : smtpRelayUrl
            ? 'smtp_relay'
            : hasSmtp
              ? 'smtp'
              : '';

    let emailed = false;
    let sendErr = '';
    if (provider) {
      const brandName = ws.brand_name || 'AskForms';
      const useCidLogo = provider === 'smtp' && !ws.logo_url;
      const emailLogo = useCidLogo ? 'cid:askforms-logo@askforms.app' : (ws.logo_url || `${baseUrl}/apple-touch-icon.png?v=3`);
      const sendRes = await dispatchEmailStateless(
        {
          provider,
          apiKey,
          smtpRelayUrl,
          smtpHost,
          smtpPort,
          smtpUser,
          smtpPass,
          from: `${brandName} <${ws.mail_from || env.MAIL_FROM || 'noreply@askforms.app'}>`,
          to: acc.email,
        },
        {
          subject: `Sign in to ${brandName}`,
          html: renderBrandedAuthEmailHtml({
            brandName,
            logoUrl: emailLogo,
            title: `Your ${brandName} sign-in link`,
            body: 'Click the button below within 15 minutes to open your workspace. You can set a password anytime inside Brand & Hosting.',
            ctaLabel: 'Open Workspace',
            ctaUrl: magicUrl,
          }),
          text: `Sign in to ${brandName} within 15 minutes: ${magicUrl}`,
          ...(useCidLogo
            ? {
                inlineImages: [
                  {
                    cid: 'askforms-logo@askforms.app',
                    filename: 'askforms-logo.png',
                    contentType: 'image/png',
                    base64: ASKFORMS_LOGO_PNG_BASE64,
                  },
                ],
              }
            : {}),
        }
      ).catch((err) => ({ ok: false, error: err?.message || 'Email send failed' }));
      emailed = Boolean(sendRes?.ok);
      if (!emailed) sendErr = String(sendRes?.error || '');
    }

    if (!emailed && !baseUrl.includes('127.0.0.1') && !baseUrl.includes('localhost')) {
      return jsonResp(503, {
        error: provider
          ? `Unable to deliver sign-in email (${sendErr || 'mail server rejected request'}). Please try again shortly.`
          : 'Email delivery is not configured yet. Please contact support or try again shortly.',
      });
    }

    return jsonResp(200, {
      ok: true,
      emailed,
      message: `We sent a 15-minute sign-in link to ${acc.email}. Check your inbox to open your workspace.`,
      ...(!emailed && (baseUrl.includes('127.0.0.1') || baseUrl.includes('localhost')) ? { debugMagicUrl: magicUrl } : {}),
    });
  }

  if (pathname === '/auth/magic' && method === 'GET') {
    const rawToken = String(url.searchParams.get('token') || '').trim();
    let validAccount = null;
    if (rawToken) {
      const unverified = await verifyToken(rawToken, sessionSecret);
      if (unverified?.purpose === 'magic_login' && unverified.accountId) {
        const acc = await db.prepare('SELECT * FROM accounts WHERE id = ? LIMIT 1').bind(unverified.accountId).first().catch(() => null);
        if (acc && acc.reset_nonce) {
          const verified = await verifyMagicLinkToken(rawToken, sessionSecret, acc.reset_nonce);
          if (verified && Number(verified.sv || 1) === Number(acc.session_version || 1)) {
            validAccount = acc;
          }
        }
      }
    }

    if (!validAccount) {
      return htmlResp(
        400,
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign-in link expired | AskForms</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#eef4f6;color:#14383e;font-family:Inter,system-ui,sans-serif;padding:24px}.box{max-width:420px;background:#fff;border:1px solid #d5e2e8;border-radius:16px;padding:28px;text-align:center}a{display:inline-block;margin-top:16px;padding:10px 18px;border-radius:10px;background:#14383e;color:#fff;text-decoration:none;font-weight:600;font-size:14px}</style></head><body><div class="box"><h1 style="margin:0 0 8px;font-size:20px;">Sign-in link expired</h1><p style="margin:0;color:#4a616b;font-size:14px;line-height:1.5;">This magic link has already been used or expired after 15 minutes. Request a fresh link to open your workspace.</p><a href="/#pricing">Request a new link</a></div></body></html>`
      );
    }

    await db.prepare(`UPDATE accounts SET reset_nonce = '' WHERE id = ?`).bind(validAccount.id).run();
    const nextSession = {
      role: 'tenant',
      accountId: validAccount.id,
      email: validAccount.email,
      holder: validAccount.org_name || validAccount.email,
      domain: '',
      sv: Number(validAccount.session_version || 1),
    };
    const sessionToken = await createAdminSessionToken(nextSession, sessionSecret);
    const alreadyOnboarded = (await getSetting(db, `onboarded:${validAccount.id}`, '')) === '1';
    const needsOnboarding = !validAccount.password_hash && !alreadyOnboarded;
    return new Response(null, {
      status: 302,
      headers: {
        Location: needsOnboarding ? `${workspaceBaseUrl}/onboarding` : `${workspaceBaseUrl}/`,
        'Set-Cookie': buildAdminSessionCookie(sessionToken, workspaceBaseUrl),
      },
    });
  }

  if (pathname === '/api/account/onboarding' && method === 'POST') {
    if (!isEdgeAuthed || edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(401, { error: 'Sign in required.' });
    }
    const body = await request.json().catch(() => ({}));
    const acc = await db.prepare('SELECT * FROM accounts WHERE id = ? LIMIT 1').bind(edgeSession.accountId).first().catch(() => null);
    if (!acc) return jsonResp(404, { error: 'Account not found.' });

    if (body.skip) {
      await setSetting(db, `onboarded:${acc.id}`, '1');
      return jsonResp(200, { ok: true, redirectTo: '/app' });
    }

    const orgName = String(body.orgName || acc.org_name || '').trim() || acc.org_name || 'Workspace';
    const password = String(body.password || '');
    if (password.length < 8) {
      return jsonResp(400, { error: 'Password must be at least 8 characters.' });
    }

    const pwHash = await hashSecret(password);
    await db
      .prepare('UPDATE accounts SET org_name = ?, password_hash = ? WHERE id = ?')
      .bind(orgName, pwHash, acc.id)
      .run();
    await setSetting(db, `onboarded:${acc.id}`, '1');

    const refreshedSession = {
      role: 'tenant',
      accountId: acc.id,
      email: acc.email,
      holder: orgName,
      domain: '',
      sv: Number(acc.session_version || 1),
    };
    const refreshedToken = await createAdminSessionToken(refreshedSession, sessionSecret);
    return jsonResp(
      200,
      { ok: true, redirectTo: '/app' },
      { 'Set-Cookie': buildAdminSessionCookie(refreshedToken, baseUrl) }
    );
  }

  if (pathname === '/api/license/checkout' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const cleanDomain = normalizeDomain(body.domain);
    const holder = String(body.holder || cleanDomain).trim();
    if (!cleanDomain || !cleanDomain.includes('.')) {
      return jsonResp(400, { error: 'Enter a valid domain (e.g. harbourplumbing.com.au)' });
    }
    const stripeKey = env.STRIPE_API_KEY || '';
    if (!stripeKey) return jsonResp(400, { error: 'STRIPE_API_KEY is not configured.' });
    const priceAud = Number(env.LICENSE_PRICE_AUD || 149);
    const partnerSetupAud = Number(env.PARTNER_SETUP_PRICE_AUD || 99);
    const partnerLicenseAud = Number(env.PARTNER_LICENSE_PRICE_AUD || 799);
    const partnerName = env.PARTNER_NAME || 'TeaGee Labs';
    const includePartnerSetup = Boolean(body.includePartnerSetup);
    const isSetupOnly = body.plan === 'partner-setup-only';
    const isPartnerLicense = body.plan === 'partner-license';

    const params = new URLSearchParams({
      mode: 'payment',
      'managed_payments[enabled]': 'false',
      success_url: `${baseUrl}/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/?domain=${encodeURIComponent(cleanDomain)}`,
      'metadata[domain]': cleanDomain,
      'metadata[holder]': holder,
      'metadata[partner_name]': partnerName,
      'metadata[include_partner_setup]': includePartnerSetup || isSetupOnly ? 'true' : 'false',
      'metadata[plan]': isPartnerLicense ? 'partner-license' : isSetupOnly ? 'partner-setup-only' : includePartnerSetup ? 'license-and-setup' : 'license',
    });

    if (isPartnerLicense) {
      params.set('line_items[0][price_data][currency]', 'aud');
      params.set('line_items[0][price_data][unit_amount]', String(Math.round(partnerLicenseAud * 100)));
      params.set('line_items[0][price_data][product_data][name]', `AskForms Partner Reseller License (${cleanDomain})`);
      params.set('line_items[0][price_data][product_data][description]', `Unlimited client domain keys for ${holder}`);
      params.set('line_items[0][quantity]', '1');
    } else if (isSetupOnly) {
      params.set('line_items[0][price_data][currency]', 'aud');
      params.set('line_items[0][price_data][unit_amount]', String(Math.round(partnerSetupAud * 100)));
      params.set('line_items[0][price_data][product_data][name]', `${partnerName} Partner Setup & Hosting (${cleanDomain})`);
      params.set('line_items[0][price_data][product_data][description]', `Done-for-you Cloudflare setup by ${partnerName}`);
      params.set('line_items[0][quantity]', '1');
    } else {
      params.set('line_items[0][price_data][currency]', 'aud');
      params.set('line_items[0][price_data][unit_amount]', String(Math.round(priceAud * 100)));
      params.set('line_items[0][price_data][product_data][name]', `AskForms Lifetime Website License (${cleanDomain})`);
      params.set('line_items[0][price_data][product_data][description]', `Single-website license locked to ${cleanDomain}`);
      params.set('line_items[0][quantity]', '1');
      if (includePartnerSetup) {
        params.set('line_items[1][price_data][currency]', 'aud');
        params.set('line_items[1][price_data][unit_amount]', String(Math.round(partnerSetupAud * 100)));
        params.set('line_items[1][price_data][product_data][name]', `${partnerName} Setup & Hosting (${cleanDomain})`);
        params.set('line_items[1][price_data][product_data][description]', `Done-for-you Cloudflare deployment by ${partnerName}`);
        params.set('line_items[1][quantity]', '1');
      }
    }

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const session = await stripeRes.json();
    if (!stripeRes.ok || !session.url) {
      return jsonResp(400, { error: session?.error?.message || 'Unable to create Stripe Checkout session.' });
    }
    return jsonResp(200, { checkoutUrl: session.url, sessionId: session.id, domain: cleanDomain });
  }

  if (pathname === '/api/license/verify-session' && method === 'GET') {
    const sessionId = (url.searchParams.get('session_id') || '').trim();
    const stripeKey = env.STRIPE_API_KEY || '';
    if (!sessionId || !stripeKey) return jsonResp(400, { error: 'Missing session_id or Stripe configuration.' });
    const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${stripeKey}` },
    });
    const session = await stripeRes.json();
    if (!stripeRes.ok) return jsonResp(400, { error: session?.error?.message || 'Unable to verify Stripe session.' });
    if (session.payment_status !== 'paid') return jsonResp(402, { paid: false, status: session.payment_status });

    const cleanDomain = normalizeDomain(session.metadata?.domain || '');
    const holder = String(session.metadata?.holder || cleanDomain).trim();
    const partnerName = String(session.metadata?.partner_name || env.PARTNER_NAME || 'TeaGee Labs').trim();
    const includePartnerSetup = session.metadata?.include_partner_setup === 'true';
    const customerEmail = session.customer_details?.email || '';
    const isPartnerReseller = session.metadata?.plan === 'partner-license';
    const payload = {
      id: `${isPartnerReseller ? 'prt' : 'lic'}_${crypto.randomUUID().slice(0, 10)}`,
      domain: cleanDomain,
      holder,
      plan: isPartnerReseller ? 'partner-reseller' : 'lifetime-single-site',
      role: isPartnerReseller ? 'partner' : 'client',
      issued_at: new Date().toISOString().slice(0, 10),
    };
    const key = `${isPartnerReseller ? 'ASKP1' : 'ASK1'}.${toB64Url(JSON.stringify(payload))}.${toB64Url(crypto.randomUUID())}`;

    const resendRow = await db.prepare("SELECT value FROM app_settings WHERE key = 'resend_api_key'").first();
    const resendKey = env.RESEND_API_KEY || resendRow?.value || '';
    let emailSent = false;
    if (resendKey && customerEmail) {
      try {
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: env.MAIL_FROM || 'AskForms <onboarding@resend.dev>',
            to: [customerEmail],
            subject: `Your AskForms License Key & Setup Instructions (${cleanDomain})`,
            html: `<div style="font-family:Inter,sans-serif;max-width:580px;margin:0 auto;padding:24px;color:#12262a;"><h2 style="color:#14383e;">Welcome to AskForms!</h2><p>Your lifetime website license for <strong>${cleanDomain}</strong> is active.</p><pre style="background:#0c262b;color:#4fd1c5;padding:14px;border-radius:10px;word-break:break-all;white-space:pre-wrap;">${key}</pre>${includePartnerSetup ? `<p><strong>${partnerName} Setup Included:</strong> ${partnerName} has been notified.</p>` : '<p><strong>Quick Self-Deploy:</strong> Deploy via Cloudflare and sign in at <code>/admin</code>.</p>'}</div>`,
          }),
        });
        emailSent = mailRes.ok;
      } catch {}
    }

    return jsonResp(200, {
      paid: true,
      domain: payload.domain,
      holder: payload.holder,
      partnerName,
      includePartnerSetup,
      customerEmail,
      emailSent,
    });
  }

  // MCP JSON-RPC Endpoint (stateless — supports per-tenant af_mcp_ tokens, tools, prompts, and resources)
  if (pathname === '/api/mcp' && method === 'POST') {
    const authHeader = request.headers.get('Authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const envAdminPass = String(env.ADMIN_PASSWORD || '').trim();
    let mcpAccountId = edgeSession?.role === 'tenant' ? String(edgeSession.accountId || '') : null;
    let isBearerValid = Boolean(
      bearer &&
        ((envAdminPass && timingSafeEqual(bearer, envAdminPass)) || (bearer.startsWith('ASK1.') && parseKeyPayload(bearer)))
    );

    if (!isBearerValid && bearer.startsWith('af_mcp_')) {
      const rawTok = bearer.slice('af_mcp_'.length);
      const verified = await verifyToken(rawTok, sessionSecret);
      if (verified?.purpose === 'mcp_api_key' && verified.accountId && verified.nonce) {
        const expectedNonce = await getSetting(db, `mcp_nonce:${verified.accountId}`, '');
        if (expectedNonce && timingSafeEqual(String(verified.nonce), String(expectedNonce))) {
          isBearerValid = true;
          mcpAccountId = String(verified.accountId);
        }
      }
    }

    if (!isEdgeAuthed && !isBearerValid) {
      return jsonResp(401, { jsonrpc: '2.0', error: { code: -32001, message: 'Unauthorized MCP request. Generate an MCP token in Brand & Hosting.' } });
    }

    const rpc = await request.json().catch(() => ({}));
    const id = rpc.id ?? 1;

    if (rpc.method === 'initialize') {
      return jsonResp(200, {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: { name: 'AskForms MCP Server', version: '2.1.0' },
          capabilities: { tools: {}, prompts: {}, resources: {} },
        },
      });
    }
    if (rpc.method === 'notifications/initialized') {
      return new Response(null, { status: 204 });
    }
    if (rpc.method === 'tools/list') {
      return jsonResp(200, { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS_MANIFEST } });
    }
    if (rpc.method === 'prompts/list') {
      return jsonResp(200, { jsonrpc: '2.0', id, result: { prompts: MCP_PROMPTS_MANIFEST } });
    }
    if (rpc.method === 'prompts/get') {
      const pName = rpc.params?.name;
      if (pName === 'design_askforms_form') {
        const biz = String(rpc.params?.arguments?.business_description || '').trim();
        return jsonResp(200, {
          jsonrpc: '2.0',
          id,
          result: {
            description: 'Consultative AskForms Form Architect workflow',
            messages: [
              {
                role: 'user',
                content: {
                  type: 'text',
                  text:
                    `You are an expert AskForms Form Architect. First read this reference:\n\n${ASKFORMS_FORM_ARCHITECT_GUIDE}\n\n` +
                    `Now help the user design a high-converting AskForms form for their business${biz ? `: "${biz}"` : ''}.\n` +
                    `IMPORTANT: Before calling create_form, ask 4-6 concise, well-structured follow-up questions to confirm exact flat-fee services/options, quote/callback branching rules, required customer/asset fields, layout (classic vs card), and email notification address. Once the user answers, present a crisp blueprint and call create_form with full fields and conditional logic.`,
                },
              },
            ],
          },
        });
      }
      return jsonResp(200, { jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown prompt name' } });
    }
    if (rpc.method === 'resources/list') {
      return jsonResp(200, { jsonrpc: '2.0', id, result: { resources: MCP_RESOURCES_MANIFEST } });
    }
    if (rpc.method === 'resources/read') {
      const uri = rpc.params?.uri;
      if (uri === 'askforms://guide/form-architect') {
        return jsonResp(200, {
          jsonrpc: '2.0',
          id,
          result: {
            contents: [{ uri, mimeType: 'text/markdown', text: ASKFORMS_FORM_ARCHITECT_GUIDE }],
          },
        });
      }
      return jsonResp(200, { jsonrpc: '2.0', id, error: { code: -32602, message: 'Resource not found' } });
    }

    const publicFormOrigin = isMarketingHost || isWorkspaceHost || isDemoHost ? 'https://askforms.app' : baseUrl;

    if (rpc.method === 'tools/call') {
      const toolName = rpc.params?.name;
      const args = rpc.params?.arguments || {};

      if (toolName === 'get_form_schema_guide') {
        return jsonResp(200, {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: ASKFORMS_FORM_ARCHITECT_GUIDE }] },
        });
      }

      if (toolName === 'list_forms') {
        const forms = await listFormsWithCounts(db, mcpAccountId);
        const summary = forms.map((f) => ({
          id: f.id,
          slug: f.slug,
          name: f.name,
          client_name: f.client_name,
          layout: f.config?.layout || 'classic',
          is_active: Boolean(f.is_active),
          field_count: Array.isArray(f.config?.fields) ? f.config.fields.length : 0,
          condition_count: Array.isArray(f.config?.conditions) ? f.config.conditions.length : 0,
          forwarded_count: Number(f.forwarded_count || 0),
          url: `${publicFormOrigin}/f/${f.slug}`,
          editUrl: `${workspaceBaseUrl}/?form=${encodeURIComponent(f.id)}`,
        }));
        return jsonResp(200, { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }] } });
      }

      if (toolName === 'get_form') {
        const targetId = String(args.id || '').trim();
        const form = targetId ? await getFormByIdOrSlug(db, targetId, mcpAccountId || '') : null;
        if (!form || (mcpAccountId !== null && String(form.account_id || '') !== mcpAccountId)) {
          return jsonResp(200, { jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: 'Form not found.' }] } });
        }
        const hydrated = await hydrateForm(db, form, false);
        return jsonResp(200, { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(hydrated, null, 2) }] } });
      }

      if (toolName === 'get_analytics') {
        return jsonResp(200, { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(await getStats(db, mcpAccountId), null, 2) }] } });
      }

      if (toolName === 'create_form') {
        if (mcpAccountId) {
          const policy = await evaluateAccountPolicy(db, mcpAccountId, env);
          if (policy.maxForms !== null) {
            const cntRow = await db
              .prepare('SELECT COUNT(*) AS cnt FROM forms WHERE account_id = ? AND COALESCE(is_archived, 0) = 0')
              .bind(mcpAccountId)
              .first();
            if (Number(cntRow?.cnt || 0) >= policy.maxForms) {
              return jsonResp(200, {
                jsonrpc: '2.0',
                id,
                result: {
                  isError: true,
                  content: [{ type: 'text', text: `Free plan limit reached (${policy.maxForms} active forms). Upgrade to Starter in workspace.askforms.app for unlimited forms.` }],
                },
              });
            }
          }
        }

        const draft = parseNaturalLanguageForm(args.prompt || args.name || 'Custom Form');
        const formName = String(args.name || draft.name).trim();
        const clientName = String(args.client_name || draft.client_name || 'Website').trim();
        let formId = slugifySlug(args.slug || formName, draft.id);
        const clash = await db.prepare('SELECT id FROM forms WHERE id = ? OR slug = ?').bind(formId, formId).first();
        if (clash) formId = `${formId}-${crypto.randomUUID().slice(0, 4)}`;

        const config = await mergeFormConfigUpdate(
          normalizeFormConfig({ id: formId, slug: formId, name: formName }),
          {
            slug: formId,
            layout: args.layout || (draft.multi_step ? 'classic' : 'classic'),
            description: args.description || '',
            submitLabel: args.submitLabel || draft.submit_label,
            fields: Array.isArray(args.fields) && args.fields.length > 0 ? args.fields : draft.fields,
            conditions: Array.isArray(args.conditions) ? args.conditions : [],
            thankYou: args.thankYou || undefined,
            destinations: args.email_recipients
              ? { email: { enabled: true, to: String(args.email_recipients).trim(), attachPdf: true, attachUploads: true } }
              : undefined,
          },
          formName
        );

        await db
          .prepare(`
            INSERT INTO forms (
              id, slug, account_id, name, client_name, theme_preset, email_recipients, allowed_origins,
              fields_json, config_json, submit_label, multi_step, is_active
            ) VALUES (?, ?, ?, ?, ?, 'teagee', ?, '*', ?, ?, ?, ?, 1)
          `)
          .bind(
            formId,
            config.slug,
            mcpAccountId || '',
            formName,
            clientName,
            config.destinations?.email?.to || '',
            JSON.stringify(config.fields),
            JSON.stringify(config),
            config.submitLabel,
            config.layout === 'card' || config.fields.some((f) => f.type === 'page_break') ? 1 : 0
          )
          .run();

        return jsonResp(200, {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    created: true,
                    id: formId,
                    slug: config.slug,
                    name: formName,
                    layout: config.layout,
                    fieldCount: config.fields.length,
                    conditionCount: config.conditions.length,
                    url: `${publicFormOrigin}/f/${config.slug}`,
                    editUrl: `${workspaceBaseUrl}/?form=${encodeURIComponent(formId)}`,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        });
      }

      if (toolName === 'update_form') {
        const targetId = String(args.id || '').trim();
        const form = targetId ? await getFormByIdOrSlug(db, targetId, mcpAccountId || '') : null;
        if (!form || (mcpAccountId !== null && String(form.account_id || '') !== mcpAccountId)) {
          return jsonResp(200, { jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: 'Form not found.' }] } });
        }
        const existingCfg = normalizeFormConfig(form);
        const nextName = args.name !== undefined ? String(args.name).trim() || form.name : form.name;
        const nextCfg = await mergeFormConfigUpdate(
          existingCfg,
          {
            layout: args.layout,
            description: args.description,
            submitLabel: args.submitLabel,
            fields: Array.isArray(args.fields) ? args.fields : undefined,
            conditions: Array.isArray(args.conditions) ? args.conditions : undefined,
            thankYou: args.thankYou,
          },
          nextName
        );
        const nextActive = args.is_active !== undefined ? (args.is_active ? 1 : 0) : form.is_active;
        await db
          .prepare(`UPDATE forms SET name = ?, fields_json = ?, config_json = ?, submit_label = ?, multi_step = ?, is_active = ? WHERE id = ?`)
          .bind(
            nextName,
            JSON.stringify(nextCfg.fields),
            JSON.stringify(nextCfg),
            nextCfg.submitLabel,
            nextCfg.layout === 'card' || nextCfg.fields.some((f) => f.type === 'page_break') ? 1 : 0,
            nextActive,
            form.id
          )
          .run();
        return jsonResp(200, {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(
                  {
                    updated: true,
                    id: form.id,
                    slug: nextCfg.slug,
                    name: nextName,
                    fieldCount: nextCfg.fields.length,
                    conditionCount: nextCfg.conditions.length,
                    url: `${publicFormOrigin}/f/${nextCfg.slug}`,
                    editUrl: `${workspaceBaseUrl}/?form=${encodeURIComponent(form.id)}`,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        });
      }
    }

    return jsonResp(200, { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } });
  }

  // Gate all remaining /api/* admin routes behind authentication
  if (pathname.startsWith('/api/') && !isEdgeAuthed) {
    return jsonResp(401, { error: 'Authentication required.', authRequired: true });
  }

  const tenantAccountId = edgeSession?.role === 'tenant' ? String(edgeSession.accountId || '') : null;
  const canAccessForm = (form) => tenantAccountId === null || String(form?.account_id || '') === String(tenantAccountId);

  if (pathname === '/api/hosted/mcp-token' && method === 'POST') {
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(403, { error: 'Sign in to a hosted workspace to generate an MCP token.' });
    }
    const nonce = randomId('mcp', 12);
    await setSetting(db, `mcp_nonce:${edgeSession.accountId}`, nonce);
    const signed = await signToken(
      { purpose: 'mcp_api_key', accountId: String(edgeSession.accountId), nonce },
      sessionSecret,
      365 * 24 * 3600
    );
    return jsonResp(200, {
      ok: true,
      endpoint: `${workspaceBaseUrl}/api/mcp`,
      token: `af_mcp_${signed}`,
    });
  }

  if (pathname === '/api/forms/generate-draft' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const prompt = String(body.prompt || '').trim();
    if (!prompt) return jsonResp(400, { error: 'Enter a description of the form you want to generate.' });
    const draft = parseNaturalLanguageForm(prompt);
    return jsonResp(200, { draft });
  }

  // Hosted Multi-Tenant Account Endpoints
  if (pathname === '/api/hosted/account' && method === 'GET') {
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(200, { isHosted: false });
    }
    const accRow = await db.prepare('SELECT id, email, org_name, password_hash, created_at FROM accounts WHERE id = ? LIMIT 1').bind(edgeSession.accountId).first();
    if (!accRow) return jsonResp(404, { error: 'Hosted account not found.' });
    const acc = { id: accRow.id, email: accRow.email, org_name: accRow.org_name, created_at: accRow.created_at, hasPassword: Boolean(accRow.password_hash) };
    const sub = await db.prepare('SELECT * FROM subscriptions WHERE account_id = ? LIMIT 1').bind(acc.id).first();
    const { results: doms } = await db.prepare('SELECT * FROM domains WHERE account_id = ? ORDER BY created_at DESC').bind(acc.id).all();
    const tenantWs = await getWorkspaceForAccount(db, acc.id, '', env);
    const policy = await evaluateAccountPolicy(db, acc.id, env, tenantWs);
    const hostedResp = { isHosted: true, account: acc, subscription: sub, domains: doms || [], policy };
    if (isSuperAdmin) hostedResp.isSuperAdmin = true;
    if (edgeSession.impersonatedBy) {
      hostedResp.supportImpersonation = {
        adminEmail: edgeSession.impersonatedBy.adminEmail,
        targetEmail: acc.email,
        targetOrg: acc.org_name || acc.email,
      };
    }
    return jsonResp(200, hostedResp);
  }

  if (pathname === '/api/hosted/password' && method === 'POST') {
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(403, { error: 'Hosted account required.' });
    }
    const body = await request.json().catch(() => ({}));
    const newPassword = String(body.newPassword || body.password || '');
    if (newPassword.length < 8) {
      return jsonResp(400, { error: 'Password must be at least 8 characters.' });
    }
    const acc = await db.prepare('SELECT * FROM accounts WHERE id = ? LIMIT 1').bind(edgeSession.accountId).first();
    if (!acc) return jsonResp(404, { error: 'Hosted account not found.' });
    const nextSv = Number(acc.session_version || 1) + 1;
    const pwHash = await hashSecret(newPassword);
    await db
      .prepare(`UPDATE accounts SET password_hash = ?, session_version = ?, reset_nonce = '' WHERE id = ?`)
      .bind(pwHash, nextSv, acc.id)
      .run();
    const nextSession = {
      role: 'tenant',
      accountId: acc.id,
      email: acc.email,
      holder: acc.org_name || acc.email,
      domain: '',
      sv: nextSv,
    };
    const token = await createAdminSessionToken(nextSession, sessionSecret);
    return jsonResp(
      200,
      { ok: true, hasPassword: true },
      { 'Set-Cookie': buildAdminSessionCookie(token, baseUrl) }
    );
  }

  if (pathname === '/api/hosted/domains' && method === 'POST') {
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(403, { error: 'Hosted account required.' });
    }
    const policy = await evaluateAccountPolicy(db, edgeSession.accountId, env);
    const domCountRow = await db.prepare('SELECT COUNT(*) AS cnt FROM domains WHERE account_id = ?').bind(edgeSession.accountId).first();
    const currentDomains = Number(domCountRow?.cnt || 0);
    if (policy.maxDomains !== null && currentDomains >= policy.maxDomains) {
      return jsonResp(403, {
        error:
          policy.maxDomains === 0
            ? 'Custom domains require Starter (1 domain) or Unlimited (up to 5 domains).'
            : `Your ${policy.planLabel} plan supports up to ${policy.maxDomains} custom domain${policy.maxDomains === 1 ? '' : 's'}. Upgrade to Unlimited for up to 5 domains.`,
      });
    }
    const body = await request.json().catch(() => ({}));
    const hostname = validateCustomHostname(body.hostname || '');
    if (!hostname) return jsonResp(400, { error: 'Enter a valid public hostname such as forms.yourcompany.com' });
    const clash = await db.prepare('SELECT id FROM domains WHERE LOWER(hostname) = ? LIMIT 1').bind(hostname).first();
    if (clash) return jsonResp(409, { error: 'That custom domain is already registered.' });
    const domId = randomId('dom', 5);
    await db.prepare('INSERT INTO domains (id, account_id, hostname, verified) VALUES (?, ?, ?, 1)').bind(domId, edgeSession.accountId, hostname).run();
    const domain = await db.prepare('SELECT * FROM domains WHERE id = ?').bind(domId).first();
    return jsonResp(201, { domain });
  }

  const hostedDomMatch = pathname.match(/^\/api\/hosted\/domains\/([a-zA-Z0-9_-]+)$/);
  if (hostedDomMatch && method === 'DELETE') {
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(403, { error: 'Hosted account required.' });
    }
    await db.prepare('DELETE FROM domains WHERE id = ? AND account_id = ?').bind(hostedDomMatch[1], edgeSession.accountId).run();
    return jsonResp(200, { deleted: true });
  }

  if (pathname === '/api/hosted/branding-addon' && method === 'POST') {
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(403, { error: 'Hosted account required.' });
    }
    const policy = await evaluateAccountPolicy(db, edgeSession.accountId, env);
    const body = await request.json().catch(() => ({}));
    const removeBranding = Boolean(body.remove_branding ?? body.removeBranding);
    if (removeBranding && policy.plan === 'free') {
      return jsonResp(403, { error: 'Removing AskForms branding requires Starter ($19/mo) or Unlimited ($39/mo).' });
    }
    await db
      .prepare(`UPDATE subscriptions SET remove_branding = ?, updated_at = datetime('now') WHERE account_id = ?`)
      .bind(removeBranding ? 1 : 0, edgeSession.accountId)
      .run();
    const sub = await db.prepare('SELECT * FROM subscriptions WHERE account_id = ? LIMIT 1').bind(edgeSession.accountId).first();
    return jsonResp(200, { ok: true, subscription: sub });
  }

  if (pathname === '/api/billing/portal' && method === 'POST') {
    if (edgeSession?.role !== 'tenant' || !edgeSession.accountId) {
      return jsonResp(403, { error: 'Hosted account required.' });
    }
    const stripeKey = env.STRIPE_API_KEY || env.STRIPE_SECRET_KEY || '';
    if (!stripeKey) {
      return jsonResp(400, { error: 'Stripe billing portal is not configured yet.' });
    }
    const [sub, acc] = await Promise.all([
      db.prepare('SELECT stripe_customer_id FROM subscriptions WHERE account_id = ? LIMIT 1').bind(edgeSession.accountId).first(),
      db.prepare('SELECT email, org_name FROM accounts WHERE id = ? LIMIT 1').bind(edgeSession.accountId).first(),
    ]);
    let customerId = String(sub?.stripe_customer_id || '').trim();
    if (!customerId) {
      const email = String(acc?.email || edgeSession.email || '').trim().toLowerCase();
      if (!email) {
        return jsonResp(400, { error: 'Account email is required to link Stripe billing.' });
      }
      // Look up existing Stripe customer by email first, otherwise create one
      const searchRes = await fetch(`https://api.stripe.com/v1/customers?email=${encodeURIComponent(email)}&limit=1`, {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const searchJson = await searchRes.json().catch(() => ({}));
      if (searchRes.ok && Array.isArray(searchJson?.data) && searchJson.data[0]?.id) {
        customerId = String(searchJson.data[0].id);
      } else {
        const custParams = new URLSearchParams();
        custParams.set('email', email);
        if (acc?.org_name) custParams.set('name', String(acc.org_name).slice(0, 120));
        custParams.set('metadata[account_id]', edgeSession.accountId);
        const createRes = await fetch('https://api.stripe.com/v1/customers', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: custParams.toString(),
        });
        const created = await createRes.json().catch(() => ({}));
        if (!createRes.ok || !created?.id) {
          return jsonResp(502, { error: created?.error?.message || 'Unable to create Stripe billing profile.' });
        }
        customerId = String(created.id);
      }
      await db
        .prepare(`UPDATE subscriptions SET stripe_customer_id = ?, updated_at = datetime('now') WHERE account_id = ?`)
        .bind(customerId, edgeSession.accountId)
        .run()
        .catch(() => {});
    }
    const params = new URLSearchParams();
    params.set('customer', customerId);
    params.set('return_url', `${baseUrl}/`);
    const portalConfigId = String(env.STRIPE_PORTAL_CONFIGURATION_ID || 'bpc_1UlwiXIDAHKytyqVPw10pkx9').trim();
    if (portalConfigId) params.set('configuration', portalConfigId);
    const stripeRes = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const session = await stripeRes.json().catch(() => ({}));
    if (!stripeRes.ok || !session?.url) {
      return jsonResp(502, { error: session?.error?.message || 'Unable to open Stripe billing portal.' });
    }
    return jsonResp(200, { ok: true, url: session.url });
  }

  // Super-Admin Platform Analytics & Customer Support Routes
  // Strictly fail-closed: returns 404 Not Found to every non-admin account.
  if (pathname.startsWith('/api/superadmin/')) {
    if (pathname === '/api/superadmin/exit-impersonation' && method === 'POST') {
      if (!edgeSession?.impersonatedBy?.adminAccountId) {
        return jsonResp(404, { error: 'Not found' });
      }
      const adminAcc = await db
        .prepare('SELECT id, email, org_name, session_version FROM accounts WHERE id = ? LIMIT 1')
        .bind(edgeSession.impersonatedBy.adminAccountId)
        .first()
        .catch(() => null);
      if (!adminAcc || !isAdminUnlimitedEmail(adminAcc.email, env.ADMIN_UNLIMITED_EMAILS || '')) {
        return jsonResp(404, { error: 'Not found' });
      }
      const adminSession = {
        role: 'tenant',
        accountId: adminAcc.id,
        email: adminAcc.email,
        holder: adminAcc.org_name || adminAcc.email,
        domain: '',
        sv: Number(adminAcc.session_version || 1),
      };
      const tok = await createAdminSessionToken(adminSession, sessionSecret);
      return jsonResp(200, { ok: true }, { 'Set-Cookie': buildAdminSessionCookie(tok, baseUrl) });
    }

    if (!isSuperAdmin) {
      return jsonResp(404, { error: 'Not found' });
    }

    if (pathname === '/api/superadmin/overview' && method === 'GET') {
      const usageMonth = currentUsageMonth();
      const [acctsRes, subsRes, formsRes, domsRes, brandsRes] = await Promise.all([
        db.prepare('SELECT id, email, org_name, password_hash, created_at FROM accounts ORDER BY created_at DESC').all(),
        db.prepare('SELECT account_id, plan, status, remove_branding, monthly_limit, usage_month, submissions_count, updated_at FROM subscriptions').all(),
        db.prepare('SELECT id, slug, account_id, name, is_active, is_archived, forwarded_count, spam_count, delivery_ok_count, delivery_fail_count, created_at FROM forms ORDER BY forwarded_count DESC').all(),
        db.prepare('SELECT id, account_id, hostname, verified, created_at FROM domains ORDER BY created_at DESC').all(),
        db.prepare("SELECT key, value FROM app_settings WHERE key LIKE 'tenant_brand:%'").all().catch(() => ({ results: [] })),
      ]);

      const accounts = acctsRes?.results || [];
      const brandByAcct = new Map();
      for (const b of brandsRes?.results || []) {
        const acctId = String(b.key || '').replace(/^tenant_brand:/, '');
        if (!acctId || !b.value) continue;
        try {
          const parsed = JSON.parse(b.value);
          if (parsed && typeof parsed === 'object') brandByAcct.set(acctId, parsed);
        } catch {}
      }
      const subByAcct = new Map();
      for (const s of subsRes?.results || []) subByAcct.set(s.account_id, s);
      const formsByAcct = new Map();
      for (const f of formsRes?.results || []) {
        const key = f.account_id || '';
        if (!formsByAcct.has(key)) formsByAcct.set(key, []);
        formsByAcct.get(key).push(f);
      }
      const domsByAcct = new Map();
      for (const d of domsRes?.results || []) {
        if (!domsByAcct.has(d.account_id)) domsByAcct.set(d.account_id, []);
        domsByAcct.get(d.account_id).push(d);
      }

      const nowMs = Date.now();
      const day7Ms = 7 * 86400 * 1000;
      const day30Ms = 30 * 86400 * 1000;
      const sydDateFmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Australia/Sydney',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const sydLabelFmt = new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney',
        day: 'numeric',
        month: 'short',
      });
      const signupBuckets = [];
      const signupBucketByDate = new Map();
      for (let offset = 13; offset >= 0; offset--) {
        const d = new Date(nowMs - offset * 86400 * 1000);
        const dateKey = sydDateFmt.format(d);
        if (!signupBucketByDate.has(dateKey)) {
          const bucket = { date: dateKey, label: sydLabelFmt.format(d), count: 0 };
          signupBuckets.push(bucket);
          signupBucketByDate.set(dateKey, bucket);
        }
      }

      let newLast7d = 0;
      let newLast30d = 0;
      let freeCount = 0;
      let starterCount = 0;
      let unlimitedCount = 0;
      let adminCount = 0;
      let passwordSetCount = 0;
      let monthlyForwardedTotal = 0;
      let allTimeForwardedTotal = 0;
      let allTimeSpamBlocked = 0;
      let deliveryOkTotal = 0;
      let deliveryFailTotal = 0;
      let totalActiveForms = 0;
      let totalArchivedForms = 0;
      const acctEmailById = new Map();
      const alerts = [];

      const enrichedAccounts = accounts.map((a) => {
        acctEmailById.set(a.id, a.email);
        if (a.password_hash) passwordSetCount++;
        const rawCreated = String(a.created_at || '');
        const createdIso = rawCreated.includes('T') ? rawCreated : rawCreated.replace(' ', 'T') + (rawCreated.endsWith('Z') ? '' : 'Z');
        const createdMs = Date.parse(createdIso);
        if (!Number.isNaN(createdMs)) {
          if (nowMs - createdMs <= day7Ms) newLast7d++;
          if (nowMs - createdMs <= day30Ms) newLast30d++;
          const dateKey = sydDateFmt.format(new Date(createdMs));
          const bucket = signupBucketByDate.get(dateKey);
          if (bucket) bucket.count++;
        }
        const sub = subByAcct.get(a.id) || null;
        const policy = evaluateHostedPolicy({
          formAccountId: a.id,
          accountEmail: a.email,
          subscription: sub,
          adminEmails: env.ADMIN_UNLIMITED_EMAILS || '',
        });
        const aForms = formsByAcct.get(a.id) || [];
        const aDoms = domsByAcct.get(a.id) || [];
        const activeForms = aForms.filter((f) => !f.is_archived && f.is_active !== 0);
        const archivedForms = aForms.filter((f) => f.is_archived);
        const acctAllTimeFwd = aForms.reduce((sum, f) => sum + Number(f.forwarded_count || 0), 0);
        const acctDeliveryFails = aForms.reduce((sum, f) => sum + Number(f.delivery_fail_count || 0), 0);

        if (policy.isAdminTier) adminCount++;
        else if (policy.plan === 'unlimited' && policy.active) unlimitedCount++;
        else if (policy.plan === 'starter' && policy.active) starterCount++;
        else freeCount++;

        monthlyForwardedTotal += Number(policy.used || 0);
        totalActiveForms += activeForms.length;
        totalArchivedForms += archivedForms.length;

        if (!policy.isAdminTier && Number(policy.limit || 0) > 0) {
          const ratio = Number(policy.used || 0) / Number(policy.limit);
          if (ratio >= 0.8) {
            alerts.push({
              type: 'quota',
              accountId: a.id,
              email: a.email,
              org_name: a.org_name || 'Workspace',
              planLabel: policy.planLabel,
              detail: `${Number(policy.used || 0).toLocaleString()} / ${Number(policy.limit).toLocaleString()} (${Math.round(ratio * 100)}%) monthly quota used`,
            });
          }
        }
        if (acctDeliveryFails > 0) {
          alerts.push({
            type: 'delivery',
            accountId: a.id,
            email: a.email,
            org_name: a.org_name || 'Workspace',
            planLabel: policy.planLabel,
            detail: `${acctDeliveryFails.toLocaleString()} failed destination ${acctDeliveryFails === 1 ? 'delivery' : 'deliveries'}`,
          });
        }

        const acctBrand = brandByAcct.get(a.id) || {};
        return {
          id: a.id,
          email: a.email,
          org_name: a.org_name || acctBrand.brand_name || '',
          logo_url: acctBrand.logo_url || '',
          created_at: a.created_at,
          hasPassword: Boolean(a.password_hash),
          plan: policy.plan,
          planLabel: policy.planLabel,
          isAdminTier: Boolean(policy.isAdminTier),
          status: policy.status || 'active',
          monthly_limit: policy.limit,
          monthly_used: policy.used,
          remove_branding: Boolean(policy.removeBranding),
          form_count: aForms.length,
          active_form_count: activeForms.length,
          all_time_forwarded: acctAllTimeFwd,
          delivery_fail_count: acctDeliveryFails,
          domains: aDoms.map((d) => ({ id: d.id, hostname: d.hostname, verified: Boolean(d.verified) })),
          forms: aForms.slice(0, 12).map((f) => ({
            id: f.id,
            slug: f.slug,
            name: f.name,
            is_active: f.is_active !== 0,
            is_archived: Boolean(f.is_archived),
            forwarded_count: Number(f.forwarded_count || 0),
          })),
        };
      });

      for (const f of formsRes?.results || []) {
        allTimeForwardedTotal += Number(f.forwarded_count || 0);
        allTimeSpamBlocked += Number(f.spam_count || 0);
        deliveryOkTotal += Number(f.delivery_ok_count || 0);
        deliveryFailTotal += Number(f.delivery_fail_count || 0);
      }

      const paidCount = starterCount + unlimitedCount;
      const nonAdminCount = Math.max(0, accounts.length - adminCount);
      const conversionRatePct = nonAdminCount > 0 ? Math.round((paidCount / nonAdminCount) * 1000) / 10 : 0;
      const estimatedMrrAud = starterCount * 19 + unlimitedCount * 39;
      const estimatedArrAud = estimatedMrrAud * 12;
      const totalDeliveries = deliveryOkTotal + deliveryFailTotal;
      const deliverySuccessPct = totalDeliveries > 0 ? Math.round((deliveryOkTotal / totalDeliveries) * 1000) / 10 : 100;
      const totalTraffic = allTimeForwardedTotal + allTimeSpamBlocked;
      const spamBlockRatePct = totalTraffic > 0 ? Math.round((allTimeSpamBlocked / totalTraffic) * 1000) / 10 : 0;
      const passwordAdoptionPct = accounts.length > 0 ? Math.round((passwordSetCount / accounts.length) * 100) : 0;
      const avgFormsPerAccount = accounts.length > 0 ? Math.round((totalActiveForms / accounts.length) * 10) / 10 : 0;

      const topForms = (formsRes?.results || [])
        .filter((f) => !f.is_archived && f.account_id)
        .slice(0, 10)
        .map((f) => ({
          id: f.id,
          slug: f.slug,
          name: f.name,
          account_email: acctEmailById.get(f.account_id) || 'Unknown',
          forwarded_count: Number(f.forwarded_count || 0),
          spam_blocked_count: Number(f.spam_count || 0),
          delivery_ok_count: Number(f.delivery_ok_count || 0),
          delivery_fail_count: Number(f.delivery_fail_count || 0),
        }));

      return jsonResp(200, {
        ok: true,
        usageMonth,
        kpis: {
          totalAccounts: accounts.length,
          newLast7d,
          newLast30d,
          freeCount,
          starterCount,
          unlimitedCount,
          adminCount,
          paidCount,
          conversionRatePct,
          estimatedMrrAud,
          estimatedArrAud,
          totalActiveForms,
          totalArchivedForms,
          totalCustomDomains: (domsRes?.results || []).length,
          monthlyForwardedTotal,
          allTimeForwardedTotal,
          allTimeSpamBlocked,
        },
        signupSeries14d: signupBuckets,
        health: {
          deliveryOkTotal,
          deliveryFailTotal,
          deliverySuccessPct,
          spamBlockRatePct,
          passwordAdoptionPct,
          avgFormsPerAccount,
        },
        alerts: alerts.slice(0, 12),
        accounts: enrichedAccounts,
        topForms,
      });
    }

    const updatePlanMatch = pathname.match(/^\/api\/superadmin\/accounts\/([a-zA-Z0-9_-]+)\/update-plan$/);
    if (updatePlanMatch && method === 'POST') {
      const targetId = updatePlanMatch[1];
      const targetAcc = await db.prepare('SELECT id, email FROM accounts WHERE id = ? LIMIT 1').bind(targetId).first();
      if (!targetAcc) return jsonResp(404, { error: 'Account not found.' });
      const body = await request.json().catch(() => ({}));
      const cleanPlan = ['free', 'starter', 'unlimited'].includes(String(body.plan || '').toLowerCase())
        ? String(body.plan).toLowerCase()
        : null;
      const existingSub = await db.prepare('SELECT * FROM subscriptions WHERE account_id = ? LIMIT 1').bind(targetId).first();
      const planCfg = getHostedPlanConfig(cleanPlan || existingSub?.plan || 'free');
      const nextLimit =
        body.monthly_limit !== undefined && Number(body.monthly_limit) > 0
          ? Math.min(5000000, Math.round(Number(body.monthly_limit)))
          : cleanPlan
            ? planCfg.monthlyLimit
            : Number(existingSub?.monthly_limit || planCfg.monthlyLimit);
      const nextRemoveBranding =
        body.remove_branding !== undefined
          ? body.remove_branding ? 1 : 0
          : existingSub
            ? Number(existingSub.remove_branding || 0)
            : planCfg.removeBranding ? 1 : 0;
      const nextStatus = body.status === 'canceled' ? 'canceled' : 'active';
      const usageMonth = currentUsageMonth();

      if (existingSub) {
        if (body.resetQuota) {
          await db
            .prepare(`UPDATE subscriptions SET plan = ?, status = ?, monthly_limit = ?, remove_branding = ?, usage_month = ?, submissions_count = 0, updated_at = datetime('now') WHERE account_id = ?`)
            .bind(planCfg.id, nextStatus, nextLimit, nextRemoveBranding, usageMonth, targetId)
            .run();
        } else {
          await db
            .prepare(`UPDATE subscriptions SET plan = ?, status = ?, monthly_limit = ?, remove_branding = ?, updated_at = datetime('now') WHERE account_id = ?`)
            .bind(planCfg.id, nextStatus, nextLimit, nextRemoveBranding, targetId)
            .run();
        }
      } else {
        await db
          .prepare(`INSERT INTO subscriptions (id, account_id, plan, status, remove_branding, monthly_limit, usage_month, submissions_count) VALUES (?, ?, ?, ?, ?, ?, ?, 0)`)
          .bind(randomId('sub', 6), targetId, planCfg.id, nextStatus, nextRemoveBranding, nextLimit, usageMonth)
          .run();
      }
      return jsonResp(200, { ok: true, accountId: targetId, plan: planCfg.id, monthly_limit: nextLimit });
    }

    const revokeMatch = pathname.match(/^\/api\/superadmin\/accounts\/([a-zA-Z0-9_-]+)\/revoke-sessions$/);
    if (revokeMatch && method === 'POST') {
      const targetId = revokeMatch[1];
      await db.prepare(`UPDATE accounts SET session_version = session_version + 1, reset_nonce = '' WHERE id = ?`).bind(targetId).run();
      return jsonResp(200, { ok: true });
    }

    const loginLinkMatch = pathname.match(/^\/api\/superadmin\/accounts\/([a-zA-Z0-9_-]+)\/send-login-link$/);
    if (loginLinkMatch && method === 'POST') {
      const targetId = loginLinkMatch[1];
      const acc = await db.prepare('SELECT id, email, org_name, session_version FROM accounts WHERE id = ? LIMIT 1').bind(targetId).first();
      if (!acc) return jsonResp(404, { error: 'Account not found.' });
      const nonce = randomId('ml', 10);
      await db.prepare('UPDATE accounts SET reset_nonce = ? WHERE id = ?').bind(nonce, acc.id).run();
      const magicToken = await createMagicLinkToken({ email: acc.email, accountId: acc.id, nonce, sv: Number(acc.session_version || 1) }, sessionSecret);
      const workspaceOrigin = baseUrl.replace(/^https:\/\/(askforms\.app|www\.askforms\.app)$/i, 'https://workspace.askforms.app');
      const magicUrl = `${workspaceOrigin}/api/hosted/magic-verify?token=${encodeURIComponent(magicToken)}`;
      const ws = await getWorkspace(db, '', env);
      const sent = await sendAuthEmail({
        to: acc.email,
        subject: 'Your AskForms sign-in link',
        text: `Hi ${acc.org_name || 'there'},\n\nUse this single-use link to sign in to your AskForms workspace (expires in 15 minutes):\n${magicUrl}\n`,
        html: renderBrandedAuthEmailHtml({
          eyebrow: 'Workspace Sign-In',
          title: 'Sign in to AskForms',
          intro: `Hi ${acc.org_name || 'there'}, click below to sign straight into your AskForms workspace. This single-use link expires in 15 minutes.`,
          ctaLabel: 'Sign In to Workspace',
          ctaUrl: magicUrl,
          footnote: 'Sent by AskForms Support.',
        }),
        workspace: ws,
        env,
      });
      if (!sent.ok) return jsonResp(500, { error: sent.error || 'Could not send email.' });
      return jsonResp(200, { ok: true, sentTo: acc.email });
    }

    if (pathname === '/api/superadmin/impersonate' && method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const targetId = String(body.accountId || '').trim();
      if (!targetId) return jsonResp(400, { error: 'Missing accountId.' });
      const targetAcc = await db.prepare('SELECT id, email, org_name, session_version FROM accounts WHERE id = ? LIMIT 1').bind(targetId).first();
      if (!targetAcc) return jsonResp(404, { error: 'Account not found.' });
      const impSession = {
        role: 'tenant',
        accountId: targetAcc.id,
        email: targetAcc.email,
        holder: targetAcc.org_name || targetAcc.email,
        domain: '',
        sv: Number(targetAcc.session_version || 1),
        impersonatedBy: {
          adminAccountId: edgeSession.accountId,
          adminEmail: edgeSession.email,
          adminSv: Number(edgeSession.sv || 1),
        },
      };
      const tok = await createAdminSessionToken(impSession, sessionSecret);
      return jsonResp(200, { ok: true, targetEmail: targetAcc.email }, { 'Set-Cookie': buildAdminSessionCookie(tok, baseUrl) });
    }

    return jsonResp(404, { error: 'Not found' });
  }

  // Partner Client Account Routes
  async function loadPartnerClients() {
    const row = await db.prepare("SELECT value FROM app_settings WHERE key = 'partner_clients_json'").first();
    try {
      const parsed = JSON.parse(row?.value || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  if (pathname === '/api/partner/clients' && method === 'GET') {
    if (edgeSession?.role !== 'partner') return jsonResp(403, { error: 'Partner license required.' });
    const clients = await loadPartnerClients();
    const allForms = await listFormsWithCounts(db);
    const enriched = clients.map((c) => {
      const cForms = allForms.filter(
        (f) =>
          String(f.client_name || '').toLowerCase() === String(c.holder || '').toLowerCase() ||
          String(f.allowed_origins || '').toLowerCase().includes(normalizeDomain(c.domain))
      );
      return { ...c, form_count: cForms.length, forms: cForms };
    });
    return jsonResp(200, { clients: enriched });
  }

  if (pathname === '/api/partner/clients' && method === 'POST') {
    if (edgeSession?.role !== 'partner') return jsonResp(403, { error: 'Partner license required.' });
    const body = await request.json().catch(() => ({}));
    const cleanDomain = normalizeDomain(body.domain);
    const holder = String(body.holder || cleanDomain).trim();
    if (!cleanDomain || !cleanDomain.includes('.')) {
      return jsonResp(400, { error: 'Enter a valid client domain (e.g. harbourplumbing.com.au)' });
    }
    const payload = {
      id: `lic_${crypto.randomUUID().slice(0, 10)}`,
      domain: cleanDomain,
      holder,
      plan: 'lifetime-single-site',
      role: 'client',
      issued_at: new Date().toISOString().slice(0, 10),
    };
    const key = `ASK1.${toB64Url(JSON.stringify(payload))}.${toB64Url(crypto.randomUUID())}`;
    const clients = await loadPartnerClients();
    const record = { id: payload.id, domain: cleanDomain, holder, key, partnerDomain: edgeSession.domain, created_at: new Date().toISOString() };
    const nextClients = [record, ...clients.filter((c) => c.domain !== cleanDomain)];
    await setSetting(db, 'partner_clients_json', JSON.stringify(nextClients));

    const formSlug = `${cleanDomain.split('.')[0].replace(/[^a-z0-9]+/g, '-')}-enquiry`;
    const cfg = normalizeFormConfig({ id: formSlug, slug: formSlug, name: 'Website Enquiry', fields: DEFAULT_FIELDS, allowed_origins: `https://${cleanDomain},https://www.${cleanDomain}` });
    await db
      .prepare(`INSERT OR IGNORE INTO forms (id, slug, account_id, name, client_name, theme_preset, allowed_origins, fields_json, config_json, submit_label, multi_step) VALUES (?, ?, '', ?, ?, 'teagee', ?, ?, ?, 'Send Enquiry', 0)`)
      .bind(formSlug, cfg.slug, 'Website Enquiry', holder, cfg.security.allowedOrigins, JSON.stringify(cfg.fields), JSON.stringify(cfg))
      .run();

    return jsonResp(201, { client: record, clients: nextClients });
  }

  if (pathname === '/api/partner/impersonate' && method === 'POST') {
    if (edgeSession?.role !== 'partner') return jsonResp(403, { error: 'Partner license required.' });
    const body = await request.json().catch(() => ({}));
    const cleanDomain = normalizeDomain(body.domain);
    const holder = String(body.holder || cleanDomain).trim();
    if (!cleanDomain) return jsonResp(400, { error: 'Missing client domain.' });
    const nextSession = { role: 'client', domain: cleanDomain, holder, sv: 1, impersonatedBy: { domain: edgeSession.domain, holder: edgeSession.holder } };
    const secret = await getUnlockSecret(db, env);
    const token = await createAdminSessionToken(nextSession, secret);
    return jsonResp(200, { ok: true, session: nextSession }, { 'Set-Cookie': buildAdminSessionCookie(token, baseUrl) });
  }

  if (pathname === '/api/partner/exit-impersonation' && method === 'POST') {
    if (!edgeSession?.impersonatedBy) return jsonResp(400, { error: 'Not currently viewing as a client.' });
    const nextSession = { role: 'partner', domain: edgeSession.impersonatedBy.domain, holder: edgeSession.impersonatedBy.holder, sv: 1 };
    const secret = await getUnlockSecret(db, env);
    const token = await createAdminSessionToken(nextSession, secret);
    return jsonResp(200, { ok: true, session: nextSession }, { 'Set-Cookie': buildAdminSessionCookie(token, baseUrl) });
  }

  if (pathname === '/api/channels' && method === 'GET') {
    const chKey = tenantAccountId ? `notification_channels_json:${tenantAccountId}` : 'notification_channels_json';
    const chRow = await db.prepare('SELECT value FROM app_settings WHERE key = ? LIMIT 1').bind(chKey).first();
    return jsonResp(200, { definitions: NOTIFICATION_CHANNEL_DEFS, config: parseChannelsConfig(chRow?.value) });
  }

  if (pathname === '/api/channels' && method === 'PUT') {
    const chKey = tenantAccountId ? `notification_channels_json:${tenantAccountId}` : 'notification_channels_json';
    const body = await request.json().catch(() => ({}));
    const nextCfg = body.config && typeof body.config === 'object' ? body.config : {};
    await setSetting(db, chKey, JSON.stringify(nextCfg));
    return jsonResp(200, { saved: true, config: nextCfg });
  }

  if (pathname === '/api/assistant' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const forms = await listFormsWithCounts(db, tenantAccountId);
    const reply = await runScopedAssistant({ message: body.message, forms, submissions: [], stats: await getStats(db, tenantAccountId), byok: body.byok || {} });
    return jsonResp(200, reply);
  }

  if (pathname === '/api/channels/test' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const result = await dispatchSingleChannel(body.channelId, body.cfg || {}, {
      formName: 'AskForms Test Alert',
      senderName: 'AskForms Verification',
      senderEmail: 'test@askforms.app',
      fields: { message: 'Live test notification from AskForms.' },
      submissionId: 'test_' + Date.now(),
      portalUrl: `${baseUrl}/admin`,
    });
    return jsonResp(result.ok ? 200 : 400, result);
  }

  if (pathname === '/api/bootstrap' && method === 'GET') {
    let forms = await listFormsWithCounts(db, tenantAccountId);
    if (edgeSession?.role === 'client' && edgeSession.holder) {
      const targetHolder = edgeSession.holder.toLowerCase();
      const targetDomain = normalizeDomain(edgeSession.domain);
      forms = forms.filter(
        (f) =>
          String(f.client_name || '').toLowerCase() === targetHolder ||
          String(f.allowed_origins || '').toLowerCase().includes(targetDomain)
      );
    }
    return jsonResp(200, { baseUrl, stats: await getStats(db, tenantAccountId), forms, workspace: await getScopedWorkspace() });
  }

  if (pathname === '/api/workspace' && method === 'GET') {
    return jsonResp(200, { workspace: await getScopedWorkspace() });
  }

  if (pathname === '/api/workspace' && method === 'PATCH') {
    const body = await request.json().catch(() => ({}));
    if (tenantAccountId !== null) {
      const tenantKeys = [
        'brand_name',
        'website_url',
        'support_email',
        'license_holder',
        'logo_url',
        'header_color',
        'header_text_color',
        'accent_color',
        'accent_text_color',
        'field_color',
        'bg_color',
        'surface_color',
        'brand_palette',
        'font_preset',
        'heading_weight',
        'type_scale',
        'input_style',
        'field_radius',
        'field_density',
        'button_shape',
        'button_style',
        'button_width',
        'radius_preset',
        'thanks_heading',
        'thanks_body',
        'email_footer',
        'email_provider',
        'mail_from',
        'resend_api_key',
      ];
      let current = {};
      try {
        const row = await db.prepare('SELECT value FROM app_settings WHERE key = ? LIMIT 1').bind(`tenant_brand:${tenantAccountId}`).first();
        if (row?.value) current = JSON.parse(row.value) || {};
      } catch {}
      for (const k of tenantKeys) {
        if (body[k] !== undefined) current[k] = body[k];
      }
      if (body.remove_branding !== undefined || body.use_custom_portal_logo !== undefined) {
        const policy = await evaluateAccountPolicy(db, tenantAccountId, env);
        if (policy.plan !== 'free') {
          if (body.remove_branding !== undefined) {
            const rb = Boolean(body.remove_branding);
            current.remove_branding = rb;
            await db.prepare(`UPDATE subscriptions SET remove_branding = ?, updated_at = datetime('now') WHERE account_id = ?`).bind(rb ? 1 : 0, tenantAccountId).run().catch(() => {});
          }
          if (body.use_custom_portal_logo !== undefined) {
            current.use_custom_portal_logo = Boolean(body.use_custom_portal_logo);
          }
        }
      }
      if (body.brand_name) {
        await db.prepare('UPDATE accounts SET org_name = ? WHERE id = ?').bind(String(body.brand_name).slice(0, 80), tenantAccountId).run().catch(() => {});
      }
      await setSetting(db, `tenant_brand:${tenantAccountId}`, JSON.stringify(current));
      return jsonResp(200, { workspace: await getScopedWorkspace() });
    }
    const allowedKeys = [
      'brand_name',
      'website_url',
      'support_email',
      'license_holder',
      'logo_url',
      'accent_color',
      'accent_text_color',
      'bg_color',
      'font_preset',
      'radius_preset',
      'thanks_heading',
      'thanks_body',
      'email_footer',
      'email_provider',
      'mail_from',
      'resend_api_key',
      'smtp_relay_url',
      'default_webhook_url',
      'admin_email',
      'remove_branding',
      'use_custom_portal_logo',
    ];
    for (const k of allowedKeys) {
      if (body[k] !== undefined) await setSetting(db, k, body[k]);
    }
    if (body.email_api_key !== undefined && body.resend_api_key === undefined) {
      await setSetting(db, 'resend_api_key', body.email_api_key);
    }
    return jsonResp(200, { workspace: sanitizeWorkspaceForClient(await getWorkspace(db, '', env)) });
  }

  if (pathname === '/api/workspace/analyze-brand' && method === 'POST') {
    if (tenantAccountId) {
      const policy = await evaluateAccountPolicy(db, tenantAccountId, env);
      if (policy.plan === 'free' || policy.tier === 'free') {
        return jsonResp(403, {
          error: 'Website Brand Analysis is included on Starter and Unlimited plans. Upgrade to pull your logo and colours automatically.',
          code: 'UPGRADE_REQUIRED',
        });
      }
    }
    const body = await request.json().catch(() => ({}));
    try {
      const brand = await analyzeWebsiteBrand(body.url || '');
      return jsonResp(200, { ok: true, brand });
    } catch (err) {
      return jsonResp(400, { error: err?.message || 'Unable to analyze that website.' });
    }
  }

  if (pathname === '/api/workspace/backup.json' && method === 'GET') {
    const forms = await listFormsWithCounts(db, tenantAccountId);
    const snapshot = {
      exported_at: new Date().toISOString(),
      zero_retention: true,
      workspace: await getScopedWorkspace(),
      forms,
    };
    return new Response(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="askforms-config-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }

  if (pathname === '/api/license/activate' && method === 'POST') {
    if (tenantAccountId !== null) return jsonResp(403, { error: 'Forbidden.' });
    const body = await request.json().catch(() => ({}));
    const verified = parseKeyPayload(body.license_key);
    if (!verified) return jsonResp(400, { error: 'Invalid ASK1 license key.' });
    await setSetting(db, 'license_key', String(body.license_key).trim());
    await setSetting(db, 'license_holder', verified.holder);
    await setSetting(db, 'website_url', `https://${verified.domain}`);
    return jsonResp(200, { activated: true, verified, workspace: sanitizeWorkspaceForClient(await getWorkspace(db, '', env)) });
  }

  if (pathname === '/api/license/remove' && method === 'POST') {
    if (tenantAccountId !== null) return jsonResp(403, { error: 'Forbidden.' });
    await db.prepare("DELETE FROM app_settings WHERE key = 'license_key'").run();
    return jsonResp(200, { removed: true, workspace: sanitizeWorkspaceForClient(await getWorkspace(db, '', env)) });
  }

  if (pathname === '/api/projects/rename' && method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const fromName = String(body.from || '').trim().slice(0, 80);
    const toName = String(body.to || '').trim().slice(0, 80);
    if (!fromName || !toName) {
      return jsonResp(400, { error: 'Both current and new project names are required.' });
    }
    if (tenantAccountId !== null) {
      await db
        .prepare("UPDATE forms SET client_name = ? WHERE account_id = ? AND TRIM(COALESCE(NULLIF(client_name, ''), 'Website')) = ?")
        .bind(toName, tenantAccountId, fromName)
        .run();
    } else {
      await db
        .prepare("UPDATE forms SET client_name = ? WHERE TRIM(COALESCE(NULLIF(client_name, ''), 'Website')) = ?")
        .bind(toName, fromName)
        .run();
    }
    return jsonResp(200, { ok: true, from: fromName, to: toName });
  }

  if (pathname === '/api/forms' && method === 'GET') {
    return jsonResp(200, {
      forms: await listFormsWithCounts(db, tenantAccountId),
      stats: await getStats(db, tenantAccountId),
    });
  }

  if (pathname === '/api/forms' && method === 'POST') {
    if (tenantAccountId) {
      const policy = await evaluateAccountPolicy(db, tenantAccountId, env);
      if (policy.maxForms !== null) {
        const cntRow = await db
          .prepare('SELECT COUNT(*) AS cnt FROM forms WHERE account_id = ? AND COALESCE(is_archived, 0) = 0')
          .bind(tenantAccountId)
          .first();
        if (Number(cntRow?.cnt || 0) >= policy.maxForms) {
          return jsonResp(403, {
            error: `Your ${policy.planLabel} plan includes up to ${policy.maxForms} active forms. Upgrade to Starter for unlimited forms.`,
            upgradeRequired: true,
          });
        }
      }
    }
    const body = await request.json().catch(() => ({}));
    const name = String(body.name || 'Website Enquiry').trim();
    let id = slugifySlug(body.id || body.slug || name, `form-${Date.now()}`);
    const existing = await db.prepare('SELECT id FROM forms WHERE id = ? OR slug = ?').bind(id, id).first();
    if (existing) id = `${id}-${crypto.randomUUID().slice(0, 4)}`;

    const config = await mergeFormConfigUpdate(normalizeFormConfig({ id, slug: id, name }), { ...body, slug: id }, name);
    if (tenantAccountId && (config.destinations?.email?.to || config.destinations?.email?.cc)) {
      const policy = await evaluateAccountPolicy(db, tenantAccountId, env);
      const acctRow = await db.prepare('SELECT email FROM accounts WHERE id = ? LIMIT 1').bind(tenantAccountId).first().catch(() => null);
      const otherRows = await db
        .prepare('SELECT email_recipients, config_json FROM forms WHERE account_id = ? AND COALESCE(is_archived, 0) = 0')
        .bind(tenantAccountId)
        .all()
        .catch(() => ({ results: [] }));
      const otherEmails = (otherRows?.results || []).flatMap((r) => {
        let cc = '';
        try {
          cc = JSON.parse(r.config_json || '{}')?.destinations?.email?.cc || '';
        } catch {}
        return [r.email_recipients || '', cc].filter(Boolean);
      });
      const recCheck = validateRecipientEmailDomains({
        to: config.destinations?.email?.to || '',
        cc: config.destinations?.email?.cc || '',
        accountEmail: acctRow?.email || edgeSession?.email || '',
        otherFormEmails: otherEmails,
        policy,
      });
      if (!recCheck.ok) {
        return jsonResp(403, { error: recCheck.error, upgradeRequired: Boolean(recCheck.upgradeRequired) });
      }
    }
    const ownerAccountId = tenantAccountId || '';
    const defaultClientName = tenantAccountId ? (edgeSession?.holder || 'Hosted Workspace') : 'Website';
    await db
      .prepare(`
        INSERT INTO forms (
          id, slug, account_id, name, client_name, theme_preset, email_recipients, allowed_origins, redirect_url,
          enable_honeypot, send_autoresponse, autoresponse_subject, autoresponse_body, rate_limit_per_hour,
          is_active, fields_json, config_json, submit_label, multi_step, review_gate_url
        ) VALUES (?, ?, ?, ?, ?, 'teagee', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
      `)
      .bind(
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
      )
      .run();
    const created = await getFormByIdOrSlug(db, id, ownerAccountId);
    return jsonResp(201, { form: await hydrateForm(db, created, false) });
  }

  // QR SVG: GET /api/forms/:id/qr.svg
  const qrMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/qr\.svg$/);
  if (qrMatch && method === 'GET') {
    const form = await getFormByIdOrSlug(db, qrMatch[1], tenantAccountId || '');
    if (!form || !canAccessForm(form)) return jsonResp(404, { error: 'Form not found' });
    const hydrated = await hydrateForm(db, form, false);
    const svg = generateQrSvg(`${baseUrl}/f/${encodeURIComponent(hydrated.slug)}`, { size: 240 });
    return new Response(svg, { status: 200, headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
  }

  // Live Builder Preview HTML: POST /api/forms/:id/preview-html
  const previewMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/preview-html$/);
  if (previewMatch && method === 'POST') {
    const form = await getFormByIdOrSlug(db, previewMatch[1], tenantAccountId || '');
    if (!form || !canAccessForm(form)) return jsonResp(404, { error: 'Form not found' });
    const body = await request.json().catch(() => ({}));
    const existingHydrated = await hydrateForm(db, form, true);
    const mergedCfg = await mergeFormConfigUpdate(existingHydrated.config, body, body.name || form.name);
    const ws = await getWorkspaceForAccount(db, form.account_id || '', '', env);
    const policy = await evaluateAccountPolicy(db, form.account_id || '', env, ws);
    const html = renderPublicFormPage({
      form: { ...form, name: body.name || form.name },
      config: mergedCfg,
      workspace: ws,
      baseUrl,
      embedded: true,
      unlocked: true,
      removeBranding: policy.removeBranding,
    });
    return jsonResp(200, { html });
  }

  // Live Webhook Test: POST /api/forms/:id/test-webhook
  const testWhMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/test-webhook$/);
  if (testWhMatch && method === 'POST') {
    const form = await getFormByIdOrSlug(db, testWhMatch[1], tenantAccountId || '');
    if (!form || !canAccessForm(form)) return jsonResp(404, { error: 'Form not found' });
    const body = await request.json().catch(() => ({}));
    const hydrated = await hydrateForm(db, form, true);
    const hook = body.hook?.url ? body.hook : hydrated.config.destinations.webhooks.find((w) => w.id === body.hookId);
    if (!hook || !hook.url) return jsonResp(400, { ok: false, error: 'Missing webhook URL' });
    const samplePayload = buildWebhookPayload(hook.format || 'generic', {
      form: { id: form.id, slug: hydrated.slug, name: form.name },
      submissionId: `test_${crypto.randomUUID().slice(0, 8)}`,
      fields: { name: 'Test Contact', email: 'test@askforms.app', message: 'Connectivity check from AskForms.' },
      meta: { origin: baseUrl, timestamp: new Date().toISOString() },
    });
    const res = await dispatchWebhookWithRetry(hook, samplePayload, 1);
    return jsonResp(200, res);
  }

  // Live Email Test: POST /api/forms/:id/test-email
  const testEmailMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)\/test-email$/);
  if (testEmailMatch && method === 'POST') {
    const form = await getFormByIdOrSlug(db, testEmailMatch[1], tenantAccountId || '');
    if (!form || !canAccessForm(form)) return jsonResp(404, { error: 'Form not found' });
    const body = await request.json().catch(() => ({}));
    const hydrated = await hydrateForm(db, form, true);
    const ws = await getWorkspace(db, '', env);
    const emailCfg = {
      ...hydrated.config.destinations.email,
      ...(body.emailCfg || {}),
    };
    if (!emailCfg.apiKey) emailCfg.apiKey = hydrated.config.destinations.email.apiKey || ws.resend_api_key || '';
    if (!emailCfg.from) emailCfg.from = `${ws.brand_name || 'AskForms'} <${ws.mail_from || 'onboarding@resend.dev'}>`;

    const sampleFields = { name: 'Test Contact', email: 'test@askforms.app', message: 'Live destination email test.' };
    const meta = { formName: form.name, submissionId: `test_${crypto.randomUUID().slice(0, 8)}`, origin: baseUrl, timestamp: new Date().toISOString(), subject: `Test: ${form.name}` };
    const attachments = [];
    if (emailCfg.attachPdf) {
      const pdfBytes = generateSubmissionPdf({ formName: form.name, brandName: ws.brand_name, submittedAt: meta.timestamp, fields: hydrated.config.fields, values: sampleFields });
      attachments.push({ filename: `${hydrated.slug}-test.pdf`, contentType: 'application/pdf', size: pdfBytes.byteLength, base64: pdfBytesToBase64(pdfBytes) });
    }
    const res = await dispatchEmailStateless(emailCfg, {
      subject: meta.subject,
      html: renderNotificationEmailHtml({ form, config: hydrated.config, workspace: ws, fields: sampleFields, attachments, meta }),
      text: renderNotificationEmailText({ form, fields: sampleFields, attachments, meta }),
      replyTo: 'test@askforms.app',
      attachments,
    });
    return jsonResp(200, res);
  }

  const formMatch = pathname.match(/^\/api\/forms\/([a-zA-Z0-9_-]+)$/);
  if (formMatch) {
    const formId = formMatch[1];
    const form = await getFormByIdOrSlug(db, formId, tenantAccountId || '');
    if (!form || !canAccessForm(form)) return jsonResp(404, { error: 'Form not found' });

    if (method === 'GET') {
      const hydrated = await hydrateForm(db, form, false);
      return jsonResp(200, { form: hydrated, webhooks: hydrated.config.destinations.webhooks });
    }

    if (method === 'PATCH') {
      const body = await request.json().catch(() => ({}));
      const existingHydrated = await hydrateForm(db, form, true);
      const nextConfig = await mergeFormConfigUpdate(existingHydrated.config, body, body.name ?? form.name);

      if (nextConfig.slug !== existingHydrated.slug) {
        const clash = await db.prepare('SELECT id FROM forms WHERE (slug = ? OR id = ?) AND id != ?').bind(nextConfig.slug, nextConfig.slug, form.id).first();
        if (clash) return jsonResp(409, { error: `Slug "${nextConfig.slug}" is already in use.` });
      }

      if (tenantAccountId && (nextConfig.destinations?.email?.to || nextConfig.destinations?.email?.cc)) {
        const policy = await evaluateAccountPolicy(db, tenantAccountId, env);
        const acctRow = await db.prepare('SELECT email FROM accounts WHERE id = ? LIMIT 1').bind(tenantAccountId).first().catch(() => null);
        const otherRows = await db
          .prepare('SELECT email_recipients, config_json FROM forms WHERE account_id = ? AND id != ? AND COALESCE(is_archived, 0) = 0')
          .bind(tenantAccountId, form.id)
          .all()
          .catch(() => ({ results: [] }));
        const otherEmails = (otherRows?.results || []).flatMap((r) => {
          let cc = '';
          try {
            cc = JSON.parse(r.config_json || '{}')?.destinations?.email?.cc || '';
          } catch {}
          return [r.email_recipients || '', cc].filter(Boolean);
        });
        const recCheck = validateRecipientEmailDomains({
          to: nextConfig.destinations?.email?.to || '',
          cc: nextConfig.destinations?.email?.cc || '',
          accountEmail: acctRow?.email || edgeSession?.email || '',
          otherFormEmails: otherEmails,
          policy,
        });
        if (!recCheck.ok) {
          return jsonResp(403, { error: recCheck.error, upgradeRequired: Boolean(recCheck.upgradeRequired) });
        }
      }

      await db
        .prepare(`
          UPDATE forms SET
            slug = ?, name = ?, client_name = ?, theme_preset = ?, email_recipients = ?, allowed_origins = ?, redirect_url = ?,
            enable_honeypot = ?, send_autoresponse = ?, autoresponse_subject = ?, autoresponse_body = ?, rate_limit_per_hour = ?,
            is_active = ?, is_archived = ?, fields_json = ?, config_json = ?, submit_label = ?, multi_step = ?, review_gate_url = ?
          WHERE id = ?
        `)
        .bind(
          nextConfig.slug,
          body.name ?? form.name,
          body.client_name ?? form.client_name,
          body.theme_preset ?? form.theme_preset,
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
        )
        .run();

      const updated = await getFormByIdOrSlug(db, form.id, tenantAccountId || '');
      return jsonResp(200, { form: await hydrateForm(db, updated, false) });
    }

    if (method === 'DELETE') {
      await db.prepare('DELETE FROM forms WHERE id = ?').bind(form.id).run();
      return jsonResp(200, { deleted: true });
    }
  }

  if ((pathname === '/hub.js' || pathname === '/widget.js') && method === 'GET') {
    const assetRes = await next();
    const headers = new Headers(assetRes.headers);
    headers.set('Cache-Control', 'no-cache, must-revalidate');
    headers.set('Access-Control-Allow-Origin', '*');
    return new Response(assetRes.body, { status: assetRes.status, headers });
  }

  return next();
}
