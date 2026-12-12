import { escapeHtml, isDemoMode } from '../api.js?v=16';
import { icons } from '../icons.js?v=7';
import { generateQrSvg } from './qr.js?v=1';

export const PUBLISH_NAV_ITEMS = [
  { id: 'share', label: 'Quick Share', icon: 'link' },
  { id: 'embed', label: 'Embed on Website', icon: 'code' },
  { id: 'prefill', label: 'URL Prefill', icon: 'sliders' },
  { id: 'qr', label: 'QR Code', icon: 'qr' },
];

export const EMBED_MODES = [
  { id: 'inline', label: 'Inline Embed', desc: 'Inside your page layout' },
  { id: 'drawer', label: 'Slide-Over Drawer', desc: 'Slides in from the side' },
  { id: 'popover', label: 'Floating Button', desc: 'Corner button + popup' },
  { id: 'lightbox', label: 'Centered Modal', desc: 'Overlay dialog box' },
  { id: 'hub', label: 'Contact Hub', desc: 'All forms, auto-updating', starterPlus: true },
];

export const PLATFORM_EMBED_GUIDES = [
  {
    name: 'WordPress',
    hint: 'Add a Custom HTML block and paste the snippet',
    url: 'https://wordpress.com/support/wordpress-editor/blocks/custom-html-block/',
  },
  {
    name: 'Shopify',
    hint: 'Add a Custom Liquid section in Theme Editor',
    url: 'https://help.shopify.com/en/manual/online-store/themes/theme-structure/sections-and-blocks',
  },
  {
    name: 'Webflow',
    hint: 'Drop a Code Embed element onto your canvas',
    url: 'https://help.webflow.com/hc/en-us/articles/33961332238611-Custom-code-embed',
  },
  {
    name: 'Squarespace',
    hint: 'Insert a Code Block on any page or footer',
    url: 'https://support.squarespace.com/hc/en-us/articles/206543167-Code-blocks',
  },
  {
    name: 'Wix',
    hint: 'Use Embed HTML element or Custom Code in Settings',
    url: 'https://support.wix.com/en/article/wix-editor-embedding-a-site-or-a-widget',
  },
  {
    name: 'Framer',
    hint: 'Insert an Embed component and select HTML',
    url: 'https://www.framer.com/academy/lessons/embed',
  },
];

export function defaultSampleValueForField(fld) {
  if (!fld) return 'Sample';
  if (fld.type === 'email') return 'alex@company.com.au';
  if (fld.type === 'phone') return '0412 345 678';
  if (fld.type === 'fullname') return 'Alex Taylor';
  if (fld.type === 'number') return '100';
  if (fld.type === 'rating') return '5';
  if (fld.type === 'scale') return '9';
  if (fld.options && fld.options.length > 0) return fld.options[0];
  return 'Sample Value';
}

function renderEmbedArtSvg(mode, accent = '#14383e') {
  const safeAccent = escapeHtml(accent || '#14383e');
  const frame = `
    <rect x="0.5" y="0.5" width="159" height="95" rx="7.5" fill="#f7fafa" stroke="#d9e4e6"/>
    <rect x="1" y="1" width="158" height="14" rx="7" fill="#edf3f4"/>
    <rect x="1" y="9" width="158" height="6" fill="#edf3f4"/>
    <circle cx="9" cy="8" r="2" fill="#c4d3d6"/>
    <circle cx="15" cy="8" r="2" fill="#c4d3d6"/>
    <circle cx="21" cy="8" r="2" fill="#c4d3d6"/>
    <rect x="30" y="5.5" width="54" height="5" rx="2.5" fill="#ffffff"/>
  `;

  if (mode === 'inline') {
    return `<svg viewBox="0 0 160 96" width="100%" height="84" fill="none" aria-hidden="true" style="display:block;">
      ${frame}
      <rect x="14" y="22" width="46" height="4.5" rx="2" fill="#cbd8db"/>
      <rect x="14" y="29" width="76" height="3" rx="1.5" fill="#dfe9eb"/>
      <rect x="26" y="38" width="108" height="50" rx="5" fill="#ffffff" stroke="#c8d8dc"/>
      <rect x="26" y="38" width="108" height="10" rx="5" fill="${safeAccent}"/>
      <rect x="26" y="44" width="108" height="4" fill="${safeAccent}"/>
      <rect x="34" y="54" width="42" height="7" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="82" y="54" width="44" height="7" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="34" y="65" width="92" height="8" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="34" y="77" width="38" height="7" rx="3.5" fill="${safeAccent}"/>
    </svg>`;
  }

  if (mode === 'drawer') {
    return `<svg viewBox="0 0 160 96" width="100%" height="84" fill="none" aria-hidden="true" style="display:block;">
      ${frame}
      <rect x="12" y="24" width="42" height="4.5" rx="2" fill="#cbd8db"/>
      <rect x="12" y="32" width="58" height="3" rx="1.5" fill="#dfe9eb"/>
      <rect x="12" y="38" width="50" height="3" rx="1.5" fill="#dfe9eb"/>
      <rect x="1" y="15" width="158" height="80" fill="#14383e" fill-opacity="0.14"/>
      <rect x="86" y="18" width="70" height="74" rx="6" fill="#ffffff" stroke="#c2d4d8"/>
      <rect x="86" y="18" width="70" height="12" rx="6" fill="${safeAccent}"/>
      <rect x="86" y="25" width="70" height="5" fill="${safeAccent}"/>
      <rect x="94" y="36" width="54" height="7" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="94" y="47" width="54" height="7" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="94" y="58" width="54" height="12" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="94" y="76" width="54" height="9" rx="4.5" fill="${safeAccent}"/>
    </svg>`;
  }

  if (mode === 'popover') {
    return `<svg viewBox="0 0 160 96" width="100%" height="84" fill="none" aria-hidden="true" style="display:block;">
      ${frame}
      <rect x="12" y="24" width="44" height="4.5" rx="2" fill="#cbd8db"/>
      <rect x="12" y="32" width="60" height="3" rx="1.5" fill="#dfe9eb"/>
      <rect x="12" y="38" width="48" height="3" rx="1.5" fill="#dfe9eb"/>
      <rect x="84" y="24" width="66" height="50" rx="6" fill="#ffffff" stroke="#c2d4d8"/>
      <rect x="84" y="24" width="66" height="10" rx="6" fill="${safeAccent}"/>
      <rect x="84" y="30" width="66" height="4" fill="${safeAccent}"/>
      <rect x="91" y="39" width="52" height="6.5" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="91" y="49" width="52" height="6.5" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="91" y="60" width="52" height="8" rx="4" fill="${safeAccent}"/>
      <rect x="108" y="79" width="42" height="11" rx="5.5" fill="${safeAccent}"/>
      <circle cx="116" cy="84.5" r="2.2" fill="#4FD1C5"/>
      <rect x="122" y="83" width="22" height="3" rx="1.5" fill="#ffffff"/>
    </svg>`;
  }

  if (mode === 'lightbox') {
    return `<svg viewBox="0 0 160 96" width="100%" height="84" fill="none" aria-hidden="true" style="display:block;">
      ${frame}
      <rect x="1" y="15" width="158" height="80" fill="#14383e" fill-opacity="0.22"/>
      <rect x="34" y="22" width="92" height="66" rx="7" fill="#ffffff" stroke="#c2d4d8"/>
      <rect x="34" y="22" width="92" height="12" rx="7" fill="${safeAccent}"/>
      <rect x="34" y="29" width="92" height="5" fill="${safeAccent}"/>
      <rect x="43" y="40" width="35" height="7" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="82" y="40" width="35" height="7" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="43" y="51" width="74" height="14" rx="2.5" fill="#f1f5f6" stroke="#dce6e8"/>
      <rect x="43" y="71" width="74" height="9" rx="4.5" fill="${safeAccent}"/>
    </svg>`;
  }

  // Contact Hub (floating always-on button + multi-form directory)
  return `<svg viewBox="0 0 160 96" width="100%" height="84" fill="none" aria-hidden="true" style="display:block;">
    ${frame}
    <rect x="12" y="24" width="38" height="4.5" rx="2" fill="#cbd8db"/>
    <rect x="12" y="32" width="52" height="3" rx="1.5" fill="#dfe9eb"/>
    <rect x="74" y="21" width="76" height="53" rx="6" fill="#ffffff" stroke="#c2d4d8"/>
    <rect x="74" y="21" width="76" height="10" rx="6" fill="${safeAccent}"/>
    <rect x="74" y="27" width="76" height="4" fill="${safeAccent}"/>
    <rect x="80" y="36" width="30" height="15" rx="3" fill="#f3f8f8" stroke="#cfe0e2"/>
    <rect x="114" y="36" width="30" height="15" rx="3" fill="#f3f8f8" stroke="#cfe0e2"/>
    <rect x="80" y="54" width="30" height="15" rx="3" fill="#f3f8f8" stroke="#cfe0e2"/>
    <rect x="114" y="54" width="30" height="15" rx="3" fill="#f3f8f8" stroke="#cfe0e2"/>
    <rect x="102" y="79" width="48" height="11" rx="5.5" fill="${safeAccent}"/>
    <circle cx="110" cy="84.5" r="2.2" fill="#4FD1C5"/>
    <rect x="116" y="83" width="27" height="3" rx="1.5" fill="#ffffff"/>
  </svg>`;
}

export function renderPublishTab(form, state) {
  const cfg = state.builderConfig || form.config || {};
  const slug = cfg.slug || form.slug || form.id;
  const rawBase = state.baseUrl || window.location.origin;
  const baseUrl = rawBase.replace(/^https:\/\/(workspace|demo)\.askforms\.app$/i, 'https://askforms.app');
  const directUrl = `${baseUrl}/f/${encodeURIComponent(slug)}`;
  const embedMode = state.publishEmbedMode || 'inline';
  const hubDisplay = state.publishHubDisplay || 'popover';
  const prefillOn = Boolean(state.publishPrefill);
  const subTab = state.publishSubTab || 'share';
  const accent = state.workspace?.accent_color || '#14383e';
  const workspaceId = state.workspace?.account_id || state.hostedAccount?.account?.id || 'default';
  const demo = isDemoMode();
  const isFreeHosted = Boolean(!demo && state.hostedAccount?.isHosted && state.hostedAccount?.policy?.plan === 'free');
  const hubLocked = embedMode === 'hub' && isFreeHosted;

  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
  const prefillCandidates = fields.filter((fld) =>
    ['fullname', 'text', 'email', 'phone', 'dropdown', 'select', 'radio', 'number', 'rating', 'scale'].includes(fld.type)
  );
  const activePrefillEntries = Object.entries(state.publishPrefillValues || {}).filter(
    ([, v]) => String(v || '').trim() !== ''
  );
  const prefillQs =
    prefillOn && activePrefillEntries.length > 0
      ? '?' +
        activePrefillEntries
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&')
      : '';

  const shareUrlWithPrefill = `${directUrl}${prefillQs}`;
  const sec = cfg.security || {};
  const pwEnabled = Boolean(sec.passwordEnabled);

  let snippet = '';
  let snippetTitle = '';
  if (embedMode === 'inline') {
    snippetTitle = 'Inline Embed Code';
    snippet = `<div id="askforms-${escapeHtml(slug)}"></div>\n<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="inline" data-target="#askforms-${escapeHtml(slug)}" async></script>`;
  } else if (embedMode === 'drawer') {
    snippetTitle = 'Slide-Over Drawer Code';
    snippet = `<button data-askforms-open="${escapeHtml(slug)}">Open ${escapeHtml(form.name)}</button>\n<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="drawer" data-accent="${escapeHtml(accent)}" data-launcher="false" async></script>`;
  } else if (embedMode === 'lightbox') {
    snippetTitle = 'Centered Modal Code';
    snippet = `<button data-askforms-open="${escapeHtml(slug)}">Open ${escapeHtml(form.name)}</button>\n<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="lightbox" data-accent="${escapeHtml(accent)}" data-launcher="false" async></script>`;
  } else if (embedMode === 'hub') {
    if (hubDisplay === 'inline') {
      snippetTitle = 'Contact Hub Code (Inline Directory)';
      snippet = `<div id="askforms-hub"></div>\n<script src="${baseUrl}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="inline" data-target="#askforms-hub" async></script>`;
    } else if (hubDisplay === 'drawer') {
      snippetTitle = 'Contact Hub Code (Floating Drawer)';
      snippet = `<script src="${baseUrl}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="drawer" data-label="Contact Us" data-accent="${escapeHtml(accent)}" async></script>`;
    } else if (hubDisplay === 'button') {
      snippetTitle = 'Contact Hub Code (Attach to Your Existing Button)';
      snippet = `<!-- 1. Add data-askforms-hub-open to any button or link on your site -->\n<button data-askforms-hub-open>Contact Us</button>\n\n<!-- 2. Paste once before </body> -->\n<script src="${baseUrl}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="drawer" data-launcher="false" data-accent="${escapeHtml(accent)}" async></script>`;
    } else if (hubDisplay === 'button-modal') {
      snippetTitle = 'Contact Hub Code (Existing Button + Centered Modal)';
      snippet = `<!-- 1. Add data-askforms-hub-open to any button or link on your site -->\n<button data-askforms-hub-open>Contact Us</button>\n\n<!-- 2. Paste once before </body> -->\n<script src="${baseUrl}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="modal" data-launcher="false" data-accent="${escapeHtml(accent)}" async></script>`;
    } else {
      snippetTitle = 'Contact Hub Code (Always-Visible Floating Button)';
      snippet = `<script src="${baseUrl}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="popover" data-label="Contact Us" data-accent="${escapeHtml(accent)}" async></script>`;
    }
  } else {
    snippetTitle = 'Floating Button Code';
    snippet = `<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="popover" data-accent="${escapeHtml(accent)}" data-label="Get a Quote" async></script>`;
  }

  const qrSvgUrl = demo
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(generateQrSvg(shareUrlWithPrefill, { size: 240 }))}`
    : `/api/forms/${encodeURIComponent(form.id)}/qr.svg?url=${encodeURIComponent(shareUrlWithPrefill)}`;
  const qrDownloadHref = demo ? qrSvgUrl : `${qrSvgUrl}&download=1`;

  let mainPanelHtml = '';
  if (subTab === 'share') {
    const openLinkHtml = demo
      ? `<button type="button" class="btn btn-secondary btn-sm" data-open-demo-form="${escapeHtml(form.id)}">${icons.external} Open</button>`
      : `<a class="btn btn-secondary btn-sm" href="${escapeHtml(directUrl)}" target="_blank" rel="noopener noreferrer">${icons.external} Open</a>`;
    mainPanelHtml = `
      <div style="display:flex;flex-direction:column;gap:20px;">
        <section class="card card-padded">
          <h3 class="section-title">Direct Form Link</h3>
          <p style="margin:0 0 12px;font-size:13.5px;color:var(--ink-secondary);">Share this standalone URL directly in emails, SMS messages, invoices, or link buttons.</p>
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:14px;">
            <input class="input mono" type="text" readonly value="${escapeHtml(directUrl)}" style="background:var(--surface-canvas);" />
            <button type="button" class="btn btn-primary btn-sm" data-copy-text="${escapeHtml(directUrl)}">${icons.copy} Copy Link</button>
            ${openLinkHtml}
          </div>
          <form id="publish-slug-form" style="display:flex;gap:8px;align-items:center;padding-top:14px;border-top:1px solid var(--border-subtle);">
            <span style="font-size:13px;color:var(--ink-muted);white-space:nowrap;">${escapeHtml(baseUrl)}/f/</span>
            <input class="input mono" name="slug" value="${escapeHtml(slug)}" placeholder="my-form-slug" style="max-width:260px;" />
            <button type="submit" class="btn btn-secondary btn-sm">Update Slug</button>
          </form>
        </section>

        <section class="card card-padded">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <h3 class="section-title" style="margin:0 0 4px;">Form Access Protection</h3>
              <p style="margin:0;font-size:13px;color:var(--ink-secondary);">
                ${pwEnabled ? 'Visitors must enter the access password before viewing this form.' : 'Currently public. Add an optional password to restrict who can open this link.'}
              </p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-open-password-drawer="1">${icons.lock} ${pwEnabled ? 'Manage Password' : 'Add Password'}</button>
          </div>
        </section>
      </div>
    `;
  } else if (subTab === 'embed') {
    mainPanelHtml = `
      <div style="display:flex;flex-direction:column;gap:18px;">
        <section class="card card-padded">
          <div style="margin-bottom:14px;">
            <h3 class="section-title" style="margin:0 0 4px;">Choose Embed Style</h3>
            <p style="margin:0;font-size:13px;color:var(--ink-muted);">Select how this form should appear on your website, then copy the code snippet below.</p>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:18px;">
            ${EMBED_MODES.map((m) => {
              const active = m.id === embedMode;
              return `
                <button
                  type="button"
                  data-publish-mode="${m.id}"
                  style="text-align:left;padding:10px;border-radius:12px;border:2px solid ${active ? 'var(--brand-petrol)' : 'var(--border)'};background:${active ? '#f1faf9' : '#ffffff'};cursor:pointer;display:flex;flex-direction:column;gap:8px;transition:border-color 0.14s ease,transform 0.12s ease;"
                >
                  <div style="width:100%;border-radius:7px;overflow:hidden;">${renderEmbedArtSvg(m.id, accent)}</div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <span style="font-size:13px;font-weight:700;color:var(--ink-primary);">${escapeHtml(m.label)}</span>
                    ${m.starterPlus && isFreeHosted ? `<span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:6px;background:#fef3c7;color:#92400e;">Starter+</span>` : ''}
                  </div>
                  <div style="font-size:11.5px;color:var(--ink-muted);line-height:1.35;margin-top:-4px;">${escapeHtml(m.desc)}</div>
                </button>
              `;
            }).join('')}
          </div>

          ${
            hubLocked
              ? `<div style="padding:18px;border-radius:12px;background:var(--bg-canvas);border:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
                  <div>
                    <div style="font-size:14px;font-weight:700;color:var(--ink-primary);margin-bottom:4px;">Website Contact Hub requires Starter or Unlimited</div>
                    <div style="font-size:13px;color:var(--ink-muted);">Embed a floating Contact Hub once and every new form you create appears on your website automatically.</div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter">Upgrade to Starter ($19/mo)</button>
                </div>`
              : `
                ${
                  embedMode === 'hub'
                    ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;padding:12px 14px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;">
                        <span style="font-size:12.5px;color:var(--ink-secondary);"><strong>Auto-updating Hub:</strong> Paste once and any new or edited form appears automatically.</span>
                        <select class="select" data-publish-hub-select="1" style="width:auto;min-width:250px;height:34px;font-size:12.5px;">
                          <option value="popover" ${hubDisplay === 'popover' ? 'selected' : ''}>Floating Contact Button (Always visible)</option>
                          <option value="drawer" ${hubDisplay === 'drawer' ? 'selected' : ''}>Floating Button + Slide-Over Drawer</option>
                          <option value="button" ${hubDisplay === 'button' ? 'selected' : ''}>Attach to Existing Button (Slide-Over Drawer)</option>
                          <option value="button-modal" ${hubDisplay === 'button-modal' ? 'selected' : ''}>Attach to Existing Button (Centered Modal)</option>
                          <option value="inline" ${hubDisplay === 'inline' ? 'selected' : ''}>Inline Form Directory (Inside a page)</option>
                        </select>
                      </div>`
                    : ''
                }
                <div class="code-box" style="margin:0;">
                  <div class="code-box-head">
                    <span>${escapeHtml(snippetTitle)}</span>
                    <button type="button" class="btn btn-primary btn-sm" data-copy-text="${escapeHtml(snippet)}">${icons.copy} Copy Code</button>
                  </div>
                  <pre class="code-block" style="white-space:pre-wrap;word-break:break-all;">${escapeHtml(snippet)}</pre>
                </div>
              `
          }
        </section>

        <section class="card card-padded" style="padding:16px 20px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
            <span style="font-size:13px;font-weight:700;color:var(--ink-primary);">Website Platform Guides</span>
            <span style="font-size:12px;color:var(--ink-muted);">Official instructions for pasting custom HTML snippets</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${PLATFORM_EMBED_GUIDES.map(
              (g) => `
              <a href="${escapeHtml(g.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(g.hint)}" class="btn btn-secondary btn-sm" style="text-decoration:none;">
                ${escapeHtml(g.name)} &nearr;
              </a>`
            ).join('')}
          </div>
        </section>
      </div>
    `;
  } else if (subTab === 'prefill') {
    mainPanelHtml = `
      <section class="card card-padded">
        <div class="toggle-row" style="padding-top:0;">
          <div>
            <div class="cell-primary">Enable URL Parameter Prefill</div>
            <div class="cell-secondary">Select fields and enter values to generate a custom prefilled share link for clients.</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" data-toggle-publish-prefill="1" ${prefillOn ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>

        <div style="margin-top:16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <span style="font-size:13px;font-weight:600;color:var(--ink-primary);">Generated Prefilled Link</span>
            <button type="button" class="btn btn-primary btn-sm" id="publish-prefill-copy-btn" data-copy-text="${escapeHtml(shareUrlWithPrefill)}">${icons.copy} Copy Prefilled URL</button>
          </div>
          <input class="input mono" id="publish-prefill-url" type="text" readonly value="${escapeHtml(shareUrlWithPrefill)}" style="background:var(--surface-canvas);margin-bottom:16px;" />
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          ${prefillCandidates.slice(0, 10).map((fld) => {
            const isChecked = Object.prototype.hasOwnProperty.call(state.publishPrefillValues || {}, fld.name);
            const currentVal = isChecked ? state.publishPrefillValues[fld.name] : defaultSampleValueForField(fld);
            return `
              <div style="display:grid;grid-template-columns:180px minmax(0,1fr);gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:10px;background:${isChecked ? '#f4fbfa' : '#ffffff'};">
                <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer;">
                  <input type="checkbox" data-toggle-prefill-key="${escapeHtml(fld.name)}" ${isChecked ? 'checked' : ''} />
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(fld.label || fld.name)}</span>
                </label>
                <input class="input" type="text" data-prefill-val="${escapeHtml(fld.name)}" value="${escapeHtml(currentVal)}" placeholder="Value for ?${escapeHtml(fld.name)}=..." ${isChecked ? '' : 'disabled'} style="height:34px;font-size:13px;" />
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  } else {
    mainPanelHtml = `
      <section class="card card-padded">
        <h3 class="section-title">Printable QR Code</h3>
        <p style="margin:0 0 18px;font-size:13.5px;color:var(--ink-secondary);">Scan this code with any mobile camera to open your form${prefillOn && prefillQs ? ' (with your URL prefill values applied)' : ''}.</p>
        <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;">
          <div style="padding:14px;border:1px solid var(--border);border-radius:14px;background:#ffffff;">
            <img id="publish-qr-img" src="${escapeHtml(qrSvgUrl)}" alt="QR Code for ${escapeHtml(form.name)}" width="160" height="160" style="display:block;" />
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;align-items:flex-start;">
            <button type="button" class="btn btn-primary btn-sm" data-download-qr-png="${escapeHtml(slug)}">${icons.download} Download PNG</button>
            <a class="btn btn-secondary btn-sm" href="${escapeHtml(qrDownloadHref)}" download="${escapeHtml(slug)}-qr.svg">${icons.download} Download Vector SVG</a>
            <span class="mono" style="font-size:12px;color:var(--ink-muted);max-width:340px;word-break:break-all;">${escapeHtml(shareUrlWithPrefill)}</span>
          </div>
        </div>
      </section>
    `;
  }

  return `
    <div class="studio-panel-container">
      <div class="studio-collapsed-nav" role="tablist" aria-label="Publish Sections">
        ${PUBLISH_NAV_ITEMS.map(
          (item) => `<button type="button" class="filter-pill ${subTab === item.id ? 'active' : ''}" data-publish-subtab="${item.id}">${escapeHtml(item.label)}</button>`
        ).join('')}
      </div>
      ${mainPanelHtml}
    </div>
  `;
}

export function renderPasswordDrawer(cfg) {
  const sec = cfg.security || {};
  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Form Password Gate</h2>
        <p class="drawer-subtitle">Visitors must unlock the form with this password before viewing or submitting.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-password-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">
        <div class="field-group">
          <label class="field-label" for="pw-new">${sec.passwordEnabled ? 'Replace Access Password' : 'Access Password'}</label>
          <input class="input" id="pw-new" name="new_form_password" type="password" autocomplete="new-password" placeholder="Minimum 4 characters" required />
        </div>
      </div>
      <div class="drawer-footer">
        ${sec.passwordEnabled ? `<button type="button" class="btn btn-danger btn-sm" style="margin-right:auto;" data-clear-form-password="1">Remove Password</button>` : ''}
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Save Password</button>
      </div>
    </form>
  `;
}
