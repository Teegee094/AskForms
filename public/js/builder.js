import { escapeHtml } from '../api.js?v=8';
import { icons } from '../icons.js?v=5';
import { FIELD_TYPE_LABELS, FORM_TEMPLATES, MASK_PRESETS, PALETTE_GROUPS, VALIDATION_PRESETS } from './catalog.js?v=1';

const GRIP_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3.5" r="1.2"/><circle cx="11" cy="3.5" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="12.5" r="1.2"/><circle cx="11" cy="12.5" r="1.2"/></svg>`;

export function buildClientPreviewDoc(form, config, workspace = {}) {
  const accent = workspace.accent_color || '#14383e';
  const accentText = workspace.accent_text_color || '#ffffff';
  const fields = Array.isArray(config?.fields) ? config.fields : [];
  const isCard = config?.layout === 'card';
  const submitLabel = config?.submitLabel || 'Send enquiry';

  const renderField = (fld) => {
    const label = escapeHtml(fld.label || fld.name);
    const req = fld.required ? '<span style="color:#c53030;"> *</span>' : '';
    const span = fld.shrink === 'half' ? 'grid-column:span 6;' : fld.shrink === 'third' ? 'grid-column:span 4;' : 'grid-column:span 12;';
    const hiddenNote = fld.hidden ? 'opacity:0.55;border:1px dashed #94a3b0;padding:8px;border-radius:8px;' : '';
    if (fld.type === 'heading') return `<div style="grid-column:span 12;"><h3 style="margin:6px 0 0;font-size:16px;color:#14383e;">${label}</h3></div>`;
    if (fld.type === 'paragraph') return `<div style="grid-column:span 12;"><p style="margin:0;font-size:13px;color:#5f737d;">${escapeHtml(fld.content || fld.label)}</p></div>`;
    if (fld.type === 'divider') return `<div style="grid-column:span 12;"><hr style="border:0;border-top:1px solid #d8e3e8;margin:4px 0;"/></div>`;
    if (fld.type === 'page_break') return `<div style="grid-column:span 12;text-align:center;font-size:11.5px;font-weight:600;color:#0f766e;background:#e6fffa;padding:5px;border-radius:8px;">Page Break</div>`;

    let control = `<input type="${fld.type === 'email' ? 'email' : fld.type === 'number' ? 'number' : fld.type === 'date' ? 'date' : fld.type === 'time' ? 'time' : 'text'}" placeholder="${escapeHtml(fld.placeholder || fld.mask || '')}" />`;
    if (fld.type === 'fullname') {
      control = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input type="text" placeholder="First name" /><input type="text" placeholder="Last name" /></div>`;
    } else if (fld.type === 'address') {
      control = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input style="grid-column:span 2;" type="text" placeholder="Street address" /><input type="text" placeholder="Suburb / City" /><input type="text" placeholder="Postcode" /></div>`;
    } else if (fld.type === 'textarea') {
      control = `<textarea placeholder="${escapeHtml(fld.placeholder || '')}"></textarea>`;
    } else if (fld.type === 'dropdown') {
      const opts = (fld.options || []).map((o) => `<option>${escapeHtml(o)}</option>`).join('');
      control = `<select><option value="">Select an option...</option>${opts}</select>`;
    } else if (fld.type === 'radio' || fld.type === 'checkbox_group') {
      const itype = fld.type === 'radio' ? 'radio' : 'checkbox';
      const opts = (fld.options || []).map((o) => `<label class="chk"><input type="${itype}" name="pv_${escapeHtml(fld.name)}" /> <span>${escapeHtml(o)}</span></label>`).join('');
      control = `<div class="chk-list">${opts}</div>`;
    } else if (fld.type === 'checkbox') {
      return `<div style="${span}${hiddenNote}"><label class="chk"><input type="checkbox" /> <span>${label}${req}</span></label></div>`;
    } else if (fld.type === 'file') {
      control = `<input type="file" />`;
    } else if (fld.type === 'signature') {
      control = `<div style="height:82px;border:1px solid #d8e3e8;border-radius:8px;background:#fbfdfe;display:grid;place-items:center;font-size:12px;color:#8798a3;">Signature pad</div>`;
    }

    return `<div style="${span}${hiddenNote}">
      <label class="lbl">${label}${req}</label>
      ${fld.sublabel ? `<div class="sub">${escapeHtml(fld.sublabel)}</div>` : ''}
      ${control}
    </div>`;
  };

  let bodyHtml = '';
  if (isCard) {
    const cards = fields.filter((f) => !['page_break', 'divider'].includes(f.type));
    const first = cards[0];
    bodyHtml = first
      ? `<div style="font-size:12px;font-weight:600;color:#5f737d;margin-bottom:8px;">Question 1 of ${cards.length}</div>
         <div class="grid">${renderField(first)}</div>
         <div style="margin-top:16px;"><button type="submit">${cards.length > 1 ? 'OK' : escapeHtml(submitLabel)}</button></div>`
      : '<p style="color:#5f737d;">Add fields on the left to preview your form.</p>';
  } else {
    bodyHtml = `<div class="grid">${fields.map(renderField).join('')}</div>
      <div style="margin-top:16px;"><button type="submit">${escapeHtml(submitLabel)}</button></div>`;
  }

  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><style>
    *{box-sizing:border-box}
    body{margin:0;padding:16px;font-family:Inter,-apple-system,sans-serif;color:#14383e;background:#fff}
    .grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px}
    .lbl{display:block;font-size:12.5px;font-weight:600;margin-bottom:5px;color:#14383e}
    .sub{font-size:11.5px;color:#5f737d;margin-bottom:4px}
    .chk-list{display:flex;flex-direction:column;gap:5px}
    .chk{display:flex;align-items:center;gap:7px;font-size:13px;cursor:pointer}
    input[type=text],input[type=email],input[type=number],input[type=date],input[type=time],input[type=file],select,textarea{
      width:100%;padding:8px 11px;border-radius:8px;border:1px solid #d8e3e8;background:#fff;color:#14383e;font:inherit;font-size:13px;outline:none
    }
    textarea{min-height:76px;resize:vertical}
    button{width:100%;padding:10px 18px;border:0;border-radius:999px;background:${escapeHtml(accent)};color:${escapeHtml(accentText)};font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
  </style></head><body>
    <form onsubmit="event.preventDefault();this.innerHTML='<div style=\\'padding:28px;text-align:center\\'><h3 style=\\'margin:0 0 6px\\'>Preview Submitted</h3><p style=\\'margin:0;color:#5f737d;font-size:13px\\'>Live mode dispatches to configured destinations without storing payloads.</p></div>'">
      ${bodyHtml}
    </form>
  </body></html>`;
}

export function renderBuilderTab(f, state) {
  const cfg = state.builderConfig || f.config || {};
  const fields = cfg.fields || [];
  const layout = cfg.layout === 'card' ? 'card' : 'classic';

  const paletteHtml = PALETTE_GROUPS.map(
    (grp) => `
      <div class="palette-group">
        <div class="palette-group-title">${escapeHtml(grp.label)}</div>
        <div class="dnd-chips">
          ${grp.items.map((item) => `<button type="button" class="dnd-chip" draggable="true" data-dnd-add="${escapeHtml(item.type)}">+ ${escapeHtml(item.label)}</button>`).join('')}
        </div>
      </div>
    `
  ).join('');

  const cardsHtml =
    fields.length === 0
      ? `<div style="grid-column:span 6;padding:34px 20px;text-align:center;border:1.5px dashed var(--border);border-radius:12px;color:var(--ink-muted);font-size:13px;">
           Click or drag any field chip above to build your form.
         </div>`
      : fields
          .map((fld, idx) => {
            const shrinkClass = fld.shrink === 'half' ? 'shrink-half' : fld.shrink === 'third' ? 'shrink-third' : '';
            const isSelected = state.drawer?.kind === 'field' && state.drawer?.fieldIdx === idx;
            const shrinkLabel = fld.shrink === 'half' ? '1/2' : fld.shrink === 'third' ? '1/3' : 'Full';
            const typeLabel = FIELD_TYPE_LABELS[fld.type] || fld.type;
            return `
              <div class="dnd-field-card ${shrinkClass} ${isSelected ? 'is-selected' : ''}" draggable="true" data-dnd-idx="${idx}" data-edit-field="${idx}">
                <div class="dnd-card-head">
                  <div class="dnd-card-left">
                    <span class="dnd-handle" title="Drag to reorder">${GRIP_SVG}</span>
                    <span class="dnd-card-label">${escapeHtml(fld.label || 'Untitled')}${fld.required ? ' <span style="color:var(--danger);">*</span>' : ''}</span>
                  </div>
                  <div class="dnd-card-actions" data-stop-prop="1">
                    ${
                      fld.type !== 'page_break'
                        ? `<button type="button" class="dnd-pill-btn ${fld.shrink !== 'full' ? 'active' : ''}" data-cycle-shrink="${idx}" title="Cycle column width">${shrinkLabel}</button>
                           <button type="button" class="dnd-pill-btn ${fld.required ? 'active' : ''}" data-bf-toggle-req="${idx}" title="Toggle required">Req</button>`
                        : ''
                    }
                    <button type="button" class="btn btn-ghost btn-sm" style="height:24px;padding:0 5px;" data-bf-dup="${idx}" title="Duplicate field">${icons.duplicate}</button>
                    <button type="button" class="btn btn-ghost btn-sm" style="height:24px;padding:0 5px;color:var(--danger);" data-bf-remove="${idx}" title="Delete field">${icons.trash}</button>
                  </div>
                </div>
                <div class="dnd-card-meta">
                  <span class="tag">${escapeHtml(typeLabel)}</span>
                  <span class="mono" style="font-size:11.5px;">{${escapeHtml(fld.name)}}</span>
                  ${fld.mask ? `<span class="tag tag-accent">Mask: ${escapeHtml(fld.mask)}</span>` : ''}
                  ${fld.validation?.preset && fld.validation.preset !== 'none' ? `<span class="tag">${escapeHtml(fld.validation.preset)}</span>` : ''}
                  ${fld.hidden ? `<span class="tag tag-warning">Hidden</span>` : ''}
                </div>
              </div>
            `;
          })
          .join('');

  const previewHtml = state.builderPreviewHtml || buildClientPreviewDoc(f, cfg, state.workspace);

  return `
    <div class="toolbar-row" style="margin-bottom:4px;">
      <div class="toolbar-group">
        <div class="filter-pills" role="group" aria-label="Form layout mode">
          <button type="button" class="filter-pill ${layout === 'classic' ? 'active' : ''}" data-set-layout="classic">Classic Layout</button>
          <button type="button" class="filter-pill ${layout === 'card' ? 'active' : ''}" data-set-layout="card">Card Layout</button>
        </div>
        <select class="select" id="builder-template-select" style="width:auto;min-height:36px;padding:4px 12px;font-size:13px;" aria-label="Load starter template">
          <option value="">Load starter template...</option>
          ${Object.entries(FORM_TEMPLATES).map(([k, t]) => `<option value="${k}">${escapeHtml(t.label)}</option>`).join('')}
        </select>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn-secondary btn-sm" data-action="refresh-preview">${icons.external} Refresh Preview</button>
        <button type="button" class="btn btn-primary btn-sm" data-bf-save="1">${icons.check} Save Form</button>
      </div>
    </div>

    <div class="split-grid">
      <div class="card card-padded">
        <div class="dnd-palette-wrap">${paletteHtml}</div>
        <div id="dnd-canvas-grid" class="dnd-canvas-grid">${cardsHtml}</div>
        <div class="form-grid-2" style="padding-top:14px;border-top:1px solid var(--border-subtle);">
          <div class="field-group" style="margin:0;">
            <label class="field-label" for="bf-submit-label">Submit button label</label>
            <input class="input" id="bf-submit-label" value="${escapeHtml(cfg.submitLabel || 'Send enquiry')}" placeholder="Send enquiry" />
          </div>
          <div class="field-group" style="margin:0;">
            <label class="field-label" for="bf-description">Form intro subtitle (optional)</label>
            <input class="input" id="bf-description" value="${escapeHtml(cfg.description || '')}" placeholder="Shown above fields on hosted link" />
          </div>
        </div>
      </div>

      <div class="card card-padded" style="position:sticky;top:84px;">
        <div class="toolbar-row" style="margin-bottom:12px;">
          <h2 class="section-title" style="margin:0;">Live Preview</h2>
          <div class="toolbar-group">
            <a class="btn btn-secondary btn-sm" href="/f/${encodeURIComponent(f.slug || f.id)}" target="_blank" rel="noopener noreferrer">Open Form ${icons.external}</a>
            <button type="button" class="btn btn-secondary btn-sm" data-form-tab="publish">Embed &amp; QR</button>
          </div>
        </div>
        <div style="background:var(--bg-canvas);border:1px solid var(--border);border-radius:12px;padding:6px;min-height:480px;">
          <iframe id="bf-live-preview-iframe" style="width:100%;min-height:480px;border:0;background:#ffffff;border-radius:8px;" srcdoc="${escapeHtml(previewHtml)}" title="Live form preview"></iframe>
        </div>
      </div>
    </div>
  `;
}

export function renderFieldDrawer(field, idx, drawerTab = 'general') {
  const typeLabel = FIELD_TYPE_LABELS[field.type] || field.type;
  const isStructure = ['heading', 'paragraph', 'divider', 'page_break'].includes(field.type);
  const hasOptions = ['dropdown', 'radio', 'checkbox_group'].includes(field.type);
  const tabs = [
    { id: 'general', label: 'General' },
    ...(!isStructure ? [{ id: 'validation', label: 'Validation & Mask' }] : []),
    ...(hasOptions || field.type === 'file' ? [{ id: 'options', label: 'Options' }] : []),
  ];
  const activeTab = tabs.some((t) => t.id === drawerTab) ? drawerTab : 'general';

  let bodyHtml = '';
  if (activeTab === 'general') {
    bodyHtml = `
      <div class="field-group">
        <label class="field-label" for="fd-label">Field Label</label>
        <input class="input" id="fd-label" name="label" value="${escapeHtml(field.label || '')}" required />
      </div>
      ${
        field.type === 'paragraph'
          ? `<div class="field-group">
               <label class="field-label" for="fd-content">Paragraph Text</label>
               <textarea class="textarea" id="fd-content" name="content">${escapeHtml(field.content || '')}</textarea>
             </div>`
          : ''
      }
      ${
        !isStructure
          ? `<div class="form-grid-2">
               <div class="field-group">
                 <label class="field-label" for="fd-name">Unique Name {tag}</label>
                 <input class="input mono" id="fd-name" name="name" value="${escapeHtml(field.name || '')}" required />
                 <div class="field-hint">Used for URL prefill (?${escapeHtml(field.name)}=...) and email tokens.</div>
               </div>
               <div class="field-group">
                 <label class="field-label" for="fd-shrink">Column Width (Shrink)</label>
                 <select class="select" id="fd-shrink" name="shrink">
                   <option value="full" ${field.shrink === 'full' ? 'selected' : ''}>Full width (100%)</option>
                   <option value="half" ${field.shrink === 'half' ? 'selected' : ''}>Half width (1/2)</option>
                   <option value="third" ${field.shrink === 'third' ? 'selected' : ''}>Third width (1/3)</option>
                 </select>
               </div>
             </div>
             <div class="field-group">
               <label class="field-label" for="fd-sublabel">Sublabel / Help Hint</label>
               <input class="input" id="fd-sublabel" name="sublabel" value="${escapeHtml(field.sublabel || '')}" placeholder="Optional short guidance shown below label" />
             </div>
             <div class="form-grid-2">
               <div class="field-group">
                 <label class="field-label" for="fd-placeholder">Placeholder</label>
                 <input class="input" id="fd-placeholder" name="placeholder" value="${escapeHtml(field.placeholder || '')}" />
               </div>
               <div class="field-group">
                 <label class="field-label" for="fd-default">Default Value</label>
                 <input class="input" id="fd-default" name="defaultValue" value="${escapeHtml(field.defaultValue || '')}" />
               </div>
             </div>
             <div class="toggle-row">
               <div><div class="cell-primary">Required field</div></div>
               <label class="toggle-switch"><input type="checkbox" name="required" ${field.required ? 'checked' : ''} /><span class="toggle-track"></span></label>
             </div>
             <div class="toggle-row">
               <div><div class="cell-primary">Read only</div></div>
               <label class="toggle-switch"><input type="checkbox" name="readOnly" ${field.readOnly ? 'checked' : ''} /><span class="toggle-track"></span></label>
             </div>
             <div class="toggle-row">
               <div><div class="cell-primary">Hidden by default</div></div>
               <label class="toggle-switch"><input type="checkbox" name="hidden" ${field.hidden ? 'checked' : ''} /><span class="toggle-track"></span></label>
             </div>`
          : ''
      }
    `;
  } else if (activeTab === 'validation') {
    const v = field.validation || {};
    bodyHtml = `
      <div class="field-group">
        <label class="field-label" for="fd-preset">Validation Format</label>
        <select class="select" id="fd-preset" name="preset">
          ${VALIDATION_PRESETS.map((p) => `<option value="${p.id}" ${(v.preset || 'none') === p.id ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="fd-pattern">Custom Regex Pattern (when preset is Custom Regex)</label>
        <input class="input mono" id="fd-pattern" name="pattern" value="${escapeHtml(v.pattern || '')}" placeholder="e.g. ^INV-[0-9]{4}$" />
      </div>
      <div class="field-group">
        <label class="field-label" for="fd-mask-preset">Input Mask (@ = letter, # = digit, * = alphanumeric)</label>
        <select class="select" id="fd-mask-preset" data-mask-preset="1" style="margin-bottom:8px;">
          ${MASK_PRESETS.map((m) => `<option value="${escapeHtml(m.value)}" ${(field.mask || '') === m.value ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
        </select>
        <input class="input mono" id="fd-mask" name="mask" value="${escapeHtml(field.mask || '')}" placeholder="e.g. #### ### ###" />
      </div>
      ${
        field.type === 'number'
          ? `<div class="form-grid-2">
               <div class="field-group"><label class="field-label" for="fd-min">Minimum Value</label><input class="input" id="fd-min" name="min" type="number" value="${v.min ?? ''}" /></div>
               <div class="field-group"><label class="field-label" for="fd-max">Maximum Value</label><input class="input" id="fd-max" name="max" type="number" value="${v.max ?? ''}" /></div>
             </div>`
          : `<div class="form-grid-2">
               <div class="field-group"><label class="field-label" for="fd-minlen">Min Length</label><input class="input" id="fd-minlen" name="minLength" type="number" min="0" value="${v.minLength ?? ''}" /></div>
               <div class="field-group"><label class="field-label" for="fd-maxlen">Max Length</label><input class="input" id="fd-maxlen" name="maxLength" type="number" min="1" value="${v.maxLength ?? ''}" /></div>
             </div>`
      }
    `;
  } else if (activeTab === 'options') {
    if (field.type === 'file') {
      bodyHtml = `
        <div class="field-group">
          <label class="field-label" for="fd-accept">Allowed File Types</label>
          <input class="input mono" id="fd-accept" name="fileAccept" value="${escapeHtml(field.fileAccept || '')}" placeholder=".pdf,.png,.jpg,image/*" />
        </div>
        <div class="field-group">
          <label class="field-label" for="fd-maxmb">Max File Size (MB)</label>
          <input class="input" id="fd-maxmb" name="fileMaxMb" type="number" min="1" max="25" value="${escapeHtml(String(field.fileMaxMb || 5))}" />
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="field-group">
          <label class="field-label" for="fd-options">Choices (one per line)</label>
          <textarea class="textarea" id="fd-options" name="options" rows="6">${escapeHtml((field.options || []).join('\n'))}</textarea>
        </div>
        ${
          field.type === 'radio' || field.type === 'checkbox_group'
            ? `<div class="toggle-row">
                 <div>
                   <div class="cell-primary">Include "Other" write-in option</div>
                   <div class="cell-secondary">Lets visitors enter a custom response.</div>
                 </div>
                 <label class="toggle-switch"><input type="checkbox" name="allowOther" ${field.allowOther ? 'checked' : ''} /><span class="toggle-track"></span></label>
               </div>`
            : ''
        }
      `;
    }
  }

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">${escapeHtml(field.label || 'Field Properties')}</h2>
        <p class="drawer-subtitle">${escapeHtml(typeLabel)} settings</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    ${
      tabs.length > 1
        ? `<div class="drawer-tabs">
             ${tabs.map((t) => `<button type="button" class="drawer-tab ${t.id === activeTab ? 'active' : ''}" data-drawer-tab="${t.id}">${escapeHtml(t.label)}</button>`).join('')}
           </div>`
        : ''
    }
    <form id="drawer-field-form" data-field-idx="${idx}" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">${bodyHtml}</div>
      <div class="drawer-footer">
        <button type="button" class="btn btn-danger btn-sm" style="margin-right:auto;" data-bf-remove="${idx}" data-close-after="1">${icons.trash} Delete</button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Apply &amp; Save</button>
      </div>
    </form>
  `;
}
