import { escapeHtml, isDemoMode } from '../api.js?v=15';
import { icons } from '../icons.js?v=7';
import { generateQrSvg } from './qr.js?v=1';

export const PUBLISH_NAV_ITEMS = [
  { id: 'share', label: 'Quick Share', icon: 'link' },
  { id: 'embed', label: 'Embed on Website', icon: 'code' },
  { id: 'prefill', label: 'URL Prefill', icon: 'sliders' },
  { id: 'qr', label: 'QR Code', icon: 'qr' },
];

export const EMBED_MODES = [
  { id: 'inline', label: 'Inline Embed', desc: 'Sits directly inside a page section' },
  { id: 'drawer', label: 'Slide-Over Drawer', desc: 'Slides in from the side on click' },
  { id: 'popover', label: 'Floating Launcher', desc: 'Corner button opens a compact popup' },
  { id: 'lightbox', label: 'Centered Modal', desc: 'Focused overlay above page content' },
  { id: 'hub', label: 'Live Form Hub', desc: 'Embed once; new forms appear automatically' },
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

function renderEmbedVisualPreview({ mode, hubDisplay, form, workspace, forms, accent }) {
  const brandName = workspace?.brand_name || 'Your Website';
  const formName = form?.name || 'Contact Form';
  const activeForms = (Array.isArray(forms) ? forms : []).filter((f) => !f.is_archived && f.is_active !== 0).slice(0, 4);

  const mockSiteChrome = `
    <div style="display:flex;align-items:center;gap:6px;padding:8px 12px;background:#f1f5f6;border-bottom:1px solid var(--border-subtle);">
      <span style="width:8px;height:8px;border-radius:999px;background:#cbd5d8;"></span>
      <span style="width:8px;height:8px;border-radius:999px;background:#cbd5d8;"></span>
      <span style="width:8px;height:8px;border-radius:999px;background:#cbd5d8;"></span>
      <div style="margin-left:8px;flex:1;max-width:240px;height:18px;border-radius:6px;background:#ffffff;border:1px solid var(--border-subtle);padding:0 8px;font-size:10.5px;color:var(--ink-muted);display:flex;align-items:center;overflow:hidden;white-space:nowrap;">
        yourwebsite.com/contact
      </div>
    </div>
  `;

  const miniFormCard = `
    <div style="background:#ffffff;border:1px solid rgba(20,56,62,0.14);border-radius:10px;overflow:hidden;box-shadow:0 8px 20px -10px rgba(14,42,47,0.22);">
      <div style="padding:10px 12px;background:${escapeHtml(accent)};color:#ffffff;font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:space-between;">
        <span>${escapeHtml(formName)}</span>
        <span style="opacity:0.75;font-size:10px;">Live Form</span>
      </div>
      <div style="padding:10px 12px;display:flex;flex-direction:column;gap:7px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <div style="height:22px;border-radius:5px;border:1px solid #d7e2e4;background:#fbfcfd;"></div>
          <div style="height:22px;border-radius:5px;border:1px solid #d7e2e4;background:#fbfcfd;"></div>
        </div>
        <div style="height:32px;border-radius:5px;border:1px solid #d7e2e4;background:#fbfcfd;"></div>
        <div style="height:24px;width:92px;border-radius:6px;background:${escapeHtml(accent)};color:#ffffff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;">Send</div>
      </div>
    </div>
  `;

  const miniHubList = `
    <div style="background:#ffffff;border:1px solid rgba(20,56,62,0.14);border-radius:10px;overflow:hidden;box-shadow:0 8px 20px -10px rgba(14,42,47,0.22);">
      <div style="padding:10px 12px;background:${escapeHtml(accent)};color:#ffffff;font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:space-between;">
        <span>${escapeHtml(brandName)} Forms</span>
        <span style="opacity:0.8;font-size:10px;">${activeForms.length || 1} live</span>
      </div>
      <div style="padding:10px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;background:#f7f9fa;">
        ${(activeForms.length ? activeForms : [{ name: formName }])
          .map(
            (af) => `<div style="padding:8px 9px;background:#ffffff;border:1px solid #dbe5e7;border-radius:7px;">
              <div style="font-size:10.5px;font-weight:700;color:#14383e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(af.name)}</div>
              <div style="font-size:9.5px;font-weight:700;color:${escapeHtml(accent)};margin-top:3px;">Open &rarr;</div>
            </div>`
          )
          .join('')}
      </div>
    </div>
  `;

  let stageHtml = '';
  if (mode === 'inline') {
    stageHtml = `
      <div style="padding:16px 20px;display:flex;flex-direction:column;gap:10px;background:#ffffff;min-height:210px;">
        <div style="height:10px;width:38%;border-radius:4px;background:#dce6e8;"></div>
        <div style="height:7px;width:62%;border-radius:4px;background:#ebf1f2;"></div>
        <div style="max-width:340px;width:100%;margin-top:4px;">${miniFormCard}</div>
      </div>
    `;
  } else if (mode === 'drawer') {
    stageHtml = `
      <div style="position:relative;padding:16px 20px;background:#f4f7f8;min-height:210px;overflow:hidden;">
        <div style="display:flex;flex-direction:column;gap:8px;max-width:48%;">
          <div style="height:10px;width:85%;border-radius:4px;background:#d6e1e3;"></div>
          <div style="height:7px;width:100%;border-radius:4px;background:#e5edee;"></div>
          <div style="height:7px;width:72%;border-radius:4px;background:#e5edee;"></div>
          <div style="margin-top:6px;display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:6px;background:${escapeHtml(accent)};color:#ffffff;font-size:10px;font-weight:700;width:fit-content;">Open Form</div>
        </div>
        <div style="position:absolute;inset:0;background:rgba(14,42,47,0.18);"></div>
        <div style="position:absolute;top:10px;right:10px;bottom:10px;width:min(240px,58%);">${miniFormCard}</div>
      </div>
    `;
  } else if (mode === 'popover') {
    stageHtml = `
      <div style="position:relative;padding:16px 20px;background:#f8fafb;min-height:224px;overflow:hidden;">
        <div style="display:flex;flex-direction:column;gap:8px;max-width:46%;">
          <div style="height:10px;width:80%;border-radius:4px;background:#dce6e8;"></div>
          <div style="height:7px;width:95%;border-radius:4px;background:#ebf1f2;"></div>
          <div style="height:7px;width:70%;border-radius:4px;background:#ebf1f2;"></div>
        </div>
        <div style="position:absolute;right:14px;bottom:44px;width:min(230px,58%);">${miniFormCard}</div>
        <div style="position:absolute;right:14px;bottom:10px;height:28px;padding:0 12px;border-radius:999px;background:${escapeHtml(accent)};color:#ffffff;font-size:10.5px;font-weight:700;display:inline-flex;align-items:center;box-shadow:0 6px 16px -4px rgba(14,42,47,0.34);">Get a Quote</div>
      </div>
    `;
  } else if (mode === 'lightbox') {
    stageHtml = `
      <div style="position:relative;padding:16px 20px;background:#eef3f4;min-height:216px;display:flex;align-items:center;justify-content:center;overflow:hidden;">
        <div style="position:absolute;inset:0;background:rgba(14,42,47,0.32);"></div>
        <div style="position:relative;z-index:1;width:min(280px,78%);">${miniFormCard}</div>
      </div>
    `;
  } else {
    // hub mode
    if (hubDisplay === 'drawer') {
      stageHtml = `
        <div style="position:relative;padding:16px 20px;background:#f4f7f8;min-height:224px;overflow:hidden;">
          <div style="display:flex;flex-direction:column;gap:8px;max-width:42%;">
            <div style="height:10px;width:85%;border-radius:4px;background:#d6e1e3;"></div>
            <div style="height:7px;width:100%;border-radius:4px;background:#e5edee;"></div>
            <div style="height:7px;width:72%;border-radius:4px;background:#e5edee;"></div>
          </div>
          <div style="position:absolute;inset:0;background:rgba(14,42,47,0.16);"></div>
          <div style="position:absolute;top:10px;right:10px;bottom:42px;width:min(270px,62%);">${miniHubList}</div>
          <div style="position:absolute;right:12px;bottom:8px;height:26px;padding:0 12px;border-radius:999px;background:${escapeHtml(accent)};color:#ffffff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;">Forms &amp; Enquiries</div>
        </div>
      `;
    } else {
      stageHtml = `
        <div style="padding:16px 20px;display:flex;flex-direction:column;gap:10px;background:#ffffff;min-height:216px;">
          <div style="height:10px;width:40%;border-radius:4px;background:#dce6e8;"></div>
          <div style="max-width:420px;width:100%;">${miniHubList}</div>
        </div>
      `;
    }
  }

  return `
    <div style="border:1px solid var(--border);border-radius:12px;overflow:hidden;margin:14px 0 16px;background:#ffffff;">
      ${mockSiteChrome}
      ${stageHtml}
    </div>
  `;
}

export function renderPublishTab(form, state) {
  const cfg = state.builderConfig || form.config || {};
  const slug = cfg.slug || form.slug || form.id;
  const rawBase = state.baseUrl || window.location.origin;
  const baseUrl = rawBase.replace(/^https:\/\/(workspace|demo)\.askforms\.app$/i, 'https://askforms.app');
  const directUrl = `${baseUrl}/f/${encodeURIComponent(slug)}`;
  const embedMode = state.publishEmbedMode || 'inline';
  const hubDisplay = state.publishHubDisplay || 'inline';
  const prefillOn = Boolean(state.publishPrefill);
  const subTab = state.publishSubTab || 'share';
  const accent = state.workspace?.accent_color || '#14383e';
  const workspaceId = state.workspace?.account_id || state.hostedAccount?.account?.id || 'default';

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
    if (hubDisplay === 'drawer') {
      snippetTitle = 'Auto-Updating Site-Wide Hub (Floating Drawer)';
      snippet = `<script src="${baseUrl}/hub.js" data-workspace="${escapeHtml(workspaceId)}" data-mode="drawer" data-label="Forms & Enquiries" async></script>`;
    } else {
      snippetTitle = 'Auto-Updating Inline Form Hub';
      snippet = `<div id="askforms-hub"></div>\n<script src="${baseUrl}/hub.js" data-workspace="${escapeHtml(workspaceId)}" data-mode="inline" data-target="#askforms-hub" async></script>`;
    }
  } else {
    snippetTitle = 'Floating Launcher Code';
    snippet = `<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="popover" data-accent="${escapeHtml(accent)}" data-label="Get a Quote" async></script>`;
  }

  const demo = isDemoMode();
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
    const previewHtml = renderEmbedVisualPreview({
      mode: embedMode,
      hubDisplay,
      form,
      workspace: state.workspace,
      forms: state.forms,
      accent,
    });

    mainPanelHtml = `
      <div style="display:flex;flex-direction:column;gap:20px;">
        <section class="card card-padded">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <h3 class="section-title" style="margin:0 0 2px;">Choose Your Website Embed Style</h3>
              <p style="margin:0;font-size:13px;color:var(--ink-muted);">Preview how each layout appears on your website, then copy the snippet below.</p>
            </div>
            ${
              embedMode === 'hub'
                ? `<div style="display:inline-flex;gap:6px;background:var(--surface-canvas);padding:3px;border-radius:9px;border:1px solid var(--border-subtle);">
                    <button type="button" class="filter-pill ${hubDisplay === 'inline' ? 'active' : ''}" data-publish-hub-display="inline" style="margin:0;">Inline Directory</button>
                    <button type="button" class="filter-pill ${hubDisplay === 'drawer' ? 'active' : ''}" data-publish-hub-display="drawer" style="margin:0;">Floating Site-Wide</button>
                  </div>`
                : ''
            }
          </div>

          <div class="embed-mode-grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">
            ${EMBED_MODES.map(
              (m) => `
              <button type="button" class="embed-mode-btn ${m.id === embedMode ? 'active' : ''}" data-publish-mode="${m.id}">
                <div style="font-size:13px;font-weight:700;color:var(--ink-primary);margin-bottom:3px;">${escapeHtml(m.label)}</div>
                <div style="font-size:11.5px;color:var(--ink-muted);line-height:1.4;">${escapeHtml(m.desc)}</div>
              </button>`
            ).join('')}
          </div>

          ${
            embedMode === 'hub'
              ? `<div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:#eef8f7;border:1px solid rgba(20,56,62,0.14);font-size:12.5px;color:var(--ink-primary);line-height:1.45;">
                  <strong>Zero-maintenance website embed:</strong> Paste this snippet once. Any time you create, edit, or archive a form in AskForms, your website updates automatically with your Brand Kit applied.
                </div>`
              : ''
          }

          ${previewHtml}

          <div class="code-box">
            <div class="code-box-head">
              <span>${escapeHtml(snippetTitle)}</span>
              <button type="button" class="btn btn-primary btn-sm" data-copy-text="${escapeHtml(snippet)}">${icons.copy} Copy Code</button>
            </div>
            <pre class="code-block">${escapeHtml(snippet)}</pre>
          </div>
        </section>

        <section class="card card-padded">
          <div style="margin-bottom:12px;">
            <h3 class="section-title" style="margin:0 0 3px;">How to Add This to Your Website</h3>
            <p style="margin:0;font-size:13px;color:var(--ink-muted);">Follow your website builder's official guide to paste the HTML snippet above.</p>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;">
            ${PLATFORM_EMBED_GUIDES.map(
              (g) => `
              <a href="${escapeHtml(g.url)}" target="_blank" rel="noopener noreferrer" style="display:flex;flex-direction:column;gap:4px;padding:12px 14px;border:1px solid var(--border-subtle);border-radius:10px;background:var(--surface-canvas);text-decoration:none;transition:border-color 0.14s ease;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;color:var(--ink-primary);">
                  <span>${escapeHtml(g.name)}</span>
                  <span style="color:var(--brand-petrol);font-size:12px;">Guide &nearr;</span>
                </div>
                <div style="font-size:12px;color:var(--ink-muted);line-height:1.4;">${escapeHtml(g.hint)}</div>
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
