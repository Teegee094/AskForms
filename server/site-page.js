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
  const priceAud = Number(workspace.price_aud || envObj.LICENSE_PRICE_AUD || 149);
  const hostedAud = Number(workspace.hosted_monthly_aud || envObj.HOSTED_MONTHLY_PRICE_AUD || 15);
  const brandingAddonAud = Number(workspace.branding_addon_aud || envObj.BRANDING_ADDON_PRICE_AUD || 9);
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

    .compare-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 18px; background: #ffffff; box-shadow: var(--shadow-sm); }
    .compare-table { width: 100%; border-collapse: collapse; min-width: 680px; }
    .compare-table th, .compare-table td {
      padding: 15px 18px;
      text-align: left;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
      font-size: 14px;
    }
    .compare-table tr:last-child td { border-bottom: 0; }
    .compare-table th { background: var(--canvas); font-weight: 700; color: var(--ink); }
    .compare-col-highlight { background: #f4fbfa; }
    .compare-table th.compare-col-highlight { background: var(--teal-pill-bg); color: var(--teal-ink); }

    .pricing-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px; align-items: stretch; }
    .price-card { display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }
    .price-top h3 { margin: 0 0 6px; font-size: 21px; font-weight: 700; letter-spacing: -0.02em; }
    .price-num { font-size: 40px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.1; margin: 14px 0 6px; font-variant-numeric: tabular-nums; color: var(--petrol); }
    .price-period { font-size: 14px; font-weight: 600; color: var(--muted); }
    .price-list { list-style: none; padding: 0; margin: 16px 0 0; display: flex; flex-direction: column; gap: 9px; font-size: 14px; color: var(--ink-sub); }
    .price-list li::before { content: "✓ "; color: var(--teal-ink); font-weight: 700; }
    .addon-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--canvas);
      border: 1px solid var(--border);
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .tier-form { display: flex; flex-direction: column; gap: 10px; padding-top: 16px; border-top: 1px solid var(--border); }
    .tier-form input {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      font: inherit;
      font-size: 14px;
      background: #ffffff;
      color: var(--ink);
    }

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
            <h1>Pay once. Host forms on your own domain forever.</h1>
            <p class="hero-copy">
              Zero form submission storage, unlimited forms on Cloudflare's free tier, Classic and Card layouts, conditional logic, PDF attachments, and HMAC-signed webhooks without Jotform bloat or recurring SaaS lock-in.
            </p>
            <div class="hero-ctas">
              <a class="btn-hero-primary" href="#pricing">Buy Self-Hosted ($${priceAud} Once)</a>
              <a class="btn-hero-secondary" href="#pricing">Start Hosted ($${hostedAud}/mo)</a>
              <a class="btn-hero-secondary" href="/app?demo=1">Open Demo Studio</a>
            </div>
            <div class="hero-reassurance">
              <span>✓ Zero submission storage</span>
              <span>✓ Unlimited self-hosted forms</span>
              <span>✓ Your own Cloudflare domain</span>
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
          <h3>Pay Once. Host on Your Own Domain Forever.</h3>
          <p>Point <code class="mono">forms.yourcompany.com</code> to your own free Cloudflare Workers account in under 5 minutes. Zero hosting bills, automatic SSL, and 100,000 free requests per day.</p>
        </article>
        <article class="card pillar-card">
          <h3>We Never Store Your Form Data.</h3>
          <p>Submissions validate at the edge and pass directly to your email (with PDF summaries &amp; file uploads), Google Sheets, Make, Zapier, n8n, or CRM webhook, then disappear from memory.</p>
        </article>
        <article class="card pillar-card">
          <h3>Just Forms. Zero Bloat.</h3>
          <p>No end-of-year sale popups, no AI copilot pills covering save buttons, and no Tables, Apps, or Boards bundled into your workspace.</p>
        </article>
        <article class="card pillar-card">
          <h3>Hands-Off Hosted Option Available.</h3>
          <p>Prefer not to touch Cloudflare or GitHub? Choose our Hosted Subscription for instant workspace provisioning, custom CNAME support, and an optional branding-removal add-on.</p>
        </article>
      </div>
    </section>

    <!-- AskForms vs Jotform Comparison -->
    <section id="compare" class="sec">
      <div class="sec-head">
        <h2>AskForms vs. Jotform</h2>
        <p>Side-by-side comparison across cost, privacy, custom domains, and operational control.</p>
      </div>
      <div class="compare-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>Dimension</th>
              <th>Jotform</th>
              <th class="compare-col-highlight">AskForms Tier 1: Self-Hosted</th>
              <th>AskForms Tier 2: Hosted</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Pricing Model</strong></td>
              <td>Recurring SaaS plans with strict limits on forms, submissions, and branding removal</td>
              <td class="compare-col-highlight"><strong>$${priceAud} AUD one-time</strong> ("purchase and forget")</td>
              <td><strong>$${hostedAud} AUD/month</strong> (+$${brandingAddonAud}/mo to remove branding)</td>
            </tr>
            <tr>
              <td><strong>Hosting &amp; Domain</strong></td>
              <td>Hosted on jotform.com (custom domains gated behind Enterprise)</td>
              <td class="compare-col-highlight">Your own domain (<code class="mono">forms.yourcompany.com</code>) on Cloudflare Free Tier ($0/mo)</td>
              <td>Managed on AskForms Edge with optional custom domain CNAME</td>
            </tr>
            <tr>
              <td><strong>Branding</strong></td>
              <td>Jotform badge on free and starter tiers</td>
              <td class="compare-col-highlight"><strong>100% White-Label</strong> (zero AskForms branding)</td>
              <td>Subtle footer badge by default; toggleable add-on sets <code class="mono">remove_branding: true</code></td>
            </tr>
            <tr>
              <td><strong>Form Submission Data</strong></td>
              <td>Stored on Jotform servers by default</td>
              <td class="compare-col-highlight"><strong>Zero vendor storage</strong> (direct pass-through to your destinations)</td>
              <td><strong>Zero-retention pass-through</strong> (never saved in database; monthly counter only)</td>
            </tr>
            <tr>
              <td><strong>Forms &amp; Volume Limits</strong></td>
              <td>Strict monthly submission and form caps per tier</td>
              <td class="compare-col-highlight">Unlimited forms and submissions within Cloudflare's 100k req/day free tier</td>
              <td>2,500 monthly forwarded submissions tracked via single counter</td>
            </tr>
            <tr>
              <td><strong>Best For</strong></td>
              <td>Teams wanting an all-in-one SaaS suite</td>
              <td class="compare-col-highlight">Agencies, NDIS, healthcare, legal, and teams eliminating SaaS fees</td>
              <td>Businesses wanting instant managed hosting without Cloudflare setup</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Two-Tier Pricing -->
    <section id="pricing" class="sec">
      <div class="sec-head">
        <h2>Simple two-tier pricing</h2>
        <p>Start with one-time self-hosted ownership or let us host at the edge with zero submission storage.</p>
      </div>
      <div class="pricing-grid">
        <!-- Tier 1: One-Time Self-Hosted -->
        <article class="card price-card" style="border-color:#0d9488;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <h3 style="margin:0;">One-Time Self-Hosted</h3>
              <span class="tag tag-teal">100% White-Label</span>
            </div>
            <div class="price-num">$${priceAud} AUD <span class="price-period">one-time</span></div>
            <p style="margin:0;color:var(--muted);font-size:14px;">Own your forms engine forever on Cloudflare Free Tier ($0/mo hosting).</p>
            <ul class="price-list">
              <li>1-click private GitHub repo delivery + <code class="mono">wrangler.jsonc</code> setup</li>
              <li>Custom domain (<code class="mono">forms.yourcompany.com</code>) with automatic SSL</li>
              <li>Built-in <code class="mono">/admin/setup</code> wizard &amp; <code class="mono">/admin/reset</code> recovery</li>
              <li>Classic + Card modes, 21 field types, conditional logic, PDF &amp; HMAC webhooks</li>
              <li>Zero ongoing fees or submission caps</li>
            </ul>
          </div>
          <form id="checkout-self-hosted-form" class="tier-form">
            <input name="domain" type="text" placeholder="Your forms domain (e.g. forms.burracare.com)" required />
            <input name="email" type="email" placeholder="Receipt email address" required />
            <button type="submit" class="btn btn-primary" style="width:100%;">Buy Self-Hosted ($${priceAud} AUD)</button>
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:13px;padding-top:4px;">
              <a href="/self-hosted-guide" style="color:var(--teal-ink);font-weight:600;text-decoration:none;">How Self-Hosting Works</a>
              <a href="/docs/password-reset" style="color:var(--muted);text-decoration:none;">Recovery Docs</a>
            </div>
          </form>
        </article>

        <!-- Tier 2: Hosted Subscription -->
        <article class="card price-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <h3 style="margin:0;">Hosted Subscription</h3>
              <span class="tag">Managed Edge</span>
            </div>
            <div class="price-num">
              <span id="hosted-price-display">$${hostedAud}</span> AUD
              <span class="price-period">/ month</span>
            </div>
            <p style="margin:0;color:var(--muted);font-size:14px;">Instant workspace on our Cloudflare Edge with zero submission retention.</p>
            <ul class="price-list">
              <li>Up to 2,500 monthly forwarded submissions (zero payload storage)</li>
              <li>Webhooks, Resend/Postmark email + PDF summaries, Google Sheets &amp; QR codes</li>
              <li>Custom CNAME domain mapping (<code class="mono">forms.yourcompany.com</code>)</li>
              <li>Subtle "Powered by AskForms" footer badge included by default</li>
              <li>Optional paid add-on removes branding across all forms</li>
            </ul>
          </div>
          <form id="checkout-hosted-form" class="tier-form">
            <label class="addon-toggle">
              <span>Remove AskForms branding (+$${brandingAddonAud} AUD/mo)</span>
              <input id="hosted-remove-branding-cb" type="checkbox" name="removeBranding" style="width:18px;height:18px;" />
            </label>
            <input name="holder" type="text" placeholder="Organization name (e.g. Harbour Plumbing)" required />
            <input name="email" type="email" placeholder="Work email address" required />
            <button id="hosted-checkout-btn" type="submit" class="btn btn-teal" style="width:100%;">Start Hosted Plan ($${hostedAud} AUD/mo)</button>
            <div id="checkout-msg" style="display:none;font-size:13px;color:#b91c1c;"></div>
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

      var baseHosted = ${hostedAud};
      var addonHosted = ${brandingAddonAud};
      var rbCb = document.getElementById('hosted-remove-branding-cb');
      var priceEl = document.getElementById('hosted-price-display');
      var hostedBtn = document.getElementById('hosted-checkout-btn');
      if (rbCb) {
        rbCb.addEventListener('change', function () {
          var total = rbCb.checked ? baseHosted + addonHosted : baseHosted;
          if (priceEl) priceEl.textContent = '$' + total;
          if (hostedBtn) hostedBtn.textContent = 'Start Hosted Plan ($' + total + ' AUD/mo)';
        });
      }

      async function handleCheckout(formEl, plan, submitBtn, defaultLabel) {
        var fd = new FormData(formEl);
        var msg = document.getElementById('checkout-msg');
        if (msg) msg.style.display = 'none';
        submitBtn.disabled = true;
        submitBtn.textContent = 'Starting checkout...';
        try {
          var res = await fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              plan: plan,
              domain: fd.get('domain') || '',
              holder: fd.get('holder') || '',
              email: fd.get('email') || '',
              removeBranding: Boolean(fd.get('removeBranding'))
            })
          });
          var data = await res.json().catch(function () { return {}; });
          if (!res.ok || !data.checkoutUrl) throw new Error(data.error || 'Checkout unavailable in preview.');
          window.location.href = data.checkoutUrl;
        } catch (err) {
          if (msg) {
            msg.textContent = err.message;
            msg.style.display = 'block';
          }
          submitBtn.disabled = false;
          submitBtn.textContent = defaultLabel;
        }
      }

      var shForm = document.getElementById('checkout-self-hosted-form');
      if (shForm) {
        shForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var btn = shForm.querySelector('button[type="submit"]');
          handleCheckout(shForm, 'self-hosted', btn, 'Buy Self-Hosted ($${priceAud} AUD)');
        });
      }

      var hForm = document.getElementById('checkout-hosted-form');
      if (hForm) {
        hForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var total = rbCb && rbCb.checked ? baseHosted + addonHosted : baseHosted;
          handleCheckout(hForm, 'hosted', hostedBtn, 'Start Hosted Plan ($' + total + ' AUD/mo)');
        });
      }
    })();
  </script>
</body>
</html>`;
}
