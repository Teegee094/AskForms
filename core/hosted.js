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

export const HOSTED_PLANS = {
  free: {
    id: 'free',
    label: 'Free',
    monthlyAud: 0,
    annualAud: 0,
    maxForms: 3,
    monthlyLimit: 250,
    maxDomains: 0,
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
    removeBranding: true,
  },
};

export function getHostedPlanConfig(rawPlan = 'starter') {
  const key = String(rawPlan || 'starter').trim().toLowerCase();
  if (key === 'free' || key === 'hosted_free') return HOSTED_PLANS.free;
  if (key === 'unlimited' || key === 'hosted_unlimited' || key === 'pro') return HOSTED_PLANS.unlimited;
  return HOSTED_PLANS.starter;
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
      plan: 'self_hosted',
      removeBranding: workspace.remove_branding !== false,
      quotaExceeded: false,
      used: 0,
      limit: null,
      maxForms: null,
      maxDomains: null,
      usageMonth,
    };
  }

  // Hosted Subscription: Free / Starter / Unlimited
  const planCfg = getHostedPlanConfig(subscription?.plan || 'starter');
  const used = subscription?.usage_month === usageMonth ? Number(subscription.submissions_count || 0) : 0;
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
    usageMonth,
  };
}
