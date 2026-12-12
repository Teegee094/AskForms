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
        <article class="tpl-row">
          <div class="tpl-meta">
            <span class="tpl-cat">${escapeHtml(tpl.category)}</span>
            <h3 class="tpl-title">${escapeHtml(tpl.name)}</h3>
            <p class="tpl-desc">${escapeHtml(tpl.tagline)}</p>
          </div>
          <button type="button" class="af-btn af-btn-outline af-btn-sm" data-launch-tpl="${escapeHtml(tpl.id)}" data-launch-title="${escapeHtml(tpl.name)}">
            Preview
          </button>
        </article>
      `
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AskForms | Zero-Storage Forms</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <link rel="alternate icon" href="/favicon.ico?v=3" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    ${SHARED_SITE_CSS}

    :root {
      --font-display: 'Bricolage Grotesque', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, monospace;
      --canvas-soft: #f6f9fa;
      --line: #d7e3e8;
      --line-strong: #b8ccd4;
      --petrol: #14383e;
      --petrol-hover: #0e2a2f;
      --teal: #0d9488;
      --teal-ink: #0f766e;
      --teal-wash: #eef8f7;
      --ink: #102a30;
      --ink-muted: #466069;
    }

    body {
      font-family: var(--font-body);
      background: var(--canvas-soft);
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
    }

    h1, h2, h3, .price-num {
      font-family: var(--font-display);
      letter-spacing: -0.03em;
    }

    .af-container {
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      padding: 0 24px;
    }
    .af-container-wide {
      width: 100%;
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 24px;
    }

    /* Architectural buttons (rounded-lg, not pill-everywhere) */
    .af-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 44px;
      padding: 0 20px;
      border-radius: 10px;
      border: 1px solid transparent;
      font-family: var(--font-body);
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
    }
    .af-btn:focus-visible {
      outline: 2px solid var(--teal);
      outline-offset: 2px;
    }
    .af-btn-primary {
      background: var(--petrol);
      color: #ffffff;
    }
    .af-btn-primary:hover {
      background: var(--petrol-hover);
    }
    .af-btn-teal {
      background: var(--teal);
      color: #ffffff;
    }
    .af-btn-teal:hover {
      background: var(--teal-ink);
    }
    .af-btn-outline {
      background: #ffffff;
      color: var(--petrol);
      border-color: var(--line-strong);
    }
    .af-btn-outline:hover {
      background: #eef4f6;
      border-color: var(--petrol);
    }
    .af-btn-sm {
      height: 36px;
      padding: 0 14px;
      font-size: 13px;
      border-radius: 8px;
    }

    /* Hero: Asymmetric editorial split, zero glassmorphism blobs */
    .hero-band {
      padding: 44px 0 56px;
      border-bottom: 1px solid var(--line);
      background: #ffffff;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
      gap: 48px;
      align-items: center;
    }
    .hero-col {
      min-width: 0;
      max-width: 100%;
    }
    .hero-h1 {
      margin: 0 0 18px;
      font-size: clamp(36px, 4.4vw, 56px);
      font-weight: 700;
      line-height: 1.04;
      color: var(--petrol);
      max-width: 14ch;
    }
    .hero-lead {
      margin: 0 0 28px;
      font-size: 16.5px;
      line-height: 1.6;
      color: var(--ink-muted);
      max-width: 48ch;
    }
    .hero-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 28px;
    }
    .hero-facts {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 22px;
      padding-top: 20px;
      border-top: 1px solid var(--line);
      font-size: 13px;
      font-weight: 500;
      color: var(--ink-muted);
    }
    .hero-facts span {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }
    .hero-facts span::before {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--teal);
      flex-shrink: 0;
    }

    /* Live Preview Stage */
    .hero-stage {
      min-width: 0;
      max-width: 100%;
      overflow: hidden;
      background: var(--canvas-soft);
      border: 1px solid var(--line);
      border-radius: 16px;
      box-shadow: 0 20px 44px -28px rgba(20, 56, 62, 0.22);
    }
    .hero-stage-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 14px;
      background: #ffffff;
      border-bottom: 1px solid var(--line);
    }
    .stage-url {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--ink-muted);
    }
    .stage-tabs {
      display: inline-flex;
      gap: 2px;
      padding: 3px;
      background: var(--canvas-soft);
      border: 1px solid var(--line);
      border-radius: 9px;
    }
    .stage-tab {
      padding: 5px 11px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--ink-muted);
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .stage-tab.active {
      background: #ffffff;
      color: var(--petrol);
      box-shadow: 0 1px 2px rgba(16, 42, 48, 0.08);
    }
    .hero-iframe {
      width: 100%;
      height: 410px;
      border: 0;
      display: block;
      background: #ffffff;
    }

    /* Editorial Ledger (Replaces repetitive 4-box grid) */
    .ledger-band {
      padding: 48px 0;
      border-bottom: 1px solid var(--line);
      background: var(--canvas-soft);
    }
    .ledger-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-top: 1px solid var(--line);
    }
    .ledger-item {
      padding: 24px 22px 6px 0;
      border-right: 1px solid var(--line);
      margin-right: 22px;
    }
    .ledger-item:last-child {
      border-right: 0;
      margin-right: 0;
      padding-right: 0;
    }
    .ledger-num {
      display: block;
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 500;
      color: var(--teal-ink);
      margin-bottom: 10px;
    }
    .ledger-item h2 {
      margin: 0 0 8px;
      font-size: 18px;
      font-weight: 700;
      color: var(--petrol);
    }
    .ledger-item p {
      margin: 0;
      font-size: 14px;
      line-height: 1.55;
      color: var(--ink-muted);
    }

    /* Sections */
    .sec-band {
      padding: 64px 0;
      border-bottom: 1px solid var(--line);
    }
    .sec-band.is-white {
      background: #ffffff;
    }
    .sec-head-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      margin-bottom: 28px;
    }
    .sec-title {
      margin: 0;
      font-size: clamp(26px, 3vw, 34px);
      font-weight: 700;
      color: var(--petrol);
      line-height: 1.12;
    }
    .sec-sub {
      margin: 8px 0 0;
      font-size: 15px;
      color: var(--ink-muted);
      max-width: 52ch;
    }

    /* Segmented Switch */
    .seg-switch {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 4px;
      border-radius: 10px;
      background: var(--canvas-soft);
      border: 1px solid var(--line);
    }
    .seg-switch-btn {
      padding: 8px 15px;
      border-radius: 7px;
      border: 0;
      background: transparent;
      color: var(--ink-muted);
      font-family: var(--font-body);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
    }
    .seg-switch-btn.active {
      background: var(--petrol);
      color: #ffffff;
    }
    .seg-switch-btn:focus-visible {
      outline: 2px solid var(--teal);
      outline-offset: 1px;
    }

    /* Comparison Table */
    .compare-wrap {
      overflow-x: auto;
      border: 1px solid var(--line);
      border-radius: 14px;
      background: #ffffff;
    }
    .compare-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 740px;
      font-variant-numeric: tabular-nums;
    }
    .compare-table th,
    .compare-table td {
      padding: 14px 16px;
      text-align: left;
      border-bottom: 1px solid var(--line);
      font-size: 13.5px;
      color: var(--ink);
    }
    .compare-table tbody tr:last-child td {
      border-bottom: 0;
    }
    .compare-table th {
      background: var(--canvas-soft);
      font-weight: 600;
      color: var(--ink-muted);
      font-size: 13px;
    }
    .compare-col-highlight {
      background: var(--teal-wash);
    }
    .compare-table th.compare-col-highlight {
      background: #dff2ef;
      color: var(--petrol);
      font-weight: 700;
    }
    .compare-note {
      margin: 12px 0 0;
      font-size: 12.5px;
      color: var(--ink-muted);
    }

    /* 3-Tier Architectural Pricing Ledger */
    .pricing-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 20px;
      align-items: stretch;
    }
    .price-card {
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 24px;
      transition: border-color 140ms ease, box-shadow 140ms ease;
    }
    .price-card.is-featured {
      border-color: var(--teal);
      box-shadow: 0 18px 36px -24px rgba(13, 148, 136, 0.35);
    }
    .price-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
    }
    .price-name {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: var(--petrol);
    }
    .price-badge {
      font-size: 12px;
      font-weight: 600;
      color: var(--teal-ink);
      background: var(--teal-wash);
      padding: 3px 9px;
      border-radius: 6px;
    }
    .price-num {
      margin: 16px 0 4px;
      font-size: 38px;
      font-weight: 700;
      line-height: 1.05;
      color: var(--petrol);
      font-variant-numeric: tabular-nums;
    }
    .price-period {
      font-family: var(--font-body);
      font-size: 14px;
      font-weight: 500;
      color: var(--ink-muted);
    }
    .price-tagline {
      margin: 6px 0 0;
      font-size: 13.5px;
      color: var(--ink-muted);
      line-height: 1.5;
    }
    .price-list {
      list-style: none;
      padding: 18px 0 0;
      margin: 18px 0 0;
      border-top: 1px solid var(--line);
      display: flex;
      flex-direction: column;
      gap: 9px;
      font-size: 13.5px;
      color: var(--ink);
    }
    .price-list li {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }
    .price-list li::before {
      content: "✓";
      color: var(--teal-ink);
      font-weight: 700;
      flex-shrink: 0;
    }
    .tier-form {
      display: flex;
      flex-direction: column;
      gap: 9px;
      padding-top: 18px;
      border-top: 1px solid var(--line);
    }
    .tier-form input {
      width: 100%;
      height: 42px;
      padding: 0 12px;
      border-radius: 9px;
      border: 1px solid var(--line-strong);
      font-family: var(--font-body);
      font-size: 13.5px;
      background: #ffffff;
      color: var(--ink);
      transition: border-color 140ms ease, box-shadow 140ms ease;
    }
    .tier-form input:focus {
      outline: none;
      border-color: var(--teal);
      box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.14);
    }
    .tier-hint {
      font-size: 12px;
      color: var(--ink-muted);
      line-height: 1.45;
    }
    .tier-err {
      display: none;
      font-size: 12.5px;
      color: #b91c1c;
      font-weight: 500;
    }
    .tier-ok {
      display: none;
      padding: 10px 12px;
      border-radius: 9px;
      background: var(--teal-wash);
      border: 1px solid #b5e4de;
      font-size: 13px;
      color: var(--petrol);
      line-height: 1.45;
    }

    /* Templates Showcase */
    .tpl-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .tpl-row {
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      transition: border-color 140ms ease;
    }
    .tpl-row:hover {
      border-color: var(--petrol);
    }
    .tpl-cat {
      display: inline-block;
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--teal-ink);
      margin-bottom: 6px;
    }
    .tpl-title {
      margin: 0 0 6px;
      font-size: 17px;
      font-weight: 700;
      color: var(--petrol);
    }
    .tpl-desc {
      margin: 0;
      font-size: 13.5px;
      color: var(--ink-muted);
      line-height: 1.5;
    }

    /* Smooth 60fps single-fire section reveals */
    .reveal {
      opacity: 1;
      transform: translate3d(0, 0, 0);
      transition: opacity 200ms ease, transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .js-ready .reveal:not(.is-visible) {
      opacity: 0;
      transform: translate3d(0, 10px, 0);
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
      }
      .js-ready .reveal:not(.is-visible) {
        opacity: 1;
        transform: none;
      }
    }

    @media (max-width: 1040px) {
      .hero-grid { grid-template-columns: 1fr; gap: 32px; }
      .ledger-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
      .ledger-item { border-right: 0; margin-right: 0; padding-right: 0; }
      .pricing-grid, .tpl-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .hero-band { padding: 28px 0 40px; }
      .ledger-grid { grid-template-columns: 1fr; }
      .sec-band { padding: 48px 0; }
    }
  </style>
</head>
<body>
  ${renderSharedSiteNav({ active: 'home' })}

  <main>
    <!-- Hero -->
    <section class="hero-band">
      <div class="af-container-wide">
        <div class="hero-grid">
          <div class="hero-col">
            <h1 class="hero-h1">Forms that never store your data.</h1>
            <p class="hero-lead">
              Zero-retention forms served on your own domain. Build in Classic or Card flow, validate at the edge, and forward straight to email, Sheets, or signed webhooks.
            </p>
            <div class="hero-actions">
              <a class="af-btn af-btn-primary" href="#pricing">Start free</a>
              <a class="af-btn af-btn-outline" href="/app?demo=1">Open demo studio</a>
            </div>
            <div class="hero-facts">
              <span>Zero submission storage</span>
              <span>White-label from $${starterMonthly} AUD/mo</span>
              <span>Custom domain included</span>
            </div>
          </div>

          <div class="hero-stage" aria-label="Interactive Live Form Preview">
            <div class="hero-stage-bar">
              <span class="stage-url">forms.yourcompany.com</span>
              <div class="stage-tabs" role="group" aria-label="Switch live form layout">
                <button type="button" class="stage-tab active" data-hero-form="template-quote">Classic</button>
                <button type="button" class="stage-tab" data-hero-form="template-appointment">Appointment</button>
              </div>
            </div>
            <iframe id="hero-preview-frame" class="hero-iframe" src="/embed/${escapeHtml(defaultFormId)}" title="AskForms live preview"></iframe>
          </div>
        </div>
      </div>
    </section>

    <!-- Editorial Ledger -->
    <section id="features" class="ledger-band reveal">
      <div class="af-container">
        <div class="ledger-grid">
          <div class="ledger-item">
            <span class="ledger-num">01</span>
            <h2>Zero storage</h2>
            <p>Submissions validate at the edge and pass straight to your email, Sheets, or webhook, then vanish.</p>
          </div>
          <div class="ledger-item">
            <span class="ledger-num">02</span>
            <h2>Your domain</h2>
            <p>Map <code class="mono">forms.yourdomain.com</code> with automatic SSL and zero branding from Starter.</p>
          </div>
          <div class="ledger-item">
            <span class="ledger-num">03</span>
            <h2>Just forms</h2>
            <p>21 field types, conditional logic, PDF summaries, signatures, and QR codes without suite bloat.</p>
          </div>
          <div class="ledger-item">
            <span class="ledger-num">04</span>
            <h2>Edge delivery</h2>
            <p>Global Cloudflare speed with Turnstile bot protection, rate limiting, and HMAC webhook retries.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Competitor Comparison -->
    <section id="compare" class="sec-band is-white reveal">
      <div class="af-container">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Compare by tier</h2>
            <p class="sec-sub">Switch tiers to compare AskForms against Jotform, Typeform, Fillout, and Tally.</p>
          </div>
          <div class="seg-switch" role="group" aria-label="Select comparison tier">
            <button type="button" class="seg-switch-btn" data-compare-tier="free">Free</button>
            <button type="button" class="seg-switch-btn active" data-compare-tier="starter">Starter</button>
            <button type="button" class="seg-switch-btn" data-compare-tier="unlimited">Unlimited</button>
          </div>
        </div>

        <div class="compare-wrap">
          <table class="compare-table" id="competitor-compare-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th class="compare-col-highlight" id="cmp-head-askforms">AskForms Starter</th>
                <th id="cmp-head-jotform">Jotform Bronze</th>
                <th id="cmp-head-typeform">Typeform Basic</th>
                <th id="cmp-head-fillout">Fillout Starter</th>
                <th id="cmp-head-tally">Tally Pro</th>
              </tr>
            </thead>
            <tbody id="competitor-compare-body">
              <tr>
                <td><strong>Monthly (AUD)</strong></td>
                <td class="compare-col-highlight"><strong>$${starterMonthly} / mo</strong></td>
                <td>~$60 / mo</td>
                <td>~$60 / mo</td>
                <td>~$29 / mo</td>
                <td>~$44 / mo</td>
              </tr>
              <tr>
                <td><strong>Yearly (AUD)</strong></td>
                <td class="compare-col-highlight"><strong>$${starterAnnual} / yr</strong></td>
                <td>~$628 / yr</td>
                <td>~$517 / yr</td>
                <td>~$277 / yr</td>
                <td>~$446 / yr</td>
              </tr>
              <tr>
                <td><strong>Active forms</strong></td>
                <td class="compare-col-highlight"><strong>Unlimited</strong></td>
                <td>25</td>
                <td>Unlimited</td>
                <td>Unlimited</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td><strong>Submissions / mo</strong></td>
                <td class="compare-col-highlight"><strong>2,500</strong></td>
                <td>1,000</td>
                <td>100</td>
                <td>2,000</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td><strong>Zero branding</strong></td>
                <td class="compare-col-highlight"><strong>Included</strong></td>
                <td>Included</td>
                <td>Plus (~$120/mo)</td>
                <td>Pro (~$75/mo)</td>
                <td>Included</td>
              </tr>
              <tr>
                <td><strong>Custom domain</strong></td>
                <td class="compare-col-highlight"><strong>1 domain</strong></td>
                <td>Enterprise only</td>
                <td>Enterprise only</td>
                <td>Business (~$137/mo)</td>
                <td>Included</td>
              </tr>
              <tr>
                <td><strong>Response storage</strong></td>
                <td class="compare-col-highlight"><strong>Zero storage</strong></td>
                <td>Vendor servers</td>
                <td>Vendor servers</td>
                <td>Vendor servers</td>
                <td>Vendor servers</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="compare-note">Competitor AUD figures converted from published USD list prices (~1.54 AUD/USD).</p>
      </div>
    </section>

    <!-- 3-Tier Pricing -->
    <section id="pricing" class="sec-band reveal">
      <div class="af-container">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Pricing</h2>
            <p class="sec-sub">Start with a free magic-link workspace, or upgrade when you need your own domain.</p>
          </div>
          <div class="seg-switch" role="group" aria-label="Select billing cycle">
            <button type="button" class="seg-switch-btn active" data-billing-interval="month">Monthly</button>
            <button type="button" class="seg-switch-btn" data-billing-interval="year">Yearly</button>
          </div>
        </div>

        <div class="pricing-grid">
          <!-- T0: Free (Magic Link Only) -->
          <article class="price-card">
            <div>
              <div class="price-head">
                <h3 class="price-name">Free</h3>
              </div>
              <div class="price-num">$0 <span class="price-period">/ month</span></div>
              <p class="price-tagline">Try AskForms on live forms with no credit card.</p>
              <ul class="price-list">
                <li>Up to 3 active forms</li>
                <li>250 submissions / mo</li>
                <li>All 21 fields, logic, webhooks &amp; Sheets</li>
                <li>Hosted on askforms.app with badge</li>
              </ul>
            </div>
            <form id="signup-free-form" class="tier-form">
              <label for="free-email" class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);">Work email</label>
              <input id="free-email" name="email" type="email" placeholder="Work email address" required autocomplete="email" />
              <button type="submit" class="af-btn af-btn-outline" style="width:100%;">Send magic link</button>
              <div class="tier-hint">1 free account per domain. Set a password anytime inside the app.</div>
              <div class="tier-ok" id="free-signup-ok"></div>
              <div class="tier-err" id="free-signup-err"></div>
            </form>
          </article>

          <!-- T1: Starter -->
          <article class="price-card is-featured">
            <div>
              <div class="price-head">
                <h3 class="price-name">Starter</h3>
                <span class="price-badge">Popular</span>
              </div>
              <div class="price-num">
                <span id="starter-price-num">$${starterMonthly}</span> AUD
                <span class="price-period" id="starter-price-period">/ month</span>
              </div>
              <p class="price-tagline">White-label forms on your own domain.</p>
              <ul class="price-list">
                <li>Unlimited active forms</li>
                <li>2,500 submissions / mo</li>
                <li>Zero branding + 1 custom domain</li>
                <li>PDF emails, uploads, password gate &amp; Turnstile</li>
              </ul>
            </div>
            <form id="checkout-starter-form" class="tier-form">
              <input name="holder" type="text" placeholder="Organization name" required />
              <input name="email" type="email" placeholder="Work email address" required autocomplete="email" />
              <button id="starter-checkout-btn" type="submit" class="af-btn af-btn-primary" style="width:100%;">Start Starter</button>
              <div class="tier-err" id="starter-checkout-err"></div>
            </form>
          </article>

          <!-- T2: Unlimited -->
          <article class="price-card">
            <div>
              <div class="price-head">
                <h3 class="price-name">Unlimited</h3>
              </div>
              <div class="price-num">
                <span id="unlimited-price-num">$${unlimitedMonthly}</span> AUD
                <span class="price-period" id="unlimited-price-period">/ month</span>
              </div>
              <p class="price-tagline">High-volume routing across multiple domains.</p>
              <ul class="price-list">
                <li>Unlimited active forms</li>
                <li>Unlimited submissions (50k fair use)</li>
                <li>Zero branding + 5 custom domains</li>
                <li>Priority HMAC webhook retries</li>
              </ul>
            </div>
            <form id="checkout-unlimited-form" class="tier-form">
              <input name="holder" type="text" placeholder="Organization name" required />
              <input name="email" type="email" placeholder="Work email address" required autocomplete="email" />
              <button id="unlimited-checkout-btn" type="submit" class="af-btn af-btn-teal" style="width:100%;">Start Unlimited</button>
              <div class="tier-err" id="unlimited-checkout-err"></div>
            </form>
          </article>
        </div>
      </div>
    </section>

    <!-- Starter Templates -->
    <section id="templates" class="sec-band is-white reveal" style="border-bottom:0;">
      <div class="af-container">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Starter templates</h2>
            <p class="sec-sub">Open any template to test multi-step layout, masks, and slide-over embedding.</p>
          </div>
        </div>
        <div class="tpl-grid">${templateCardsHtml}</div>
      </div>
    </section>
  </main>

  ${renderSharedSiteFooter()}

  <script src="/widget.js" data-form="${escapeHtml(defaultFormId)}" data-mode="drawer" data-launcher="false" async></script>
  <script>
    (function () {
      // Single-fire scroll reveal (respects prefers-reduced-motion)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
        document.documentElement.classList.add('js-ready');
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.08 });
        document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
      }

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

      // Interactive Competitor Matrix by Tier
      var COMPARE_DATA = {
        free: {
          headers: ['AskForms Free', 'Jotform Starter', 'Typeform Free', 'Fillout Free', 'Tally Free'],
          rows: [
            ['Monthly (AUD)', '$0', '$0', '$0', '$0', '$0'],
            ['Yearly (AUD)', '$0', '$0', '$0', '$0', '$0'],
            ['Active forms', '3', '5', 'Unlimited (10 Q max)', 'Unlimited', 'Unlimited'],
            ['Submissions / mo', '250', '100', '10', '1,000', 'Unlimited'],
            ['Zero branding', 'Starter ($${starterMonthly}/mo)', 'Bronze (~$60/mo)', 'Plus (~$120/mo)', 'Pro (~$75/mo)', 'Pro (~$44/mo)'],
            ['Custom domain', 'Starter ($${starterMonthly}/mo)', 'Enterprise only', 'Enterprise only', 'Business (~$137/mo)', 'Pro (~$44/mo)'],
            ['Response storage', 'Zero storage', 'Vendor servers', 'Vendor servers', 'Vendor servers', 'Vendor servers']
          ]
        },
        starter: {
          headers: ['AskForms Starter', 'Jotform Bronze', 'Typeform Basic', 'Fillout Starter', 'Tally Pro'],
          rows: [
            ['Monthly (AUD)', '$${starterMonthly} / mo', '~$60 / mo', '~$60 / mo', '~$29 / mo', '~$44 / mo'],
            ['Yearly (AUD)', '$${starterAnnual} / yr', '~$628 / yr', '~$517 / yr', '~$277 / yr', '~$446 / yr'],
            ['Active forms', 'Unlimited', '25', 'Unlimited', 'Unlimited', 'Unlimited'],
            ['Submissions / mo', '2,500', '1,000', '100', '2,000', 'Unlimited'],
            ['Zero branding', 'Included', 'Included', 'Plus (~$120/mo)', 'Pro (~$75/mo)', 'Included'],
            ['Custom domain', '1 domain', 'Enterprise only', 'Enterprise only', 'Business (~$137/mo)', 'Included'],
            ['Response storage', 'Zero storage', 'Vendor servers', 'Vendor servers', 'Vendor servers', 'Vendor servers']
          ]
        },
        unlimited: {
          headers: ['AskForms Unlimited', 'Jotform Silver', 'Typeform Plus', 'Fillout Business', 'Tally Pro'],
          rows: [
            ['Monthly (AUD)', '$${unlimitedMonthly} / mo', '~$75 / mo', '~$120 / mo', '~$137 / mo', '~$44 / mo'],
            ['Yearly (AUD)', '$${unlimitedAnnual} / yr', '~$720 / yr', '~$1,035 / yr', '~$1,386 / yr', '~$446 / yr'],
            ['Active forms', 'Unlimited', '50', 'Unlimited', 'Unlimited', 'Unlimited'],
            ['Submissions / mo', 'Unlimited (50k fair use)', '2,500', '1,000', 'Unlimited', 'Unlimited'],
            ['Zero branding', 'Included', 'Included', 'Included', 'Included', 'Included'],
            ['Custom domain', '5 domains', 'Enterprise only', 'Enterprise only', 'Included', 'Included'],
            ['Response storage', 'Zero storage', 'Vendor servers', 'Vendor servers', 'Vendor servers', 'Vendor servers']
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

      // Clean Monthly / Yearly Toggle (no % badges or monthly-equivalent math)
      var billingInterval = 'month';
      var starterMonthly = ${starterMonthly};
      var starterAnnual = ${starterAnnual};
      var unlimitedMonthly = ${unlimitedMonthly};
      var unlimitedAnnual = ${unlimitedAnnual};

      function syncBillingUi() {
        var isYear = billingInterval === 'year';
        var sNum = document.getElementById('starter-price-num');
        var sPer = document.getElementById('starter-price-period');
        var uNum = document.getElementById('unlimited-price-num');
        var uPer = document.getElementById('unlimited-price-period');

        if (sNum) sNum.textContent = '$' + (isYear ? starterAnnual : starterMonthly);
        if (sPer) sPer.textContent = isYear ? '/ year' : '/ month';
        if (uNum) uNum.textContent = '$' + (isYear ? unlimitedAnnual : unlimitedMonthly);
        if (uPer) uPer.textContent = isYear ? '/ year' : '/ month';
      }

      document.querySelectorAll('[data-billing-interval]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          billingInterval = btn.getAttribute('data-billing-interval') === 'year' ? 'year' : 'month';
          document.querySelectorAll('[data-billing-interval]').forEach(function (b) { b.classList.toggle('active', b === btn); });
          syncBillingUi();
        });
      });

      // Free Tier Magic Link Login (1 free account per domain)
      var freeForm = document.getElementById('signup-free-form');
      if (freeForm) {
        freeForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          var errEl = document.getElementById('free-signup-err');
          var okEl = document.getElementById('free-signup-ok');
          var btn = freeForm.querySelector('button[type="submit"]');
          if (errEl) errEl.style.display = 'none';
          if (okEl) okEl.style.display = 'none';
          btn.disabled = true;
          btn.textContent = 'Sending link...';
          try {
            var fd = new FormData(freeForm);
            var res = await fetch('/api/hosted/magic-link', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: fd.get('email') || '' })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send sign-in link.');
            if (okEl) {
              okEl.textContent = data.message || 'Check your inbox for your sign-in link.';
              okEl.style.display = 'block';
            }
            btn.textContent = 'Link sent';
          } catch (err) {
            if (errEl) {
              errEl.textContent = err.message;
              errEl.style.display = 'block';
            }
            btn.disabled = false;
            btn.textContent = 'Send magic link';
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
