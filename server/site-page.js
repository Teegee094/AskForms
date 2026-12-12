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
      --petrol-void: #081c20;
      --petrol-deep: #0c262b;
      --petrol: #14383e;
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
       FLOATING FROSTED GLASS HEADER + MAGNETIC HOVER INDICATOR
       ============================================================ */
    .float-nav-wrap {
      position: fixed;
      top: 16px;
      left: 0;
      right: 0;
      z-index: 120;
      display: flex;
      justify-content: center;
      padding: 0 18px;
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
      background: rgba(255, 255, 255, 0.78);
      backdrop-filter: blur(18px) saturate(160%);
      -webkit-backdrop-filter: blur(18px) saturate(160%);
      border: 1px solid rgba(20, 56, 62, 0.11);
      border-radius: 14px;
      box-shadow: 0 10px 28px -18px rgba(12, 38, 43, 0.14);
      overflow: hidden;
      animation: navEnter 420ms var(--spring) both;
      transition: max-width 280ms var(--spring), background-color 220ms ease, border-color 220ms ease, box-shadow 220ms ease;
    }
    .float-nav.is-scrolled {
      max-width: 960px;
      background: rgba(255, 255, 255, 0.86);
      border-color: rgba(20, 56, 62, 0.15);
      box-shadow: 0 18px 42px -20px rgba(12, 38, 43, 0.22);
    }
    @keyframes navEnter {
      from { opacity: 0; transform: translate3d(0, -10px, 0); }
      to { opacity: 1; transform: translate3d(0, 0, 0); }
    }
    .scroll-progress-line {
      position: absolute;
      left: 0;
      bottom: 0;
      height: 2px;
      width: 100%;
      background: linear-gradient(90deg, var(--teal), var(--mint));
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

    .fn-nav-area {
      position: relative;
      display: flex;
      align-items: center;
    }
    .fn-hover-pill {
      position: absolute;
      top: 0;
      left: 0;
      height: 100%;
      border-radius: 8px;
      background: rgba(20, 56, 62, 0.065);
      opacity: 0;
      pointer-events: none;
      transition: transform 200ms var(--spring), width 200ms var(--spring), opacity 140ms ease;
    }
    .fn-links {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      gap: 2px;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .fn-links a {
      display: inline-block;
      padding: 7px 13px;
      border-radius: 8px;
      text-decoration: none;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--ink-muted);
      transition: color 140ms ease;
    }
    .fn-links a:hover { color: var(--petrol); }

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
      transition: background-color 140ms ease, color 140ms ease;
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
      font-weight: 700;
      transition: background-color 140ms ease;
    }
    .fn-cta:hover { background: var(--petrol-deep); }

    /* Shared Containers & Buttons */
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
    .af-btn-mint { background: var(--mint); color: var(--petrol-void); font-weight: 700; }
    .af-btn-mint:hover { background: var(--mint-hover); }
    .af-btn-teal { background: var(--teal); color: #ffffff; }
    .af-btn-teal:hover { background: var(--teal-ink); }
    .af-btn-outline { background: #ffffff; color: var(--petrol); border-color: var(--line-strong); }
    .af-btn-outline:hover { background: #edf4f6; border-color: var(--petrol); }

    /* ============================================================
       COHESIVE EDITORIAL HERO + CHOREOGRAPHED ON-LOAD MOTION
       ============================================================ */
    .hero-cinema {
      position: relative;
      padding: 132px 0 60px;
      background: linear-gradient(180deg, #ffffff 0%, #f4f8f9 72%, #f4f8f9 100%);
      color: var(--ink);
      overflow: hidden;
    }
    .hero-ambient {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 1;
      will-change: transform;
    }
    .hero-ambient::before {
      content: "";
      position: absolute;
      inset: -80px -10% 10%;
      background:
        radial-gradient(ellipse 52% 46% at 18% 12%, rgba(79, 209, 197, 0.2), transparent 72%),
        radial-gradient(ellipse 48% 42% at 84% 18%, rgba(13, 148, 136, 0.11), transparent 74%);
      animation: ambientBreath 11s ease-in-out infinite alternate;
    }
    .hero-ambient::after {
      content: "";
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(20, 56, 62, 0.045) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(20, 56, 62, 0.045) 1px, transparent 1px);
      background-size: 64px 64px;
      -webkit-mask-image: radial-gradient(ellipse 78% 66% at 50% 24%, #000 18%, transparent 82%);
      mask-image: radial-gradient(ellipse 78% 66% at 50% 24%, #000 18%, transparent 82%);
    }
    @keyframes ambientBreath {
      from { transform: translate3d(0, 0, 0) scale(1); opacity: 0.85; }
      to { transform: translate3d(0, -10px, 0) scale(1.03); opacity: 1; }
    }
    /* Jimo-inspired sculptural 3D-shaded self-drawing hero ribbon */
    .hero-ribbon-svg {
      position: absolute;
      top: -18px;
      left: 50%;
      width: min(1480px, 128vw);
      height: auto;
      transform: translate3d(-50%, 0, 0);
      pointer-events: none;
      z-index: 2;
      overflow: visible;
      will-change: transform;
    }
    .ribbon-stroke {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 102;
      stroke-dashoffset: 102;
      animation: ribbonDraw 1250ms var(--spring) 120ms forwards;
    }
    .ribbon-stroke-spec {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 102;
      stroke-dashoffset: 102;
      animation: ribbonDraw 1250ms var(--spring) 150ms forwards;
    }
    @keyframes ribbonDraw {
      to { stroke-dashoffset: 0; }
    }
    .hero-inner {
      position: relative;
      z-index: 3;
    }

    /* Editorial Masthead with Jimo-style staggered on-load reveal */
    .hero-masthead {
      display: grid;
      grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.7fr);
      gap: 36px;
      align-items: end;
      margin-bottom: 42px;
    }
    .hero-h1 {
      margin: 0;
      font-size: clamp(46px, 6.4vw, 84px);
      font-weight: 700;
      line-height: 0.95;
      color: var(--petrol);
    }
    .hero-line {
      display: block;
      overflow: hidden;
      padding-bottom: 4px;
    }
    .hero-line > span {
      display: inline-block;
      animation: heroUnmask 520ms var(--spring) both;
      animation-delay: 60ms;
    }
    .hero-line:nth-child(2) > span { animation-delay: 145ms; }
    .hero-serif {
      font-family: var(--font-serif);
      font-style: italic;
      font-weight: 400;
      color: var(--teal);
      letter-spacing: -0.01em;
      padding-right: 4px;
    }
    @keyframes heroUnmask {
      from { transform: translate3d(0, 108%, 0); opacity: 0; }
      to { transform: translate3d(0, 0, 0); opacity: 1; }
    }
    @keyframes heroFadeUp {
      from { transform: translate3d(0, 18px, 0); opacity: 0; }
      to { transform: translate3d(0, 0, 0); opacity: 1; }
    }
    @keyframes calcStageEnter {
      from { transform: translate3d(0, 26px, 0) scale(0.985); opacity: 0; }
      to { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
    }

    .hero-side {
      display: flex;
      flex-direction: column;
      gap: 20px;
      padding-bottom: 6px;
      animation: heroFadeUp 520ms var(--spring) 190ms both;
    }
    .hero-lead {
      margin: 0;
      font-size: 16px;
      line-height: 1.62;
      color: var(--ink-muted);
      max-width: 38ch;
    }
    .hero-ctas {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    /* ============================================================
       SCULPTED DEEP PETROL SAVINGS CALCULATOR CENTERPIECE
       ============================================================ */
    .calc-stage-wrap {
      will-change: transform;
      animation: calcStageEnter 620ms var(--spring) 260ms both;
    }
    .calc-stage {
      position: relative;
      display: grid;
      grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr);
      align-items: stretch;
      background: linear-gradient(155deg, var(--petrol-deep) 0%, var(--petrol) 100%);
      border: 1px solid rgba(20, 56, 62, 0.92);
      border-radius: 22px;
      overflow: hidden;
      box-shadow:
        0 1px 0 0 rgba(79, 209, 197, 0.22) inset,
        0 34px 72px -30px rgba(12, 38, 43, 0.42);
      transition: box-shadow 220ms ease, border-color 220ms ease;
    }
    .calc-stage.is-tick {
      border-color: rgba(79, 209, 197, 0.55);
      box-shadow:
        0 1px 0 0 rgba(79, 209, 197, 0.35) inset,
        0 34px 74px -26px rgba(13, 148, 136, 0.34);
    }
    .calc-pane {
      padding: 28px 30px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 22px;
      min-width: 0;
    }
    .calc-pane-output {
      border-left: 1px solid rgba(79, 209, 197, 0.16);
      background: rgba(4, 16, 19, 0.42);
    }
    .calc-group {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .calc-label-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .calc-label {
      font-size: 13px;
      font-weight: 500;
      color: rgba(240, 253, 250, 0.72);
    }
    .calc-vol-readout {
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: #ffffff;
      font-variant-numeric: tabular-nums;
    }
    .calc-vol-readout span {
      font-family: var(--font-body);
      font-size: 13px;
      font-weight: 500;
      color: rgba(240, 253, 250, 0.6);
    }

    /* Dark-surface 60fps sliding competitor selector */
    .calc-seg {
      position: relative;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      padding: 4px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .calc-seg .slide-seg-thumb {
      top: 4px;
      left: 0;
      height: calc(100% - 8px);
      border-radius: 8px;
      background: rgba(79, 209, 197, 0.18);
      border: 1px solid rgba(79, 209, 197, 0.48);
      box-shadow: 0 4px 16px -6px rgba(79, 209, 197, 0.45);
    }
    .calc-seg .slide-seg-btn {
      padding: 9px 8px;
      color: rgba(240, 253, 250, 0.68);
      font-size: 13px;
      font-weight: 600;
      text-align: center;
    }
    .calc-seg .slide-seg-btn:hover { color: #ffffff; }
    .calc-seg .slide-seg-btn.active { color: #ffffff; }

    /* Tactile Volume Slider + Clickable Stops */
    .calc-slider-wrap {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .calc-range {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 6px;
      border-radius: 999px;
      background: linear-gradient(
        90deg,
        var(--mint) 0%,
        var(--mint) var(--pct, 60%),
        rgba(255, 255, 255, 0.14) var(--pct, 60%),
        rgba(255, 255, 255, 0.14) 100%
      );
      outline: none;
      cursor: pointer;
    }
    .calc-range::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--mint);
      border: 3px solid var(--petrol-void);
      box-shadow: 0 0 0 1px rgba(79, 209, 197, 0.7), 0 6px 16px rgba(3, 12, 14, 0.55);
      cursor: pointer;
      transition: background-color 140ms ease, box-shadow 140ms ease;
    }
    .calc-range::-webkit-slider-thumb:hover {
      background: #ffffff;
      box-shadow: 0 0 0 4px rgba(79, 209, 197, 0.28), 0 6px 18px rgba(3, 12, 14, 0.6);
    }
    .calc-range::-moz-range-thumb {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--mint);
      border: 3px solid var(--petrol-void);
      box-shadow: 0 0 0 1px rgba(79, 209, 197, 0.7), 0 6px 16px rgba(3, 12, 14, 0.55);
      cursor: pointer;
    }
    .calc-range:focus-visible::-webkit-slider-thumb {
      box-shadow: 0 0 0 4px rgba(79, 209, 197, 0.45);
    }
    .calc-ticks {
      position: relative;
      height: 22px;
      margin: 0 11px;
    }
    .calc-tick-btn {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      border: 0;
      background: transparent;
      padding: 4px 2px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: rgba(240, 253, 250, 0.5);
      cursor: pointer;
      white-space: nowrap;
      border-radius: 6px;
      transition: color 140ms ease;
    }
    .calc-tick-btn:nth-child(1) { left: -11px; transform: none; }
    .calc-tick-btn:nth-child(2) { left: 20%; }
    .calc-tick-btn:nth-child(3) { left: 40%; }
    .calc-tick-btn:nth-child(4) { left: 60%; }
    .calc-tick-btn:nth-child(5) { left: 80%; }
    .calc-tick-btn:nth-child(6) { right: -11px; left: auto; transform: none; }
    .calc-tick-btn:hover { color: rgba(240, 253, 250, 0.9); }
    .calc-tick-btn.active { color: var(--mint); font-weight: 600; }

    /* Tactile Feature Switches (Jimo / Eddie micro-control style) */
    .calc-toggles {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .calc-toggle-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.13);
      background: rgba(255, 255, 255, 0.04);
      color: rgba(240, 253, 250, 0.82);
      font-family: var(--font-body);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-align: left;
      transition: border-color 160ms ease, background-color 160ms ease, color 160ms ease;
    }
    .calc-toggle-btn:hover {
      border-color: rgba(79, 209, 197, 0.36);
      background: rgba(255, 255, 255, 0.07);
    }
    .calc-toggle-btn[aria-checked="true"] {
      border-color: rgba(79, 209, 197, 0.45);
      background: rgba(79, 209, 197, 0.11);
      color: #ffffff;
    }
    .calc-switch-pill {
      position: relative;
      flex-shrink: 0;
      width: 38px;
      height: 22px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      transition: background-color 180ms ease;
    }
    .calc-switch-dot {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: rgba(240, 253, 250, 0.72);
      transition: transform 220ms var(--spring), background-color 180ms ease;
    }
    .calc-toggle-btn[aria-checked="true"] .calc-switch-pill {
      background: var(--mint);
    }
    .calc-toggle-btn[aria-checked="true"] .calc-switch-dot {
      background: var(--petrol-void);
      transform: translate3d(16px, 0, 0);
    }

    /* Right Output Pane: Live Savings + Comparison Bars + Plan Fit CTA */
    .calc-result-top {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .calc-headline {
      margin: 0;
      font-family: var(--font-display);
      font-size: clamp(25px, 2.5vw, 33px);
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.03em;
      color: var(--mint);
      font-variant-numeric: tabular-nums;
    }
    .calc-subline {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.5;
      color: rgba(240, 253, 250, 0.76);
      min-height: 40px;
    }

    .calc-bars {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .calc-bar-row {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .calc-bar-meta {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      font-size: 13px;
    }
    .calc-bar-plan {
      font-weight: 600;
      color: #ffffff;
    }
    .calc-bar-plan.is-muted { color: rgba(240, 253, 250, 0.72); font-weight: 500; }
    .calc-bar-price {
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 600;
      color: var(--mint);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .calc-bar-price.is-muted { color: rgba(240, 253, 250, 0.78); font-weight: 500; }
    .calc-bar-track {
      position: relative;
      width: 100%;
      height: 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }
    .calc-bar-fill {
      position: absolute;
      inset: 0;
      border-radius: 999px;
      transform-origin: left center;
      transition: transform 320ms var(--spring);
    }
    .calc-bar-fill.is-af {
      background: linear-gradient(90deg, var(--teal) 0%, var(--mint) 100%);
    }
    .calc-bar-fill.is-comp {
      background: rgba(240, 253, 250, 0.34);
    }
    .calc-bar-fill.is-enterprise {
      background: repeating-linear-gradient(
        -45deg,
        rgba(240, 253, 250, 0.24),
        rgba(240, 253, 250, 0.24) 7px,
        rgba(240, 253, 250, 0.08) 7px,
        rgba(240, 253, 250, 0.08) 14px
      );
    }

    .calc-foot-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-top: 4px;
    }
    .calc-cta-btn {
      width: 100%;
      height: 44px;
      padding: 0 18px;
      border-radius: 11px;
      border: 0;
      background: var(--mint);
      color: var(--petrol-void);
      font-family: var(--font-body);
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      transition: background-color 150ms ease;
    }
    .calc-cta-btn:hover { background: var(--mint-hover); }
    .calc-cta-sub {
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 500;
      color: rgba(8, 28, 32, 0.76);
    }

    /* Subtle Hero Bottom Launch Dock for Real Form Previews */
    .hero-dock-row {
      margin-top: 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      font-size: 13px;
      color: var(--ink-muted);
      animation: heroFadeUp 520ms var(--spring) 340ms both;
    }
    .hero-dock-btns {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .dock-chip-btn {
      height: 34px;
      padding: 0 13px;
      border-radius: 8px;
      border: 1px solid var(--line-strong);
      background: #ffffff;
      color: var(--petrol);
      font-family: var(--font-body);
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    .dock-chip-btn:hover {
      background: var(--teal-wash);
      border-color: var(--teal);
      color: var(--petrol-deep);
    }

    /* ============================================================
       COHESIVE CAPABILITY TICKER (SLOWS SMOOTHLY ON HOVER)
       ============================================================ */
    .ticker-band {
      background: rgba(255, 255, 255, 0.85);
      color: var(--petrol);
      border-top: 1px solid var(--line);
      border-bottom: 1px solid var(--line);
      overflow: hidden;
      padding: 15px 0;
    }
    .ticker-track {
      display: flex;
      width: max-content;
      gap: 32px;
      animation: tickerSlide 30s linear infinite;
      will-change: transform;
    }
    .ticker-item {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      font-family: var(--font-mono);
      font-size: 12.5px;
      font-weight: 500;
      white-space: nowrap;
    }
    .ticker-sep {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--teal);
    }
    @keyframes tickerSlide {
      from { transform: translate3d(0, 0, 0); }
      to { transform: translate3d(-50%, 0, 0); }
    }

    /* ============================================================
       CLEANED-UP ASYMMETRIC BENTO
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

    /* ============================================================
       EDDIE.ECO-INSPIRED OVERLAPPING SHEET + STICKY SPLIT SHOWCASE
       ============================================================ */
    .story-sheet {
      position: relative;
      z-index: 5;
      background: #ffffff;
      border-top: 1px solid var(--line);
      border-radius: 32px 32px 0 0;
      margin-top: -16px;
      padding: 80px 0 92px;
      box-shadow: 0 -22px 54px -34px rgba(12, 38, 43, 0.14);
    }
    .story-split {
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
      gap: 48px;
      align-items: start;
      margin-top: 16px;
    }
    .story-stage-col {
      position: sticky;
      top: 96px;
    }
    .story-stage {
      position: relative;
      border-radius: 26px;
      min-height: 460px;
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      border: 1px solid var(--line);
      background: var(--petrol-deep);
      color: #ffffff;
      box-shadow: 0 32px 68px -32px rgba(12, 38, 43, 0.3);
      transition: background-color 420ms var(--spring), border-color 420ms ease, box-shadow 420ms ease;
    }
    .story-stage::before {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
      background-size: 36px 36px;
      opacity: 0.9;
    }
    .story-stage[data-scene="0"] {
      background: linear-gradient(155deg, #0b2429 0%, #14383e 100%);
      border-color: rgba(20, 56, 62, 0.9);
      color: #ffffff;
    }
    .story-stage[data-scene="1"] {
      background: #f1f6f8;
      border-color: var(--line);
      color: var(--petrol);
    }
    .story-stage[data-scene="2"] {
      background: var(--teal-wash);
      border-color: #bfe4de;
      color: var(--petrol);
    }
    .story-stage[data-scene="3"] {
      background: #f8fbfc;
      border-color: var(--line);
      color: var(--petrol);
    }
    .story-stage[data-scene="1"]::before,
    .story-stage[data-scene="2"]::before,
    .story-stage[data-scene="3"]::before {
      background-image:
        linear-gradient(to right, rgba(20, 56, 62, 0.045) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(20, 56, 62, 0.045) 1px, transparent 1px);
    }

    .story-viewport {
      position: relative;
      flex: 1;
      min-height: 344px;
      z-index: 2;
    }
    .story-scene {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 16px;
      opacity: 0;
      transform: translate3d(0, 18px, 0) scale(0.98);
      pointer-events: none;
      transition: opacity 340ms ease, transform 420ms var(--spring);
    }
    .story-scene.is-active {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
      pointer-events: auto;
    }

    /* Scene 0: Live Edge Pass-Through Pipeline */
    .sc-pipe-card {
      background: rgba(8, 28, 32, 0.72);
      border: 1px solid rgba(79, 209, 197, 0.24);
      border-radius: 16px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .sc-pipe-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-family: var(--font-mono);
      font-size: 12px;
      color: rgba(240, 253, 250, 0.85);
    }
    .sc-pipe-badge {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(79, 209, 197, 0.16);
      color: var(--mint);
      font-weight: 600;
      font-size: 11.5px;
    }
    .sc-pipe-track {
      position: relative;
      height: 6px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
      overflow: hidden;
    }
    .sc-pipe-pulse {
      position: absolute;
      inset: 0;
      width: 42%;
      border-radius: 999px;
      background: linear-gradient(90deg, transparent 0%, var(--mint) 65%, #ffffff 100%);
      animation: pipeFlow 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    @keyframes pipeFlow {
      from { transform: translate3d(-110%, 0, 0); }
      to { transform: translate3d(260%, 0, 0); }
    }
    .sc-pipe-nodes {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    .sc-pipe-node {
      padding: 12px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 12px;
      color: rgba(240, 253, 250, 0.88);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .sc-pipe-node strong {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--mint);
    }
    .sc-zero-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 13px 16px;
      border-radius: 12px;
      background: rgba(79, 209, 197, 0.12);
      border: 1px solid rgba(79, 209, 197, 0.3);
      font-family: var(--font-mono);
      font-size: 12.5px;
      color: #ffffff;
    }
    .sc-zero-banner strong { color: var(--mint); }

    /* Scene 1: Live White-Label Browser Mockup */
    .sc-browser {
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 22px 44px -26px rgba(12, 38, 43, 0.25);
    }
    .sc-browser-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      background: #f4f8f9;
      border-bottom: 1px solid var(--line);
    }
    .sc-dots { display: inline-flex; gap: 6px; }
    .sc-dots i { width: 8px; height: 8px; border-radius: 50%; background: #c5d6dc; display: block; }
    .sc-url-pill {
      flex: 1;
      text-align: center;
      padding: 5px 10px;
      border-radius: 7px;
      background: #ffffff;
      border: 1px solid var(--line);
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--petrol);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .sc-browser-body {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .sc-mock-title {
      font-family: var(--font-display);
      font-size: 18px;
      font-weight: 700;
      color: var(--petrol);
    }
    .sc-mock-input {
      height: 36px;
      border-radius: 8px;
      border: 1px solid var(--line);
      background: #f8fbfc;
      padding: 0 12px;
      display: flex;
      align-items: center;
      font-size: 12.5px;
      color: var(--ink-muted);
    }
    .sc-mock-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 8px;
      border-top: 1px solid var(--line);
      font-size: 11.5px;
      color: var(--ink-muted);
    }
    .sc-mock-badge {
      font-family: var(--font-mono);
      font-size: 11px;
      padding: 3px 8px;
      border-radius: 6px;
      background: var(--teal-wash);
      color: var(--teal-ink);
      transition: opacity 200ms ease;
    }
    .sc-mock-badge.is-hidden { opacity: 0; }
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

    /* Scene 2: Live Conditional Logic Canvas */
    .sc-logic-card {
      background: #ffffff;
      border: 1px solid #bfe4de;
      border-radius: 16px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 18px 36px -24px rgba(13, 148, 136, 0.22);
    }
    .sc-rule-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 10px;
      background: #f4f8f9;
      border: 1px solid var(--line);
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--petrol);
    }
    .sc-rule-pill strong { color: var(--teal-ink); }
    .sc-rule-branch {
      margin-left: 18px;
      padding: 12px 14px;
      border-left: 2px solid var(--teal);
      background: rgba(13, 148, 136, 0.06);
      border-radius: 0 10px 10px 0;
      font-size: 13px;
      color: var(--petrol);
      font-weight: 600;
    }
    .field-chip-cloud { display: flex; flex-wrap: wrap; gap: 8px; }
    .field-chip {
      padding: 7px 12px;
      border-radius: 8px;
      background: #ffffff;
      border: 1px solid #c5e6e1;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--petrol);
    }

    /* Scene 3: Live Stack Destination Router */
    .sc-stack-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sc-stack-row {
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 13px;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-shadow: 0 10px 24px -20px rgba(12, 38, 43, 0.18);
    }
    .sc-stack-name {
      font-weight: 700;
      font-size: 14px;
      color: var(--petrol);
    }
    .sc-stack-status {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--teal-ink);
    }
    .sc-stack-status::before {
      content: "";
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--teal);
    }

    /* Bottom Scene Switcher Pills inside Sticky Stage */
    .story-tabs {
      position: relative;
      z-index: 3;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
    }
    .story-stage[data-scene="1"] .story-tabs,
    .story-stage[data-scene="2"] .story-tabs,
    .story-stage[data-scene="3"] .story-tabs {
      border-top-color: rgba(20, 56, 62, 0.12);
    }
    .story-tab-btn {
      padding: 8px 6px;
      border-radius: 9px;
      border: 1px solid transparent;
      background: transparent;
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 500;
      color: rgba(240, 253, 250, 0.65);
      cursor: pointer;
      transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease;
    }
    .story-tab-btn.is-active {
      background: rgba(79, 209, 197, 0.18);
      border-color: rgba(79, 209, 197, 0.45);
      color: #ffffff;
    }
    .story-stage[data-scene="1"] .story-tab-btn,
    .story-stage[data-scene="2"] .story-tab-btn,
    .story-stage[data-scene="3"] .story-tab-btn {
      color: var(--ink-muted);
    }
    .story-stage[data-scene="1"] .story-tab-btn.is-active,
    .story-stage[data-scene="2"] .story-tab-btn.is-active,
    .story-stage[data-scene="3"] .story-tab-btn.is-active {
      background: var(--petrol);
      border-color: var(--petrol);
      color: #ffffff;
    }

    /* Right Scrollable Story Beats */
    .story-steps {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .story-step {
      min-height: 290px;
      padding: 32px 28px;
      border-radius: 22px;
      border: 1px solid var(--line);
      background: #ffffff;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 14px;
      opacity: 0.56;
      cursor: pointer;
      transition: opacity 280ms ease, border-color 280ms ease, box-shadow 280ms ease, transform 320ms var(--spring);
    }
    .story-step.is-active {
      opacity: 1;
      border-color: var(--teal);
      box-shadow: 0 24px 48px -32px rgba(13, 148, 136, 0.34);
      transform: translate3d(-4px, 0, 0);
    }
    .story-pill {
      display: inline-flex;
      align-items: center;
      align-self: flex-start;
      padding: 5px 12px;
      border-radius: 999px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 600;
      background: var(--teal-wash);
      color: var(--teal-ink);
    }
    .story-pill.is-petrol { background: var(--petrol); color: var(--mint); }
    .story-step-title {
      margin: 0;
      font-size: clamp(22px, 2.3vw, 28px);
      font-weight: 700;
      color: var(--petrol);
      line-height: 1.15;
    }
    .story-step-copy {
      margin: 0;
      font-size: 15px;
      line-height: 1.62;
      color: var(--ink-muted);
      max-width: 44ch;
    }
    .story-step-meta {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--teal-ink);
      font-weight: 500;
    }

    /* ============================================================
       60FPS SLIDING SEGMENTED CONTROL + COMPETITOR TABLE
       ============================================================ */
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
       EDITORIAL MONTHLY / YEARLY SWITCH + 3-TIER PRICING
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
    .billing-lbl.active { color: var(--petrol); }
    .billing-track {
      position: relative;
      width: 56px;
      height: 30px;
      padding: 0;
      border-radius: 999px;
      border: 1px solid rgba(20, 56, 62, 0.22);
      background: var(--petrol);
      cursor: pointer;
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
    .price-card.is-calc-picked {
      border-color: var(--mint);
      box-shadow: 0 0 0 3px rgba(79, 209, 197, 0.55), 0 28px 60px -24px rgba(13, 148, 136, 0.42);
    }
    .price-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
    .price-name { margin: 0; font-size: 21px; font-weight: 700; color: var(--petrol); }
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
    .price-period { font-family: var(--font-body); font-size: 14px; font-weight: 500; color: var(--ink-muted); }
    .price-card.is-featured .price-period { color: rgba(240, 253, 250, 0.72); }
    .price-tagline { margin: 8px 0 0; font-size: 13.5px; color: var(--ink-muted); line-height: 1.5; }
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
    .price-list li { display: flex; align-items: baseline; gap: 8px; }
    .price-list li::before { content: "✓"; color: var(--teal-ink); font-weight: 700; flex-shrink: 0; }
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
    .tier-err { display: none; font-size: 12.5px; color: #b91c1c; font-weight: 500; }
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
    .pricing-footnote { margin: 18px 0 0; font-size: 13px; color: var(--ink-muted); }

    /* ============================================================
       UNIQUE EDITORIAL TEMPLATES DIRECTORY
       ============================================================ */
    .tpl-index { border-top: 1px solid var(--line); }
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
    .tpl-index-row:focus-visible { outline: 2px solid var(--teal); outline-offset: -2px; }
    .tpl-index-name {
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: var(--petrol);
    }
    .tpl-index-desc { font-size: 14px; color: var(--ink-muted); line-height: 1.5; }
    .tpl-index-cta {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13.5px;
      font-weight: 600;
      color: var(--teal-ink);
      white-space: nowrap;
    }
    .tpl-arrow { transition: transform 150ms var(--spring); }
    .tpl-index-row:hover .tpl-arrow { transform: translate3d(4px, 0, 0); }

    /* Scroll reveal & staggered child cascade */
    .reveal {
      opacity: 1;
      transform: translate3d(0, 0, 0);
      transition: opacity 420ms ease, transform 480ms var(--spring);
    }
    .js-ready .reveal:not(.is-visible) {
      opacity: 0;
      transform: translate3d(0, 20px, 0);
    }
    .js-ready .reveal [data-stagger-item] {
      opacity: 0;
      transform: translate3d(0, 18px, 0);
      transition: opacity 420ms ease, transform 500ms var(--spring);
      transition-delay: var(--stagger-delay, 0ms);
    }
    .js-ready .reveal.is-visible [data-stagger-item] {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
      }
      .ticker-track { animation: none !important; }
      .ribbon-stroke, .ribbon-stroke-spec { stroke-dashoffset: 0 !important; }
      .js-ready .reveal:not(.is-visible),
      .js-ready .reveal [data-stagger-item] { opacity: 1; transform: none; }
    }

    @media (max-width: 1040px) {
      .hero-masthead { grid-template-columns: 1fr; gap: 22px; }
      .calc-stage { grid-template-columns: 1fr; }
      .calc-pane-output {
        border-left: 0;
        border-top: 1px solid rgba(79, 209, 197, 0.16);
      }
      .story-split { grid-template-columns: 1fr; gap: 28px; }
      .story-stage-col { position: relative; top: 0; }
      .story-stage { min-height: 410px; }
      .story-step { min-height: auto; padding: 24px 22px; opacity: 1; }
      .story-step.is-active { transform: none; }
      .pricing-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 820px) {
      .fn-nav-area { display: none; }
      .tpl-index-row { grid-template-columns: 1fr; gap: 8px; padding: 18px 8px; }
      .tpl-index-row:hover { padding-left: 12px; }
    }
    @media (max-width: 560px) {
      .fn-ghost { display: none; }
      .hero-cinema { padding: 104px 0 44px; }
      .hero-ribbon-svg { opacity: 0.42; }
      .calc-pane { padding: 20px 18px; gap: 18px; }
      .calc-toggles { grid-template-columns: 1fr; }
      .calc-seg .slide-seg-btn { padding: 8px 4px; font-size: 12px; }
      .story-sheet { border-radius: 24px 24px 0 0; padding: 52px 0 64px; }
      .story-stage { padding: 20px 16px; min-height: 390px; }
      .sc-pipe-nodes { grid-template-columns: 1fr; }
      .story-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .sec-band { padding: 52px 0; }
    }
  </style>
</head>
<body>
  <!-- Floating Frosted Glass Header -->
  <div class="float-nav-wrap">
    <header class="float-nav" id="floating-nav">
      <a class="fn-brand" href="/">
        ${SITE_BRAND_MARK_SVG}
        <span>AskForms</span>
      </a>
      <nav class="fn-nav-area" id="fn-nav-area" aria-label="Primary">
        <div class="fn-hover-pill" id="fn-hover-pill" aria-hidden="true"></div>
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
    <!-- Cohesive Editorial Hero with Choreographed Load & Scroll Motion -->
    <section class="hero-cinema" id="hero-cinema">
      <div class="hero-ambient" id="hero-ambient" aria-hidden="true"></div>

      <!-- Jimo-inspired 3D-shaded self-drawing ribbon on load -->
      <svg class="hero-ribbon-svg" id="hero-ribbon" viewBox="0 0 1440 620" aria-hidden="true">
        <defs>
          <linearGradient id="afRibbonGrad" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stop-color="#4FD1C5" stop-opacity="0.72" />
            <stop offset="52%" stop-color="#0D9488" stop-opacity="0.88" />
            <stop offset="100%" stop-color="#14383E" stop-opacity="0.62" />
          </linearGradient>
          <linearGradient id="afRibbonSpec" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.65" />
            <stop offset="55%" stop-color="#99F6E4" stop-opacity="0.45" />
            <stop offset="100%" stop-color="#4FD1C5" stop-opacity="0" />
          </linearGradient>
          <filter id="afRibbonBlur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        <!-- Soft depth shadow -->
        <path class="ribbon-stroke" pathLength="100"
          d="M 1180 -30 C 1190 120, 1020 155, 890 122 C 745 85, 675 215, 760 325 C 845 435, 1130 390, 1340 475"
          stroke="rgba(13, 148, 136, 0.2)" stroke-width="54" filter="url(#afRibbonBlur)" />
        <!-- Main 3D-shaded tubular ribbon -->
        <path class="ribbon-stroke" pathLength="100"
          d="M 1180 -30 C 1190 120, 1020 155, 890 122 C 745 85, 675 215, 760 325 C 845 435, 1130 390, 1340 475"
          stroke="url(#afRibbonGrad)" stroke-width="34" />
        <!-- Top specular sheen along the tube -->
        <path class="ribbon-stroke-spec" pathLength="100"
          d="M 1180 -36 C 1190 114, 1020 149, 890 116 C 745 79, 675 209, 760 319 C 845 429, 1130 384, 1340 469"
          stroke="url(#afRibbonSpec)" stroke-width="8" />
      </svg>

      <div class="af-wrap hero-inner">
        <div class="hero-masthead">
          <h1 class="hero-h1">
            <span class="hero-line"><span>Forms built to</span></span>
            <span class="hero-line"><span>leave <em class="hero-serif">zero</em> trace.</span></span>
          </h1>
          <div class="hero-side">
            <p class="hero-lead">
              Collect submissions on your own domain, validate at Cloudflare edge speed, and forward directly to email PDFs, Sheets, or HMAC webhooks without storing a single byte.
            </p>
            <div class="hero-ctas">
              <a class="af-btn af-btn-primary" href="#pricing">Start free</a>
              <a class="af-btn af-btn-outline" href="/app?demo=1">Open demo studio</a>
            </div>
          </div>
        </div>

        <!-- Interactive Form Cost & Plan Fit Calculator -->
        <div class="calc-stage-wrap" id="calc-stage-wrap">
        <div class="calc-stage" id="calc-stage">
          <div class="calc-pane">
            <div class="calc-group">
              <div class="calc-label-row">
                <span class="calc-label">Switching from</span>
              </div>
              <div class="calc-seg" data-slide-seg="calc" role="tablist" aria-label="Compare against competitor">
                <div class="slide-seg-thumb" aria-hidden="true"></div>
                <button type="button" class="slide-seg-btn active" role="tab" aria-selected="true" data-calc-comp="jotform">Jotform</button>
                <button type="button" class="slide-seg-btn" role="tab" aria-selected="false" data-calc-comp="typeform">Typeform</button>
                <button type="button" class="slide-seg-btn" role="tab" aria-selected="false" data-calc-comp="fillout">Fillout</button>
                <button type="button" class="slide-seg-btn" role="tab" aria-selected="false" data-calc-comp="tally">Tally</button>
              </div>
            </div>

            <div class="calc-group">
              <div class="calc-label-row">
                <label class="calc-label" for="calc-subs-slider">Monthly submissions</label>
                <div class="calc-vol-readout" id="calc-vol-readout">2,500 <span>/ mo</span></div>
              </div>
              <div class="calc-slider-wrap">
                <input
                  id="calc-subs-slider"
                  class="calc-range"
                  type="range"
                  min="0"
                  max="5"
                  step="1"
                  value="3"
                  style="--pct: 60%;"
                  aria-label="Monthly form submissions"
                />
                <div class="calc-ticks" role="group" aria-label="Submission volume presets">
                  <button type="button" class="calc-tick-btn" data-calc-stop="0">100</button>
                  <button type="button" class="calc-tick-btn" data-calc-stop="1">250</button>
                  <button type="button" class="calc-tick-btn" data-calc-stop="2">1k</button>
                  <button type="button" class="calc-tick-btn active" data-calc-stop="3">2.5k</button>
                  <button type="button" class="calc-tick-btn" data-calc-stop="4">10k</button>
                  <button type="button" class="calc-tick-btn" data-calc-stop="5">25k+</button>
                </div>
              </div>
            </div>

            <div class="calc-toggles">
              <button type="button" class="calc-toggle-btn" id="calc-tog-branding" role="switch" aria-checked="true">
                <span>Remove branding</span>
                <span class="calc-switch-pill" aria-hidden="true"><span class="calc-switch-dot"></span></span>
              </button>
              <button type="button" class="calc-toggle-btn" id="calc-tog-domain" role="switch" aria-checked="false">
                <span>Custom domain</span>
                <span class="calc-switch-pill" aria-hidden="true"><span class="calc-switch-dot"></span></span>
              </button>
            </div>
          </div>

          <div class="calc-pane calc-pane-output" aria-live="polite">
            <div class="calc-result-top">
              <h2 class="calc-headline" id="calc-headline">Save $${(75 - starterMonthly) * 12} AUD / year</h2>
              <p class="calc-subline" id="calc-subline">AskForms Starter includes 2,500 submissions, zero branding, and zero response storage.</p>
            </div>

            <div class="calc-bars">
              <div class="calc-bar-row">
                <div class="calc-bar-meta">
                  <span class="calc-bar-plan" id="calc-af-name">AskForms Starter</span>
                  <span class="calc-bar-price" id="calc-af-price">$${starterMonthly} AUD / mo</span>
                </div>
                <div class="calc-bar-track">
                  <div class="calc-bar-fill is-af" id="calc-af-bar" style="transform: scaleX(${(starterMonthly / 75).toFixed(3)});"></div>
                </div>
              </div>

              <div class="calc-bar-row">
                <div class="calc-bar-meta">
                  <span class="calc-bar-plan is-muted" id="calc-comp-name">Jotform Silver</span>
                  <span class="calc-bar-price is-muted" id="calc-comp-price">~$75 AUD / mo</span>
                </div>
                <div class="calc-bar-track">
                  <div class="calc-bar-fill is-comp" id="calc-comp-bar" style="transform: scaleX(1);"></div>
                </div>
              </div>
            </div>

            <div class="calc-foot-row">
              <button type="button" class="calc-cta-btn" id="calc-cta-btn" data-plan-target="starter">
                <span id="calc-cta-label">Start Starter ($${starterMonthly} AUD/mo)</span>
                <span class="calc-cta-sub" id="calc-cta-sub">0 bytes stored &#8594;</span>
              </button>
            </div>
          </div>
        </div>
        </div>

        <!-- Clean Launch Dock for Real Embedded Form Drawers -->
        <div class="hero-dock-row">
          <span>Want to test a full live form?</span>
          <div class="hero-dock-btns">
            <button type="button" class="dock-chip-btn" data-launch-tpl="template-quote" data-launch-title="Classic Quote Form">Classic Form &#8599;</button>
            <button type="button" class="dock-chip-btn" data-launch-tpl="template-appointment" data-launch-title="Appointment Booking">Appointment Flow &#8599;</button>
            <button type="button" class="dock-chip-btn" data-launch-tpl="template-feedback" data-launch-title="Customer Feedback">Feedback Survey &#8599;</button>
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

    <!-- Eddie.eco-Inspired Overlapping Sheet + Sticky Split Showcase -->
    <section id="features" class="story-sheet">
      <div class="af-wrap">
        <div class="sec-head-row">
          <div>
            <h2 class="sec-title">Engineered to leave zero trace.</h2>
            <p class="sec-sub">Scroll through how every submission moves from your domain straight to your stack.</p>
          </div>
        </div>

        <div class="story-split">
          <!-- Sticky Left Visual Stage that morphs as you scroll -->
          <div class="story-stage-col">
            <div class="story-stage" id="story-stage" data-scene="0">
              <div class="story-viewport">
                <!-- Scene 0: Pass-through edge execution -->
                <div class="story-scene is-active" data-story-scene="0">
                  <div class="sc-pipe-card">
                    <div class="sc-pipe-row">
                      <span>POST /f/intake</span>
                      <span class="sc-pipe-badge">Edge validated</span>
                    </div>
                    <div class="sc-pipe-track"><div class="sc-pipe-pulse"></div></div>
                    <div class="sc-pipe-nodes">
                      <div class="sc-pipe-node">
                        <strong>PDF Email</strong>
                        <span>Resend / SMTP</span>
                      </div>
                      <div class="sc-pipe-node">
                        <strong>Webhook</strong>
                        <span>HMAC-SHA256</span>
                      </div>
                      <div class="sc-pipe-node">
                        <strong>Sheets</strong>
                        <span>Row appended</span>
                      </div>
                    </div>
                  </div>
                  <div class="sc-zero-banner">
                    <span>Server retention</span>
                    <strong>0.00 KB · Purged in 14 ms</strong>
                  </div>
                </div>

                <!-- Scene 1: White-label custom domain -->
                <div class="story-scene" data-story-scene="1">
                  <div class="sc-browser">
                    <div class="sc-browser-bar">
                      <span class="sc-dots"><i></i><i></i><i></i></span>
                      <span class="sc-url-pill" id="demo-domain-url">https://forms.yourcompany.com/intake</span>
                      <button type="button" class="mini-switch is-on" id="demo-whitelabel-toggle">White-label</button>
                    </div>
                    <div class="sc-browser-body">
                      <div class="sc-mock-title">Client Onboarding</div>
                      <div class="sc-mock-input">Full name</div>
                      <div class="sc-mock-input">Work email address</div>
                      <div class="sc-mock-foot">
                        <span>Cloudflare SSL active</span>
                        <span class="sc-mock-badge is-hidden" id="demo-badge-pill">Powered by AskForms</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Scene 2: 21 fields & live logic -->
                <div class="story-scene" data-story-scene="2">
                  <div class="sc-logic-card">
                    <div class="sc-rule-pill"><strong>IF</strong> <span>team_size</span> <strong>IS</strong> <span>Enterprise</span></div>
                    <div class="sc-rule-branch">Show &amp; require: Security Review Contact + Signed NDA upload</div>
                  </div>
                  <div class="field-chip-cloud">
                    <span class="field-chip">Signature Pad</span>
                    <span class="field-chip">File Upload</span>
                    <span class="field-chip">Input Masks</span>
                    <span class="field-chip">URL Prefill</span>
                    <span class="field-chip">Card &amp; Classic</span>
                  </div>
                </div>

                <!-- Scene 3: Direct to your existing stack -->
                <div class="story-scene" data-story-scene="3">
                  <div class="sc-stack-list">
                    <div class="sc-stack-row">
                      <span class="sc-stack-name">Resend / SMTP</span>
                      <span class="sc-stack-status">PDF summary attached</span>
                    </div>
                    <div class="sc-stack-row">
                      <span class="sc-stack-name">HMAC Webhooks</span>
                      <span class="sc-stack-status">200 OK · Signed</span>
                    </div>
                    <div class="sc-stack-row">
                      <span class="sc-stack-name">Google Sheets</span>
                      <span class="sc-stack-status">Row appended</span>
                    </div>
                    <div class="sc-stack-row">
                      <span class="sc-stack-name">Make · Zapier · n8n</span>
                      <span class="sc-stack-status">3x retry on 5xx</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="story-tabs" role="tablist" aria-label="Architecture scenes">
                <button type="button" class="story-tab-btn is-active" data-story-tab="0">01 Edge</button>
                <button type="button" class="story-tab-btn" data-story-tab="1">02 Domain</button>
                <button type="button" class="story-tab-btn" data-story-tab="2">03 Logic</button>
                <button type="button" class="story-tab-btn" data-story-tab="3">04 Stack</button>
              </div>
            </div>
          </div>

          <!-- Scrollable Right Story Chapters -->
          <div class="story-steps" id="story-steps">
            <article class="story-step is-active" data-story-step="0">
              <span class="story-pill is-petrol">Zero storage</span>
              <h3 class="story-step-title">Pass-through edge execution</h3>
              <p class="story-step-copy">Every submission is validated in Cloudflare Worker memory, dispatched to your destinations, and wiped immediately. Nothing sits in a vendor database.</p>
              <div class="story-step-meta">0 bytes stored · Cloudflare edge runtime</div>
            </article>

            <article class="story-step" data-story-step="1">
              <span class="story-pill">White-label</span>
              <h3 class="story-step-title">Your domain. Zero badge.</h3>
              <p class="story-step-copy">Serve forms on forms.yourcompany.com with automatic SSL and zero AskForms branding from Starter upward. Toggle the preview on the left to see the difference.</p>
              <div class="story-step-meta">Included from Starter ($${starterMonthly} AUD/mo)</div>
            </article>

            <article class="story-step" data-story-step="2">
              <span class="story-pill">Form builder</span>
              <h3 class="story-step-title">21 fields &amp; conditional logic</h3>
              <p class="story-step-copy">Build multi-column Classic or step-by-step Card flows with show, hide, require, and routing rules, plus signatures, file uploads, masks, and URL prefill.</p>
              <div class="story-step-meta">All 21 fields available on every tier</div>
            </article>

            <article class="story-step" data-story-step="3">
              <span class="story-pill is-petrol">Routing</span>
              <h3 class="story-step-title">Direct to your existing stack</h3>
              <p class="story-step-copy">Attach pure-JS PDF summaries to emails, sign webhooks with HMAC-SHA256, append rows to Google Sheets, or trigger Make, Zapier, and n8n with automatic retries.</p>
              <div class="story-step-meta">HMAC-SHA256 signatures · 3x exponential retry</div>
            </article>
          </div>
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
          <article class="price-card sheen-card" id="card-plan-free">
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
          <article class="price-card is-featured" id="card-plan-starter">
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
          <article class="price-card sheen-card" id="card-plan-unlimited">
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

    <!-- Editorial Templates Directory -->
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

      // 1. Unified Scroll Choreography (Floating Header, Hero Depth, Ribbon Parallax & Sticky Story Sync)
      var navEl = document.getElementById('floating-nav');
      var heroEl = document.getElementById('hero-cinema');
      var heroAmbientEl = document.getElementById('hero-ambient');
      var heroRibbonEl = document.getElementById('hero-ribbon');
      var calcWrapEl = document.getElementById('calc-stage-wrap');
      var calcStageEl = document.getElementById('calc-stage');
      var progEl = document.getElementById('scroll-progress-line');
      var storyStageEl = document.getElementById('story-stage');
      var storyStepEls = Array.prototype.slice.call(document.querySelectorAll('[data-story-step]'));
      var storySceneEls = Array.prototype.slice.call(document.querySelectorAll('[data-story-scene]'));
      var storyTabEls = Array.prototype.slice.call(document.querySelectorAll('[data-story-tab]'));
      var activeStoryIdx = 0;
      var ticking = false;

      function setStoryScene(idx) {
        var next = Math.max(0, Math.min(3, Number(idx) || 0));
        if (next === activeStoryIdx && storyStageEl && storyStageEl.getAttribute('data-scene') === String(next)) return;
        activeStoryIdx = next;
        if (storyStageEl) storyStageEl.setAttribute('data-scene', String(next));
        storySceneEls.forEach(function (el) { el.classList.toggle('is-active', Number(el.getAttribute('data-story-scene')) === next); });
        storyStepEls.forEach(function (el) { el.classList.toggle('is-active', Number(el.getAttribute('data-story-step')) === next); });
        storyTabEls.forEach(function (el) { el.classList.toggle('is-active', Number(el.getAttribute('data-story-tab')) === next); });
      }

      storyTabEls.forEach(function (btn) {
        btn.addEventListener('click', function () {
          setStoryScene(Number(btn.getAttribute('data-story-tab')));
        });
      });
      storyStepEls.forEach(function (step) {
        step.addEventListener('click', function () {
          setStoryScene(Number(step.getAttribute('data-story-step')));
        });
      });

      function updateScrollMotion() {
        ticking = false;
        var y = window.scrollY || window.pageYOffset || 0;
        if (navEl) {
          navEl.classList.toggle('is-scrolled', y > 28);
        }
        if (progEl) {
          var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          progEl.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / max)) + ')';
        }
        if (!prefersReduced && heroEl) {
          var h = Math.max(420, heroEl.offsetHeight);
          var p = Math.min(1, Math.max(0, y / h));
          if (heroAmbientEl) {
            heroAmbientEl.style.transform = 'translate3d(0, ' + (p * 42).toFixed(1) + 'px, 0)';
          }
          if (heroRibbonEl) {
            heroRibbonEl.style.transform = 'translate3d(-50%, ' + (p * 34).toFixed(1) + 'px, 0)';
          }
          if (calcWrapEl) {
            var lift = p * -16;
            var sc = 1 - p * 0.022;
            calcWrapEl.style.transform = 'translate3d(0, ' + lift.toFixed(1) + 'px, 0) scale(' + sc.toFixed(4) + ')';
          }
        }
        if (storyStepEls.length && window.innerWidth > 1040) {
          var focusY = window.innerHeight * 0.44;
          var bestIdx = activeStoryIdx;
          var bestDist = Infinity;
          for (var i = 0; i < storyStepEls.length; i++) {
            var r = storyStepEls[i].getBoundingClientRect();
            var mid = r.top + r.height * 0.5;
            var d = Math.abs(mid - focusY);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          }
          if (bestDist < window.innerHeight * 0.65) {
            setStoryScene(bestIdx);
          }
        }
      }
      window.addEventListener('scroll', function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateScrollMotion);
        }
      }, { passive: true });
      window.addEventListener('resize', updateScrollMotion);
      updateScrollMotion();

      // 2. Magnetic Sliding Hover Indicator in Floating Header
      var navArea = document.getElementById('fn-nav-area');
      var hoverPill = document.getElementById('fn-hover-pill');
      if (navArea && hoverPill) {
        navArea.querySelectorAll('a').forEach(function (link) {
          link.addEventListener('mouseenter', function () {
            hoverPill.style.width = link.offsetWidth + 'px';
            hoverPill.style.transform = 'translate3d(' + link.offsetLeft + 'px, 0, 0)';
            hoverPill.style.opacity = '1';
          });
        });
        navArea.addEventListener('mouseleave', function () {
          hoverPill.style.opacity = '0';
        });
      }

      // 3. Subtle Tactile Pulse on Calculator Stage & Staggered Section Delays
      var calcPulseTimer = 0;
      function spawnHeroBurst() {
        if (!calcStageEl || prefersReduced) return;
        calcStageEl.classList.add('is-tick');
        clearTimeout(calcPulseTimer);
        calcPulseTimer = setTimeout(function () {
          calcStageEl.classList.remove('is-tick');
        }, 260);
      }

      document.querySelectorAll('.bento-grid, .pricing-grid, .tpl-index').forEach(function (group) {
        var stepMs = group.classList.contains('tpl-index') ? 45 : 75;
        Array.prototype.forEach.call(group.children, function (child, idx) {
          child.setAttribute('data-stagger-item', '');
          child.style.setProperty('--stagger-delay', (idx * stepMs) + 'ms');
        });
      });

      // 4. Interactive Form Savings & Plan Fit Calculator
      var CALC_STOPS = [100, 250, 1000, 2500, 10000, 25000];
      var CALC_STOP_LABELS = ['100', '250', '1,000', '2,500', '10,000', '25,000+'];
      var afStarterMo = ${starterMonthly};
      var afUnlimitedMo = ${unlimitedMonthly};

      var calcState = {
        comp: 'jotform',
        stopIdx: 3,
        noBrand: true,
        customDom: false
      };

      var calcSeg = document.querySelector('[data-slide-seg="calc"]');
      var calcSlider = document.getElementById('calc-subs-slider');
      var calcVolOut = document.getElementById('calc-vol-readout');
      var calcTogBrand = document.getElementById('calc-tog-branding');
      var calcTogDom = document.getElementById('calc-tog-domain');
      var calcHeadline = document.getElementById('calc-headline');
      var calcSubline = document.getElementById('calc-subline');
      var calcAfName = document.getElementById('calc-af-name');
      var calcAfPrice = document.getElementById('calc-af-price');
      var calcAfBar = document.getElementById('calc-af-bar');
      var calcCompName = document.getElementById('calc-comp-name');
      var calcCompPrice = document.getElementById('calc-comp-price');
      var calcCompBar = document.getElementById('calc-comp-bar');
      var calcCtaBtn = document.getElementById('calc-cta-btn');
      var calcCtaLabel = document.getElementById('calc-cta-label');

      var lastDisplayedSave = (75 - afStarterMo) * 12;
      var saveAnimFrame = 0;

      function animateSavingsHeadline(targetVal) {
        if (!calcHeadline) return;
        if (saveAnimFrame) cancelAnimationFrame(saveAnimFrame);
        if (prefersReduced) {
          lastDisplayedSave = targetVal;
          calcHeadline.textContent = 'Save $' + targetVal.toLocaleString('en-AU') + ' AUD / year';
          return;
        }
        var startVal = lastDisplayedSave;
        var startTs = performance.now();
        var dur = 240;
        function step(now) {
          var t = Math.min(1, (now - startTs) / dur);
          var ease = 1 - Math.pow(1 - t, 3);
          var cur = Math.round(startVal + (targetVal - startVal) * ease);
          calcHeadline.textContent = 'Save $' + cur.toLocaleString('en-AU') + ' AUD / year';
          if (t < 1) {
            saveAnimFrame = requestAnimationFrame(step);
          } else {
            lastDisplayedSave = targetVal;
          }
        }
        saveAnimFrame = requestAnimationFrame(step);
      }

      function computeAskFormsPlan(subs, noBrand, customDom) {
        if (subs <= 250 && !noBrand && !customDom) {
          return { key: 'free', name: 'AskForms Free', monthly: 0, cta: 'Start Free ($0 / mo)' };
        }
        if (subs <= 2500) {
          return { key: 'starter', name: 'AskForms Starter', monthly: afStarterMo, cta: 'Start Starter ($' + afStarterMo + ' AUD/mo)' };
        }
        return { key: 'unlimited', name: 'AskForms Unlimited', monthly: afUnlimitedMo, cta: 'Start Unlimited ($' + afUnlimitedMo + ' AUD/mo)' };
      }

      function computeCompetitorPlan(comp, subs, noBrand, customDom) {
        if (comp === 'jotform') {
          if (customDom || subs > 10000) {
            return {
              name: 'Jotform Enterprise',
              enterprise: true,
              monthly: 240,
              reason: 'Jotform locks ' + (customDom ? 'custom domains' : '25,000+ monthly submissions') + ' behind quote-only Enterprise.'
            };
          }
          if (subs <= 100 && !noBrand) return { name: 'Jotform Starter', enterprise: false, monthly: 0 };
          if (subs <= 1000) return { name: 'Jotform Bronze', enterprise: false, monthly: 60 };
          if (subs <= 2500) return { name: 'Jotform Silver', enterprise: false, monthly: 75 };
          return { name: 'Jotform Gold', enterprise: false, monthly: 199 };
        }
        if (comp === 'typeform') {
          if (customDom || subs > 10000) {
            return {
              name: 'Typeform Enterprise',
              enterprise: true,
              monthly: 240,
              reason: 'Typeform locks ' + (customDom ? 'custom domains' : '25,000+ monthly submissions') + ' behind quote-only Enterprise.'
            };
          }
          if (subs <= 100 && !noBrand) return { name: 'Typeform Basic', enterprise: false, monthly: 60 };
          if (subs <= 1000) return { name: 'Typeform Plus', enterprise: false, monthly: 120 };
          return { name: 'Typeform Business', enterprise: false, monthly: 199 };
        }
        if (comp === 'fillout') {
          if (customDom || subs > 5000) return { name: 'Fillout Business', enterprise: false, monthly: 137 };
          if (noBrand || subs > 2000) return { name: 'Fillout Pro', enterprise: false, monthly: 75 };
          if (subs > 1000) return { name: 'Fillout Starter', enterprise: false, monthly: 29 };
          return { name: 'Fillout Free', enterprise: false, monthly: 0 };
        }
        if (noBrand || customDom) return { name: 'Tally Pro', enterprise: false, monthly: 44 };
        return { name: 'Tally Free', enterprise: false, monthly: 0 };
      }

      function renderCalculator(triggerBurst) {
        var idx = Math.max(0, Math.min(CALC_STOPS.length - 1, calcState.stopIdx));
        var subs = CALC_STOPS[idx];
        var pct = (idx / (CALC_STOPS.length - 1)) * 100;

        if (calcSlider) {
          calcSlider.value = String(idx);
          calcSlider.style.setProperty('--pct', pct + '%');
        }
        if (calcVolOut) {
          calcVolOut.innerHTML = CALC_STOP_LABELS[idx] + ' <span>/ mo</span>';
        }
        document.querySelectorAll('[data-calc-stop]').forEach(function (btn) {
          btn.classList.toggle('active', Number(btn.getAttribute('data-calc-stop')) === idx);
        });
        if (calcTogBrand) calcTogBrand.setAttribute('aria-checked', String(calcState.noBrand));
        if (calcTogDom) calcTogDom.setAttribute('aria-checked', String(calcState.customDom));

        var af = computeAskFormsPlan(subs, calcState.noBrand, calcState.customDom);
        var comp = computeCompetitorPlan(calcState.comp, subs, calcState.noBrand, calcState.customDom);

        if (calcAfName) calcAfName.textContent = af.name;
        if (calcAfPrice) calcAfPrice.textContent = af.monthly === 0 ? '$0 AUD / mo' : '$' + af.monthly + ' AUD / mo';
        if (calcCompName) calcCompName.textContent = comp.name;
        if (calcCompPrice) calcCompPrice.textContent = comp.enterprise ? 'Enterprise quote' : (comp.monthly === 0 ? '$0 AUD / mo' : '~$' + comp.monthly + ' AUD / mo');

        if (comp.enterprise) {
          if (saveAnimFrame) cancelAnimationFrame(saveAnimFrame);
          if (calcHeadline) calcHeadline.textContent = 'Skip Enterprise paywalls';
          if (calcSubline) calcSubline.textContent = comp.reason + ' Included on ' + af.name + ' with zero response storage.';
          if (calcAfBar) calcAfBar.style.transform = 'scaleX(' + Math.max(0.14, Math.min(0.28, af.monthly / 220)).toFixed(3) + ')';
          if (calcCompBar) {
            calcCompBar.classList.add('is-enterprise');
            calcCompBar.style.transform = 'scaleX(1)';
          }
        } else {
          if (calcCompBar) calcCompBar.classList.remove('is-enterprise');
          var maxMo = Math.max(af.monthly, comp.monthly, 20);
          var afScale = af.monthly === 0 ? 0.04 : Math.max(0.08, af.monthly / maxMo);
          var compScale = comp.monthly === 0 ? 0.04 : Math.max(0.08, comp.monthly / maxMo);
          if (calcAfBar) calcAfBar.style.transform = 'scaleX(' + afScale.toFixed(3) + ')';
          if (calcCompBar) calcCompBar.style.transform = 'scaleX(' + compScale.toFixed(3) + ')';

          if (comp.monthly > af.monthly) {
            var annualSave = (comp.monthly - af.monthly) * 12;
            animateSavingsHeadline(annualSave);
            if (calcSubline) {
              if (af.key === 'unlimited') {
                calcSubline.textContent = 'AskForms Unlimited covers up to 50k monthly submissions, 5 custom domains, and zero storage.';
              } else if (af.key === 'starter') {
                calcSubline.textContent = 'AskForms Starter includes 2,500 submissions, zero branding, and ' + (calcState.customDom ? 'your own custom domain.' : 'zero response storage.');
              } else {
                calcSubline.textContent = 'AskForms Free includes 250 monthly submissions with zero response storage.';
              }
            }
          } else if (comp.monthly === 0 && af.monthly === 0) {
            if (saveAnimFrame) cancelAnimationFrame(saveAnimFrame);
            lastDisplayedSave = 0;
            if (calcHeadline) calcHeadline.textContent = '$0 / mo · Zero data stored';
            if (calcSubline) calcSubline.textContent = 'Start free with 250 monthly submissions, 21 field types, and zero server-side response storage.';
          } else {
            if (saveAnimFrame) cancelAnimationFrame(saveAnimFrame);
            lastDisplayedSave = 0;
            if (calcHeadline) calcHeadline.textContent = 'Zero storage + white-label';
            if (calcSubline) calcSubline.textContent = comp.name + ' keeps vendor branding and stores data on vendor servers. ' + af.name + ' adds custom domains and zero storage.';
          }
        }

        if (calcCtaBtn) calcCtaBtn.setAttribute('data-plan-target', af.key);
        if (calcCtaLabel) calcCtaLabel.textContent = af.cta;

        if (triggerBurst && !prefersReduced) spawnHeroBurst();
      }

      document.querySelectorAll('[data-calc-comp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          calcState.comp = btn.getAttribute('data-calc-comp') || 'jotform';
          if (calcSeg) {
            calcSeg.querySelectorAll('.slide-seg-btn').forEach(function (b) {
              var active = b === btn;
              b.classList.toggle('active', active);
              b.setAttribute('aria-selected', String(active));
            });
            positionSlideSeg(calcSeg);
          }
          renderCalculator(true);
        });
      });

      if (calcSlider) {
        calcSlider.addEventListener('input', function () {
          calcState.stopIdx = Number(calcSlider.value);
          renderCalculator(false);
        });
        calcSlider.addEventListener('change', function () {
          if (!prefersReduced) spawnHeroBurst();
        });
      }

      document.querySelectorAll('[data-calc-stop]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          calcState.stopIdx = Number(btn.getAttribute('data-calc-stop') || 3);
          renderCalculator(true);
        });
      });

      if (calcTogBrand) {
        calcTogBrand.addEventListener('click', function () {
          calcState.noBrand = !calcState.noBrand;
          renderCalculator(true);
        });
      }
      if (calcTogDom) {
        calcTogDom.addEventListener('click', function () {
          calcState.customDom = !calcState.customDom;
          renderCalculator(true);
        });
      }

      if (calcCtaBtn) {
        calcCtaBtn.addEventListener('click', function () {
          var planKey = calcCtaBtn.getAttribute('data-plan-target') || 'starter';
          var card = document.getElementById('card-plan-' + planKey);
          if (card) {
            card.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
            document.querySelectorAll('.price-card').forEach(function (c) { c.classList.remove('is-calc-picked'); });
            card.classList.add('is-calc-picked');
            setTimeout(function () {
              var firstInput = card.querySelector('input[name="holder"]');
              if (firstInput) firstInput.focus({ preventScroll: true });
            }, prefersReduced ? 10 : 480);
            setTimeout(function () { card.classList.remove('is-calc-picked'); }, 2200);
          }
        });
      }

      // 5. Smooth Ticker Slowdown on Hover (Web Animations API playbackRate)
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

      // 6. Single-fire Scroll Reveals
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

      // 7. Pointer-follow Sheen on Light Cards
      if (!prefersReduced && window.matchMedia('(hover: hover)').matches) {
        document.querySelectorAll('.sheen-card').forEach(function (card) {
          card.addEventListener('pointermove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
          });
        });
      }

      // 8. 60fps Sliding Spring Thumb for Segmented Controls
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
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncAllSlideSegs);
      }

      // 9. Launch Live Embedded Form Drawers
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

      // 10. Interactive White-Label Toggle inside Sticky Scene 1
      var wlBtn = document.getElementById('demo-whitelabel-toggle');
      var wlDomain = document.getElementById('demo-domain-url');
      var wlBadge = document.getElementById('demo-badge-pill');
      if (wlBtn) {
        wlBtn.addEventListener('click', function () {
          var on = wlBtn.classList.toggle('is-on');
          wlBtn.textContent = on ? 'White-label' : 'Free badge';
          if (wlDomain) wlDomain.textContent = on ? 'https://forms.yourcompany.com/intake' : 'https://askforms.app/f/intake';
          if (wlBadge) wlBadge.classList.toggle('is-hidden', on);
        });
      }

      // 11. Interactive Competitor Comparison Matrix by Tier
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

      // 12. Editorial Monthly / Yearly Switch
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

      // 13. Free Tier Signup (Magic Link, 1 per domain)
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

      // 14. Paid Tier Stripe Checkout (Starter & Unlimited)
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
