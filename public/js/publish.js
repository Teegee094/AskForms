import { escapeHtml, isDemoMode } from '../api.js?v=8';
import { icons } from '../icons.js?v=5';

const EMBED_MODES = [
  { id: 'inline', label: 'Inline JS', hint: 'Auto-resizing form injected cleanly where the script tag sits.' },
  { id: 'iframe', label: 'iFrame', hint: 'Direct sandboxed iframe for CMS builders and static sites.' },
  { id: 'drawer', label: 'Drawer', hint: 'Floating button that opens a slide-over drawer from the right edge.' },
  { id: 'lightbox', label: 'Lightbox', hint: 'Floating button opening a centered modal dialog.' },
  { id: 'popover', label: 'Popover', hint: 'Compact floating launcher widget anchored at the bottom corner.' },
];

export function defaultSampleValueForField(fld) {
  if (!fld) return 'Sample';
  if (fld.type === 'fullname' || fld.name === 'name') return 'Alex Taylor';
  if (fld.type === 'email' || fld.name.includes('email')) return 'alex@company.com.au';
  if (fld.type === 'phone' || fld.name.includes('phone')) return '0412 345 678';
  if (fld.type === 'number') return '42';
  if (fld.type === 'date') return '2026-12-15';
  if (fld.type === 'time') return '09:30';
  if (Array.isArray(fld.options) && fld.options.length > 0) return fld.options[0];
  return 'Priority';
}

export function renderPublishTab(f, state) {
  const cfg = state.builderConfig || f.config || {};
  const slug = cfg.slug || f.slug || f.id;
  const baseUrl = state.baseUrl || window.location.origin;
  const hostedUrl = `${baseUrl}/f/${encodeURIComponent(slug)}`;
  const embedUrl = `${baseUrl}/embed/${encodeURIComponent(slug)}`;
  const accent = state.workspace?.accent_color || '#14383e';
  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
  const inputFields = fields.filter((fld) => !['heading', 'paragraph', 'divider', 'page_break'].includes(fld.type));

  const activeMode = EMBED_MODES.some((m) => m.id === state.publishEmbedMode) ? state.publishEmbedMode : 'inline';
  const prefillOn = state.publishPrefill !== false;
  const prefillAttr = prefillOn ? ' data-prefill="true"' : '';

  const snippets = {
    inline: `<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="inline"${prefillAttr} async></script>`,
    iframe: `<iframe src="${embedUrl}" style="width:100%;min-height:540px;border:0;border-radius:14px;" title="${escapeHtml(f.name)}" loading="lazy"></iframe>`,
    drawer: `<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="drawer" data-label="Open Form" data-accent="${escapeHtml(accent)}"${prefillAttr} async></script>`,
    lightbox: `<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="lightbox" data-label="Launch Form" data-accent="${escapeHtml(accent)}"${prefillAttr} async></script>`,
    popover: `<script src="${baseUrl}/widget.js" data-form="${escapeHtml(slug)}" data-mode="popover" data-label="Contact Us" data-accent="${escapeHtml(accent)}"${prefillAttr} async></script>`,
  };
  const snippetCode = snippets[activeMode];
  const activeModeMeta = EMBED_MODES.find((m) => m.id === activeMode);

  // URL Prefill state
  const prefillMap = state.publishPrefillValues || {};
  const prefillParams = new URLSearchParams();
  Object.entries(prefillMap).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      prefillParams.set(k, String(v));
    }
  });
  const prefillQs = prefillParams.toString();
  const prefillFullUrl = prefillQs ? `${hostedUrl}?${prefillQs}` : `${hostedUrl}?name=Alex+Taylor&email=alex%40company.com.au`;

  const qrUrl = isDemoMode()
    ? `/qr-preview.svg?slug=${encodeURIComponent(slug)}`
    : `/api/forms/${encodeURIComponent(f.id)}/qr.svg?v=${encodeURIComponent(slug)}`;

  const passwordLocked = Boolean(cfg.security?.passwordEnabled);

  return `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:20px;">
      <!-- Direct Hosted Link & Custom Slug -->
      <section class="card card-padded">
        <h3 class="section-title">Direct Hosted Form Link</h3>
        <form id="publish-slug-form" style="display:flex;gap:8px;align-items:center;margin-bottom:14px;">
          <span class="cell-mono" style="flex-shrink:0;">/f/</span>
          <input class="input mono" id="pub-slug-input" name="slug" value="${escapeHtml(slug)}" placeholder="client-intake" required />
          <button type="submit" class="btn btn-secondary btn-sm">Update Slug</button>
        </form>
        <div style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;font-family:var(--font-mono);font-size:12.5px;color:var(--ink-primary);word-break:break-all;margin-bottom:14px;">
          ${escapeHtml(hostedUrl)}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-copy="${escapeHtml(hostedUrl)}">${icons.copy} Copy Link</button>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(hostedUrl)}" target="_blank" rel="noopener">${icons.external} Open Form</a>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(embedUrl)}" target="_blank" rel="noopener">${icons.popout} Frameless View</a>
        </div>
      </section>

      <!-- QR Code & Print Export -->
      <section class="card card-padded">
        <h3 class="section-title">QR Code</h3>
        <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;">
          <div class="qr-preview-box">
            <img id="publish-qr-img" src="${escapeHtml(qrUrl)}" alt="QR code for ${escapeHtml(f.name)}" width="152" height="152" style="display:block;" />
          </div>
          <div style="flex:1;min-width:170px;">
            <p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);line-height:1.5;">
              Print on clinic counters, flyers, or signage to open <code style="font-size:12px;">/f/${escapeHtml(slug)}</code> directly on mobile.
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a class="btn btn-secondary btn-sm" href="${escapeHtml(qrUrl)}" download="${escapeHtml(slug)}-qr.svg">${icons.download} Download SVG</a>
              <button type="button" class="btn btn-secondary btn-sm" data-download-qr-png="${escapeHtml(slug)}">${icons.download} Download PNG</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 5-Mode Embed Snippet Generator -->
      <section class="card card-padded" style="grid-column:1 / -1;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
          <h3 class="section-title" style="margin:0;">Embed Modes</h3>
          <div class="filter-pills">
            ${EMBED_MODES.map(
              (m) =>
                `<button type="button" class="filter-pill ${m.id === activeMode ? 'active' : ''}" data-publish-mode="${m.id}">${escapeHtml(m.label)}</button>`
            ).join('')}
          </div>
        </div>
        <p style="margin:0 0 12px;font-size:13px;color:var(--ink-muted);">${escapeHtml(activeModeMeta?.hint || '')}</p>
        <pre class="code-block code-block-wrap" style="margin-bottom:14px;">${escapeHtml(snippetCode)}</pre>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--ink-secondary);cursor:pointer;">
            <input type="checkbox" data-toggle-publish-prefill="1" ${prefillOn ? 'checked' : ''} />
            Forward page URL query parameters into embedded form fields
          </label>
          <button type="button" class="btn btn-primary btn-sm" data-copy="${escapeHtml(snippetCode)}">${icons.copy} Copy Embed Code</button>
        </div>
      </section>

      <!-- URL Prefill Helper -->
      <section class="card card-padded">
        <h3 class="section-title">URL Prefill Helper</h3>
        <p style="margin:0 0 10px;font-size:13px;color:var(--ink-secondary);">
          Click field keys to append sample query parameters so CRM links arrive pre-filled.
        </p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          ${inputFields
            .slice(0, 12)
            .map((fld) => {
              const active = Object.prototype.hasOwnProperty.call(prefillMap, fld.name);
              return `<button type="button" class="dnd-pill-btn ${active ? 'active' : ''}" data-toggle-prefill-key="${escapeHtml(fld.name)}">{${escapeHtml(fld.name)}}</button>`;
            })
            .join('')}
        </div>
        <div id="pub-prefill-url" style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;font-family:var(--font-mono);font-size:12px;color:var(--ink-primary);word-break:break-all;margin-bottom:12px;">
          ${escapeHtml(prefillFullUrl)}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(prefillFullUrl)}">${icons.copy} Copy Prefill URL</button>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(prefillFullUrl)}" target="_blank" rel="noopener">${icons.external} Test Prefill Link</a>
        </div>
      </section>

      <!-- Per-Form Password Protection & Access Guard -->
      <section class="card card-padded">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
          <h3 class="section-title" style="margin:0;">Form Access &amp; Password Gate</h3>
          <span class="tag ${passwordLocked ? 'tag-warning' : 'tag-success'}">${passwordLocked ? 'Password Protected' : 'Public Link'}</span>
        </div>
        <p style="margin:0 0 14px;font-size:13px;color:var(--ink-secondary);line-height:1.5;">
          ${
            passwordLocked
              ? 'Visitors must verify the form password in an HTTP-only signed session cookie before viewing fields.'
              : 'Anyone with the direct link or allowed embed origin can open and submit this form.'
          }
        </p>
        <div style="display:flex;flex-direction:column;gap:6px;padding:12px;background:var(--bg-canvas);border-radius:10px;font-size:12.5px;color:var(--ink-secondary);margin-bottom:14px;">
          <div>Allowed Origins: <code style="color:var(--ink-primary);">${escapeHtml(cfg.security?.allowedOrigins || '*')}</code></div>
          <div>Honeypot Bot Trap: <strong>${cfg.security?.honeypot !== false ? 'Enabled' : 'Disabled'}</strong> | Rate Limit: <strong>${Number(cfg.security?.rateLimitPerHour || 120)}/hr</strong></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" data-open-password-drawer="1">${icons.lock} ${passwordLocked ? 'Manage Password' : 'Set Form Password'}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-form-tab="settings">Security Settings</button>
        </div>
      </section>
    </div>
  `;
}

export function renderPasswordDrawer(f, cfg = {}) {
  const locked = Boolean(cfg.security?.passwordEnabled);
  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Form Password Gate</h2>
        <p class="drawer-subtitle">${escapeHtml(f.name || 'Form')} access protection</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-password-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">
        <div class="field-group">
          <label class="field-label" for="pw-gate-input">${locked ? 'Replace Password' : 'Set Password'}</label>
          <input class="input" id="pw-gate-input" name="new_form_password" type="password" autocomplete="new-password" placeholder="${locked ? 'Enter a new password to replace existing...' : 'Minimum 4 characters'}" ${locked ? '' : 'required'} />
          <div class="field-hint">Stored as a PBKDF2-SHA256 salted hash inside your form config; visitors unlock via signed cookie at <code>/f/${escapeHtml(cfg.slug || f.slug)}/unlock</code>.</div>
        </div>
      </div>
      <div class="drawer-footer">
        ${locked ? `<button type="button" class="btn btn-danger btn-sm" style="margin-right:auto;" data-clear-form-password="1">Remove Password</button>` : ''}
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Save Password</button>
      </div>
    </form>
  `;
}
