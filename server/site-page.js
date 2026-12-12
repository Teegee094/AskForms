import { renderSharedSiteFooter, SHARED_SITE_CSS, SITE_BRAND_MARK_SVG } from './docs-pages.js';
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

  const templateRowsHtml = templates
    .map(
      (tpl) => `
        <button type="button" class="tpl-index-row" data-launch-tpl="${escapeHtml(tpl.id)}" data-launch-title="${escapeHtml(tpl.name)}">
          <span class="tpl-index-name">${escapeHtml(tpl.name)}</span>
          <span class="tpl-index-desc">${escapeHtml(tpl.tagline)}</span>
          <span class="tpl-index-cta">Open preview <span class="tpl-arrow" aria-hidden="true">&#8594;</span></span>
        </button>
      `
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>AskForms | Zero-Storage Edge Forms</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <link rel="alternate icon" href="/favicon.ico?v=3" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    ${SHARED_SITE_CSS}

    :root {
      --font-display: 'Bricolage Grotesque', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-serif: 'Instrument Serif', Georgia, serif;
      --font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, monospace;
      --bg: #f4f8f9;
      --surface: #ffffff;
      --petrol: #14383e;
      --petrol-deep: #0c262b;
      --teal: #0d9488;
      --teal-ink: #0f766e;
      --mint: #4fd1c5;
      --mint-hover: #38c2b5;
      --teal-wash: #e8f5f3;
      --line: #d4e2e7;
      --line-strong: #b4cad3;
      --ink: #0f292e;
      --ink-muted: #49636d;
      --spring: cubic-bezier(0.22, 1, 0.36, 1);
    }

    html { scroll-behavior: smooth; }
    body {
      font-family: var(--font-body);
      background: var(--bg);
      color: var(--ink);
      overflow-x: clip;
      -webkit-font-smoothing: antialiased;
    }

    h1, h2, h3, .price-num {
      font-family: var(--font-display);
      letter-spacing: -0.035em;
    }

    /* ============================================================
       FLOATING SCROLL HEADER (SUBTLE FROSTED TRANSPARENCY ON SCROLL)
       ============================================================ */
    .float-nav-wrap {
      position: fixed;
      top: 14px;
      left: 0;
      right: 0;
      z-index: 120;
      display: flex;
      justify-content: center;
      padding: 0 16px;
      pointer-events: none;
    }
    .float-nav {
      pointer-events: auto;
      position: relative;
      width: 100%;
      max-width: 1160px;
      height: 58px;
      padding: 0 10px 0 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(20, 56, 62, 0.1);
      border-radius: 14px;
      box-shadow: 0 8px 24px -16px rgba(12, 38, 43, 0.16);
      overflow: hidden;
      transition: max-width 260ms var(--spring), background-color 220ms ease, box-shadow 220ms ease, border-color 220ms ease;
    }
    .float-nav.is-scrolled {
      max-width: 960px;
      background: rgba(255, 255, 255, 0.72);
      backdrop-filter: blur(18px) saturate(160%);
      -webkit-backdrop-filter: blur(18px) saturate(160%);
      border-color: rgba(20, 56, 62, 0.14);
      box-shadow: 0 18px 40px -20px rgba(12, 38, 43, 0.28);
    }
    .scroll-progress-line {
      position: absolute;
      left: 0;
      bottom: 0;
      height: 2px;
      width: 100%;
      background: var(--teal);
      transform-origin: left center;
      transform: scaleX(0);
      will-change: transform;
    }
    .fn-brand {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      text-decoration: none;
      color: var(--petrol);
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 16px;
      letter-spacing: -0.025em;
      flex-shrink: 0;
    }
    .fn-links {
      display: flex;
      align-items: center;
      gap: 4px;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .fn-links a {
      padding: 7px 12px;
      border-radius: 8px;
      text-decoration: none;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink-muted);
      transition: color 140ms ease, background-color 140ms ease;
    }
    .fn-links a:hover {
      color: var(--petrol);
      background: rgba(20, 56, 62, 0.06);
    }
    .fn-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .fn-ghost {
      padding: 8px 12px;
      border-radius: 8px;
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      color: var(--petrol);
      transition: background-color 140ms ease;
    }
    .fn-ghost:hover { background: rgba(20, 56, 62, 0.06); }
    .fn-cta {
      display: inline-flex;
      align-items: center;
      height: 38px;
      padding: 0 15px;
      border-radius: 9px;
      background: var(--petrol);
      color: #ffffff;
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      transition: background-color 140ms ease;
    }
    .fn-cta:hover { background: var(--petrol-deep); }

    /* Containers & Buttons */
    .af-wrap {
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      padding: 0 24px;
    }
    .af-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 46px;
      padding: 0 22px;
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
    .af-btn:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
    .af-btn-primary { background: var(--petrol); color: #ffffff; }
    .af-btn-primary:hover { background: var(--petrol-deep); }
    .af-btn-mint { background: var(--mint); color: var(--petrol-deep); }
    .af-btn-mint:hover { background: var(--mint-hover); }
    .af-btn-teal { background: var(--teal); color: #ffffff; }
    .af-btn-teal:hover { background: var(--teal-ink); }
    .af-btn-outline { background: #ffffff; color: var(--petrol); border-color: var(--line-strong); }
    .af-btn-outline:hover { background: #edf4f6; border-color: var(--petrol); }

    /* ============================================================
       HERO: BREATHING EDITORIAL CANVAS + COMPACT INTERACTIVE PREVIEW
       ============================================================ */
    .hero-sec {
      padding: 132px 0 84px;
      position: relative;
      background:
        radial-gradient(circle at 1px 1px, rgba(20, 56, 62, 0.075) 1px, transparent 0);
      background-size: 28px 28px;
    }
    .hero-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.08fr) minmax(0, 460px);
      gap: 56px;
      align-items: center;
    }
    .hero-copy-col {
      min-width: 0;
    }
    .hero-h1 {
      margin: 0 0 22px;
      font-size: clamp(44px, 5.8vw, 76px);
      font-weight: 700;
      line-height: 0.98;
      color: var(--petrol);
    }
    .hero-line {
      display: block;
      overflow: hidden;
    }
    .hero-line > span {
      display: inline-block;
      animation: heroUnmask 360ms var(--spring) both;
    }
    .hero-line:nth-child(2) > span { animation-delay: 75ms; }
    .hero-serif {
      font-family: var(--font-serif);
      font-style: italic;
      font-weight: 400;
      color: var(--teal-ink);
      letter-spacing: -0.01em;
      padding-right: 4px;
    }
    @keyframes heroUnmask {
      from { transform: translate3d(0, 105%, 0); opacity: 0; }
      to { transform: translate3d(0, 0, 0); opacity: 1; }
    }
    .hero-lead {
      margin: 0 0 30px;
      font-size: 16.5px;
      line-height: 1.6;
      color: var(--ink-muted);
      max-width: 44ch;
    }
    .hero-ctas {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 30px;
    }
    .hero-modes-label {
      font-size: 12.5px;
      font-weight: 500;
      color: var(--ink-muted);
      margin-bottom: 10px;
    }

    /* Compact Realistic Interactive Form Preview Card */
    .preview-dock {
      width: 100%;
      max-width: 460px;
      margin-left: auto;
      background: var(--petrol-deep);
      border-radius: 20px;
      padding: 12px;
      border: 1px solid rgba(79, 209, 197, 0.22);
      box-shadow: 0 30px 60px -30px rgba(12, 38, 43, 0.52);
    }
    .preview-dock-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 2px 6px 10px;
    }
    .win-dots {
      display: inline-flex;
      gap: 5px;
    }
    .win-dots span {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.24);
    }
    .dock-url {
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: rgba(240, 253, 250, 0.8);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .dock-frame-wrap {
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      position: relative;
      min-height: 410px;
      display: flex;
      flex-direction: column;
    }
    .dock-poster {
      flex: 1;
      padding: 28px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
      background: #ffffff;
    }
    .dock-poster.is-hidden { display: none; }
    .poster-skel {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .poster-head {
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 700;
      color: var(--petrol);
      margin: 0;
    }
    .poster-sub {
      font-size: 13px;
      color: var(--ink-muted);
      margin: 4px 0 0;
    }
    .poster-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .poster-lbl {
      font-size: 12px;
      font-weight: 600;
      color: var(--petrol);
    }
    .poster-inp {
      height: 38px;
      border-radius: 9px;
      border: 1px solid var(--line);
      background: var(--bg);
      padding: 0 12px;
      display: flex;
      align-items: center;
      font-size: 12.5px;
      color: var(--ink-muted);
    }
    .poster-foot {
      margin-top: auto;
      padding-top: 14px;
      border-top: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .hero-iframe {
      width: 100%;
      height: 430px;
      border: 0;
      display: none;
      background: #ffffff;
    }
    .hero-iframe.is-live { display: block; }

    /* 60fps Sliding Segmented Controls (Spring Thumb) */
    .slide-seg {
      position: relative;
      display: inline-flex;
      align-items: center;
      padding: 4px;
      border-radius: 10px;
      background: #e7f0f3;
      border: 1px solid var(--line);
    }
    .slide-seg-thumb {
      position: absolute;
      top: 4px;
      left: 0;
      height: calc(100% - 8px);
      border-radius: 7px;
      background: var(--petrol);
      transition: transform 220ms var(--spring), width 220ms var(--spring);
      pointer-events: none;
      z-index: 1;
    }
    .slide-seg-btn {
      position: relative;
      z-index: 2;
      padding: 7px 14px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: var(--ink-muted);
      font-family: var(--font-body);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      transition: color 160ms ease;
    }
    .slide-seg-btn.active { color: #ffffff; }

    /* ============================================================
       KINETIC CAPABILITY TICKER (SLOWS SMOOTHLY ON HOVER)
       ============================================================ */
    .ticker-band {
      background: var(--petrol);
      color: rgba(240, 253, 250, 0.9);
      border-top: 1px solid rgba(79, 209, 197, 0.18);
      border-bottom: 1px solid rgba(79, 209, 197, 0.18);
      overflow: hidden;
      padding: 15px 0;
    }
    .ticker-track {
      display: flex;
      width: max-content;
      gap: 32px;
      animation: tickerSlide 28s linear infinite;
      will-change: transform;
    }
    .ticker-item {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      font-family: var(--font-mono);
      font-size: 12.5px;
      white-space: nowrap;
    }
    .ticker-sep {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--mint);
    }
    @keyframes tickerSlide {
      from { transform: translate3d(0, 0, 0); }
      to { transform: translate3d(-50%, 0, 0); }
    }

    /* ============================================================
       CLEANED-UP ASYMMETRIC BENTO (CONCISE, ZERO NOISE)
       ============================================================ */
    .sec-band {
      padding: 76px 0;
    }
    .sec-band.is-white {
      background: #ffffff;
      border-top: 1px solid var(--line);
      border-bottom: 1px solid var(--line);
    }
    .sec-head-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      margin-bottom: 32px;
    }
    .sec-title {
      margin: 0;
      font-size: clamp(28px, 3.4vw, 40px);
      font-weight: 700;
      color: var(--petrol);
      line-height: 1.08;
    }
    .sec-sub {
      margin: 8px 0 0;
      font-size: 15px;
      color: var(--ink-muted);
      max-width: 48ch;
    }

    .sheen-card {
      position: relative;
      overflow: hidden;
    }
    .sheen-card::after {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      background: radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgba(13, 148, 136, 0.1), transparent 65%);
      transition: opacity 180ms ease;
    }
    .sheen-card:hover::after { opacity: 1; }

    .bento-grid {
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      gap: 18px;
    }
    .bento-card {
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }
    .bento-card:hover {
      border-color: var(--line-strong);
      box-shadow: 0 18px 36px -28px rgba(20, 56, 62, 0.22);
    }
    .bento-7 { grid-column: span 7; }
    .bento-5 { grid-column: span 5; }
    .bento-dark {
      background: var(--petrol);
      border-color: var(--petrol);
      color: #ffffff;
    }
    .bento-dark:hover { border-color: var(--teal); }
    .bento-wash {
      background: var(--teal-wash);
      border-color: #c5e6e1;
    }
    .bento-title {
      margin: 0 0 6px;
      font-size: 21px;
      font-weight: 700;
      color: var(--petrol);
    }
    .bento-dark .bento-title { color: #ffffff; }
    .bento-copy {
      margin: 0;
      font-size: 14px;
      line-height: 1.55;
      color: var(--ink-muted);
      max-width: 42ch;
    }
    .bento-dark .bento-copy { color: rgba(240, 253, 250, 0.8); }

    .edge-stat-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 13px 16px;
      border-radius: 12px;
      background: rgba(8, 26, 30, 0.65);
      border: 1px solid rgba(79, 209, 197, 0.2);
      font-family: var(--font-mono);
      font-size: 12.5px;
      color: rgba(240, 253, 250, 0.9);
    }
    .edge-stat-ok { color: var(--mint); font-weight: 600; }

    .domain-demo-box {
      background: var(--bg);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .domain-demo-url {
      font-family: var(--font-mono);
      font-size: 12.5px;
      color: var(--petrol);
    }
    .mini-switch {
      height: 30px;
      padding: 0 11px;
      border-radius: 7px;
      border: 1px solid var(--line-strong);
      background: #ffffff;
      color: var(--petrol);
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .mini-switch.is-on {
      background: var(--petrol);
      border-color: var(--petrol);
      color: #ffffff;
    }

    .field-chip-cloud {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .field-chip {
      padding: 7px 12px;
      border-radius: 8px;
      background: #ffffff;
      border: 1px solid #c5e6e1;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--petrol);
    }

    .dest-inline {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .dest-tag {
      padding: 8px 13px;
      border-radius: 9px;
      background: var(--bg);
      border: 1px solid var(--line);
      font-size: 13px;
      font-weight: 600;
      color: var(--petrol);
    }

    /* ============================================================
       INTERACTIVE COMPETITOR COMPARISON
       ============================================================ */
    .compare-wrap {
      overflow-x: auto;
      border: 1px solid var(--line);
      border-radius: 16px;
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
      padding: 15px 16px;
      text-align: left;
      border-bottom: 1px solid var(--line);
      font-size: 13.5px;
      color: var(--ink);
    }
    .compare-table tbody { transition: opacity 140ms ease; }
    .compare-table tbody.is-swapping { opacity: 0.35; }
    .compare-table tbody tr:last-child td { border-bottom: 0; }
    .compare-table th {
      background: var(--bg);
      font-weight: 600;
      color: var(--ink-muted);
      font-size: 13px;
    }
    .compare-col-highlight { background: var(--teal-wash); }
    .compare-table th.compare-col-highlight {
      background: var(--petrol);
      color: #ffffff;
      font-weight: 700;
    }
    .compare-note {
      margin: 12px 0 0;
      font-size: 12.5px;
      color: var(--ink-muted);
    }

    /* ============================================================
       ELEVATED EDITORIAL MONTHLY / YEARLY TOGGLE + 3-TIER PRICING
       ============================================================ */
    .billing-switch-wrap {
      display: inline-flex;
      align-items: center;
      gap: 14px;
    }
    .billing-lbl {
      border: 0;
      background: transparent;
      padding: 4px 0;
      font-family: var(--font-display);
      font-size: 16px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--ink-muted);
      cursor: pointer;
      transition: color 160ms ease;
    }
    .billing-lbl.active {
      color: var(--petrol);
    }
    .billing-track {
      position: relative;
      width: 56px;
      height: 30px;
      padding: 0;
      border-radius: 999px;
      border: 1px solid rgba(20, 56, 62, 0.22);
      background: var(--petrol);
      cursor: pointer;
      transition: background-color 200ms ease, border-color 200ms ease;
    }
    .billing-track:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
    .billing-knob {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--mint);
      box-shadow: 0 2px 6px rgba(12, 38, 43, 0.28);
      transition: transform 240ms var(--spring);
    }
    .billing-track[aria-checked="true"] .billing-knob {
      transform: translate3d(26px, 0, 0);
    }

    .pricing-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 20px;
      align-items: stretch;
    }
    .price-card {
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 24px;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }
    .price-card.is-featured {
      background: var(--petrol);
      border-color: var(--petrol);
      color: #ffffff;
      box-shadow: 0 28px 56px -28px rgba(12, 38, 43, 0.52);
    }
    .price-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
    }
    .price-name {
      margin: 0;
      font-size: 21px;
      font-weight: 700;
      color: var(--petrol);
    }
    .price-card.is-featured .price-name { color: #ffffff; }
    .price-badge {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 500;
      color: var(--petrol-deep);
      background: var(--mint);
      padding: 3px 9px;
      border-radius: 6px;
    }
    .price-num {
      margin: 16px 0 4px;
      font-size: 42px;
      font-weight: 700;
      line-height: 1.02;
      color: var(--petrol);
      font-variant-numeric: tabular-nums;
    }
    .price-card.is-featured .price-num { color: #ffffff; }
    .price-period {
      font-family: var(--font-body);
      font-size: 14px;
      font-weight: 500;
      color: var(--ink-muted);
    }
    .price-card.is-featured .price-period { color: rgba(240, 253, 250, 0.72); }
    .price-tagline {
      margin: 8px 0 0;
      font-size: 13.5px;
      color: var(--ink-muted);
      line-height: 1.5;
    }
    .price-card.is-featured .price-tagline { color: rgba(240, 253, 250, 0.8); }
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
    .price-card.is-featured .price-list {
      border-top-color: rgba(255, 255, 255, 0.14);
      color: rgba(240, 253, 250, 0.94);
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
    .price-card.is-featured .price-list li::before { color: var(--mint); }
    .tier-form {
      display: flex;
      flex-direction: column;
      gap: 9px;
      padding-top: 18px;
      border-top: 1px solid var(--line);
    }
    .price-card.is-featured .tier-form { border-top-color: rgba(255, 255, 255, 0.14); }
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
    .price-card.is-featured .tier-form input {
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 255, 255, 0.22);
      color: #ffffff;
    }
    .price-card.is-featured .tier-form input::placeholder { color: rgba(240, 253, 250, 0.65); }
    .tier-form input:focus {
      outline: none;
      border-color: var(--teal);
      box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.16);
    }
    .tier-err {
      display: none;
      font-size: 12.5px;
      color: #b91c1c;
      font-weight: 500;
    }
    .price-card.is-featured .tier-err { color: #fecaca; }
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
    .pricing-footnote {
      margin: 18px 0 0;
      font-size: 13px;
      color: var(--ink-muted);
    }

    /* ============================================================
       UNIQUE EDITORIAL TEMPLATE INDEX (ZERO NUMBERS, ZERO EYEBROWS)
       ============================================================ */
    .tpl-index {
      border-top: 1px solid var(--line);
    }
    .tpl-index-row {
      width: 100%;
      text-align: left;
      background: transparent;
      border: 0;
      border-bottom: 1px solid var(--line);
      padding: 22px 14px;
      display: grid;
      grid-template-columns: minmax(180px, 0.9fr) minmax(0, 1.5fr) auto;
      align-items: center;
      gap: 20px;
      cursor: pointer;
      font-family: inherit;
      transition: background-color 150ms ease, padding-left 180ms var(--spring);
    }
    .tpl-index-row:hover {
      background: var(--teal-wash);
      padding-left: 22px;
    }
    .tpl-index-row:focus-visible {
      outline: 2px solid var(--teal);
      outline-offset: -2px;
    }
    .tpl-index-name {
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--petrol);
    }
    .tpl-index-desc {
      font-size: 14px;
      color: var(--ink-muted);
      line-height: 1.5;
    }
    .tpl-index-cta {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13.5px;
      font-weight: 600;
      color: var(--teal-ink);
      white-space: nowrap;
    }
    .tpl-arrow {
      transition: transform 150ms var(--spring);
    }
    .tpl-index-row:hover .tpl-arrow {
      transform: translate3d(4px, 0, 0);
    }

    /* Scroll reveal */
    .reveal {
      opacity: 1;
      transform: translate3d(0, 0, 0);
      transition: opacity 240ms ease, transform 240ms var(--spring);
    }
    .js-ready .reveal:not(.is-visible) {
      opacity: 0;
      transform: translate3d(0, 14px, 0);
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
      }
      .ticker-track { animation: none !important; }
      .js-ready .reveal:not(.is-visible) { opacity: 1; transform: none; }
    }

    @media (max-width: 1040px) {
      .hero-layout { grid-template-columns: 1fr; gap: 36px; }
      .preview-dock { margin-left: 0; max-width: 520px; }
      .bento-7, .bento-5 { grid-column: span 12; }
      .pricing-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 820px) {
      .fn-links { display: none; }
      .tpl-index-row { grid-template-columns: 1fr; gap: 8px; padding: 18px 8px; }
      .tpl-index-row:hover { padding-left: 12px; }
    }
    @media (max-width: 560px) {
      .fn-ghost { display: none; }
      .hero-sec { padding: 102px 0 56px; }
      .sec-band { padding: 52px 0; }
    }
  </style>
</head>
<body>
  <!-- Floating Scroll Header -->
  <div class="float-nav-wrap">
    <header class="float-nav" id="floating-nav">
      <a class="fn-brand" href="/">
        ${SITE_BRAND_MARK_SVG}
        <span>AskForms</span>
      </a>
      <nav aria-label="Primary">
        <ul class="fn-links">
          <li><a href="#features">Architecture</a></li>
          <li><a href="#compare">Compare</a></li>
          <li><a href="#pricing">Pricing</a></li>
          <li><a href="#templates">Templates</a></li>
        </ul>
      </nav>
      <div class="fn-actions">
        <a class="fn-ghost" href="/app?demo=1">Demo</a>
        <a class="fn-ghost" href="/admin/login">Sign in</a>
        <a class="fn-cta" href="#pricing">Start free</a>
      </div>
      <div class="scroll-progress-line" id="scroll-progress-line" aria-hidden="true"></div>
    </header>
  </div>

  <main>
    <!-- Editorial Hero + Compact Interactive Form Dock -->
    <section class="hero-sec">
      <div class="af-wrap">
        <div class="hero-layout">
          <div class="hero-copy-col">
            <h1 class="hero-h1">
              <span class="hero-line"><span>Forms that <em class="hero-serif">never</em></span></span>
              <span class="hero-line"><span>keep your data.</span></span>
            </h1>
            <p class="hero-lead">
              Zero-retention edge forms on your own domain. Validate at Cloudflare speed and dispatch straight to email PDFs, Sheets, or signed webhooks.
            </p>
            <div class="hero-ctas">
              <a class="af-btn af-btn-primary" href="#pricing">Start free</a>
              <a class="af-btn af-btn-outline" href="/app?demo=1">Open demo studio</a>
            </div>
            <div class="hero-modes-label">Preview a live form format</div>
            <div class="slide-seg" data-slide-seg="hero" role="group" aria-label="Preview form format">
              <div class="slide-seg-thumb" aria-hidden="true"></div>
              <button type="button" class="slide-seg-btn active" data-hero-form="template-quote" data-hero-path="/quote">Classic</button>
              <button type="button" class="slide-seg-btn" data-hero-form="template-appointment" data-hero-path="/booking">Appointment</button>
              <button type="button" class="slide-seg-btn" data-hero-drawer="template-quote">Slide-Over</button>
            </div>
          </div>

          <!-- Compact Realistic Embedded Form Card (Loads on demand or via switcher) -->
          <div class="preview-dock" aria-label="Compact Live Form Preview">
            <div class="preview-dock-bar">
              <div class="win-dots" aria-hidden="true"><span></span><span></span><span></span></div>
              <span class="dock-url" id="stage-domain-pill">forms.yourcompany.com/quote</span>
            </div>
            <div class="dock-frame-wrap">
              <div class="dock-poster" id="dock-poster">
                <div class="poster-skel">
                  <div>
                    <h2 class="poster-head">Request a Quote</h2>
                    <p class="poster-sub">Live zero-storage form on your own domain.</p>
                  </div>
                  <div class="poster-field">
                    <span class="poster-lbl">Full name</span>
                    <div class="poster-inp">Alex Taylor</div>
                  </div>
                  <div class="poster-field">
                    <span class="poster-lbl">Work email</span>
                    <div class="poster-inp">alex@yourcompany.com</div>
                  </div>
                  <div class="poster-field">
                    <span class="poster-lbl">Project details</span>
                    <div class="poster-inp" style="height:64px;align-items:flex-start;padding-top:10px;">Forward directly to email PDF + webhook...</div>
                  </div>
                </div>
                <div class="poster-foot">
                  <button type="button" class="af-btn af-btn-primary" id="activate-live-preview" style="height:38px;padding:0 16px;font-size:13px;">Try interactive form</button>
                  <button type="button" class="af-btn af-btn-outline" data-hero-drawer="template-quote" style="height:38px;padding:0 14px;font-size:13px;">Pop-in drawer</button>
                </div>
              </div>
              <iframe id="hero-preview-frame" class="hero-iframe" data-src="/embed/${escapeHtml(defaultFormId)}" title="AskForms live preview"></iframe>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Kinetic Capability Ticker (Slows smoothly on hover) -->
    <div class="ticker-band" id="ticker-band" aria-label="Platform capabilities">
      <div class="ticker-track" id="ticker-track">
        <span class="ticker-item">Zero Submission Storage <span class="ticker-sep"></span></span>
        <span class="ticker-item">Custom Domain SSL <span class="ticker-sep"></span></span>
        <span class="ticker-item">Pure-JS PDF Summaries <span class="ticker-sep"></span></span>
        <span class="ticker-item">HMAC-SHA256 Webhooks <span class="ticker-sep"></span></span>
        <span class="ticker-item">21 Field Types <span class="ticker-sep"></span></span>
        <span class="ticker-item">Classic &amp; Card Flow <span class="ticker-sep"></span></span>
        <span class="ticker-item">Cloudflare Turnstile <span class="ticker-sep"></span></span>
        <span class="ticker-item">Vector QR Codes <span class="ticker-sep"></span></span>
        <span class="ticker-item">Zero Submission Storage <span class="ticker-sep"></span></span>
        <span class="ticker-item">Custom Domain SSL <span class="ticker-sep"></span></span>
        <span class="ticker-item">Pure-JS PDF Summaries <span class="ticker-sep"></span></span>
        <span class="ticker-item">HMAC-SHA256 Webhooks <span class="ticker-sep"></span></span>
        <span class="ticker-item">21 Field Types <span class="ticker-sep"></span></span>
        <span class="ticker-item">Classic &amp; Card Flow <span class="ticker-sep"></span></span>
        <span class="ticker-item">Cloudflare Turnstile <span class="ticker-sep"></span></span>
        <span class="ticker-item">Vector QR Codes <span class="ticker-sep"></span></span>
      </div>
    </div>

    <!-- Cleaned-up Asymmetric Bento -->
    <section id="features" class="sec-band reveal">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Engineered to leave zero trace.</h2>
            <p class="sec-sub">Modern form workflows without storing your customers' data.</p>
          </div>
        </div>

        <div class="bento-grid">
          <article class="bento-card bento-7 bento-dark">
            <div>
              <h3 class="bento-title">Pass-through edge execution</h3>
              <p class="bento-copy">Validate in memory, dispatch your PDF email and signed webhook, then purge immediately.</p>
            </div>
            <div class="edge-stat-row">
              <span>POST /f/intake</span>
              <span class="edge-stat-ok">200 OK · 0 KB stored</span>
            </div>
          </article>

          <article class="bento-card bento-5 sheen-card">
            <div>
              <h3 class="bento-title">Your domain. Zero badge.</h3>
              <p class="bento-copy">White-label hosting and SSL included from Starter.</p>
            </div>
            <div class="domain-demo-box">
              <span class="domain-demo-url" id="demo-domain-url">forms.yourcompany.com</span>
              <button type="button" class="mini-switch is-on" id="demo-whitelabel-toggle">White-label</button>
            </div>
          </article>

          <article class="bento-card bento-5 bento-wash">
            <div>
              <h3 class="bento-title">21 fields &amp; live logic</h3>
              <p class="bento-copy">Classic or Card layouts with show, hide, require, and routing rules.</p>
            </div>
            <div class="field-chip-cloud">
              <span class="field-chip">Signature</span>
              <span class="field-chip">File Upload</span>
              <span class="field-chip">Input Masks</span>
              <span class="field-chip">URL Prefill</span>
            </div>
          </article>

          <article class="bento-card bento-7 sheen-card">
            <div>
              <h3 class="bento-title">Direct to your existing stack</h3>
              <p class="bento-copy">Forward responses with automatic retries straight into your tools.</p>
            </div>
            <div class="dest-inline">
              <span class="dest-tag">Resend / SMTP</span>
              <span class="dest-tag">HMAC Webhooks</span>
              <span class="dest-tag">Google Sheets</span>
              <span class="dest-tag">Make · Zapier · n8n</span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Interactive Competitor Comparison -->
    <section id="compare" class="sec-band is-white reveal">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Compare by tier</h2>
            <p class="sec-sub">Switch tiers to compare AskForms against Jotform, Typeform, Fillout, and Tally.</p>
          </div>
          <div class="slide-seg" data-slide-seg="compare" role="group" aria-label="Select comparison tier">
            <div class="slide-seg-thumb" aria-hidden="true"></div>
            <button type="button" class="slide-seg-btn" data-compare-tier="free">Free</button>
            <button type="button" class="slide-seg-btn active" data-compare-tier="starter">Starter</button>
            <button type="button" class="slide-seg-btn" data-compare-tier="unlimited">Unlimited</button>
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

    <!-- 3-Tier Pricing (Unified Signup Forms + Editorial Switch) -->
    <section id="pricing" class="sec-band reveal">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Pricing</h2>
            <p class="sec-sub">Start free on askforms.app, or upgrade when you need your own domain.</p>
          </div>
          <div class="billing-switch-wrap" role="group" aria-label="Billing frequency">
            <button type="button" class="billing-lbl active" data-billing-interval="month">Monthly</button>
            <button type="button" class="billing-track" id="billing-toggle-track" role="switch" aria-checked="false" aria-label="Toggle yearly billing">
              <span class="billing-knob" aria-hidden="true"></span>
            </button>
            <button type="button" class="billing-lbl" data-billing-interval="year">Yearly</button>
          </div>
        </div>

        <div class="pricing-grid">
          <!-- T0: Free -->
          <article class="price-card sheen-card">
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
              <input name="holder" type="text" placeholder="Organization name" required />
              <input name="email" type="email" placeholder="Work email address" required autocomplete="email" />
              <button type="submit" class="af-btn af-btn-outline" style="width:100%;">Start Free</button>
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
              <button id="starter-checkout-btn" type="submit" class="af-btn af-btn-mint" style="width:100%;">Start Starter</button>
              <div class="tier-err" id="starter-checkout-err"></div>
            </form>
          </article>

          <!-- T2: Unlimited -->
          <article class="price-card sheen-card">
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
        <p class="pricing-footnote">All accounts sign in via email magic link (set a password anytime inside the app). Free tier is limited to 1 workspace per domain.</p>
      </div>
    </section>

    <!-- Unique Editorial Templates Directory -->
    <section id="templates" class="sec-band is-white reveal">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Starter templates</h2>
            <p class="sec-sub">Select any form to test it live in a slide-over drawer.</p>
          </div>
        </div>
        <div class="tpl-index">${templateRowsHtml}</div>
      </div>
    </section>
  </main>

  ${renderSharedSiteFooter()}

  <script src="/widget.js" data-form="${escapeHtml(defaultFormId)}" data-mode="drawer" data-launcher="false" async></script>
  <script>
    (function () {
      var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // 1. Floating Scroll Header + Live Progress Rail (rAF)
      var navEl = document.getElementById('floating-nav');
      var progEl = document.getElementById('scroll-progress-line');
      var ticking = false;
      function updateScrollChrome() {
        ticking = false;
        var y = window.scrollY || window.pageYOffset || 0;
        if (navEl) navEl.classList.toggle('is-scrolled', y > 28);
        if (progEl) {
          var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          progEl.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / max)) + ')';
        }
      }
      window.addEventListener('scroll', function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateScrollChrome);
        }
      }, { passive: true });
      updateScrollChrome();

      // 2. Smooth Ticker Slowdown on Hover (Web Animations API playbackRate)
      var tickerBand = document.getElementById('ticker-band');
      var tickerTrack = document.getElementById('ticker-track');
      if (tickerBand && tickerTrack && !prefersReduced && tickerTrack.getAnimations) {
        function setTickerRate(rate) {
          tickerTrack.getAnimations().forEach(function (anim) {
            if (typeof anim.updatePlaybackRate === 'function') anim.updatePlaybackRate(rate);
            else anim.playbackRate = rate;
          });
        }
        tickerBand.addEventListener('mouseenter', function () { setTickerRate(0.22); });
        tickerBand.addEventListener('mouseleave', function () { setTickerRate(1); });
      }

      // 3. Single-fire Scroll Reveals
      if (!prefersReduced && 'IntersectionObserver' in window) {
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

      // 4. Pointer-follow Sheen on Cards (60fps)
      if (!prefersReduced && window.matchMedia('(hover: hover)').matches) {
        document.querySelectorAll('.sheen-card').forEach(function (card) {
          card.addEventListener('pointermove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
          });
        });
      }

      // 5. 60fps Sliding Spring Thumb for Segmented Controls
      function positionSlideSeg(seg) {
        var active = seg.querySelector('.slide-seg-btn.active');
        var thumb = seg.querySelector('.slide-seg-thumb');
        if (!active || !thumb) return;
        thumb.style.width = active.offsetWidth + 'px';
        thumb.style.transform = 'translate3d(' + active.offsetLeft + 'px, 0, 0)';
      }
      function syncAllSlideSegs() {
        document.querySelectorAll('[data-slide-seg]').forEach(positionSlideSeg);
      }
      window.addEventListener('resize', syncAllSlideSegs);
      requestAnimationFrame(syncAllSlideSegs);

      // 6. Compact Hero Interactive Form Activation & Switcher
      var frame = document.getElementById('hero-preview-frame');
      var poster = document.getElementById('dock-poster');
      var activateBtn = document.getElementById('activate-live-preview');
      var domainPill = document.getElementById('stage-domain-pill');
      var heroSeg = document.querySelector('[data-slide-seg="hero"]');

      function loadHeroForm(formId, pathText) {
        if (poster) poster.classList.add('is-hidden');
        if (frame) {
          frame.classList.add('is-live');
          frame.src = '/embed/' + encodeURIComponent(formId);
        }
        if (domainPill && pathText) domainPill.textContent = 'forms.yourcompany.com' + pathText;
      }

      if (activateBtn) {
        activateBtn.addEventListener('click', function () {
          loadHeroForm('${escapeHtml(defaultFormId)}', '/quote');
        });
      }

      document.querySelectorAll('[data-hero-form]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          heroSeg.querySelectorAll('.slide-seg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
          positionSlideSeg(heroSeg);
          loadHeroForm(btn.getAttribute('data-hero-form'), btn.getAttribute('data-hero-path') || '/quote');
        });
      });

      document.querySelectorAll('[data-hero-drawer]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (window.AskForms && window.AskForms.open) {
            window.AskForms.open({ formId: btn.getAttribute('data-hero-drawer'), mode: 'drawer', title: 'Live Slide-Over Form' });
          }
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

      // 7. Interactive White-Label Toggle inside Bento 2
      var wlBtn = document.getElementById('demo-whitelabel-toggle');
      var wlDomain = document.getElementById('demo-domain-url');
      if (wlBtn) {
        wlBtn.addEventListener('click', function () {
          var on = wlBtn.classList.toggle('is-on');
          wlBtn.textContent = on ? 'White-label' : 'Free badge';
          if (wlDomain) wlDomain.textContent = on ? 'forms.yourcompany.com' : 'askforms.app/f/intake';
        });
      }

      // 8. Interactive Competitor Comparison Matrix by Tier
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

      var compareSeg = document.querySelector('[data-slide-seg="compare"]');
      function renderCompareTier(tierKey) {
        var data = COMPARE_DATA[tierKey] || COMPARE_DATA.starter;
        var ids = ['cmp-head-askforms', 'cmp-head-jotform', 'cmp-head-typeform', 'cmp-head-fillout', 'cmp-head-tally'];
        ids.forEach(function (id, i) {
          var el = document.getElementById(id);
          if (el) el.textContent = data.headers[i];
        });
        var tbody = document.getElementById('competitor-compare-body');
        if (!tbody) return;
        tbody.classList.add('is-swapping');
        setTimeout(function () {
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
          tbody.classList.remove('is-swapping');
        }, 70);
      }

      document.querySelectorAll('[data-compare-tier]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tier = btn.getAttribute('data-compare-tier');
          compareSeg.querySelectorAll('.slide-seg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
          positionSlideSeg(compareSeg);
          renderCompareTier(tier);
        });
      });

      // 9. Editorial Tactile Monthly / Yearly Switch
      var billingInterval = 'month';
      var starterMonthly = ${starterMonthly};
      var starterAnnual = ${starterAnnual};
      var unlimitedMonthly = ${unlimitedMonthly};
      var unlimitedAnnual = ${unlimitedAnnual};
      var billingTrack = document.getElementById('billing-toggle-track');

      function setBillingInterval(next) {
        billingInterval = next === 'year' ? 'year' : 'month';
        var isYear = billingInterval === 'year';
        if (billingTrack) billingTrack.setAttribute('aria-checked', String(isYear));
        document.querySelectorAll('[data-billing-interval]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-billing-interval') === billingInterval);
        });
        var sNum = document.getElementById('starter-price-num');
        var sPer = document.getElementById('starter-price-period');
        var uNum = document.getElementById('unlimited-price-num');
        var uPer = document.getElementById('unlimited-price-period');
        if (sNum) sNum.textContent = '$' + (isYear ? starterAnnual : starterMonthly);
        if (sPer) sPer.textContent = isYear ? '/ year' : '/ month';
        if (uNum) uNum.textContent = '$' + (isYear ? unlimitedAnnual : unlimitedMonthly);
        if (uPer) uPer.textContent = isYear ? '/ year' : '/ month';
      }

      if (billingTrack) {
        billingTrack.addEventListener('click', function () {
          setBillingInterval(billingInterval === 'year' ? 'month' : 'year');
        });
      }
      document.querySelectorAll('[data-billing-interval]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setBillingInterval(btn.getAttribute('data-billing-interval'));
        });
      });

      // 10. Free Tier Signup (Magic Link, 1 per domain)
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
          btn.textContent = 'Starting...';
          try {
            var fd = new FormData(freeForm);
            var res = await fetch('/api/hosted/magic-link', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orgName: fd.get('holder') || '',
                email: fd.get('email') || ''
              })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok || !data.ok) throw new Error(data.error || 'Could not start free workspace.');
            if (okEl) {
              okEl.textContent = data.message || 'Check your inbox for your sign-in link.';
              okEl.style.display = 'block';
            }
            btn.textContent = 'Check your email';
          } catch (err) {
            if (errEl) {
              errEl.textContent = err.message;
              errEl.style.display = 'block';
            }
            btn.disabled = false;
            btn.textContent = 'Start Free';
          }
        });
      }

      // 11. Paid Tier Stripe Checkout (Starter & Unlimited)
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
