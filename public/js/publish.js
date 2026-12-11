import { escapeHtml, isDemoMode } from '../api.js?v=10';
import { icons } from '../icons.js?v=7';
import { generateQrSvg } from './qr.js?v=1';

export const PUBLISH_NAV_ITEMS = [
  { id: 'share', label: 'Quick Share', icon: 'link' },
  { id: 'embed', label: 'Embed on Website', icon: 'code' },
  { id: 'prefill', label: 'URL Prefill', icon: 'sliders' },
  { id: 'qr', label: 'QR Code', icon: 'qr' },
];

export const EMBED_MODES = [
  { id: 'inline', label: 'Inline Embed', desc: 'Responsive iframe inside any webpage container' },
  { id: 'drawer', label: 'Slide-Over Drawer', desc: 'Side drawer opened from your page buttons' },
  { id: 'popover', label: 'Floating Launcher', desc: 'Corner button opening the form above page content' },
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

export function renderPublishTab(form, state) {
  const cfg = state.builderConfig || form.config || {};
  const slug = cfg.slug || form.slug || form.id;
  const baseUrl = state.baseUrl || window.location.origin;
  const directUrl = `${baseUrl}/f/${encodeURIComponent(slug)}`;
  const embedMode = state.publishEmbedMode || 'inline';
  const prefillOn = Boolean(state.publishPrefill);
  const subTab = state.publishSubTab || 'share';

  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
  const prefillCandidates = fields.filter((fld) =>
    ['fullname', 'text', 'email', 'phone', 'dropdown', 'radio', 'number', 'rating', 'scale'].includes(fld.type)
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
  if (embedMode === 'inline') {
    snippet = `<div id="askforms-${escapeHtml(slug)}"></div>\n<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="inline" data-target="#askforms-${escapeHtml(slug)}" async></script>`;
  } else if (embedMode === 'drawer') {
    snippet = `<button data-askforms-open="${escapeHtml(slug)}">Open ${escapeHtml(form.name)}</button>\n<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="drawer" data-launcher="false" async></script>`;
  } else {
    snippet = `<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="popover" async></script>`;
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
      : `<a class="btn btn-secondary btn-sm" href="/f/${escapeHtml(slug)}" target="_blank" rel="noopener noreferrer">${icons.external} Open</a>`;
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
      <section class="card card-padded">
        <h3 class="section-title">Website Embed Options</h3>
        <div class="embed-mode-grid">
          ${EMBED_MODES.map(
            (m) => `
            <button type="button" class="embed-mode-btn ${m.id === embedMode ? 'active' : ''}" data-publish-mode="${m.id}">
              <div style="font-size:13.5px;font-weight:700;color:var(--ink-primary);margin-bottom:3px;">${escapeHtml(m.label)}</div>
              <div style="font-size:12px;color:var(--ink-muted);line-height:1.4;">${escapeHtml(m.desc)}</div>
            </button>`
          ).join('')}
        </div>
        <div class="code-box">
          <div class="code-box-head">
            <span>HTML Embed Snippet (${escapeHtml(embedMode)})</span>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-text="${escapeHtml(snippet)}">${icons.copy} Copy Code</button>
          </div>
          <pre class="code-block">${escapeHtml(snippet)}</pre>
        </div>
      </section>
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
