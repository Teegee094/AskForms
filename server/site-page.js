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

  const templateCardsHtml = templates
    .map(
      (tpl, idx) => `
        <button type="button" class="tpl-card sheen-card" data-launch-tpl="${escapeHtml(tpl.id)}" data-launch-title="${escapeHtml(tpl.name)}">
          <div class="tpl-card-top">
            <span class="tpl-idx">0${idx + 1}</span>
            <span class="tpl-cat">${escapeHtml(tpl.category)}</span>
          </div>
          <div class="tpl-card-mid">
            <h3 class="tpl-title">${escapeHtml(tpl.name)}</h3>
            <p class="tpl-desc">${escapeHtml(tpl.tagline)}</p>
          </div>
          <div class="tpl-card-foot">
            <span>Launch live preview</span>
            <span class="tpl-arrow" aria-hidden="true">&#8594;</span>
          </div>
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
       FLOATING SCROLL HEADER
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
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(20, 56, 62, 0.12);
      border-radius: 14px;
      box-shadow: 0 10px 30px -16px rgba(12, 38, 43, 0.22);
      overflow: hidden;
      transition: max-width 240ms var(--spring), background-color 180ms ease, box-shadow 200ms ease, border-color 180ms ease;
    }
    .float-nav.is-scrolled {
      max-width: 960px;
      background: rgba(255, 255, 255, 0.96);
      border-color: rgba(20, 56, 62, 0.18);
      box-shadow: 0 18px 40px -18px rgba(12, 38, 43, 0.32);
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
       HERO: EDITORIAL DISPLAY + INTERACTIVE EDGE PIPELINE + STUDIO STAGE
       ============================================================ */
    .hero-sec {
      padding: 116px 0 48px;
      position: relative;
      background:
        radial-gradient(circle at 1px 1px, rgba(20, 56, 62, 0.08) 1px, transparent 0);
      background-size: 28px 28px;
    }
    .hero-top {
      display: grid;
      grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
      gap: 36px;
      align-items: end;
      margin-bottom: 36px;
    }
    .hero-h1 {
      margin: 0;
      font-size: clamp(44px, 6.2vw, 82px);
      font-weight: 700;
      line-height: 0.96;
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
    .hero-line:nth-child(2) > span { animation-delay: 70ms; }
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

    .hero-right-copy {
      display: flex;
      flex-direction: column;
      gap: 20px;
      padding-bottom: 6px;
    }
    .hero-lead {
      margin: 0;
      font-size: 16px;
      line-height: 1.6;
      color: var(--ink-muted);
      max-width: 40ch;
    }
    .hero-ctas {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    /* Interactive Zero-Trace Edge Pipeline */
    .pipeline-bar {
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 18px 20px;
      margin-bottom: 24px;
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 18px;
      box-shadow: 0 12px 28px -22px rgba(20, 56, 62, 0.25);
    }
    .pipe-nodes {
      display: grid;
      grid-template-columns: auto 1fr auto 1fr auto;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .pipe-node {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 13px;
      border-radius: 10px;
      background: var(--bg);
      border: 1px solid var(--line);
      font-size: 13px;
      font-weight: 600;
      color: var(--petrol);
      white-space: nowrap;
      transition: border-color 150ms ease, background-color 150ms ease;
    }
    .pipe-node.is-edge {
      background: var(--petrol);
      color: #ffffff;
      border-color: var(--petrol);
    }
    .pipe-node.is-lit {
      border-color: var(--teal);
      background: var(--teal-wash);
      color: var(--petrol);
    }
    .pipe-node.is-edge.is-lit {
      background: var(--teal-ink);
      color: #ffffff;
    }
    .pipe-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--teal);
    }
    .pipe-node.is-edge .pipe-dot { background: var(--mint); }
    .pipe-wire {
      position: relative;
      height: 2px;
      background: var(--line);
      border-radius: 2px;
      overflow: hidden;
      min-width: 28px;
    }
    .pipe-packet {
      position: absolute;
      top: -2px;
      left: -24px;
      width: 24px;
      height: 6px;
      border-radius: 999px;
      background: linear-gradient(90deg, transparent, var(--teal), var(--mint));
      opacity: 0;
    }
    .pipe-wire.is-firing .pipe-packet {
      animation: packetZip 520ms var(--spring) forwards;
    }
    @keyframes packetZip {
      0% { transform: translate3d(0, 0, 0); opacity: 1; }
      100% { transform: translate3d(260px, 0, 0); opacity: 0; }
    }
    .pipe-status {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--teal-ink);
      white-space: nowrap;
    }
    .pipe-fire-btn {
      height: 36px;
      padding: 0 13px;
      border-radius: 8px;
      border: 1px solid var(--line-strong);
      background: #ffffff;
      color: var(--petrol);
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
      transition: border-color 140ms ease, background-color 140ms ease;
    }
    .pipe-fire-btn:hover {
      border-color: var(--teal);
      background: var(--teal-wash);
    }

    /* Dramatic Deep Petrol Live Studio Stage */
    .stage-shell {
      background: var(--petrol-deep);
      border-radius: 22px;
      padding: 18px;
      border: 1px solid rgba(79, 209, 197, 0.22);
      box-shadow: 0 34px 70px -32px rgba(12, 38, 43, 0.55);
      position: relative;
      overflow: hidden;
    }
    .stage-chrome {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 4px 6px 16px;
      color: #ffffff;
    }
    .stage-dots-url {
      display: inline-flex;
      align-items: center;
      gap: 12px;
    }
    .win-dots {
      display: inline-flex;
      gap: 6px;
    }
    .win-dots span {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.24);
    }
    .stage-domain-pill {
      font-family: var(--font-mono);
      font-size: 12px;
      color: rgba(240, 253, 250, 0.85);
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      padding: 5px 12px;
      border-radius: 8px;
    }
    .stage-frame-box {
      background: #ffffff;
      border-radius: 14px;
      overflow: hidden;
    }
    .hero-iframe {
      width: 100%;
      height: 450px;
      border: 0;
      display: block;
      background: #ffffff;
    }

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
    .slide-seg.is-dark {
      background: rgba(255, 255, 255, 0.09);
      border-color: rgba(255, 255, 255, 0.14);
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
    .slide-seg.is-dark .slide-seg-thumb {
      background: var(--mint);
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
    .slide-seg.is-dark .slide-seg-btn { color: rgba(240, 253, 250, 0.78); }
    .slide-seg.is-dark .slide-seg-btn.active { color: var(--petrol-deep); }

    /* ============================================================
       KINETIC CAPABILITY TICKER
       ============================================================ */
    .ticker-band {
      background: var(--petrol);
      color: rgba(240, 253, 250, 0.9);
      border-top: 1px solid rgba(79, 209, 197, 0.18);
      border-bottom: 1px solid rgba(79, 209, 197, 0.18);
      overflow: hidden;
      padding: 14px 0;
    }
    .ticker-track {
      display: flex;
      width: max-content;
      gap: 32px;
      animation: tickerSlide 28s linear infinite;
      will-change: transform;
    }
    .ticker-band:hover .ticker-track,
    .ticker-band:focus-within .ticker-track {
      animation-play-state: paused;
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
       ASYMMETRIC 12-COL INTERACTIVE BENTO ARCHITECTURE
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
      font-size: 15.5px;
      color: var(--ink-muted);
      max-width: 50ch;
    }

    /* Pointer-Follow Subtle Sheen */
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
      background: radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(13, 148, 136, 0.11), transparent 65%);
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
      gap: 22px;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }
    .bento-card:hover {
      border-color: var(--line-strong);
      box-shadow: 0 18px 36px -28px rgba(20, 56, 62, 0.25);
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
      margin: 0 0 8px;
      font-size: 22px;
      font-weight: 700;
      color: var(--petrol);
    }
    .bento-dark .bento-title { color: #ffffff; }
    .bento-copy {
      margin: 0;
      font-size: 14.5px;
      line-height: 1.55;
      color: var(--ink-muted);
      max-width: 46ch;
    }
    .bento-dark .bento-copy { color: rgba(240, 253, 250, 0.8); }

    /* Bento 1: Live Pass-Through Edge Log */
    .edge-log {
      background: rgba(8, 26, 30, 0.72);
      border: 1px solid rgba(79, 209, 197, 0.2);
      border-radius: 12px;
      padding: 14px 16px;
      font-family: var(--font-mono);
      font-size: 12px;
      line-height: 1.75;
      color: rgba(240, 253, 250, 0.86);
    }
    .edge-log-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 2px 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
    .edge-log-row:last-child { border-bottom: 0; }
    .log-ok { color: var(--mint); font-weight: 600; }
    .log-zero { color: #99f6e4; }

    /* Bento 2: Interactive Domain/Badge Switcher */
    .domain-demo-box {
      background: var(--bg);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .domain-demo-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-family: var(--font-mono);
      font-size: 12.5px;
      color: var(--petrol);
    }
    .domain-lock {
      color: var(--teal-ink);
      font-weight: 600;
    }
    .domain-toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--line);
      font-size: 12.5px;
      color: var(--ink-muted);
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
    }
    .mini-switch.is-on {
      background: var(--petrol);
      border-color: var(--petrol);
      color: #ffffff;
    }

    /* Bento 3: Field Chips */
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

    /* Bento 4: Destinations Strip */
    .dest-pills {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .dest-pill {
      padding: 12px 14px;
      border-radius: 10px;
      background: var(--bg);
      border: 1px solid var(--line);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13px;
      font-weight: 600;
      color: var(--petrol);
    }
    .dest-pill span:last-child {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--teal-ink);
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
    .compare-table tbody {
      transition: opacity 140ms ease;
    }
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
       3-TIER PRICING (DEEP PETROL CENTERPIECE + MAGIC LINK FREE)
       ============================================================ */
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

    /* ============================================================
       TEMPLATES DECK
       ============================================================ */
    .tpl-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .tpl-card {
      text-align: left;
      width: 100%;
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 22px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 18px;
      cursor: pointer;
      font-family: inherit;
      transition: border-color 150ms ease, box-shadow 150ms ease;
    }
    .tpl-card:hover {
      border-color: var(--petrol);
      box-shadow: 0 16px 32px -24px rgba(20, 56, 62, 0.28);
    }
    .tpl-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
    }
    .tpl-idx {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--ink-muted);
    }
    .tpl-cat {
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--teal-ink);
      background: var(--teal-wash);
      padding: 3px 8px;
      border-radius: 6px;
    }
    .tpl-title {
      margin: 0 0 6px;
      font-size: 18px;
      font-weight: 700;
      color: var(--petrol);
    }
    .tpl-desc {
      margin: 0;
      font-size: 13.5px;
      color: var(--ink-muted);
      line-height: 1.5;
    }
    .tpl-card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding-top: 12px;
      border-top: 1px solid var(--line);
      font-size: 13px;
      font-weight: 600;
      color: var(--petrol);
    }
    .tpl-arrow {
      transition: transform 150ms var(--spring);
    }
    .tpl-card:hover .tpl-arrow {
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
      .hero-top { grid-template-columns: 1fr; gap: 22px; }
      .pipeline-bar { grid-template-columns: 1fr; }
      .bento-7, .bento-5 { grid-column: span 12; }
      .pricing-grid, .tpl-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 820px) {
      .fn-links { display: none; }
      .pipe-nodes { grid-template-columns: 1fr; gap: 8px; }
      .pipe-wire { display: none; }
      .dest-pills { grid-template-columns: 1fr; }
    }
    @media (max-width: 560px) {
      .fn-ghost { display: none; }
      .hero-sec { padding-top: 96px; }
      .stage-shell { padding: 12px; border-radius: 16px; }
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
    <!-- Hero -->
    <section class="hero-sec">
      <div class="af-wrap">
        <div class="hero-top">
          <h1 class="hero-h1">
            <span class="hero-line"><span>Forms that <em class="hero-serif">never</em></span></span>
            <span class="hero-line"><span>keep your data.</span></span>
          </h1>
          <div class="hero-right-copy">
            <p class="hero-lead">
              Zero-retention edge forms on your own domain. Validate at Cloudflare speed and dispatch straight to email PDFs, Sheets, or signed webhooks.
            </p>
            <div class="hero-ctas">
              <a class="af-btn af-btn-primary" href="#pricing">Start free</a>
              <a class="af-btn af-btn-outline" href="/app?demo=1">Open demo studio</a>
            </div>
          </div>
        </div>

        <!-- Interactive Zero-Trace Edge Pipeline -->
        <div class="pipeline-bar" aria-label="Zero-trace edge pipeline">
          <div class="pipe-nodes">
            <span class="pipe-node" id="pn-1"><span class="pipe-dot"></span>Your Form</span>
            <span class="pipe-wire" id="pw-1"><span class="pipe-packet"></span></span>
            <span class="pipe-node is-edge" id="pn-2"><span class="pipe-dot"></span>Edge Validate</span>
            <span class="pipe-wire" id="pw-2"><span class="pipe-packet"></span></span>
            <span class="pipe-node" id="pn-3"><span class="pipe-dot"></span>Email · Webhook · Sheets</span>
          </div>
          <span class="pipe-status" id="pipe-status">0 bytes stored · ready</span>
          <button type="button" class="pipe-fire-btn" id="pipe-fire-btn">Fire test packet</button>
        </div>

        <!-- Full-Width Deep Petrol Live Studio Stage -->
        <div class="stage-shell" aria-label="Interactive Live Form Stage">
          <div class="stage-chrome">
            <div class="stage-dots-url">
              <div class="win-dots" aria-hidden="true"><span></span><span></span><span></span></div>
              <span class="stage-domain-pill" id="stage-domain-pill">https://forms.yourcompany.com/quote</span>
            </div>
            <div class="slide-seg is-dark" data-slide-seg="hero" role="group" aria-label="Switch live form mode">
              <div class="slide-seg-thumb" aria-hidden="true"></div>
              <button type="button" class="slide-seg-btn active" data-hero-form="template-quote" data-hero-path="/quote">Classic</button>
              <button type="button" class="slide-seg-btn" data-hero-form="template-appointment" data-hero-path="/booking">Appointment</button>
              <button type="button" class="slide-seg-btn" data-hero-drawer="template-quote">Slide-Over</button>
            </div>
          </div>
          <div class="stage-frame-box">
            <iframe id="hero-preview-frame" class="hero-iframe" src="/embed/${escapeHtml(defaultFormId)}" title="AskForms live preview"></iframe>
          </div>
        </div>
      </div>
    </section>

    <!-- Kinetic Capability Ticker -->
    <div class="ticker-band" aria-label="Platform capabilities">
      <div class="ticker-track">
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

    <!-- Asymmetric 12-Col Interactive Bento -->
    <section id="features" class="sec-band reveal">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Engineered to leave zero trace.</h2>
            <p class="sec-sub">Every feature you expect from a modern form builder, stripped of database liability and suite bloat.</p>
          </div>
        </div>

        <div class="bento-grid">
          <!-- Bento 1: Pass-Through Edge Log -->
          <article class="bento-card bento-7 bento-dark">
            <div>
              <h3 class="bento-title">Pass-through edge execution</h3>
              <p class="bento-copy">Submissions validate in memory, attach a generated PDF, sign your webhook payload, and purge immediately.</p>
            </div>
            <div class="edge-log" id="edge-log-feed" aria-live="off">
              <div class="edge-log-row"><span>POST /f/client-intake</span><span class="log-ok">200 · 18ms</span><span class="log-zero">0 KB stored</span></div>
              <div class="edge-log-row"><span>EMAIL + PDF -> intake@clinic.com.au</span><span class="log-ok">DISPATCHED</span><span class="log-zero">purged</span></div>
              <div class="edge-log-row"><span>WEBHOOK -> X-AskForms-Signature</span><span class="log-ok">HMAC OK</span><span class="log-zero">purged</span></div>
            </div>
          </article>

          <!-- Bento 2: Interactive Domain & White-Label Toggle -->
          <article class="bento-card bento-5 sheen-card">
            <div>
              <h3 class="bento-title">Your domain. Zero badge.</h3>
              <p class="bento-copy">White-label hosting and automatic SSL included on Starter, not gated behind Enterprise.</p>
            </div>
            <div class="domain-demo-box">
              <div class="domain-demo-bar">
                <span id="demo-domain-url">forms.yourcompany.com</span>
                <span class="domain-lock">TLS 1.3</span>
              </div>
              <div class="domain-toggle-row">
                <span id="demo-badge-preview">Footer: Clean (no branding)</span>
                <button type="button" class="mini-switch is-on" id="demo-whitelabel-toggle">White-label</button>
              </div>
            </div>
          </article>

          <!-- Bento 3: 21 Fields & Live Logic -->
          <article class="bento-card bento-5 bento-wash">
            <div>
              <h3 class="bento-title">21 fields &amp; live logic</h3>
              <p class="bento-copy">Classic multi-page or one-question Card flow with real-time show, hide, require, and routing rules.</p>
            </div>
            <div class="field-chip-cloud">
              <span class="field-chip">Signature Pad</span>
              <span class="field-chip">File Uploads</span>
              <span class="field-chip">Input Masks</span>
              <span class="field-chip">Card Flow</span>
              <span class="field-chip">Conditional Logic</span>
              <span class="field-chip">URL Prefill</span>
            </div>
          </article>

          <!-- Bento 4: Direct Destinations -->
          <article class="bento-card bento-7 sheen-card">
            <div>
              <h3 class="bento-title">Direct to your existing stack</h3>
              <p class="bento-copy">Route every submission straight into the tools your team already runs, with 3-attempt retry reliability.</p>
            </div>
            <div class="dest-pills">
              <div class="dest-pill"><span>Resend / Postmark / SMTP</span><span>PDF + Files</span></div>
              <div class="dest-pill"><span>Custom HMAC Webhooks</span><span>SHA-256</span></div>
              <div class="dest-pill"><span>Google Sheets</span><span>Apps Script</span></div>
              <div class="dest-pill"><span>Make · Zapier · n8n · Slack</span><span>JSON</span></div>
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

    <!-- 3-Tier Pricing -->
    <section id="pricing" class="sec-band reveal">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Pricing</h2>
            <p class="sec-sub">Start with a magic-link workspace, or upgrade when you need your own domain.</p>
          </div>
          <div class="slide-seg" data-slide-seg="billing" role="group" aria-label="Select billing cycle">
            <div class="slide-seg-thumb" aria-hidden="true"></div>
            <button type="button" class="slide-seg-btn active" data-billing-interval="month">Monthly</button>
            <button type="button" class="slide-seg-btn" data-billing-interval="year">Yearly</button>
          </div>
        </div>

        <div class="pricing-grid">
          <!-- T0: Free (Magic Link Only) -->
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
              <label for="free-email" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);">Work email</label>
              <input id="free-email" name="email" type="email" placeholder="Work email address" required autocomplete="email" />
              <button type="submit" class="af-btn af-btn-outline" style="width:100%;">Send magic link</button>
              <div class="tier-hint">1 free account per domain. Set a password anytime inside the app.</div>
              <div class="tier-ok" id="free-signup-ok"></div>
              <div class="tier-err" id="free-signup-err"></div>
            </form>
          </article>

          <!-- T1: Starter (Deep Petrol Centerpiece) -->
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
      </div>
    </section>

    <!-- Starter Templates -->
    <section id="templates" class="sec-band is-white reveal">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Starter templates</h2>
            <p class="sec-sub">Click any card to open the live slide-over form drawer.</p>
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
      var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // 1. Floating Scroll Header + Live Progress Rail (rAF)
      var navEl = document.getElementById('floating-nav');
      var progEl = document.getElementById('scroll-progress-line');
      var ticking = false;
      function updateScrollChrome() {
        ticking = false;
        var y = window.scrollY || window.pageYOffset || 0;
        if (navEl) navEl.classList.toggle('is-scrolled', y > 32);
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

      // 2. Single-fire Scroll Reveals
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

      // 3. Pointer-follow Sheen on Bento & Pricing Cards (60fps)
      if (!prefersReduced && window.matchMedia('(hover: hover)').matches) {
        document.querySelectorAll('.sheen-card').forEach(function (card) {
          card.addEventListener('pointermove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
          });
        });
      }

      // 4. 60fps Sliding Spring Thumb for All Segmented Controls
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

      // 5. Interactive Zero-Trace Edge Pipeline Pulse
      var fireBtn = document.getElementById('pipe-fire-btn');
      var pipeStatus = document.getElementById('pipe-status');
      var pw1 = document.getElementById('pw-1');
      var pw2 = document.getElementById('pw-2');
      var pn1 = document.getElementById('pn-1');
      var pn2 = document.getElementById('pn-2');
      var pn3 = document.getElementById('pn-3');
      var pulseCount = 0;

      function firePipelinePacket() {
        pulseCount += 1;
        [pw1, pw2].forEach(function (w) { if (w) { w.classList.remove('is-firing'); void w.offsetWidth; } });
        [pn1, pn2, pn3].forEach(function (n) { if (n) n.classList.remove('is-lit'); });
        if (pn1) pn1.classList.add('is-lit');
        if (pw1) pw1.classList.add('is-firing');
        if (pipeStatus) pipeStatus.textContent = 'validating at edge...';
        setTimeout(function () {
          if (pn1) pn1.classList.remove('is-lit');
          if (pn2) pn2.classList.add('is-lit');
          if (pw2) pw2.classList.add('is-firing');
        }, 220);
        setTimeout(function () {
          if (pn2) pn2.classList.remove('is-lit');
          if (pn3) pn3.classList.add('is-lit');
          var ms = 14 + (pulseCount % 7);
          if (pipeStatus) pipeStatus.textContent = ms + 'ms · dispatched · 0 bytes stored';
        }, 480);
        setTimeout(function () {
          if (pn3) pn3.classList.remove('is-lit');
        }, 1200);
      }
      if (fireBtn) fireBtn.addEventListener('click', firePipelinePacket);
      if (!prefersReduced) setTimeout(firePipelinePacket, 900);

      // 6. Interactive White-Label Toggle inside Bento 2
      var wlBtn = document.getElementById('demo-whitelabel-toggle');
      var wlDomain = document.getElementById('demo-domain-url');
      var wlFoot = document.getElementById('demo-badge-preview');
      if (wlBtn) {
        wlBtn.addEventListener('click', function () {
          var on = wlBtn.classList.toggle('is-on');
          wlBtn.textContent = on ? 'White-label' : 'Free badge';
          if (wlDomain) wlDomain.textContent = on ? 'forms.yourcompany.com' : 'askforms.app/f/intake';
          if (wlFoot) wlFoot.textContent = on ? 'Footer: Clean (no branding)' : 'Footer: Powered by AskForms';
        });
      }

      // 7. Hero Live Form Switcher
      var frame = document.getElementById('hero-preview-frame');
      var domainPill = document.getElementById('stage-domain-pill');
      var heroSeg = document.querySelector('[data-slide-seg="hero"]');
      document.querySelectorAll('[data-hero-form]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          heroSeg.querySelectorAll('.slide-seg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
          positionSlideSeg(heroSeg);
          if (frame) frame.src = '/embed/' + encodeURIComponent(btn.getAttribute('data-hero-form'));
          if (domainPill) domainPill.textContent = 'https://forms.yourcompany.com' + (btn.getAttribute('data-hero-path') || '/quote');
        });
      });
      var heroDrawerBtn = document.querySelector('[data-hero-drawer]');
      if (heroDrawerBtn) {
        heroDrawerBtn.addEventListener('click', function () {
          if (window.AskForms && window.AskForms.open) {
            window.AskForms.open({ formId: heroDrawerBtn.getAttribute('data-hero-drawer'), mode: 'drawer', title: 'Live Slide-Over Form' });
          }
        });
      }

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

      // 9. Clean Monthly / Yearly Billing Toggle (no % badges or monthly-equivalent math)
      var billingInterval = 'month';
      var starterMonthly = ${starterMonthly};
      var starterAnnual = ${starterAnnual};
      var unlimitedMonthly = ${unlimitedMonthly};
      var unlimitedAnnual = ${unlimitedAnnual};
      var billingSeg = document.querySelector('[data-slide-seg="billing"]');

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
          billingSeg.querySelectorAll('.slide-seg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
          positionSlideSeg(billingSeg);
          syncBillingUi();
        });
      });

      // 10. Free Tier Magic Link Login (1 free account per domain)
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
