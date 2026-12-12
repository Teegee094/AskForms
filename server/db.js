import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { evaluateLicenseStatus } from './license.js';
import { DEFAULT_FIELDS, normalizeFormConfig, sanitizeConfigForAdmin } from '../core/schema.js';

const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
export const DB_PATH = path.join(DATA_DIR, 'formflow.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS forms (
    id TEXT PRIMARY KEY,
    slug TEXT,
    name TEXT NOT NULL,
    client_name TEXT NOT NULL DEFAULT 'Website',
    theme_preset TEXT NOT NULL DEFAULT 'teagee',
    email_recipients TEXT NOT NULL DEFAULT '',
    allowed_origins TEXT NOT NULL DEFAULT '*',
    redirect_url TEXT NOT NULL DEFAULT '',
    enable_honeypot INTEGER NOT NULL DEFAULT 1,
    send_autoresponse INTEGER NOT NULL DEFAULT 0,
    autoresponse_subject TEXT NOT NULL DEFAULT 'We received your enquiry',
    autoresponse_body TEXT NOT NULL DEFAULT 'Thank you for getting in touch. We will review your enquiry and reply shortly.',
    rate_limit_per_hour INTEGER NOT NULL DEFAULT 120,
    is_active INTEGER NOT NULL DEFAULT 1,
    is_archived INTEGER NOT NULL DEFAULT 0,
    fields_json TEXT NOT NULL DEFAULT '[]',
    config_json TEXT NOT NULL DEFAULT '{}',
    submit_label TEXT NOT NULL DEFAULT 'Send enquiry',
    multi_step INTEGER NOT NULL DEFAULT 0,
    turnstile_site_key TEXT NOT NULL DEFAULT '',
    turnstile_secret_key TEXT NOT NULL DEFAULT '',
    review_gate_url TEXT NOT NULL DEFAULT '',
    forwarded_count INTEGER NOT NULL DEFAULT 0,
    spam_count INTEGER NOT NULL DEFAULT 0,
    delivery_ok_count INTEGER NOT NULL DEFAULT 0,
    delivery_fail_count INTEGER NOT NULL DEFAULT 0,
    last_forwarded_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS webhooks (
    id TEXT PRIMARY KEY,
    form_id TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT 'Webhook',
    target_url TEXT NOT NULL,
    format TEXT NOT NULL DEFAULT 'generic',
    secret_key TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    org_name TEXT NOT NULL DEFAULT 'Workspace',
    session_version INTEGER NOT NULL DEFAULT 1,
    reset_nonce TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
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
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS domains (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL,
    hostname TEXT NOT NULL UNIQUE,
    verified INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
  );

  -- Enforce Zero Form Submission Storage: drop legacy payload tables if present
  DROP TABLE IF EXISTS webhook_logs;
  DROP TABLE IF EXISTS mail_logs;
  DROP TABLE IF EXISTS submissions;
`);

// Safe migrations for pre-existing SQLite databases
const safeMigrations = [
  `ALTER TABLE webhooks ADD COLUMN format TEXT NOT NULL DEFAULT 'generic'`,
  `ALTER TABLE forms ADD COLUMN slug TEXT`,
  `ALTER TABLE forms ADD COLUMN account_id TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE forms ADD COLUMN config_json TEXT NOT NULL DEFAULT '{}'`,
  `ALTER TABLE forms ADD COLUMN fields_json TEXT NOT NULL DEFAULT '[]'`,
  `ALTER TABLE forms ADD COLUMN submit_label TEXT NOT NULL DEFAULT 'Send enquiry'`,
  `ALTER TABLE forms ADD COLUMN multi_step INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE forms ADD COLUMN turnstile_site_key TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE forms ADD COLUMN turnstile_secret_key TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE forms ADD COLUMN review_gate_url TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE forms ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE forms ADD COLUMN forwarded_count INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE forms ADD COLUMN spam_count INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE forms ADD COLUMN delivery_ok_count INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE forms ADD COLUMN delivery_fail_count INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE forms ADD COLUMN last_forwarded_at TEXT`,
];

for (const sql of safeMigrations) {
  try {
    db.exec(sql);
  } catch {
    // Column already exists
  }
}

try {
  db.exec(`UPDATE forms SET slug = id WHERE slug IS NULL OR slug = ''`);
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_forms_slug ON forms(slug)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_forms_account_id ON forms(account_id)`);
} catch {}

export const DEFAULT_ENQUIRY_FIELDS = DEFAULT_FIELDS;

export function parseFormFields(form) {
  return normalizeFormConfig(form).fields;
}

export function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(key, value) {
  db.prepare(`
    INSERT INTO app_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, String(value ?? ''));
}

export function deleteSetting(key) {
  db.prepare('DELETE FROM app_settings WHERE key = ?').run(key);
}

export function getOrCreateSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  let secret = getSetting('session_secret');
  if (!secret) {
    secret = crypto.randomBytes(32).toString('hex');
    setSetting('session_secret', secret);
  }
  return secret;
}

try {
  const existingBrand = db.prepare(`SELECT value FROM app_settings WHERE key = 'brand_name'`).get();
  if (existingBrand && (existingBrand.value === 'FormsFlow' || existingBrand.value === 'FormFlow')) {
    db.prepare(`UPDATE app_settings SET value = 'AskForms' WHERE key = 'brand_name'`).run();
  }
  const existingAccent = db.prepare(`SELECT value FROM app_settings WHERE key = 'accent_color'`).get();
  if (existingAccent && existingAccent.value === '#718096') {
    db.prepare(`UPDATE app_settings SET value = '#14383e' WHERE key = 'accent_color'`).run();
  }
} catch {}

export function getWorkspaceConfig(requestOriginOrReferer = '') {
  const resendKey = getSetting('resend_api_key', process.env.RESEND_API_KEY || '');
  const licenseKey = getSetting('license_key', process.env.ASKFORMS_LICENSE_KEY || '');
  const totalsRow = db
    .prepare('SELECT COALESCE(SUM(forwarded_count), 0) AS total_forwarded FROM forms')
    .get();
  const totalForwarded = Number(totalsRow?.total_forwarded || 0);
  const license = evaluateLicenseStatus(licenseKey, totalForwarded, requestOriginOrReferer);

  return {
    brand_name: getSetting('brand_name', process.env.BRAND_NAME || 'AskForms'),
    website_url: getSetting('website_url', process.env.BRAND_WEBSITE_URL || ''),
    support_email: getSetting('support_email', process.env.SUPPORT_EMAIL || ''),
    license_holder: license.isLicensed ? license.holder : getSetting('license_holder', process.env.LICENSE_HOLDER || 'Self-Hosted'),
    license_key_preview: licenseKey ? `${licenseKey.slice(0, 14)}••••${licenseKey.slice(-8)}` : '',
    has_license_key: Boolean(licenseKey),
    license,
    logo_url: getSetting('logo_url', process.env.BRAND_LOGO_URL || ''),
    accent_color: getSetting('accent_color', process.env.BRAND_ACCENT || '#14383e'),
    accent_text_color: getSetting('accent_text_color', process.env.BRAND_ACCENT_TEXT || '#ffffff'),
    bg_color: getSetting('bg_color', process.env.BRAND_BG || '#eef4f6'),
    surface_color: getSetting('surface_color', process.env.BRAND_SURFACE || '#ffffff'),
    font_preset: getSetting('font_preset', process.env.BRAND_FONT || 'minimal'),
    radius_preset: getSetting('radius_preset', process.env.BRAND_RADIUS || 'balanced'),
    thanks_heading: getSetting('thanks_heading', 'Submission received'),
    thanks_body: getSetting(
      'thanks_body',
      'Thank you for getting in touch. Your submission has been forwarded directly to our team.'
    ),
    email_footer: getSetting('email_footer', ''),
    remove_branding: getSetting('remove_branding', process.env.REMOVE_BRANDING || 'true') === 'true',
    email_provider: getSetting('email_provider', resendKey ? 'resend' : 'local'),
    mail_from: getSetting('mail_from', process.env.MAIL_FROM || 'forms@yourdomain.com.au'),
    smtp_relay_url: getSetting('smtp_relay_url', ''),
    default_webhook_url: getSetting('default_webhook_url', ''),
    admin_email: getSetting('admin_email', ''),
    has_resend_key: Boolean(resendKey),
    resend_api_key_preview: resendKey ? `${resendKey.slice(0, 7)}••••${resendKey.slice(-4)}` : '',
    auth_enabled: true,
    auth_from_env: Boolean((process.env.ADMIN_PASSWORD || '').trim()),
    setup_completed: getSetting('admin_setup_completed', getSetting('setup_completed', 'false')) === 'true',
  };
}

export function getAdminSessionVersion() {
  return Math.max(1, Number(getSetting('admin_session_version', '1')) || 1);
}

export function incrementAdminSessionVersion() {
  const next = getAdminSessionVersion() + 1;
  setSetting('admin_session_version', String(next));
  return next;
}

export function hydrateFormRow(form, includeSecrets = false) {
  if (!form) return null;
  const legacyHooks = db.prepare('SELECT * FROM webhooks WHERE form_id = ? ORDER BY created_at DESC').all(form.id);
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

export function getFormByIdOrSlug(idOrSlug, preferredAccountId = '') {
  if (preferredAccountId) {
    const scoped = db
      .prepare('SELECT * FROM forms WHERE (id = ? OR slug = ?) AND account_id = ? LIMIT 1')
      .get(idOrSlug, idOrSlug, preferredAccountId);
    if (scoped) return scoped;
  }
  return db.prepare('SELECT * FROM forms WHERE id = ? OR slug = ? LIMIT 1').get(idOrSlug, idOrSlug) || null;
}

export function getFormWithCounts(formId, includeSecrets = false) {
  const form = getFormByIdOrSlug(formId);
  return hydrateFormRow(form, includeSecrets);
}

export function listFormsWithCounts(accountId = null) {
  const rows =
    accountId !== null && accountId !== undefined && accountId !== ''
      ? db.prepare('SELECT * FROM forms WHERE account_id = ? ORDER BY created_at ASC').all(accountId)
      : db.prepare('SELECT * FROM forms ORDER BY created_at ASC').all();
  return rows.map((row) => hydrateFormRow(row, false));
}

export function recordStatelessForwardStats(formId, { isSpam = false, deliveryOkCount = 0, deliveryFailCount = 0, timestamp = null }) {
  const ts = timestamp || new Date().toISOString();
  if (isSpam) {
    db.prepare('UPDATE forms SET spam_count = COALESCE(spam_count, 0) + 1 WHERE id = ?').run(formId);
  } else {
    db.prepare(`
      UPDATE forms SET
        forwarded_count = COALESCE(forwarded_count, 0) + 1,
        delivery_ok_count = COALESCE(delivery_ok_count, 0) + ?,
        delivery_fail_count = COALESCE(delivery_fail_count, 0) + ?,
        last_forwarded_at = ?
      WHERE id = ?
    `).run(Number(deliveryOkCount) || 0, Number(deliveryFailCount) || 0, ts, formId);
  }
}

export function getGlobalStats(accountId = null) {
  const sqlBase = `
    SELECT
      SUM(CASE WHEN is_active = 1 AND COALESCE(is_archived, 0) = 0 THEN 1 ELSE 0 END) AS activeForms,
      SUM(CASE WHEN COALESCE(is_archived, 0) = 1 THEN 1 ELSE 0 END) AS archivedForms,
      COUNT(*) AS totalForms,
      COALESCE(SUM(forwarded_count), 0) AS forwardedTotal,
      COALESCE(SUM(spam_count), 0) AS spamBlocked,
      COALESCE(SUM(delivery_ok_count), 0) AS deliveryOk,
      COALESCE(SUM(delivery_fail_count), 0) AS deliveryFail
    FROM forms
  `;
  const row =
    accountId !== null && accountId !== undefined && accountId !== ''
      ? db.prepare(`${sqlBase} WHERE account_id = ?`).get(accountId)
      : db.prepare(sqlBase).get();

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

// Tier 2 Hosted Multi-Tenant Helpers
export function getAccountByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return null;
  return db.prepare('SELECT * FROM accounts WHERE LOWER(email) = ? LIMIT 1').get(normalized) || null;
}

export function getAccountById(id) {
  if (!id) return null;
  return db.prepare('SELECT * FROM accounts WHERE id = ? LIMIT 1').get(id) || null;
}

export function hasFreeAccountForDomain(domain) {
  const clean = String(domain || '').trim().toLowerCase();
  if (!clean) return false;
  const row = db
    .prepare(`
      SELECT a.id FROM accounts a
      JOIN subscriptions s ON s.account_id = a.id
      WHERE LOWER(a.email) LIKE ? AND LOWER(s.plan) = 'free'
      LIMIT 1
    `)
    .get(`%@${clean}`);
  return Boolean(row);
}

export function upsertHostedAccount({ id, email, passwordHash, orgName = 'Workspace' }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanId = String(id || `acc_${crypto.randomBytes(6).toString('hex')}`);
  db.prepare(`
    INSERT INTO accounts (id, email, password_hash, org_name, session_version, reset_nonce)
    VALUES (?, ?, ?, ?, 1, '')
    ON CONFLICT(email) DO UPDATE SET
      password_hash = CASE WHEN excluded.password_hash != '' THEN excluded.password_hash ELSE accounts.password_hash END,
      org_name = excluded.org_name
  `).run(cleanId, cleanEmail, passwordHash, String(orgName || 'Workspace').trim());
  return getAccountByEmail(cleanEmail);
}

export function updateHostedAccountPassword(accountId, passwordHash) {
  db.prepare(`
    UPDATE accounts SET
      password_hash = ?,
      session_version = COALESCE(session_version, 1) + 1,
      reset_nonce = ''
    WHERE id = ?
  `).run(passwordHash, accountId);
  return getAccountById(accountId);
}

export function setHostedAccountResetNonce(accountId, nonce) {
  db.prepare('UPDATE accounts SET reset_nonce = ? WHERE id = ?').run(String(nonce || ''), accountId);
}

export function getSubscriptionByAccountId(accountId) {
  if (!accountId) return null;
  return db.prepare('SELECT * FROM subscriptions WHERE account_id = ? LIMIT 1').get(accountId) || null;
}

export function upsertSubscription({
  id = '',
  accountId,
  stripeCustomerId = '',
  stripeSubscriptionId = '',
  plan = 'hosted_starter',
  status = 'active',
  removeBranding = false,
  monthlyLimit = 2500,
}) {
  const subId = id || `sub_${crypto.randomBytes(6).toString('hex')}`;
  const month = new Date().toISOString().slice(0, 7);
  db.prepare(`
    INSERT INTO subscriptions (
      id, account_id, stripe_customer_id, stripe_subscription_id, plan, status,
      remove_branding, monthly_limit, submissions_count, usage_month, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, datetime('now'))
    ON CONFLICT(account_id) DO UPDATE SET
      stripe_customer_id = CASE WHEN excluded.stripe_customer_id != '' THEN excluded.stripe_customer_id ELSE subscriptions.stripe_customer_id END,
      stripe_subscription_id = CASE WHEN excluded.stripe_subscription_id != '' THEN excluded.stripe_subscription_id ELSE subscriptions.stripe_subscription_id END,
      plan = excluded.plan,
      status = excluded.status,
      remove_branding = excluded.remove_branding,
      monthly_limit = excluded.monthly_limit,
      updated_at = datetime('now')
  `).run(subId, accountId, stripeCustomerId, stripeSubscriptionId, plan, status, removeBranding ? 1 : 0, monthlyLimit, month);
  return getSubscriptionByAccountId(accountId);
}

export function updateSubscriptionBranding(accountId, removeBranding) {
  db.prepare(`UPDATE subscriptions SET remove_branding = ?, updated_at = datetime('now') WHERE account_id = ?`).run(
    removeBranding ? 1 : 0,
    accountId
  );
  return getSubscriptionByAccountId(accountId);
}

export function updateSubscriptionByStripeCustomer(stripeCustomerId, { status, removeBranding }) {
  if (!stripeCustomerId) return null;
  db.prepare(`
    UPDATE subscriptions SET
      status = COALESCE(?, status),
      remove_branding = COALESCE(?, remove_branding),
      updated_at = datetime('now')
    WHERE stripe_customer_id = ? OR stripe_subscription_id = ?
  `).run(
    status ?? null,
    removeBranding === undefined ? null : removeBranding ? 1 : 0,
    stripeCustomerId,
    stripeCustomerId
  );
  return db.prepare('SELECT * FROM subscriptions WHERE stripe_customer_id = ? OR stripe_subscription_id = ? LIMIT 1').get(stripeCustomerId, stripeCustomerId) || null;
}

export function incrementHostedSubmissionCount(accountId, usageMonth) {
  if (!accountId) return;
  db.prepare(`
    UPDATE subscriptions SET
      submissions_count = CASE WHEN usage_month = ? THEN COALESCE(submissions_count, 0) + 1 ELSE 1 END,
      usage_month = ?,
      updated_at = datetime('now')
    WHERE account_id = ?
  `).run(usageMonth, usageMonth, accountId);
}

export function listDomainsByAccount(accountId) {
  if (!accountId) return [];
  return db.prepare('SELECT * FROM domains WHERE account_id = ? ORDER BY created_at DESC').all(accountId);
}

export function getDomainByHostname(hostname) {
  const clean = String(hostname || '').trim().toLowerCase().split(':')[0];
  if (!clean) return null;
  return db.prepare('SELECT * FROM domains WHERE LOWER(hostname) = ? LIMIT 1').get(clean) || null;
}

export function addCustomDomain({ id = '', accountId, hostname }) {
  const domId = id || `dom_${crypto.randomBytes(5).toString('hex')}`;
  db.prepare('INSERT INTO domains (id, account_id, hostname, verified) VALUES (?, ?, ?, 1)').run(domId, accountId, hostname.toLowerCase());
  return db.prepare('SELECT * FROM domains WHERE id = ?').get(domId);
}

export function deleteCustomDomain(id, accountId) {
  db.prepare('DELETE FROM domains WHERE id = ? AND account_id = ?').run(id, accountId);
}
