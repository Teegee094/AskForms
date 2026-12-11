/**
 * Tier 2 Hosted Multi-Tenant Policy, Monthly Counter & Custom Domain Helpers
 * Zero Node-only imports — runs identically on Cloudflare Workers and Node 22+.
 */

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

export function evaluateHostedPolicy({
  formAccountId = '',
  subscription = null,
  workspace = {},
  now = new Date(),
} = {}) {
  const usageMonth = currentUsageMonth(now);
  const accId = String(formAccountId || '').trim();

  // Tier 1 Self-Hosted: unlimited volume, branding controlled by workspace/env default (white-label by default)
  if (!accId) {
    return {
      isHosted: false,
      active: true,
      removeBranding: workspace.remove_branding !== false,
      quotaExceeded: false,
      used: 0,
      limit: null,
      usageMonth,
    };
  }

  // Tier 2 Hosted Subscription: branding badge active unless remove_branding === 1; monthly counter capped at monthly_limit
  const used = subscription?.usage_month === usageMonth ? Number(subscription.submissions_count || 0) : 0;
  const limit = Number(subscription?.monthly_limit ?? 2500);
  const status = String(subscription?.status || 'active').toLowerCase();
  const active = Boolean(subscription && (status === 'active' || status === 'trialing'));
  const removeBranding = Boolean(active && Number(subscription.remove_branding) === 1);
  const quotaExceeded = !active || (limit > 0 && used >= limit);

  return {
    isHosted: true,
    active,
    status,
    removeBranding,
    quotaExceeded,
    used,
    limit,
    usageMonth,
  };
}
