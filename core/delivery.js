/**
 * Stripe Checkout / Webhook Verification & GitHub Private Repo Delivery
 * Zero Node-only imports — runs identically on Cloudflare Workers and Node 22+.
 */

import { hmacSha256Hex, signToken, timingSafeEqual, verifyToken } from './crypto.js';

export const ASKFORMS_STRIPE_PRICES = {
  starter_month: 'price_1UlwotIDAHKytyqVhFAtcnhN',
  starter_year: 'price_1UlwouIDAHKytyqVhIwWoLfX',
  unlimited_month: 'price_1UlwouIDAHKytyqVQYVoSjdG',
  unlimited_year: 'price_1UlwouIDAHKytyqV059ZpCld',
};

export function resolveTierFromStripePriceId(priceId, env = {}) {
  const id = String(priceId || '').trim();
  if (!id) return null;
  const starterIds = new Set([
    ASKFORMS_STRIPE_PRICES.starter_month,
    ASKFORMS_STRIPE_PRICES.starter_year,
    String(env.STRIPE_PRICE_STARTER_MONTHLY || '').trim(),
    String(env.STRIPE_PRICE_STARTER_ANNUAL || '').trim(),
  ].filter(Boolean));
  const unlimitedIds = new Set([
    ASKFORMS_STRIPE_PRICES.unlimited_month,
    ASKFORMS_STRIPE_PRICES.unlimited_year,
    String(env.STRIPE_PRICE_UNLIMITED_MONTHLY || '').trim(),
    String(env.STRIPE_PRICE_UNLIMITED_ANNUAL || '').trim(),
  ].filter(Boolean));
  if (unlimitedIds.has(id)) return 'unlimited';
  if (starterIds.has(id)) return 'starter';
  return null;
}

export async function verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret, toleranceSec = 300) {
  const secret = String(webhookSecret || '').trim();
  const header = String(sigHeader || '').trim();
  if (!secret || !header) return false;

  const parts = header.split(',').map((s) => s.trim());
  let timestamp = '';
  const signatures = [];
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k === 't') timestamp = v;
    else if (k === 'v1') signatures.push(v);
  }

  if (!timestamp || signatures.length === 0) return false;
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;

  if (toleranceSec > 0) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSec - tsNum) > toleranceSec) return false;
  }

  const expectedHex = await hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  return signatures.some((sig) => timingSafeEqual(sig.toLowerCase(), expectedHex.toLowerCase()));
}

export async function createDeliveryToken({ sessionId = '', domain = '', holder = '', email = '' }, secret) {
  return signToken(
    {
      purpose: 'repo_delivery',
      sessionId: String(sessionId || ''),
      domain: String(domain || ''),
      holder: String(holder || ''),
      email: String(email || '').toLowerCase(),
    },
    secret,
    259200 // 72 hours
  );
}

export async function verifyDeliveryToken(token, secret) {
  const payload = await verifyToken(String(token || ''), secret);
  if (!payload || payload.purpose !== 'repo_delivery') return null;
  return payload;
}

export function buildCloudflareDeployUrl(repoHtmlUrl) {
  return `https://deploy.workers.cloudflare.com/?url=${encodeURIComponent(String(repoHtmlUrl || '').trim())}`;
}

export async function createStripeCheckoutSession({
  plan = 'starter',
  interval = 'month',
  domain = '',
  holder = '',
  email = '',
  removeBranding = false,
  embedded = false,
  baseUrl = '',
  env = {},
} = {}) {
  const stripeKey = String(env.STRIPE_API_KEY || '').trim();
  if (!stripeKey) {
    return { ok: false, status: 400, error: 'STRIPE_API_KEY is not configured.' };
  }

  const rawPlan = String(plan || 'starter').trim().toLowerCase();
  const isSelfHosted = rawPlan === 'self-hosted';
  const tier = rawPlan === 'unlimited' || rawPlan === 'hosted_unlimited' ? 'unlimited' : 'starter';
  const billingInterval = String(interval || 'month').toLowerCase() === 'year' ? 'year' : 'month';
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanHolder = String(holder || domain || 'Workspace').trim();
  const cleanDomain = String(domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0];
  const publishableKey = String(env.STRIPE_PUBLISHABLE_KEY || '').trim();
  const useEmbedded = Boolean(embedded && publishableKey && !isSelfHosted);

  const params = new URLSearchParams();
  if (cleanEmail) params.set('customer_email', cleanEmail);

  if (!isSelfHosted) {
    const isUnlimited = tier === 'unlimited';
    const isAnnual = billingInterval === 'year';
    const amountAud = isUnlimited
      ? isAnnual
        ? Number(env.HOSTED_UNLIMITED_ANNUAL_AUD || 399)
        : Number(env.HOSTED_UNLIMITED_MONTHLY_AUD || 39)
      : isAnnual
        ? Number(env.HOSTED_STARTER_ANNUAL_AUD || 199)
        : Number(env.HOSTED_STARTER_MONTHLY_AUD || 19);

    const priceId = isUnlimited
      ? String(isAnnual ? env.STRIPE_PRICE_UNLIMITED_ANNUAL || ASKFORMS_STRIPE_PRICES.unlimited_year : env.STRIPE_PRICE_UNLIMITED_MONTHLY || ASKFORMS_STRIPE_PRICES.unlimited_month).trim()
      : String(isAnnual ? env.STRIPE_PRICE_STARTER_ANNUAL || ASKFORMS_STRIPE_PRICES.starter_year : env.STRIPE_PRICE_STARTER_MONTHLY || ASKFORMS_STRIPE_PRICES.starter_month).trim();

    let appOrigin = baseUrl;
    try {
      const h = new URL(baseUrl).hostname.toLowerCase();
      if (h === 'askforms.app' || h === 'www.askforms.app' || h === 'workspace.askforms.app') {
        appOrigin = 'https://workspace.askforms.app';
      }
    } catch {}

    params.set('mode', 'subscription');
    params.set('allow_promotion_codes', 'true');
    if (useEmbedded) {
      params.set('ui_mode', 'embedded_page');
      params.set('return_url', `${appOrigin}/app?subscribed=1&plan=${tier}&session_id={CHECKOUT_SESSION_ID}`);
    } else {
      params.set('success_url', `${appOrigin}/app?subscribed=1&plan=${tier}&session_id={CHECKOUT_SESSION_ID}`);
      params.set('cancel_url', `${appOrigin}/app`);
    }
    params.set('metadata[plan]', 'hosted');
    params.set('metadata[tier]', tier);
    params.set('metadata[interval]', billingInterval);
    params.set('metadata[holder]', cleanHolder);
    params.set('metadata[email]', cleanEmail);
    params.set('metadata[remove_branding]', 'true');

    if (priceId) {
      params.set('line_items[0][price]', priceId);
      params.set('line_items[0][quantity]', '1');
    } else {
      params.set('line_items[0][price_data][currency]', 'aud');
      params.set('line_items[0][price_data][recurring][interval]', billingInterval);
      params.set('line_items[0][price_data][unit_amount]', String(Math.round(amountAud * 100)));
      params.set(
        'line_items[0][price_data][product_data][name]',
        isUnlimited ? 'AskForms Unlimited' : 'AskForms Starter'
      );
      params.set(
        'line_items[0][price_data][product_data][description]',
        isUnlimited
          ? 'Unlimited forms & submissions (fair use), zero branding, up to 5 custom domains'
          : 'Unlimited forms, 2,500 submissions/mo, zero branding, 1 custom domain'
      );
      params.set('line_items[0][price_data][product_data][tax_code]', String(env.STRIPE_TAX_CODE || 'txcd_10103001').trim());
      params.set('line_items[0][quantity]', '1');
    }
  } else {
    if (!cleanDomain || !cleanDomain.includes('.')) {
      return { ok: false, status: 400, error: 'Enter a valid domain such as forms.yourcompany.com' };
    }
    const oneTimeAud = Number(env.LICENSE_PRICE_AUD || 149);
    const priceSelfHosted = String(env.STRIPE_PRICE_SELF_HOSTED || '').trim();
    params.set('mode', 'payment');
    params.set('success_url', `${baseUrl}/self-hosted-guide?session_id={CHECKOUT_SESSION_ID}`);
    params.set('cancel_url', `${baseUrl}/#pricing`);
    params.set('metadata[plan]', 'self-hosted');
    params.set('metadata[domain]', cleanDomain);
    params.set('metadata[holder]', cleanHolder);
    params.set('metadata[email]', cleanEmail);

    if (priceSelfHosted) {
      params.set('line_items[0][price]', priceSelfHosted);
      params.set('line_items[0][quantity]', '1');
    } else {
      params.set('line_items[0][price_data][currency]', 'aud');
      params.set('line_items[0][price_data][unit_amount]', String(Math.round(oneTimeAud * 100)));
      params.set('line_items[0][price_data][product_data][name]', `AskForms Self-Hosted License (${cleanDomain})`);
      params.set('line_items[0][price_data][product_data][description]', 'Lifetime white-label self-hosted forms repository & license');
      params.set('line_items[0][price_data][product_data][tax_code]', String(env.STRIPE_TAX_CODE || 'txcd_10103001').trim());
      params.set('line_items[0][quantity]', '1');
    }
  }

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (useEmbedded ? !data.client_secret : !data.url)) {
    return {
      ok: false,
      status: 400,
      error: data?.error?.message || 'Unable to start Stripe Checkout.',
    };
  }

  return {
    ok: true,
    status: 200,
    embedded: useEmbedded,
    ...(useEmbedded ? { clientSecret: data.client_secret, publishableKey } : { checkoutUrl: data.url }),
    sessionId: data.id,
    plan: isSelfHosted ? 'self-hosted' : tier,
  };
}

async function ghRequest(url, token, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'AskForms-Delivery/2.0',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {}
  return { ok: res.ok, status: res.status, data: json, text };
}

export async function provisionPrivateRepoCopy({
  buyerToken,
  repoName = 'askforms-site',
  description = 'Self-hosted AskForms instance provisioned by AskForms Delivery',
  templateOwner,
  templateRepo,
  templateToken,
  apiBase = 'https://api.github.com',
} = {}) {
  if (!buyerToken) throw new Error('Missing buyer GitHub OAuth token.');
  if (!templateOwner || !templateRepo) throw new Error('Missing GITHUB_TEMPLATE_OWNER / GITHUB_TEMPLATE_REPO.');

  const safeRepoName =
    String(repoName || 'askforms-site')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'askforms-site';

  const cleanBase = String(apiBase || 'https://api.github.com').replace(/\/$/, '');
  const srcToken = templateToken || buyerToken;

  // 1. Create buyer's private destination repository
  const created = await ghRequest(`${cleanBase}/user/repos`, buyerToken, {
    method: 'POST',
    body: JSON.stringify({
      name: safeRepoName,
      private: true,
      auto_init: true,
      description,
    }),
  });
  if (!created.ok || !created.data?.full_name) {
    throw new Error(created.data?.message || `Unable to create private repo (${created.status})`);
  }

  const fullName = created.data.full_name;
  const htmlUrl = created.data.html_url || `https://github.com/${fullName}`;
  const cloneUrl = created.data.clone_url || `${htmlUrl}.git`;
  const targetBranch = created.data.default_branch || 'main';

  // Wait briefly / inspect initial commit ref on destination repository
  const refRes = await ghRequest(`${cleanBase}/repos/${fullName}/git/ref/heads/${encodeURIComponent(targetBranch)}`, buyerToken);
  const parentCommitSha = refRes.ok ? refRes.data?.object?.sha : '';

  // 2. Read private template repository tree recursively
  const treeRes = await ghRequest(`${cleanBase}/repos/${templateOwner}/${templateRepo}/git/trees/HEAD?recursive=1`, srcToken);
  if (!treeRes.ok || !Array.isArray(treeRes.data?.tree)) {
    throw new Error(treeRes.data?.message || `Unable to read template tree (${treeRes.status})`);
  }
  const sourceBlobs = treeRes.data.tree.filter((item) => item.type === 'blob' && item.path && item.sha);

  // 3. Copy blobs cleanly in bounded batches (preserves text and binary assets)
  const targetTreeItems = [];
  const BATCH_SIZE = 8;
  for (let i = 0; i < sourceBlobs.length; i += BATCH_SIZE) {
    const slice = sourceBlobs.slice(i, i + BATCH_SIZE);
    const copied = await Promise.all(
      slice.map(async (item) => {
        const srcBlob = await ghRequest(`${cleanBase}/repos/${templateOwner}/${templateRepo}/git/blobs/${item.sha}`, srcToken);
        if (!srcBlob.ok || !srcBlob.data?.content) {
          throw new Error(`Failed reading template blob ${item.path}`);
        }
        const dstBlob = await ghRequest(`${cleanBase}/repos/${fullName}/git/blobs`, buyerToken, {
          method: 'POST',
          body: JSON.stringify({
            content: srcBlob.data.content.replace(/\n/g, ''),
            encoding: srcBlob.data.encoding || 'base64',
          }),
        });
        if (!dstBlob.ok || !dstBlob.data?.sha) {
          throw new Error(`Failed creating buyer blob ${item.path}`);
        }
        return {
          path: item.path,
          mode: item.mode || '100644',
          type: 'blob',
          sha: dstBlob.data.sha,
        };
      })
    );
    targetTreeItems.push(...copied);
  }

  // 4. Create root Git tree + commit + advance branch ref
  const newTreeRes = await ghRequest(`${cleanBase}/repos/${fullName}/git/trees`, buyerToken, {
    method: 'POST',
    body: JSON.stringify({ tree: targetTreeItems }),
  });
  if (!newTreeRes.ok || !newTreeRes.data?.sha) {
    throw new Error(newTreeRes.data?.message || 'Failed to build target Git tree');
  }

  const commitRes = await ghRequest(`${cleanBase}/repos/${fullName}/git/commits`, buyerToken, {
    method: 'POST',
    body: JSON.stringify({
      message: 'Initial AskForms repository setup',
      tree: newTreeRes.data.sha,
      parents: parentCommitSha ? [parentCommitSha] : [],
    }),
  });
  if (!commitRes.ok || !commitRes.data?.sha) {
    throw new Error(commitRes.data?.message || 'Failed to create initial Git commit');
  }

  const updateRefRes = await ghRequest(`${cleanBase}/repos/${fullName}/git/refs/heads/${encodeURIComponent(targetBranch)}`, buyerToken, {
    method: 'PATCH',
    body: JSON.stringify({ sha: commitRes.data.sha, force: true }),
  });
  if (!updateRefRes.ok) {
    throw new Error(updateRefRes.data?.message || 'Failed to update branch ref');
  }

  return {
    ok: true,
    fullName,
    htmlUrl,
    cloneUrl,
    deployUrl: buildCloudflareDeployUrl(htmlUrl),
    filesCopied: targetTreeItems.length,
  };
}
