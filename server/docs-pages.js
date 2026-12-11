/**
 * Shared Brand Kit Marketing Chrome, Guided Self-Hosted Setup (/self-hosted-guide, /setup),
 * and Password Reset Documentation (/docs/password-reset).
 * Zero Node-only imports. Strict /anti-ai-ui-ux compliance.
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const SITE_BRAND_MARK_SVG = `<svg width="24" height="24" viewBox="0 0 240 240" fill="none" aria-hidden="true">
  <rect x="20" y="34" width="200" height="28" rx="14" fill="#14383E"/>
  <rect x="20" y="78" width="200" height="28" rx="14" fill="#14383E"/>
  <path d="M34 122H206A14 14 0 0 1 206 150H194L174 134A22 22 0 0 0 140 150H34A14 14 0 0 1 34 122Z" fill="#14383E"/>
  <rect x="20" y="166" width="122" height="28" rx="14" fill="#14383E"/>
  <path d="M162 146L200 178L162 210" stroke="#0D9488" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const SHARED_SITE_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  :root {
    --white: #ffffff;
    --canvas: #f4f7f8;
    --surface: #ffffff;
    --surface-soft: #eaf0f2;
    --petrol: #14383e;
    --petrol-hover: #1d4f56;
    --petrol-deep: #0c262b;
    --petrol-mid: #1d4e56;
    --teal: #0d9488;
    --teal-ink: #0f766e;
    --teal-pill-bg: #d6f3ef;
    --mint: #4fd1c5;
    --mint-hover: #38c2b5;
    --mint-soft: #e6fffa;
    --ink: #12262a;
    --ink-sub: #3e525c;
    --muted: #5f737d;
    --border: rgba(20, 56, 62, 0.12);
    --border-soft: #e6eef1;
    --container-max: min(1320px, 92vw);
    --radius-hero: 44px;
    --radius-pill: 999px;
    --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
    --shadow-sm: 0 2px 10px rgba(20, 56, 62, 0.05);
    --shadow-md: 0 18px 40px -16px rgba(20, 56, 62, 0.14);
  }
  html { scroll-behavior: smooth; overflow-x: hidden; }
  body {
    margin: 0;
    padding: 0;
    overflow-x: hidden;
    background: var(--white);
    color: var(--ink);
    font-family: 'Geist', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 15px;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }
  .tabular-nums { font-variant-numeric: tabular-nums; }
  code, pre, .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
  a { color: inherit; }
  .wrap, .container {
    max-width: var(--container-max);
    margin: 0 auto;
    padding: 0 clamp(18px, 3vw, 36px);
  }
  .site-header {
    position: relative;
    z-index: 40;
    padding: 18px 0 10px;
    background: var(--white);
  }
  .nav-container {
    max-width: var(--container-max);
    margin: 0 auto;
    padding: 0 clamp(18px, 3vw, 36px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  .nav-left-pill {
    display: inline-flex;
    align-items: center;
    gap: 24px;
    background: var(--canvas);
    border: 1px solid var(--border);
    padding: 7px 20px 7px 14px;
    border-radius: var(--radius-pill);
    box-shadow: 0 8px 24px -10px rgba(18, 38, 42, 0.08);
  }
  .brand-logo {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--petrol);
  }
  .nav-links {
    display: flex;
    align-items: center;
    gap: 6px;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .nav-link {
    display: inline-flex;
    align-items: center;
    padding: 6px 12px;
    border-radius: var(--radius-pill);
    text-decoration: none;
    font-size: 13.5px;
    font-weight: 500;
    color: var(--ink-sub);
    white-space: nowrap;
    transition: color 0.15s ease, background 0.15s ease;
  }
  .nav-link:hover { color: var(--petrol); background: rgba(20, 56, 62, 0.06); }
  .nav-link.active {
    color: var(--teal-ink);
    background: var(--teal-pill-bg);
    font-weight: 600;
  }
  .nav-right-cluster {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }
  .nav-secondary-pill {
    display: inline-flex;
    align-items: center;
    height: 40px;
    padding: 0 16px;
    border-radius: var(--radius-pill);
    background: var(--canvas);
    border: 1px solid var(--border);
    font-size: 13.5px;
    font-weight: 500;
    color: var(--petrol);
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    transition: background 0.16s ease, transform 0.16s var(--ease-out);
  }
  .nav-secondary-pill:hover { background: var(--surface-soft); transform: translateY(-1px); }
  .nav-primary-pill {
    display: inline-flex;
    align-items: center;
    height: 40px;
    padding: 0 18px;
    border-radius: var(--radius-pill);
    background: var(--petrol);
    color: var(--white);
    border: 0;
    font-size: 13.5px;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    transition: background 0.16s ease, transform 0.16s var(--ease-out);
  }
  .nav-primary-pill:hover { background: var(--petrol-mid); transform: translateY(-1px); }
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 42px;
    padding: 0 20px;
    border-radius: 9999px;
    border: 1px solid transparent;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
    white-space: nowrap;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .btn-sm { height: 36px; padding: 0 15px; font-size: 13.5px; }
  .btn-primary { background: var(--petrol); color: #ffffff; }
  .btn-primary:hover { background: var(--petrol-hover); }
  .btn-teal { background: var(--teal); color: #ffffff; }
  .btn-teal:hover { background: var(--teal-ink); }
  .btn-secondary { background: #ffffff; border-color: var(--border); color: var(--ink); }
  .btn-secondary:hover { background: #f8fbfc; border-color: #b7c8d0; }
  .btn:disabled { opacity: 0.6; cursor: not-allowed; }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 18px;
    padding: 24px;
    box-shadow: var(--shadow-sm);
  }
  .tag {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 9999px;
    font-size: 12px;
    font-weight: 600;
    background: var(--surface-soft);
    color: var(--petrol);
  }
  .tag-teal { background: var(--teal-pill-bg); color: var(--teal-ink); }
  .tag-danger { background: #fef2f2; color: #b91c1c; }
  .code-box {
    margin: 12px 0;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--petrol);
    color: #e6fffa;
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-size: 13px;
    overflow-x: auto;
  }
  .site-footer {
    margin-top: 72px;
    background: var(--canvas);
    border-top: 1px solid var(--border);
    padding: 40px 0;
  }
  .footer-grid {
    display: grid;
    grid-template-columns: 1.5fr repeat(3, minmax(0, 1fr));
    gap: 28px;
  }
  .footer-col h4 { margin: 0 0 10px; font-size: 13px; font-weight: 700; color: var(--ink); }
  .footer-col a { display: block; padding: 3px 0; font-size: 13.5px; color: var(--muted); text-decoration: none; }
  .footer-col a:hover { color: var(--teal-ink); }
  @media (max-width: 1020px) {
    .nav-links { display: none; }
  }
  @media (max-width: 860px) {
    .footer-grid { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 640px) {
    .nav-right-cluster .nav-secondary-pill:first-child { display: none; }
    .footer-grid { grid-template-columns: 1fr; }
  }
`;

export function renderSharedSiteNav({ active = 'home' } = {}) {
  return `
    <header class="site-header">
      <nav class="nav-container" aria-label="Primary Navigation">
        <div class="nav-left-pill">
          <a class="brand-logo" href="/">
            ${SITE_BRAND_MARK_SVG}
            <span>AskForms</span>
          </a>
          <ul class="nav-links">
            <li><a class="nav-link ${active === 'home' ? 'active' : ''}" href="/#features">Features</a></li>
            <li><a class="nav-link" href="/#compare">Compare</a></li>
            <li><a class="nav-link" href="/#pricing">Pricing</a></li>
            <li><a class="nav-link ${active === 'guide' ? 'active' : ''}" href="/self-hosted-guide">Self-Hosted Guide</a></li>
            <li><a class="nav-link ${active === 'docs' ? 'active' : ''}" href="/docs/password-reset">Docs</a></li>
          </ul>
        </div>
        <div class="nav-right-cluster">
          <a class="nav-secondary-pill" href="/app?demo=1">Try Form Builder</a>
          <a class="nav-secondary-pill" href="/admin">Sign In</a>
          <a class="nav-primary-pill" href="/#pricing">Get Started</a>
        </div>
      </nav>
    </header>
  `;
}

export function renderSharedSiteFooter() {
  return `
    <footer class="site-footer">
      <div class="wrap footer-grid">
        <div>
          <a class="brand-logo" href="/">
            ${SITE_BRAND_MARK_SVG}
            <span>AskForms</span>
          </a>
          <p style="margin:12px 0 0;font-size:13.5px;color:var(--muted);max-width:300px;">
            Forms-only, zero-submission-storage intake infrastructure engineered for Cloudflare Workers and custom domains.
          </p>
        </div>
        <div class="footer-col">
          <h4>Product</h4>
          <a href="/#features">Why AskForms</a>
          <a href="/#compare">AskForms vs. Jotform</a>
          <a href="/#pricing">Pricing Tiers</a>
          <a href="/app?demo=1">Live Demo Studio</a>
        </div>
        <div class="footer-col">
          <h4>Self-Hosted Docs</h4>
          <a href="/self-hosted-guide">5-Step Setup Guide</a>
          <a href="/docs/password-reset">Password Reset Runbook</a>
          <a href="/admin/setup">First-Run Setup Wizard</a>
        </div>
        <div class="footer-col">
          <h4>Workspace</h4>
          <a href="/admin/login">Admin Sign In</a>
          <a href="/admin/forgot">Forgot Password</a>
          <a href="/docs/password-reset">Emergency Recovery</a>
        </div>
      </div>
    </footer>
  `;
}

export function renderSelfHostedGuidePage({ baseUrl = '', query = {}, env = {} } = {}) {
  const sessionId = String(query.session_id || '').trim();
  const deliveryToken = String(query.delivery || '').trim();
  const createdRepo = String(query.repo || '').trim();
  const defaultTemplateUrl =
    env.GITHUB_TEMPLATE_OWNER && env.GITHUB_TEMPLATE_REPO
      ? `https://github.com/${env.GITHUB_TEMPLATE_OWNER}/${env.GITHUB_TEMPLATE_REPO}`
      : 'https://github.com/your-org/your-askforms-repo';
  const targetRepoUrl = createdRepo
    ? /^https?:\/\//i.test(createdRepo)
      ? createdRepo
      : `https://github.com/${createdRepo}`
    : defaultTemplateUrl;
  const deployHref = `https://deploy.workers.cloudflare.com/?url=${encodeURIComponent(targetRepoUrl)}`;
  const githubStartHref = deliveryToken
    ? `/api/github/start?delivery=${encodeURIComponent(deliveryToken)}`
    : sessionId
    ? `/api/github/start?session_id=${encodeURIComponent(sessionId)}`
    : '/api/github/start';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Guided Self-Hosted Setup | AskForms</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <link rel="alternate icon" href="/favicon.ico?v=3" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    ${SHARED_SITE_CSS}
    .page-head { padding: 48px 0 28px; }
    .page-head h1 { margin: 0 0 12px; font-size: clamp(28px, 4vw, 40px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.12; }
    .page-head p { margin: 0; font-size: 16.5px; color: var(--muted); max-width: 680px; }
    .steps-stack { display: flex; flex-direction: column; gap: 18px; }
    .step-card { display: grid; grid-template-columns: 56px 1fr; gap: 20px; align-items: start; }
    .step-num {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: var(--petrol);
      color: #ffffff;
      font-weight: 800;
      font-size: 17px;
      display: grid;
      place-items: center;
      font-variant-numeric: tabular-nums;
    }
    .step-card h2 { margin: 0 0 6px; font-size: 19px; font-weight: 700; letter-spacing: -0.02em; }
    .step-card p { margin: 0 0 14px; color: var(--ink-sub); font-size: 14.5px; }
    .cf-visuals { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 14px 0; }
    .cf-shot { border: 1px solid var(--border); border-radius: 14px; background: #f8fbfc; padding: 14px; }
    .cf-shot-cap { font-size: 12.5px; font-weight: 600; color: var(--ink-sub); margin-top: 8px; }
    @media (max-width: 720px) {
      .step-card { grid-template-columns: 1fr; gap: 12px; }
      .cf-visuals { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  ${renderSharedSiteNav({ active: 'guide' })}

  <main class="wrap">
    <section class="page-head">
      <h1>Self-Hosted Setup Guide: Live on Your Domain in Under 5 Minutes</h1>
      <p>Follow these five steps to run AskForms on your own Cloudflare account at $0/month hosting with complete white-label ownership and zero vendor data storage.</p>
    </section>

    <div id="delivery-status-banner" class="card" style="margin-bottom:20px;display:${sessionId || deliveryToken || createdRepo ? 'block' : 'none'};border-color:#0d9488;background:#f4fbfa;">
      <div id="delivery-banner-content">
        ${
          createdRepo
            ? `<strong>Private repository created:</strong> <code class="mono">${escapeHtml(createdRepo)}</code>. Proceed to Step 3 below to deploy straight into your Cloudflare account.`
            : 'Verifying your checkout session and preparing your private repository delivery link...'
        }
      </div>
    </div>

    <div class="steps-stack">
      <article class="card step-card">
        <div class="step-num">1</div>
        <div>
          <h2>Purchase &amp; License Delivery</h2>
          <p>Complete the one-time Self-Hosted purchase. Stripe redirects you directly back to this setup page with a signed setup token (and sends a backup link to your checkout email).</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <a class="btn btn-primary btn-sm" href="/#pricing">Buy One-Time Self-Hosted License</a>
            <a class="btn btn-secondary btn-sm" href="/app?demo=1">Explore Live Studio First</a>
          </div>
        </div>
      </article>

      <article class="card step-card">
        <div class="step-num">2</div>
        <div>
          <h2>1-Click Private Repo Copy (GitHub App)</h2>
          <p>Sign in with GitHub once. Our delivery app creates a private copy of the AskForms codebase in your own GitHub account so our upstream source remains private while you own 100% of your deployment repo.</p>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <a id="github-copy-btn" class="btn btn-teal btn-sm" href="${escapeHtml(githubStartHref)}">Connect GitHub &amp; Create Your Private Repo</a>
            ${createdRepo ? `<span class="tag tag-teal">Repo Ready: ${escapeHtml(createdRepo)}</span>` : ''}
          </div>
        </div>
      </article>

      <article class="card step-card">
        <div class="step-num">3</div>
        <div>
          <h2>1-Click Deploy to Cloudflare Workers</h2>
          <p>Launch Cloudflare using your new private repository. The included <code class="mono">wrangler.jsonc</code> configuration provisions your Cloudflare Workers runtime and D1 SQLite database on Cloudflare's free tier (100,000 requests/day included at $0/month).</p>
          <div class="code-box">wrangler d1 migrations apply askforms --remote</div>
          <a id="cf-deploy-btn" class="btn btn-primary btn-sm" href="${escapeHtml(deployHref)}" target="_blank" rel="noopener">Deploy to Cloudflare Workers</a>
        </div>
      </article>

      <article class="card step-card">
        <div class="step-num">4</div>
        <div>
          <h2>Connect Your Custom Domain (e.g. <code class="mono">forms.yourcompany.com</code>)</h2>
          <p>Attach your subdomain inside the Cloudflare Dashboard. TLS certificates and DNS CNAME routing activate automatically with zero extra monthly cost.</p>
          <div class="cf-visuals">
            <div class="cf-shot">
              <svg viewBox="0 0 380 140" width="100%" height="auto" aria-label="Cloudflare Settings Custom Domain panel">
                <rect x="0" y="0" width="380" height="140" rx="10" fill="#ffffff" stroke="#d8e3e8"/>
                <rect x="0" y="0" width="96" height="140" rx="10" fill="#14383e"/>
                <rect x="14" y="20" width="68" height="10" rx="4" fill="#4fd1c5" opacity="0.9"/>
                <rect x="14" y="42" width="58" height="8" rx="4" fill="#ffffff" opacity="0.25"/>
                <rect x="14" y="60" width="64" height="8" rx="4" fill="#ffffff" opacity="0.55"/>
                <text x="114" y="28" font-family="Inter,sans-serif" font-size="11" font-weight="700" fill="#14383e">Workers &amp; Pages &gt; Settings &gt; Domains</text>
                <rect x="114" y="42" width="246" height="36" rx="8" fill="#eef4f6" stroke="#bcccd4"/>
                <text x="124" y="64" font-family="JetBrains Mono,monospace" font-size="12" fill="#14383e">forms.yourcompany.com</text>
                <rect x="114" y="92" width="142" height="30" rx="15" fill="#0d9488"/>
                <text x="132" y="111" font-family="Inter,sans-serif" font-size="11.5" font-weight="600" fill="#ffffff">Add Custom Domain</text>
              </svg>
              <div class="cf-shot-cap">1. Workers &amp; Pages &gt; Settings &gt; Domains &amp; Routes &gt; Add Custom Domain</div>
            </div>
            <div class="cf-shot">
              <svg viewBox="0 0 380 140" width="100%" height="auto" aria-label="Cloudflare Active SSL verification">
                <rect x="0" y="0" width="380" height="140" rx="10" fill="#ffffff" stroke="#d8e3e8"/>
                <rect x="16" y="18" width="348" height="44" rx="10" fill="#ecfdf5" stroke="#a7f3d0"/>
                <circle cx="38" cy="40" r="9" fill="#166534"/>
                <path d="M34 40l3 3 5-6" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round"/>
                <text x="58" y="37" font-family="JetBrains Mono,monospace" font-size="12" font-weight="600" fill="#14383e">forms.yourcompany.com</text>
                <text x="58" y="53" font-family="Inter,sans-serif" font-size="11" fill="#166534">Active - Universal SSL Certificate Issued</text>
                <rect x="16" y="76" width="348" height="46" rx="10" fill="#f8fbfc" stroke="#d8e3e8"/>
                <text x="30" y="96" font-family="Inter,sans-serif" font-size="11.5" font-weight="600" fill="#3e525c">Next: Open Admin First-Run Wizard</text>
                <text x="30" y="112" font-family="JetBrains Mono,monospace" font-size="11" fill="#0f766e">https://forms.yourcompany.com/admin/setup</text>
              </svg>
              <div class="cf-shot-cap">2. DNS CNAME and edge SSL provision automatically inside Cloudflare</div>
            </div>
          </div>
        </div>
      </article>

      <article class="card step-card">
        <div class="step-num">5</div>
        <div>
          <h2>60-Second First-Run Admin Onboarding</h2>
          <p>Open <code class="mono">https://forms.yourcompany.com/admin</code>. When no admin exists yet, AskForms launches the setup wizard at <code class="mono">/admin/setup</code> to create your hashed admin credentials, configure optional Resend/Postmark/SMTP defaults (enabling 15-minute self-service password resets), and set a default webhook destination. Submitting permanently locks setup.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <a class="btn btn-secondary btn-sm" href="/admin/setup">Preview Setup Wizard</a>
            <a class="btn btn-secondary btn-sm" href="/docs/password-reset">Read Password Reset Runbook</a>
          </div>
        </div>
      </article>
    </div>
  </main>

  ${renderSharedSiteFooter()}

  <script>
    (function () {
      var params = new URLSearchParams(window.location.search);
      var sessionId = params.get('session_id');
      var delivery = params.get('delivery');
      if (!sessionId && !delivery) return;
      var q = sessionId ? ('session_id=' + encodeURIComponent(sessionId)) : ('delivery=' + encodeURIComponent(delivery));
      fetch('/api/delivery/session?' + q)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data || data.error) return;
          var banner = document.getElementById('delivery-banner-content');
          var ghBtn = document.getElementById('github-copy-btn');
          if (ghBtn && data.deliveryToken) {
            ghBtn.href = '/api/github/start?delivery=' + encodeURIComponent(data.deliveryToken);
          }
          if (banner && !params.get('repo')) {
            banner.innerHTML = '<strong>License verified for ' + (data.domain || 'your domain') + '.</strong> Click <strong>Connect GitHub &amp; Create Your Private Repo</strong> in Step 2 to generate your private copy.';
          }
        })
        .catch(function () {});
    })();
  </script>
</body>
</html>`;
}

export function renderPasswordResetDocsPage({ baseUrl = '' } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Admin Password Reset Runbook | AskForms Docs</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <link rel="alternate icon" href="/favicon.ico?v=3" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    ${SHARED_SITE_CSS}
    .page-head { padding: 48px 0 28px; }
    .page-head h1 { margin: 0 0 12px; font-size: clamp(28px, 4vw, 40px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.12; }
    .page-head p { margin: 0; font-size: 16.5px; color: var(--muted); max-width: 720px; }
    .docs-stack { display: flex; flex-direction: column; gap: 20px; }
    .docs-card h2 { margin: 0 0 8px; font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .docs-card p { margin: 0 0 14px; color: var(--ink-sub); }
    .docs-card ol { margin: 0; padding-left: 22px; display: flex; flex-direction: column; gap: 8px; color: var(--ink-sub); }
    .warn-box {
      padding: 13px 16px;
      border-radius: 12px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      font-size: 13.5px;
      margin-top: 16px;
    }
  </style>
</head>
<body>
  ${renderSharedSiteNav({ active: 'docs' })}

  <main class="wrap">
    <section class="page-head">
      <h1>Self-Hosted Admin Password Reset Runbook</h1>
      <p>Self-hosted instances run inside your own Cloudflare account with zero TeaGee Labs access to your credentials. Choose any of the three built-in recovery methods below.</p>
    </section>

    <div class="docs-stack">
      <article class="card docs-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
          <h2 style="margin:0;">Method 1: Self-Service Email Reset (Resend / Postmark / SMTP)</h2>
          <span class="tag tag-teal">15-Minute Single-Use Token</span>
        </div>
        <p>Available whenever your self-hosted instance has outbound email configured in <code class="mono">/admin/setup</code> or Workspace Settings.</p>
        <ol>
          <li>Open <code class="mono">https://forms.yourdomain.com/admin/login</code> and click <strong>Forgot Password?</strong></li>
          <li>Enter your admin email address and submit.</li>
          <li>The Worker generates a single-use signed reset token (valid for 15 minutes) and emails your reset link via your configured mail provider.</li>
          <li>Click the link, set a new password (minimum 8 characters), and save. Every previous admin session cookie is immediately invalidated.</li>
        </ol>
      </article>

      <article class="card docs-card" style="border-color:#b7c8d0;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
          <h2 style="margin:0;">Method 2: Emergency Reset via Cloudflare Dashboard (<code class="mono">ADMIN_RESET_TOKEN</code>)</h2>
          <span class="tag tag-danger">Works Without Email</span>
        </div>
        <p>Use this recovery path when outbound email is unavailable or misconfigured. By default, <code class="mono">/admin/reset</code> returns <code class="mono">404 Not Found</code> unless <code class="mono">ADMIN_RESET_TOKEN</code> is explicitly set in your Cloudflare environment.</p>
        <ol>
          <li>Sign in to the Cloudflare Dashboard, open <strong>Workers &amp; Pages</strong>, and select your forms deployment.</li>
          <li>Open <strong>Settings &gt; Variables and Secrets</strong> and click <strong>Add</strong>.</li>
          <li>Create a Secret named <code class="mono">ADMIN_RESET_TOKEN</code> with any strong temporary passphrase (for example <code class="mono">reset-burra-2026-9941</code>) and click <strong>Save / Deploy</strong>.</li>
          <li>Visit <code class="mono">https://forms.yourdomain.com/admin/reset</code> in your browser.</li>
          <li>Enter your <code class="mono">ADMIN_RESET_TOKEN</code> value and choose your new admin password.</li>
          <li>Return immediately to Cloudflare <strong>Settings &gt; Variables and Secrets</strong> and delete <code class="mono">ADMIN_RESET_TOKEN</code>.</li>
        </ol>
        <div class="warn-box">
          <strong>Built-in safety guard:</strong> While <code class="mono">ADMIN_RESET_TOKEN</code> remains active in your environment variables, <code class="mono">/admin</code> displays a persistent red warning banner reminding you to remove the secret.
        </div>
      </article>

      <article class="card docs-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
          <h2 style="margin:0;">Method 3: Passwordless Admin via Cloudflare Access</h2>
          <span class="tag">Zero Trust SSO / Email OTP</span>
        </div>
        <p>Teams preferring passwordless authentication can place Cloudflare Zero Trust Access (free for up to 50 users) in front of <code class="mono">/admin*</code> and <code class="mono">/api/*</code> while keeping public form routes <code class="mono">/f/*</code> open.</p>
        <ol>
          <li>Create a Cloudflare Access application protecting paths <code class="mono">/admin*</code> and <code class="mono">/api/forms*</code> via Email OTP, Google Workspace, or Microsoft Entra ID.</li>
          <li>Set <code class="mono">CF_ACCESS_ENABLED=true</code> and list authorized emails in <code class="mono">CF_ACCESS_ALLOWED_EMAILS</code> inside your Cloudflare variables.</li>
          <li>Leave <code class="mono">/f/*</code> and <code class="mono">/embed/*</code> outside Access policies so visitors submit forms without signing in.</li>
        </ol>
      </article>
    </div>
  </main>

  ${renderSharedSiteFooter()}
</body>
</html>`;
}
