import { renderSharedSiteFooter, renderSharedSiteNav, SHARED_SITE_CSS } from './docs-pages.js';
import { SHOWCASE_TEMPLATES } from './templates.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderCommercialSitePage(workspace = {}, defaultFormId = 'template-quote', baseUrl = '') {
  const envObj = typeof process !== 'undefined' && process.env ? process.env : {};
  const starterMonthly = Number(workspace.starter_monthly_aud || envObj.HOSTED_STARTER_MONTHLY_AUD || 19);
  const starterAnnual = Number(workspace.starter_annual_aud || envObj.HOSTED_STARTER_ANNUAL_AUD || 199);
  const unlimitedMonthly = Number(workspace.unlimited_monthly_aud || envObj.HOSTED_UNLIMITED_MONTHLY_AUD || 39);
  const unlimitedAnnual = Number(workspace.unlimited_annual_aud || envObj.HOSTED_UNLIMITED_ANNUAL_AUD || 399);
  const templates = Object.values(SHOWCASE_TEMPLATES);

  const templateCardsHtml = templates
    .map(
      (tpl) => `
        <article class="tpl-card">
          <div>
            <h3 class="tpl-title">${escapeHtml(tpl.name)}</h3>
            <p class="tpl-desc">${escapeHtml(tpl.tagline)}</p>
          </div>
          <div class="tpl-footer">
            <span class="tag">${escapeHtml(tpl.category)}</span>
            <button type="button" class="btn btn-secondary btn-sm" data-launch-tpl="${escapeHtml(tpl.id)}" data-launch-title="${escapeHtml(tpl.name)}">
              Preview Form
            </button>
          </div>
        </article>
      `
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AskForms | Zero-Storage Forms You Own Forever</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <link rel="alternate icon" href="/favicon.ico?v=3" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    ${SHARED_SITE_CSS}
    @keyframes heroGlow {
      0%, 100% { transform: translate(0, 0) scale(1); }
      50% { transform: translate(-18px, 14px) scale(1.06); }
    }
    .hero-section { padding: 12px 0 24px; }
    .hero-frame {
      position: relative;
      overflow: hidden;
      background: linear-gradient(135deg, var(--petrol-deep) 0%, var(--petrol) 58%, var(--petrol-mid) 100%);
      border-radius: var(--radius-hero);
      padding: clamp(32px, 4.4vw, 56px);
      color: var(--white);
      display: grid;
      grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
      gap: clamp(28px, 4vw, 48px);
      align-items: center;
      box-shadow: 0 28px 64px -20px rgba(12, 38, 43, 0.32);
    }
    .hero-ambient-orb {
      position: absolute;
      top: -120px;
      right: -80px;
      width: 520px;
      height: 520px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(79, 209, 197, 0.24) 0%, transparent 68%);
      pointer-events: none;
      animation: heroGlow 9s ease-in-out infinite;
    }
    .hero-frame > div:not(.hero-ambient-orb) { position: relative; z-index: 2; min-width: 0; max-width: 100%; }
    .hero-frame h1 {
      margin: 0 0 16px;
      font-size: clamp(32px, 3.8vw, 48px);
      font-weight: 600;
      letter-spacing: -0.035em;
      line-height: 1.08;
      color: #ffffff;
    }
    .hero-copy {
      margin: 0 0 26px;
      font-size: clamp(15.5px, 1.25vw, 17.5px);
      font-weight: 400;
      color: rgba(240, 253, 250, 0.86);
      max-width: 54ch;
      line-height: 1.6;
    }
    .hero-ctas {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 22px;
    }
    .btn-hero-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 46px;
      padding: 0 22px;
      border-radius: var(--radius-pill);
      background: var(--mint);
      color: var(--petrol-deep);
      font-size: 14px;
      font-weight: 700;
      border: 0;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.18s ease, transform 0.18s var(--ease-out);
    }
    .btn-hero-primary:hover { background: var(--mint-hover); transform: translateY(-1px); }
    .btn-hero-secondary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 46px;
      padding: 0 20px;
      border-radius: var(--radius-pill);
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.24);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.18s ease, transform 0.18s var(--ease-out);
    }
    .btn-hero-secondary:hover { background: rgba(255, 255, 255, 0.2); transform: translateY(-1px); }
    .hero-reassurance {
      display: flex;
      gap: 18px;
      flex-wrap: wrap;
      font-size: 13px;
      color: rgba(230, 255, 250, 0.82);
    }

    .hero-showcase {
      position: relative;
      z-index: 2;
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(18px);
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 26px;
      padding: 16px;
    }
    .hero-showcase-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px 12px;
      margin-bottom: 12px;
      padding: 0 4px;
      color: #ffffff;
    }
    .mode-pills {
      display: inline-flex;
      background: rgba(255, 255, 255, 0.12);
      padding: 3px;
      border-radius: 9999px;
      gap: 4px;
    }
    .mode-pill {
      padding: 6px 14px;
      border-radius: 9999px;
      border: 0;
      background: transparent;
      color: rgba(255, 255, 255, 0.88);
      font: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .mode-pill.active { background: #ffffff; color: var(--petrol-deep); }
    .hero-preview-card {
      background: #ffffff;
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 18px 40px -14px rgba(0, 0, 0, 0.3);
    }
    .hero-iframe { width: 100%; height: 400px; border: 0; display: block; background: #ffffff; }

    .sec { padding: 48px 0; }
    .sec-head { margin-bottom: 24px; }
    .sec-head h2 { margin: 0 0 8px; font-size: clamp(24px, 3vw, 32px); font-weight: 700; letter-spacing: -0.025em; color: var(--petrol); }
    .sec-head p { margin: 0; color: var(--muted); font-size: 15.5px; max-width: 640px; }

    .pillars-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
    .pillar-card h3 { margin: 0 0 8px; font-size: 18px; font-weight: 700; letter-spacing: -0.015em; color: var(--petrol); }
    .pillar-card p { margin: 0; color: var(--ink-sub); font-size: 14.5px; }

    .sec-head-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 24px;
    }
    .sec-head-row .sec-head { margin-bottom: 0; }
    .seg-switch {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px;
      border-radius: 9999px;
      background: #ffffff;
      border: 1px solid var(--border);
      box-shadow: var(--shadow-sm);
    }
    .seg-switch-btn {
      padding: 7px 14px;
      border-radius: 9999px;
      border: 0;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .seg-switch-btn.active {
      background: var(--petrol);
      color: #ffffff;
    }
    .save-pill {
      display: inline-block;
      margin-left: 5px;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--teal-pill-bg);
      color: var(--teal-ink);
      font-size: 11px;
      font-weight: 700;
    }
    .seg-switch-btn.active .save-pill {
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
    }

    .compare-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 18px; background: #ffffff; box-shadow: var(--shadow-sm); }
    .compare-table { width: 100%; border-collapse: collapse; min-width: 780px; }
    .compare-table th, .compare-table td {
      padding: 14px 16px;
      text-align: left;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
      font-size: 13.5px;
    }
    .compare-table tr:last-child td { border-bottom: 0; }
    .compare-table th { background: var(--canvas); font-weight: 700; color: var(--ink); }
    .compare-col-highlight { background: #f4fbfa; }
    .compare-table th.compare-col-highlight { background: var(--teal-pill-bg); color: var(--teal-ink); }
    .compare-note { margin: 12px 0 0; font-size: 12.5px; color: var(--muted); }

    .pricing-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; align-items: stretch; }
    .price-card { display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }
    .price-top h3 { margin: 0 0 6px; font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .price-num { font-size: 36px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.1; margin: 14px 0 4px; font-variant-numeric: tabular-nums; color: var(--petrol); }
    .price-period { font-size: 14px; font-weight: 600; color: var(--muted); }
    .price-sub { font-size: 12.5px; font-weight: 600; color: var(--teal-ink); min-height: 18px; margin-bottom: 8px; }
    .price-list { list-style: none; padding: 0; margin: 14px 0 0; display: flex; flex-direction: column; gap: 8px; font-size: 13.5px; color: var(--ink-sub); }
    .price-list li::before { content: "✓ "; color: var(--teal-ink); font-weight: 700; }
    .tier-form { display: flex; flex-direction: column; gap: 9px; padding-top: 16px; border-top: 1px solid var(--border); }
    .tier-form input {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      font: inherit;
      font-size: 13.5px;
      background: #ffffff;
      color: var(--ink);
    }
    .tier-err { display: none; font-size: 12.5px; color: #b91c1c; font-weight: 500; }

    .tpl-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
    .tpl-card {
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      min-height: 176px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
      box-shadow: var(--shadow-sm);
    }
    .tpl-title { margin: 0 0 6px; font-size: 16px; font-weight: 700; color: var(--ink); }
    .tpl-desc { margin: 0; font-size: 13.5px; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .tpl-footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 12px; border-top: 1px solid var(--canvas); }

    @media (max-width: 1040px) {
      .hero-frame {
        grid-template-columns: 1fr;
        border-radius: 30px;
        padding: clamp(24px, 4.5vw, 40px);
      }
      .pillars-grid, .pricing-grid, .tpl-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  ${renderSharedSiteNav({ active: 'home' })}

  <main>
    <section class="hero-section">
      <div class="container">
        <div class="hero-frame">
          <div class="hero-ambient-orb" aria-hidden="true"></div>
          <div>
            <h1>Fast, white-label forms that never store your responses.</h1>
            <p class="hero-copy">
              Zero submission storage at the Cloudflare edge, Classic and Card layouts, conditional logic, PDF attachments, custom domains, and HMAC-signed webhooks at a fraction of Jotform, Typeform, or Fillout pricing.
            </p>
            <div class="hero-ctas">
              <a class="btn-hero-primary" href="#pricing">Start Free ($0)</a>
              <a class="btn-hero-secondary" href="#compare">Compare Competitors</a>
              <a class="btn-hero-secondary" href="/app?demo=1">Open Demo Studio</a>
            </div>
            <div class="hero-reassurance">
              <span>✓ Zero submission storage</span>
              <span>✓ White-label from $${starterMonthly} AUD/mo</span>
              <span>✓ Custom domain included</span>
            </div>
          </div>

          <div class="hero-showcase" aria-label="Interactive Live Form Preview">
            <div class="hero-showcase-bar">
              <span style="font-size:13.5px;font-weight:600;">Live Embed Preview</span>
              <div class="mode-pills" role="group" aria-label="Switch live form layout">
                <button type="button" class="mode-pill active" data-hero-form="template-quote">Classic Form</button>
                <button type="button" class="mode-pill" data-hero-form="template-appointment">Appointment Flow</button>
              </div>
            </div>
            <div class="hero-preview-card">
              <iframe id="hero-preview-frame" class="hero-iframe" src="/embed/${escapeHtml(defaultFormId)}" title="AskForms live preview"></iframe>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="wrap">

    <!-- 4 Positioning Pillars -->
    <section id="features" class="sec">
      <div class="sec-head">
        <h2>Built strictly for fast, private business forms</h2>
        <p>Every workflow your team needs to collect intake details, files, and signatures cleanly, with zero submission databases on third-party servers.</p>
      </div>
      <div class="pillars-grid">
        <article class="card pillar-card">
          <h3>We Never Store Your Form Data.</h3>
          <p>Submissions validate at the Cloudflare edge and pass directly to your email (with PDF summaries &amp; file uploads), Google Sheets, Make, Zapier, n8n, or CRM webhook, then disappear from memory.</p>
        </article>
        <article class="card pillar-card">
          <h3>White-Label &amp; Custom Domain From $${starterMonthly}/mo.</h3>
          <p>Point <code class="mono">forms.yourcompany.com</code> with automatic SSL and zero AskForms branding on Starter and Unlimited plans. No Enterprise paywall required.</p>
        </article>
        <article class="card pillar-card">
          <h3>Just Forms. Zero Bloat.</h3>
          <p>No end-of-year sale popups, no AI copilot pills covering save buttons, and no Tables, Apps, or Boards bundled into your workspace.</p>
        </article>
        <article class="card pillar-card">
          <h3>Predictable Edge Scale Without Meter Traps.</h3>
          <p>Start free with 250 monthly submissions, move to Starter for 2,500 white-label submissions, or unlock Unlimited submissions and 5 custom domains for $${unlimitedMonthly} AUD/mo.</p>
        </article>
      </div>
    </section>

    <!-- Interactive Competitor Comparison -->
    <section id="compare" class="sec">
      <div class="sec-head-row">
        <div class="sec-head">
          <h2>Compare AskForms by tier</h2>
          <p>Toggle between Free, Starter, and Unlimited to see how AskForms stacks up against Jotform, Typeform, Fillout, and Tally.</p>
        </div>
        <div class="seg-switch" role="group" aria-label="Select comparison tier">
          <button type="button" class="seg-switch-btn" data-compare-tier="free">Free ($0)</button>
          <button type="button" class="seg-switch-btn active" data-compare-tier="starter">Starter ($${starterMonthly}/mo)</button>
          <button type="button" class="seg-switch-btn" data-compare-tier="unlimited">Unlimited ($${unlimitedMonthly}/mo)</button>
        </div>
      </div>
      <div class="compare-wrap">
        <table class="compare-table" id="competitor-compare-table">
          <thead>
            <tr>
              <th>Dimension</th>
              <th class="compare-col-highlight" id="cmp-head-askforms">AskForms Starter</th>
              <th id="cmp-head-jotform">Jotform Bronze</th>
              <th id="cmp-head-typeform">Typeform Basic</th>
              <th id="cmp-head-fillout">Fillout Starter</th>
              <th id="cmp-head-tally">Tally Pro</th>
            </tr>
          </thead>
          <tbody id="competitor-compare-body">
            <tr>
              <td><strong>Monthly Price (AUD)</strong></td>
              <td class="compare-col-highlight"><strong>$${starterMonthly} AUD/mo</strong></td>
              <td>~$60 AUD/mo ($39 USD)</td>
              <td>~$60 AUD/mo ($39 USD)</td>
              <td>~$29 AUD/mo ($19 USD)</td>
              <td>~$44 AUD/mo ($29 USD)</td>
            </tr>
            <tr>
              <td><strong>Annual Price (AUD)</strong></td>
              <td class="compare-col-highlight"><strong>$${starterAnnual} AUD/yr</strong> (save 13%)</td>
              <td>~$628 AUD/yr ($408 USD)</td>
              <td>~$517 AUD/yr ($336 USD)</td>
              <td>~$277 AUD/yr ($180 USD)</td>
              <td>~$446 AUD/yr ($290 USD)</td>
            </tr>
            <tr>
              <td><strong>Active Forms</strong></td>
              <td class="compare-col-highlight"><strong>Unlimited</strong></td>
              <td>25 forms</td>
              <td>Unlimited</td>
              <td>Unlimited</td>
              <td>Unlimited</td>
            </tr>
            <tr>
              <td><strong>Monthly Submissions</strong></td>
              <td class="compare-col-highlight"><strong>2,500 / mo</strong></td>
              <td>1,000 / mo</td>
              <td>100 / mo</td>
              <td>2,000 / mo</td>
              <td>Unlimited (fair use)</td>
            </tr>
            <tr>
              <td><strong>Remove Branding</strong></td>
              <td class="compare-col-highlight"><strong>Included</strong></td>
              <td>Included</td>
              <td>Locked to Plus (~$120/mo)</td>
              <td>Locked to Pro (~$75/mo)</td>
              <td>Included</td>
            </tr>
            <tr>
              <td><strong>Custom Domain</strong></td>
              <td class="compare-col-highlight"><strong>1 custom domain + SSL</strong></td>
              <td>Enterprise only</td>
              <td>Enterprise only</td>
              <td>Locked to Business (~$137/mo)</td>
              <td>Included</td>
            </tr>
            <tr>
              <td><strong>Submission Data Storage</strong></td>
              <td class="compare-col-highlight"><strong>Zero storage (pass-through)</strong></td>
              <td>Stored on vendor servers</td>
              <td>Stored on vendor servers</td>
              <td>Stored on vendor servers</td>
              <td>Stored on vendor servers</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="compare-note">Competitor AUD equivalents converted from published USD list prices (~1.54 AUD/USD). AskForms never stores respondent submission payloads on our servers.</p>
    </section>

    <!-- 3-Tier Hosted Subscription Pricing -->
    <section id="pricing" class="sec">
      <div class="sec-head-row">
        <div class="sec-head">
          <h2>Simple subscription pricing</h2>
          <p>Start free with zero credit card required, or upgrade for white-label branding, custom domains, and unlimited scale.</p>
        </div>
        <div class="seg-switch" role="group" aria-label="Select billing cycle">
          <button type="button" class="seg-switch-btn active" data-billing-interval="month">Monthly</button>
          <button type="button" class="seg-switch-btn" data-billing-interval="year">Annual <span class="save-pill">Save up to 15%</span></button>
        </div>
      </div>

      <div class="pricing-grid">
        <!-- T0: Free -->
        <article class="card price-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <h3 style="margin:0;">Free</h3>
              <span class="tag">Starter Sandbox</span>
            </div>
            <div class="price-num">$0 <span class="price-period">/ month</span></div>
            <div class="price-sub">Free forever, no card required</div>
            <p style="margin:0;color:var(--muted);font-size:13.5px;">Launch real pass-through forms in minutes on askforms.app.</p>
            <ul class="price-list">
              <li>Up to 3 active forms</li>
              <li>250 monthly forwarded submissions</li>
              <li>Classic + Card layouts &amp; all 21 field types</li>
              <li>Conditional logic, webhooks, Google Sheets &amp; QR codes</li>
              <li>Hosted on <code class="mono">askforms.app/f/...</code> with AskForms badge</li>
            </ul>
          </div>
          <form id="signup-free-form" class="tier-form">
            <input name="orgName" type="text" placeholder="Organization name" required />
            <input name="email" type="email" placeholder="Work email address" required />
            <input name="password" type="password" minlength="8" placeholder="Create password (8+ chars)" required />
            <button type="submit" class="btn btn-secondary" style="width:100%;">Start Free ($0)</button>
            <div class="tier-err" id="free-signup-err"></div>
          </form>
        </article>

        <!-- T1: Starter -->
        <article class="card price-card" style="border-color:#0d9488;box-shadow:0 16px 34px -18px rgba(13,148,136,0.28);">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <h3 style="margin:0;">Starter</h3>
              <span class="tag tag-teal">Most Popular</span>
            </div>
            <div class="price-num">
              <span id="starter-price-num">$${starterMonthly}</span> AUD
              <span class="price-period" id="starter-price-period">/ month</span>
            </div>
            <div class="price-sub" id="starter-price-sub">Or $${starterAnnual} AUD/year (save $${starterMonthly * 12 - starterAnnual})</div>
            <p style="margin:0;color:var(--muted);font-size:13.5px;">White-label forms on your own domain for growing teams.</p>
            <ul class="price-list">
              <li>Unlimited active forms</li>
              <li>2,500 monthly forwarded submissions (zero storage)</li>
              <li><strong>Zero AskForms branding</strong> included</li>
              <li><strong>1 custom domain</strong> (<code class="mono">forms.yourdomain.com</code>) + SSL</li>
              <li>Email PDF summaries, file uploads, password gate &amp; Turnstile</li>
            </ul>
          </div>
          <form id="checkout-starter-form" class="tier-form">
            <input name="holder" type="text" placeholder="Organization name" required />
            <input name="email" type="email" placeholder="Work email address" required />
            <button id="starter-checkout-btn" type="submit" class="btn btn-primary" style="width:100%;">Start Starter ($${starterMonthly} AUD/mo)</button>
            <div class="tier-err" id="starter-checkout-err"></div>
          </form>
        </article>

        <!-- T2: Unlimited -->
        <article class="card price-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <h3 style="margin:0;">Unlimited</h3>
              <span class="tag">Agencies &amp; Scale</span>
            </div>
            <div class="price-num">
              <span id="unlimited-price-num">$${unlimitedMonthly}</span> AUD
              <span class="price-period" id="unlimited-price-period">/ month</span>
            </div>
            <div class="price-sub" id="unlimited-price-sub">Or $${unlimitedAnnual} AUD/year (save $${unlimitedMonthly * 12 - unlimitedAnnual})</div>
            <p style="margin:0;color:var(--muted);font-size:13.5px;">Unmetered submission flow and multi-brand custom domains.</p>
            <ul class="price-list">
              <li>Unlimited active forms</li>
              <li><strong>Unlimited submissions</strong> (50,000/mo fair-use policy)</li>
              <li><strong>Zero AskForms branding</strong> included</li>
              <li><strong>Up to 5 custom domains</strong> with automatic SSL</li>
              <li>Priority HMAC webhook retries &amp; multi-destination routing</li>
            </ul>
          </div>
          <form id="checkout-unlimited-form" class="tier-form">
            <input name="holder" type="text" placeholder="Organization name" required />
            <input name="email" type="email" placeholder="Work email address" required />
            <button id="unlimited-checkout-btn" type="submit" class="btn btn-teal" style="width:100%;">Start Unlimited ($${unlimitedMonthly} AUD/mo)</button>
            <div class="tier-err" id="unlimited-checkout-err"></div>
          </form>
        </article>
      </div>
    </section>

    <!-- Live Interactive Template Showcase -->
    <section class="sec">
      <div class="sec-head">
        <h2>Interactive starter templates</h2>
        <p>Click any template to test Classic multi-step layout, validation masks, and slide-over embedding.</p>
      </div>
      <div class="tpl-grid">${templateCardsHtml}</div>
    </section>
    </div>
  </main>

  ${renderSharedSiteFooter()}

  <script src="/widget.js" data-form="${escapeHtml(defaultFormId)}" data-mode="drawer" data-launcher="false" async></script>
  <script>
    (function () {
      var frame = document.getElementById('hero-preview-frame');
      document.querySelectorAll('[data-hero-form]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          document.querySelectorAll('[data-hero-form]').forEach(function (b) { b.classList.toggle('active', b === btn); });
          if (frame) frame.src = '/embed/' + encodeURIComponent(btn.getAttribute('data-hero-form'));
        });
      });

      document.querySelectorAll('[data-launch-tpl]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (window.AskForms && window.AskForms.open) {
            window.AskForms.open({
              formId: btn.getAttribute('data-launch-tpl'),
              mode: 'drawer',
              title: btn.getAttribute('data-launch-title') || 'Preview Form'
            });
          }
        });
      });

      // Interactive Competitor Comparison Matrix by Tier
      var COMPARE_DATA = {
        free: {
          headers: ['AskForms Free', 'Jotform Starter', 'Typeform Free', 'Fillout Free', 'Tally Free'],
          rows: [
            ['Monthly Price (AUD)', '$0', '$0', '$0', '$0', '$0'],
            ['Annual Price (AUD)', '$0', '$0', '$0', '$0', '$0'],
            ['Active Forms', '3 forms', '5 forms', 'Unlimited (10 Q max)', 'Unlimited', 'Unlimited'],
            ['Monthly Submissions', '250 / mo', '100 / mo', '10 / mo', '1,000 / mo', 'Unlimited (fair use)'],
            ['Remove Branding', 'Upgrade to Starter ($${starterMonthly}/mo)', 'Upgrade to Bronze (~$60/mo)', 'Upgrade to Plus (~$120/mo)', 'Upgrade to Pro (~$75/mo)', 'Upgrade to Pro (~$44/mo)'],
            ['Custom Domain', 'Upgrade to Starter ($${starterMonthly}/mo)', 'Enterprise only', 'Enterprise only', 'Business (~$137/mo)', 'Upgrade to Pro (~$44/mo)'],
            ['Submission Data Storage', 'Zero storage (pass-through)', 'Stored on vendor servers', 'Stored on vendor servers', 'Stored on vendor servers', 'Stored on vendor servers']
          ]
        },
        starter: {
          headers: ['AskForms Starter', 'Jotform Bronze', 'Typeform Basic', 'Fillout Starter', 'Tally Pro'],
          rows: [
            ['Monthly Price (AUD)', '$${starterMonthly} AUD/mo', '~$60 AUD/mo ($39 USD)', '~$60 AUD/mo ($39 USD)', '~$29 AUD/mo ($19 USD)', '~$44 AUD/mo ($29 USD)'],
            ['Annual Price (AUD)', '$${starterAnnual} AUD/yr (save 13%)', '~$628 AUD/yr ($408 USD)', '~$517 AUD/yr ($336 USD)', '~$277 AUD/yr ($180 USD)', '~$446 AUD/yr ($290 USD)'],
            ['Active Forms', 'Unlimited', '25 forms', 'Unlimited', 'Unlimited', 'Unlimited'],
            ['Monthly Submissions', '2,500 / mo', '1,000 / mo', '100 / mo', '2,000 / mo', 'Unlimited (fair use)'],
            ['Remove Branding', 'Included', 'Included', 'Locked to Plus (~$120/mo)', 'Locked to Pro (~$75/mo)', 'Included'],
            ['Custom Domain', '1 custom domain + SSL', 'Enterprise only', 'Enterprise only', 'Locked to Business (~$137/mo)', 'Included'],
            ['Submission Data Storage', 'Zero storage (pass-through)', 'Stored on vendor servers', 'Stored on vendor servers', 'Stored on vendor servers', 'Stored on vendor servers']
          ]
        },
        unlimited: {
          headers: ['AskForms Unlimited', 'Jotform Silver', 'Typeform Plus', 'Fillout Business', 'Tally Pro'],
          rows: [
            ['Monthly Price (AUD)', '$${unlimitedMonthly} AUD/mo', '~$75 AUD/mo ($49 USD)', '~$120 AUD/mo ($79 USD)', '~$137 AUD/mo ($89 USD)', '~$44 AUD/mo ($29 USD)'],
            ['Annual Price (AUD)', '$${unlimitedAnnual} AUD/yr (save 15%)', '~$720 AUD/yr ($468 USD)', '~$1,035 AUD/yr ($672 USD)', '~$1,386 AUD/yr ($900 USD)', '~$446 AUD/yr ($290 USD)'],
            ['Active Forms', 'Unlimited', '50 forms', 'Unlimited', 'Unlimited', 'Unlimited'],
            ['Monthly Submissions', 'Unlimited (50k/mo fair use)', '2,500 / mo', '1,000 / mo', 'Unlimited', 'Unlimited (fair use)'],
            ['Remove Branding', 'Included', 'Included', 'Included', 'Included', 'Included'],
            ['Custom Domain', 'Up to 5 custom domains + SSL', 'Enterprise only', 'Enterprise only', 'Included', 'Included'],
            ['Submission Data Storage', 'Zero storage (pass-through)', 'Stored on vendor servers', 'Stored on vendor servers', 'Stored on vendor servers', 'Stored on vendor servers']
          ]
        }
      };

      function esc(str) {
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }

      function renderCompareTier(tierKey) {
        var data = COMPARE_DATA[tierKey] || COMPARE_DATA.starter;
        var ids = ['cmp-head-askforms', 'cmp-head-jotform', 'cmp-head-typeform', 'cmp-head-fillout', 'cmp-head-tally'];
        ids.forEach(function (id, i) {
          var el = document.getElementById(id);
          if (el) el.textContent = data.headers[i];
        });
        var tbody = document.getElementById('competitor-compare-body');
        if (!tbody) return;
        tbody.innerHTML = data.rows.map(function (row) {
          return '<tr>' +
            '<td><strong>' + esc(row[0]) + '</strong></td>' +
            '<td class="compare-col-highlight"><strong>' + esc(row[1]) + '</strong></td>' +
            '<td>' + esc(row[2]) + '</td>' +
            '<td>' + esc(row[3]) + '</td>' +
            '<td>' + esc(row[4]) + '</td>' +
            '<td>' + esc(row[5]) + '</td>' +
          '</tr>';
        }).join('');
      }

      document.querySelectorAll('[data-compare-tier]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tier = btn.getAttribute('data-compare-tier');
          document.querySelectorAll('[data-compare-tier]').forEach(function (b) { b.classList.toggle('active', b === btn); });
          renderCompareTier(tier);
        });
      });

      // Billing Interval Toggle (Monthly vs Annual)
      var billingInterval = 'month';
      var starterMonthly = ${starterMonthly};
      var starterAnnual = ${starterAnnual};
      var unlimitedMonthly = ${unlimitedMonthly};
      var unlimitedAnnual = ${unlimitedAnnual};

      function syncBillingUi() {
        var isYear = billingInterval === 'year';
        var sNum = document.getElementById('starter-price-num');
        var sPer = document.getElementById('starter-price-period');
        var sSub = document.getElementById('starter-price-sub');
        var sBtn = document.getElementById('starter-checkout-btn');
        var uNum = document.getElementById('unlimited-price-num');
        var uPer = document.getElementById('unlimited-price-period');
        var uSub = document.getElementById('unlimited-price-sub');
        var uBtn = document.getElementById('unlimited-checkout-btn');

        if (sNum) sNum.textContent = '$' + (isYear ? starterAnnual : starterMonthly);
        if (sPer) sPer.textContent = isYear ? '/ year' : '/ month';
        if (sSub) sSub.textContent = isYear
          ? 'Save $' + (starterMonthly * 12 - starterAnnual) + ' AUD/yr (~$' + (starterAnnual / 12).toFixed(2) + '/mo)'
          : 'Or $' + starterAnnual + ' AUD/year (save $' + (starterMonthly * 12 - starterAnnual) + ')';
        if (sBtn) sBtn.textContent = 'Start Starter ($' + (isYear ? starterAnnual + ' AUD/yr' : starterMonthly + ' AUD/mo') + ')';

        if (uNum) uNum.textContent = '$' + (isYear ? unlimitedAnnual : unlimitedMonthly);
        if (uPer) uPer.textContent = isYear ? '/ year' : '/ month';
        if (uSub) uSub.textContent = isYear
          ? 'Save $' + (unlimitedMonthly * 12 - unlimitedAnnual) + ' AUD/yr (~$' + (unlimitedAnnual / 12).toFixed(2) + '/mo)'
          : 'Or $' + unlimitedAnnual + ' AUD/year (save $' + (unlimitedMonthly * 12 - unlimitedAnnual) + ')';
        if (uBtn) uBtn.textContent = 'Start Unlimited ($' + (isYear ? unlimitedAnnual + ' AUD/yr' : unlimitedMonthly + ' AUD/mo') + ')';
      }

      document.querySelectorAll('[data-billing-interval]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          billingInterval = btn.getAttribute('data-billing-interval') === 'year' ? 'year' : 'month';
          document.querySelectorAll('[data-billing-interval]').forEach(function (b) { b.classList.toggle('active', b === btn); });
          syncBillingUi();
        });
      });

      // Free Tier Instant Signup
      var freeForm = document.getElementById('signup-free-form');
      if (freeForm) {
        freeForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          var errEl = document.getElementById('free-signup-err');
          var btn = freeForm.querySelector('button[type="submit"]');
          if (errEl) errEl.style.display = 'none';
          btn.disabled = true;
          btn.textContent = 'Creating workspace...';
          try {
            var fd = new FormData(freeForm);
            var res = await fetch('/api/hosted/signup', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                plan: 'free',
                orgName: fd.get('orgName') || '',
                email: fd.get('email') || '',
                password: fd.get('password') || ''
              })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok || !data.ok) throw new Error(data.error || 'Could not create free workspace.');
            window.location.href = '/app';
          } catch (err) {
            if (errEl) {
              errEl.textContent = err.message;
              errEl.style.display = 'block';
            }
            btn.disabled = false;
            btn.textContent = 'Start Free ($0)';
          }
        });
      }

      // Paid Tier Stripe Checkout (Starter & Unlimited)
      async function handlePaidCheckout(formEl, plan, errId) {
        var fd = new FormData(formEl);
        var errEl = document.getElementById(errId);
        var btn = formEl.querySelector('button[type="submit"]');
        var origLabel = btn.textContent;
        if (errEl) errEl.style.display = 'none';
        btn.disabled = true;
        btn.textContent = 'Starting checkout...';
        try {
          var res = await fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              plan: plan,
              interval: billingInterval,
              holder: fd.get('holder') || '',
              email: fd.get('email') || '',
              removeBranding: true
            })
          });
          var data = await res.json().catch(function () { return {}; });
          if (!res.ok || !data.checkoutUrl) throw new Error(data.error || 'Checkout unavailable right now.');
          window.location.href = data.checkoutUrl;
        } catch (err) {
          if (errEl) {
            errEl.textContent = err.message;
            errEl.style.display = 'block';
          }
          btn.disabled = false;
          btn.textContent = origLabel;
        }
      }

      var starterForm = document.getElementById('checkout-starter-form');
      if (starterForm) {
        starterForm.addEventListener('submit', function (e) {
          e.preventDefault();
          handlePaidCheckout(starterForm, 'starter', 'starter-checkout-err');
        });
      }

      var unlimitedForm = document.getElementById('checkout-unlimited-form');
      if (unlimitedForm) {
        unlimitedForm.addEventListener('submit', function (e) {
          e.preventDefault();
          handlePaidCheckout(unlimitedForm, 'unlimited', 'unlimited-checkout-err');
        });
      }
    })();
  </script>
</body>
</html>`;
}
