/**
 * Tier 2 Hosted Multi-Tenant Policy, Monthly Counter & Custom Domain Helpers
 * Zero Node-only imports — runs identically on Cloudflare Workers and Node 22+.
 */

import { signToken, timingSafeEqual, verifyToken } from './crypto.js';

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamail.org',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'maildrop.cc',
  'fakeinbox.com',
  'throwawaymail.com',
  'mohmal.com',
]);

export function extractEmailDomain(rawEmail = '') {
  const email = String(rawEmail || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return '';
  return email.split('@')[1] || '';
}

export function isDisposableEmailDomain(domain = '') {
  return DISPOSABLE_EMAIL_DOMAINS.has(String(domain || '').trim().toLowerCase());
}

export async function createMagicLinkToken({ email = '', accountId = '', nonce = '', sv = 1 }, secret) {
  return signToken(
    {
      purpose: 'magic_login',
      email: String(email || '').trim().toLowerCase(),
      accountId: String(accountId || ''),
      nonce: String(nonce || ''),
      sv: Number(sv || 1),
    },
    secret,
    900 // 15 minutes
  );
}

export async function verifyMagicLinkToken(token, secret, expectedNonce = '') {
  const payload = await verifyToken(String(token || ''), secret);
  if (!payload || payload.purpose !== 'magic_login') return null;
  if (!expectedNonce || !payload.nonce || !timingSafeEqual(String(payload.nonce), String(expectedNonce))) {
    return null;
  }
  return payload;
}

export function currentUsageMonth(now = new Date()) {
  const iso = (now instanceof Date ? now : new Date(now)).toISOString();
  return iso.slice(0, 7);
}

export function validateCustomHostname(rawHost = '') {
  const cleaned = String(rawHost || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]
    .replace(/\.$/, '');

  if (!cleaned || cleaned.length > 253) return '';
  if (cleaned === 'localhost' || cleaned.endsWith('.local') || /^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned)) {
    return '';
  }
  if (!cleaned.includes('.')) return '';
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export const CONSUMER_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
]);

export function parseRecipientEmails(raw = '') {
  return String(raw || '')
    .split(/[,;\n]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s));
}

export const HOSTED_PLANS = {
  free: {
    id: 'free',
    label: 'Free',
    monthlyAud: 0,
    annualAud: 0,
    maxForms: 3,
    monthlyLimit: 250,
    maxDomains: 0,
    maxRecipientDomains: 1,
    removeBranding: false,
  },
  starter: {
    id: 'starter',
    label: 'Starter',
    monthlyAud: 19,
    annualAud: 199,
    maxForms: null,
    monthlyLimit: 2500,
    maxDomains: 1,
    maxRecipientDomains: 1,
    removeBranding: true,
  },
  unlimited: {
    id: 'unlimited',
    label: 'Unlimited',
    monthlyAud: 39,
    annualAud: 399,
    maxForms: null,
    monthlyLimit: 50000,
    maxDomains: 5,
    maxRecipientDomains: 5,
    removeBranding: true,
  },
};

export function getHostedPlanConfig(rawPlan = 'starter') {
  const key = String(rawPlan || 'starter').trim().toLowerCase();
  if (key === 'free' || key === 'hosted_free') return HOSTED_PLANS.free;
  if (key === 'unlimited' || key === 'hosted_unlimited' || key === 'pro') return HOSTED_PLANS.unlimited;
  return HOSTED_PLANS.starter;
}

export const DEFAULT_ADMIN_UNLIMITED_EMAILS = ['admin@teageelabs.com'];

export function isAdminUnlimitedEmail(email = '', extraEmails = '') {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return false;
  const set = new Set(DEFAULT_ADMIN_UNLIMITED_EMAILS);
  for (const item of String(extraEmails || '').split(',')) {
    const trimmed = item.trim().toLowerCase();
    if (trimmed) set.add(trimmed);
  }
  return set.has(clean);
}

export function evaluateHostedPolicy({
  formAccountId = '',
  accountEmail = '',
  subscription = null,
  workspace = {},
  adminEmails = '',
  now = new Date(),
} = {}) {
  const usageMonth = currentUsageMonth(now);
  const accId = String(formAccountId || '').trim();

  // Tier 1 Self-Hosted: unlimited volume, branding controlled by workspace/env default (white-label by default)
  if (!accId) {
    return {
      isHosted: false,
      active: true,
      plan: 'self_hosted',
      removeBranding: workspace.remove_branding !== false,
      quotaExceeded: false,
      used: 0,
      limit: null,
      maxForms: null,
      maxDomains: null,
      maxRecipientDomains: null,
      usageMonth,
    };
  }

  const used = subscription?.usage_month === usageMonth ? Number(subscription.submissions_count || 0) : 0;

  // Owner / Admin Unlimited Tier (complimentary full access, AskForms branding kept on unless toggled off)
  if (isAdminUnlimitedEmail(accountEmail, adminEmails)) {
    const removeBranding = Boolean(workspace.remove_branding === true || Number(subscription?.remove_branding) === 1);
    return {
      isHosted: true,
      isAdminTier: true,
      active: true,
      plan: 'unlimited',
      planLabel: 'Admin Unlimited',
      status: 'active',
      removeBranding,
      quotaExceeded: false,
      used,
      limit: 999999,
      maxForms: null,
      maxDomains: 25,
      maxRecipientDomains: null,
      usageMonth,
    };
  }

  // Hosted Subscription: Free / Starter / Unlimited
  const planCfg = getHostedPlanConfig(subscription?.plan || 'starter');
  const limit = Number(subscription?.monthly_limit ?? planCfg.monthlyLimit);
  const status = String(subscription?.status || 'active').toLowerCase();
  const active = Boolean(subscription && (status === 'active' || status === 'trialing'));
  const removeBranding = Boolean(active && Number(subscription.remove_branding) === 1);
  const quotaExceeded = !active || (limit > 0 && used >= limit);

  return {
    isHosted: true,
    active,
    plan: planCfg.id,
    planLabel: planCfg.label,
    status,
    removeBranding,
    quotaExceeded,
    used,
    limit,
    maxForms: planCfg.maxForms,
    maxDomains: planCfg.maxDomains,
    maxRecipientDomains: planCfg.maxRecipientDomains,
    usageMonth,
  };
}

export function validateRecipientEmailDomains({
  to = '',
  cc = '',
  accountEmail = '',
  otherFormEmails = [],
  policy = {},
} = {}) {
  if (!policy?.isHosted || policy.isAdminTier || policy.maxRecipientDomains === null || policy.maxRecipientDomains === undefined) {
    return { ok: true, domains: [] };
  }
  const incomingEmails = [...parseRecipientEmails(to), ...parseRecipientEmails(cc)];
  if (incomingEmails.length === 0) return { ok: true, domains: [] };

  const cleanAccountEmail = String(accountEmail || '').trim().toLowerCase();
  const accountDomain = extractEmailDomain(cleanAccountEmail);
  const isConsumerAcct = CONSUMER_EMAIL_DOMAINS.has(accountDomain);

  // Free tier: must match the account's own email domain (or exact email if consumer Gmail/Outlook)
  if (policy.plan === 'free') {
    for (const em of incomingEmails) {
      const dom = extractEmailDomain(em);
      if (isConsumerAcct) {
        if (em !== cleanAccountEmail) {
          return {
            ok: false,
            upgradeRequired: true,
            error: `Free plan only delivers form emails to your account address (${cleanAccountEmail}). Upgrade to Starter or Unlimited to route forms to other emails or domains.`,
          };
        }
      } else if (accountDomain && dom !== accountDomain) {
        return {
          ok: false,
          upgradeRequired: true,
          error: `Free plan only allows receiving form emails on your account domain (@${accountDomain}). Upgrade to Unlimited (up to 5 domains) to route forms to other domains.`,
        };
      }
    }
    return { ok: true, domains: accountDomain ? [accountDomain] : [] };
  }

  // Starter (1 domain) & Unlimited (5 domains): count distinct business recipient domains across workspace
  const maxDoms = Number(policy.maxRecipientDomains || 1);
  const usedDomains = new Set();
  const considerEmail = (em) => {
    const dom = extractEmailDomain(em);
    if (!dom) return;
    // Allow the account's own personal consumer email without consuming a business domain slot
    if (isConsumerAcct && em === cleanAccountEmail) return;
    usedDomains.add(dom);
  };
  for (const rawList of otherFormEmails || []) {
    for (const em of parseRecipientEmails(rawList)) considerEmail(em);
  }
  for (const em of incomingEmails) considerEmail(em);

  if (usedDomains.size > maxDoms) {
    return {
      ok: false,
      upgradeRequired: true,
      error: `Your ${policy.planLabel || 'current'} plan supports up to ${maxDoms} recipient email ${maxDoms === 1 ? 'domain' : 'domains'} across your forms (${Array.from(usedDomains).slice(0, 5).join(', ')}). Upgrade to Unlimited for up to 5 domains.`,
    };
  }
  return { ok: true, domains: Array.from(usedDomains) };
}
