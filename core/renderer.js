/**
 * Shared Public Form Renderer (Classic Multi-Page + Card One-Question-Per-Page)
 * Renders /f/:slug, /embed/:slug, and live builder previews from one source of truth.
 * Supports all 19 P0 field types, Shrink multi-column grid, Input Masks,
 * Conditional Logic, URL Prefill, Signature Canvas, Per-Form Password Gate,
 * and configurable white-label branding footer.
 * Zero Node-only imports.
 */

import { buildPublicFormConfig, normalizeFormConfig } from './schema.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FONT_PRESETS = {
  editorial: {
    heading: "'Fraunces', Georgia, serif",
    body: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    tracking: '-0.025em',
  },
  modern: {
    heading: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    body: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    tracking: '-0.03em',
  },
  minimal: {
    heading: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    body: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    tracking: '-0.02em',
  },
  classic: {
    heading: "'Newsreader', Georgia, serif",
    body: "'Manrope', -apple-system, BlinkMacSystemFont, sans-serif",
    tracking: '-0.015em',
  },
  geometric: {
    heading: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    body: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    tracking: '-0.025em',
  },
  technical: {
    heading: "'JetBrains Mono', ui-monospace, monospace",
    body: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    tracking: '-0.02em',
  },
};

const RADIUS_PRESETS = {
  sharp: { card: '8px', input: '4px', button: '6px' },
  balanced: { card: '16px', input: '8px', button: '999px' },
  soft: { card: '22px', input: '12px', button: '10px' },
};

const GOOGLE_FONTS_LINK =
  'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Manrope:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';

function resolveTheme(workspace = {}, design = {}) {
  const fonts = FONT_PRESETS[design.fontPreset || workspace.font_preset] || FONT_PRESETS.minimal;
  const radii = RADIUS_PRESETS[design.radiusPreset || workspace.radius_preset] || RADIUS_PRESETS.balanced;
  const maxWidth =
    design.formWidth === 'compact' ? '540px' : design.formWidth === 'wide' ? '820px' : '660px';
  const rawCss = String(design.customCss || '').replace(/<\/style/gi, '/* blocked */');

  const fieldRadiusKey = design.fieldRadius || workspace.field_radius || '';
  const inputRadius =
    fieldRadiusKey === 'sharp' ? '4px' : fieldRadiusKey === 'rounded' ? '12px' : fieldRadiusKey === 'soft' ? '8px' : radii.input;

  const btnShapeKey = design.buttonShape || workspace.button_shape || '';
  const buttonRadius =
    btnShapeKey === 'pill' ? '999px' : btnShapeKey === 'sharp' ? '4px' : btnShapeKey === 'rounded' ? '10px' : radii.button;

  const buttonStyle = ['solid', 'outline', 'soft'].includes(design.buttonStyle || workspace.button_style)
    ? design.buttonStyle || workspace.button_style
    : 'solid';
  const buttonWidth = (design.buttonWidth || workspace.button_width) === 'full' ? 'full' : 'auto';
  const headingWeight = ['600', '700', '800'].includes(String(design.headingWeight || workspace.heading_weight))
    ? String(design.headingWeight || workspace.heading_weight)
    : '700';
  const typeScale = ['compact', 'standard', 'comfortable'].includes(design.typeScale || workspace.type_scale)
    ? design.typeScale || workspace.type_scale
    : 'standard';
  const fieldDensity = ['compact', 'standard', 'spacious'].includes(design.fieldDensity || workspace.field_density)
    ? design.fieldDensity || workspace.field_density
    : 'standard';
  const inputStyle = ['outlined', 'filled', 'underline'].includes(design.inputStyle || workspace.input_style)
    ? design.inputStyle || workspace.input_style
    : 'outlined';

  return {
    bg: design.bgColor || workspace.bg_color || '#eef4f6',
    surface: design.surfaceColor || workspace.surface_color || '#ffffff',
    headerBg: design.headerColor || workspace.header_color || design.accentColor || workspace.accent_color || '#14383e',
    headerText: design.headerTextColor || workspace.header_text_color || '#ffffff',
    fieldBg: design.fieldColor || workspace.field_color || '#ffffff',
    border: '#d8e3e8',
    ink: '#14383e',
    muted: '#5f737d',
    accent: design.accentColor || workspace.accent_color || '#14383e',
    accentText: design.accentTextColor || workspace.accent_text_color || '#ffffff',
    headingFont: fonts.heading,
    bodyFont: fonts.body,
    tracking: fonts.tracking,
    headingWeight,
    typeScale,
    fieldDensity,
    cardRadius: radii.card,
    inputRadius,
    buttonRadius,
    buttonStyle,
    buttonWidth,
    logoUrl: design.logoUrl || workspace.logo_url || '',
    brandName: workspace.brand_name || 'AskForms',
    inputStyle,
    labelAlign: design.labelAlign === 'left' ? 'left' : 'top',
    maxWidth,
    customCss: rawCss,
  };
}

function renderFieldControl(field, prefill = {}, accent = '#14383e') {
  const id = `af_${escapeHtml(field.name)}`;
  const name = escapeHtml(field.name);
  const label = escapeHtml(field.label || field.name);
  const hoverTip = field.hoverText
    ? `<span class="af-hover-tip" title="${escapeHtml(field.hoverText)}" tabindex="0" aria-label="${escapeHtml(field.hoverText)}">?<span class="af-hover-bubble">${escapeHtml(field.hoverText)}</span></span>`
    : '';
  const sublabelHtml = field.sublabel
    ? `<div class="af-sublabel">${escapeHtml(field.sublabel)}</div>`
    : '';
  const reqStar = field.required ? '<span class="af-req" aria-hidden="true">*</span>' : '';
  const readOnly = field.readOnly ? 'readonly' : '';
  const preVal = prefill[field.name] !== undefined ? String(prefill[field.name]) : field.defaultValue || '';
  const spanClass =
    field.shrink === 'half' ? 'af-col-6' : field.shrink === 'third' ? 'af-col-4' : 'af-col-12';
  const hiddenClass = field.hidden ? 'af-field-hidden' : '';
  const wrapStart = `<div class="af-field ${spanClass} ${hiddenClass}" data-field-wrap="${name}" data-field-type="${escapeHtml(field.type)}" data-required="${field.required ? '1' : '0'}">`;
  const wrapEnd = `<div class="af-field-error" data-error-for="${name}" role="alert"></div></div>`;

  if (field.type === 'heading') {
    return `<div class="af-field af-col-12 ${hiddenClass}" data-field-wrap="${name}" data-field-type="heading"><h2 class="af-section-h2">${label}</h2>${sublabelHtml}</div>`;
  }
  if (field.type === 'paragraph') {
    return `<div class="af-field af-col-12 ${hiddenClass}" data-field-wrap="${name}" data-field-type="paragraph"><p class="af-paragraph">${escapeHtml(field.content || field.label)}</p></div>`;
  }
  if (field.type === 'divider') {
    return `<div class="af-field af-col-12 ${hiddenClass}" data-field-wrap="${name}" data-field-type="divider"><hr class="af-divider" /></div>`;
  }

  if (field.type === 'fullname') {
    const scalarParts = String(prefill[field.name] ?? '').trim().split(/\s+/).filter(Boolean);
    const firstVal = prefill[`${field.name}__first`] ?? scalarParts[0] ?? '';
    const lastVal = prefill[`${field.name}__last`] ?? (scalarParts.length > 1 ? scalarParts.slice(1).join(' ') : '');
    return `${wrapStart}
      <label class="af-label">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <div class="af-subgrid-2">
        <div>
          <input class="af-input" type="text" name="${name}__first" data-compound="${name}" placeholder="First name" value="${escapeHtml(firstVal)}" ${readOnly} />
        </div>
        <div>
          <input class="af-input" type="text" name="${name}__last" data-compound="${name}" placeholder="Last name" value="${escapeHtml(lastVal)}" ${readOnly} />
        </div>
      </div>
    ${wrapEnd}`;
  }

  if (field.type === 'address') {
    return `${wrapStart}
      <label class="af-label">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <div class="af-address-grid">
        <input class="af-input af-addr-full" type="text" name="${name}__street" data-compound="${name}" placeholder="Street address" value="${escapeHtml(prefill[`${field.name}__street`] ?? '')}" ${readOnly} />
        <input class="af-input" type="text" name="${name}__city" data-compound="${name}" placeholder="Suburb / City" value="${escapeHtml(prefill[`${field.name}__city`] ?? '')}" ${readOnly} />
        <input class="af-input" type="text" name="${name}__state" data-compound="${name}" placeholder="State" value="${escapeHtml(prefill[`${field.name}__state`] ?? '')}" ${readOnly} />
        <input class="af-input" type="text" name="${name}__postcode" data-compound="${name}" placeholder="Postcode" value="${escapeHtml(prefill[`${field.name}__postcode`] ?? '')}" ${readOnly} />
        <input class="af-input" type="text" name="${name}__country" data-compound="${name}" placeholder="Country" value="${escapeHtml(prefill[`${field.name}__country`] ?? '')}" ${readOnly} />
      </div>
    ${wrapEnd}`;
  }

  if (field.type === 'textarea') {
    return `${wrapStart}
      <label class="af-label" for="${id}">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <textarea class="af-input af-textarea" id="${id}" name="${name}" placeholder="${escapeHtml(field.placeholder || '')}" ${readOnly}>${escapeHtml(preVal)}</textarea>
    ${wrapEnd}`;
  }

  if (field.type === 'dropdown') {
    const opts = (field.options || [])
      .map((o) => `<option value="${escapeHtml(o)}" ${preVal === o ? 'selected' : ''}>${escapeHtml(o)}</option>`)
      .join('');
    return `${wrapStart}
      <label class="af-label" for="${id}">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <select class="af-input af-select" id="${id}" name="${name}">
        <option value="">${escapeHtml(field.placeholder || 'Select an option...')}</option>
        ${opts}
      </select>
    ${wrapEnd}`;
  }

  if (field.type === 'radio') {
    const colsClass = field.spreadColumns === 3 ? 'af-cols-3' : field.spreadColumns === 2 ? 'af-cols-2' : '';
    const opts = (field.options || [])
      .map(
        (o) => `<label class="af-choice-row">
          <input type="radio" name="${name}" value="${escapeHtml(o)}" ${preVal === o ? 'checked' : ''} />
          <span>${escapeHtml(o)}</span>
        </label>`
      )
      .join('');
    const otherHtml = field.allowOther
      ? `<label class="af-choice-row af-other-row">
           <input type="radio" name="${name}" value="__other__" />
           <span>Other</span>
           <input class="af-other-input" type="text" name="${name}__other" placeholder="Please specify..." />
         </label>`
      : '';
    return `${wrapStart}
      <label class="af-label">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <div class="af-choice-list ${colsClass}" style="accent-color:${escapeHtml(accent)};">${opts}${otherHtml}</div>
    ${wrapEnd}`;
  }

  if (field.type === 'checkbox_group') {
    const colsClass = field.spreadColumns === 3 ? 'af-cols-3' : field.spreadColumns === 2 ? 'af-cols-2' : '';
    const preSet = new Set(String(preVal || '').split(',').map((s) => s.trim()).filter(Boolean));
    const opts = (field.options || [])
      .map(
        (o) => `<label class="af-choice-row">
          <input type="checkbox" name="${name}" value="${escapeHtml(o)}" ${preSet.has(o) ? 'checked' : ''} />
          <span>${escapeHtml(o)}</span>
        </label>`
      )
      .join('');
    const otherHtml = field.allowOther
      ? `<label class="af-choice-row af-other-row">
           <input type="checkbox" name="${name}" value="__other__" />
           <span>Other</span>
           <input class="af-other-input" type="text" name="${name}__other" placeholder="Please specify..." />
         </label>`
      : '';
    return `${wrapStart}
      <label class="af-label">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <div class="af-choice-list ${colsClass}" style="accent-color:${escapeHtml(accent)};">${opts}${otherHtml}</div>
    ${wrapEnd}`;
  }

  if (field.type === 'checkbox') {
    const isChecked = ['yes', 'true', '1', 'on'].includes(preVal.toLowerCase());
    return `${wrapStart}
      <label class="af-choice-row af-single-check" style="accent-color:${escapeHtml(accent)};">
        <input id="${id}" type="checkbox" name="${name}" value="Yes" ${isChecked ? 'checked' : ''} />
        <span>${label} ${hoverTip}${reqStar}</span>
      </label>
      ${sublabelHtml}
    ${wrapEnd}`;
  }

  if (field.type === 'rating') {
    const preNum = Number(preVal) || 0;
    return `${wrapStart}
      <label class="af-label">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <div class="af-rating-group" data-rating-field="${name}" role="radiogroup" aria-label="${label}">
        ${[1, 2, 3, 4, 5]
          .map(
            (n) =>
              `<button type="button" class="af-rate-star ${preNum >= n ? 'lit' : ''}" data-rate-val="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">&#9733;</button>`
          )
          .join('')}
        <input type="hidden" id="${id}" name="${name}" value="${preNum ? String(preNum) : ''}" />
      </div>
    ${wrapEnd}`;
  }

  if (field.type === 'scale') {
    const maxScale = Math.max(3, Math.min(10, Number(field.scaleMax) || 5));
    const preNum = Number(preVal) || 0;
    return `${wrapStart}
      <label class="af-label">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <div class="af-scale-wrap" data-scale-field="${name}" role="radiogroup" aria-label="${label}">
        <div class="af-scale-pills">
          ${Array.from({ length: maxScale }, (_, idx) => idx + 1)
            .map(
              (n) =>
                `<button type="button" class="af-scale-btn ${preNum === n ? 'lit' : ''}" data-scale-val="${n}">${n}</button>`
            )
            .join('')}
        </div>
        <div class="af-scale-labels">
          <span>${escapeHtml(field.scaleMinLabel || 'Not at all')}</span>
          <span>${escapeHtml(field.scaleMaxLabel || 'Extremely')}</span>
        </div>
        <input type="hidden" id="${id}" name="${name}" value="${preNum ? String(preNum) : ''}" />
      </div>
    ${wrapEnd}`;
  }

  if (field.type === 'file') {
    return `${wrapStart}
      <label class="af-label" for="${id}">${label} ${hoverTip}${reqStar}</label>
      ${sublabelHtml}
      <input class="af-input af-file-input" id="${id}" type="file" name="${name}" ${field.fileAccept ? `accept="${escapeHtml(field.fileAccept)}"` : ''} data-max-mb="${escapeHtml(String(field.fileMaxMb || 5))}" />
      <div class="af-hint">Max ${escapeHtml(String(field.fileMaxMb || 5))} MB${field.fileAccept ? ` (${escapeHtml(field.fileAccept)})` : ''}</div>
    ${wrapEnd}`;
  }

  if (field.type === 'signature') {
    return `${wrapStart}
      <div class="af-sig-head">
        <label class="af-label" style="margin:0;">${label} ${hoverTip}${reqStar}</label>
        <button type="button" class="af-sig-clear" data-sig-clear="${name}">Clear</button>
      </div>
      ${sublabelHtml}
      <div class="af-sig-box">
        <canvas class="af-sig-canvas" data-sig-canvas="${name}" width="520" height="140"></canvas>
        <span class="af-sig-placeholder" data-sig-ph="${name}">Sign here</span>
      </div>
      <input type="hidden" name="${name}" id="${id}" value="" />
    ${wrapEnd}`;
  }

  const typeMap = { email: 'email', phone: 'tel', number: 'number', date: 'date', time: 'time', text: 'text' };
  const inputType = typeMap[field.type] || 'text';
  const minAttr = field.type === 'number' && field.validation?.min !== null && field.validation?.min !== undefined ? `min="${escapeHtml(String(field.validation.min))}"` : '';
  const maxAttr = field.type === 'number' && field.validation?.max !== null && field.validation?.max !== undefined ? `max="${escapeHtml(String(field.validation.max))}"` : '';
  const maskAttr = field.mask ? `data-mask="${escapeHtml(field.mask)}"` : '';
  const phText = field.placeholder || (field.mask ? field.mask : '');

  return `${wrapStart}
    <label class="af-label" for="${id}">${label} ${hoverTip}${reqStar}</label>
    ${sublabelHtml}
    <input class="af-input" id="${id}" type="${inputType}" name="${name}" placeholder="${escapeHtml(phText)}" value="${escapeHtml(preVal)}" ${minAttr} ${maxAttr} ${maskAttr} ${readOnly} />
  ${wrapEnd}`;
}

function splitClassicPages(fields) {
  const pages = [[]];
  for (const f of fields) {
    if (f.type === 'page_break') {
      if (pages[pages.length - 1].length > 0) {
        pages.push([]);
      }
    } else {
      pages[pages.length - 1].push(f);
    }
  }
  return pages.filter((p) => p.length > 0);
}

export function renderPasswordGatePage({ form, slug, baseUrl, workspace = {}, embedded = false, errorMsg = '', redirectAfter = '' }) {
  const theme = resolveTheme(workspace);
  const unlockAction = `${baseUrl}/f/${encodeURIComponent(slug || form.id)}/unlock`;
  const targetAfter = redirectAfter || (embedded ? `/embed/${encodeURIComponent(slug || form.id)}` : `/f/${encodeURIComponent(slug || form.id)}`);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <title>Unlock Form | ${escapeHtml(form.name)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${GOOGLE_FONTS_LINK}" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: ${embedded ? 'auto' : '100vh'};
      display: grid;
      place-items: center;
      padding: ${embedded ? '8px' : '24px'};
      background: ${embedded ? 'transparent' : theme.bg};
      color: ${theme.ink};
      font-family: ${theme.bodyFont};
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: ${theme.surface};
      border: 1px solid ${theme.border};
      border-radius: ${theme.cardRadius};
      padding: 32px;
      box-shadow: ${embedded ? 'none' : '0 8px 24px rgba(20, 56, 62, 0.06)'};
    }
    h1 { margin: 0 0 8px; font-family: ${theme.headingFont}; font-size: 22px; font-weight: 700; letter-spacing: ${theme.tracking}; }
    p { margin: 0 0 20px; font-size: 14px; color: ${theme.muted}; line-height: 1.5; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
    input { width: 100%; height: 42px; padding: 0 13px; border-radius: ${theme.inputRadius}; border: 1px solid ${theme.border}; font: inherit; font-size: 14px; margin-bottom: 14px; outline: none; }
    input:focus { border-color: ${theme.accent}; }
    button { width: 100%; height: 42px; border: 0; border-radius: ${theme.buttonRadius}; background: ${theme.accent}; color: ${theme.accentText}; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
    .err { padding: 10px 12px; border-radius: 8px; background: #fff5f5; border: 1px solid #fed7d7; color: #c53030; font-size: 13px; margin-bottom: 14px; }
  </style>
</head>
<body>
  <main class="card">
    <h1>${escapeHtml(form.name)}</h1>
    <p>This form is password protected. Enter the access password to continue.</p>
    ${errorMsg ? `<div class="err">${escapeHtml(errorMsg)}</div>` : ''}
    <form action="${escapeHtml(unlockAction)}" method="POST">
      <input type="hidden" name="redirect" value="${escapeHtml(targetAfter)}" />
      <label for="af-unlock-pw">Access password</label>
      <input id="af-unlock-pw" type="password" name="password" required autofocus autocomplete="current-password" />
      <button type="submit">Unlock Form</button>
    </form>
  </main>
</body>
</html>`;
}

export function renderPublicFormPage({
  form,
  config: providedConfig = null,
  workspace = {},
  baseUrl = '',
  embedded = false,
  unlocked = true,
  prefill = {},
  removeBranding = true,
  errorMsg = '',
}) {
  const config = providedConfig || normalizeFormConfig(form);
  const slug = config.slug || form.id;

  if (config.security?.passwordEnabled && !unlocked) {
    return renderPasswordGatePage({ form, slug, baseUrl, workspace, embedded, errorMsg });
  }

  const theme = resolveTheme(workspace, config.design || {});
  const publicCfg = buildPublicFormConfig(config);
  const actionUrl = `${baseUrl}/f/${encodeURIComponent(slug)}`;
  const isCardMode = config.layout === 'card';
  const turnstileKey = (config.security?.turnstileSiteKey || '').trim();
  const showHeader = !embedded;

  const statusState = config.status?.state || 'active';
  const isDateClosed =
    statusState === 'disable_on_date' &&
    config.status?.disableAt &&
    Number.isFinite(Date.parse(config.status.disableAt)) &&
    Date.now() >= Date.parse(config.status.disableAt);
  const isLimitClosed =
    statusState === 'disable_at_limit' &&
    Number(config.status?.maxSubmissions) > 0 &&
    Number(form.submission_count || 0) >= Number(config.status.maxSubmissions);
  const isClosed = form.is_active === 0 || form.is_active === false || statusState === 'paused' || isDateClosed || isLimitClosed;
  if (isClosed) {
    const closedMsg = config.status?.pausedMessage || 'This form is currently closed and not accepting new responses.';
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <title>${escapeHtml(form.name)} | Closed</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${GOOGLE_FONTS_LINK}" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: ${embedded ? 'auto' : '100vh'}; display: grid; place-items: center; padding: ${embedded ? '8px' : '24px'}; background: ${embedded ? 'transparent' : theme.bg}; color: ${theme.ink}; font-family: ${theme.bodyFont}; }
    .card { width: 100%; max-width: 500px; background: ${theme.surface}; border: 1px solid ${theme.border}; border-radius: ${theme.cardRadius}; padding: 32px; box-shadow: ${embedded ? 'none' : '0 8px 24px rgba(20, 56, 62, 0.06)'}; }
    h1 { margin: 0 0 10px; font-family: ${theme.headingFont}; font-size: 22px; font-weight: 700; letter-spacing: ${theme.tracking}; }
    p { margin: 0; font-size: 14.5px; line-height: 1.6; color: ${theme.muted}; }
  </style>
</head>
<body>
  <main class="card">
    <h1>${escapeHtml(form.name)}</h1>
    <p>${escapeHtml(closedMsg)}</p>
  </main>
</body>
</html>`;
  }

  let bodyStepsHtml = '';
  let totalSteps = 1;

  if (isCardMode) {
    // Card mode: each non-structure input field is one interactive card
    const inputFields = config.fields.filter((f) => !['page_break', 'divider'].includes(f.type));
    const cards = inputFields.length > 0 ? inputFields : config.fields;
    totalSteps = Math.max(1, cards.length);
    bodyStepsHtml = cards
      .map((fld, idx) => {
        const isLast = idx === cards.length - 1;
        return `
          <div class="af-step-pane ${idx === 0 ? '' : 'af-hidden'}" data-step-index="${idx + 1}" data-card-field="${escapeHtml(fld.name)}">
            <div class="af-card-step-num">${idx + 1} of ${cards.length}</div>
            <div class="af-grid">${renderFieldControl(fld, prefill, theme.accent)}</div>
            ${isLast && turnstileKey ? `<div class="cf-turnstile" data-sitekey="${escapeHtml(turnstileKey)}" style="margin-top:14px;"></div>` : ''}
            <div class="af-step-actions">
              ${idx > 0 ? `<button type="button" class="af-btn af-btn-secondary" data-step-prev>Back</button>` : '<span></span>'}
              ${
                isLast
                  ? `<button type="submit" class="af-btn af-btn-primary" id="af-submit-btn">${escapeHtml(config.submitLabel)}</button>`
                  : `<button type="button" class="af-btn af-btn-primary" data-step-next>OK <span style="opacity:0.75;font-size:12px;margin-left:4px;">Enter</span></button>`
              }
            </div>
          </div>
        `;
      })
      .join('');
  } else {
    // Classic mode: single page or split by page_break
    const pages = splitClassicPages(config.fields);
    totalSteps = Math.max(1, pages.length);
    bodyStepsHtml = pages
      .map((pageFields, idx) => {
        const isLast = idx === pages.length - 1;
        return `
          <div class="af-step-pane ${idx === 0 ? '' : 'af-hidden'}" data-step-index="${idx + 1}">
            <div class="af-grid">
              ${pageFields.map((fld) => renderFieldControl(fld, prefill, theme.accent)).join('')}
            </div>
            ${isLast && turnstileKey ? `<div class="cf-turnstile" data-sitekey="${escapeHtml(turnstileKey)}" style="margin-top:14px;"></div>` : ''}
            <div class="af-step-actions ${pages.length === 1 ? 'af-single-submit' : ''}">
              ${idx > 0 ? `<button type="button" class="af-btn af-btn-secondary" data-step-prev>Back</button>` : pages.length > 1 ? '<span></span>' : ''}
              ${
                isLast
                  ? `<button type="submit" class="af-btn af-btn-primary" id="af-submit-btn">${escapeHtml(config.submitLabel)}</button>`
                  : `<button type="button" class="af-btn af-btn-primary" data-step-next>Next</button>`
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  const progressBarHtml =
    config.showProgressBar && totalSteps > 1
      ? `<div class="af-progress-wrap" id="af-progress-wrap">
           <div class="af-progress-meta">
             <span id="af-progress-label">Step 1 of ${totalSteps}</span>
             <span id="af-progress-pct">${Math.round((1 / totalSteps) * 100)}%</span>
           </div>
           <div class="af-progress-track"><div class="af-progress-fill" id="af-progress-fill" style="width:${Math.round((1 / totalSteps) * 100)}%;"></div></div>
         </div>`
      : '';

  const brandingFooterHtml = !removeBranding
    ? `<div class="af-powered">Powered by <a href="https://askforms.app" target="_blank" rel="noopener noreferrer">AskForms</a></div>`
    : '';

  const reviewGateUrl = (config.reviewGateUrl || '').trim();
  const reviewGateHtml = reviewGateUrl
    ? `<div id="af-review-gate" class="af-review-gate">
         <h2 class="af-done-title" style="margin-bottom:6px;">How was your experience?</h2>
         <p class="af-done-body" style="margin-bottom:16px;">Select a star rating to continue.</p>
         <div class="af-star-row" role="group" aria-label="Rate 1 to 5 stars">
           ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="af-star-btn" data-star="${n}" aria-label="${n} stars">&#9733;</button>`).join('')}
         </div>
       </div>
       <div id="af-review-positive" class="af-done af-hidden">
         <h2 class="af-done-title">Thank you for the rating</h2>
         <p class="af-done-body">We appreciate your feedback. You can also share a public Google review below.</p>
         <a class="af-btn af-btn-primary" style="display:inline-flex;text-decoration:none;" href="${escapeHtml(reviewGateUrl)}" target="_blank" rel="noopener noreferrer">Leave a Google Review</a>
       </div>`
    : '';

  const brandBannerHtml = !embedded
    ? `<div class="af-brand-banner">
         <div class="af-brand-banner-left">
           ${theme.logoUrl ? `<img src="${escapeHtml(theme.logoUrl)}" alt="${escapeHtml(theme.brandName)}" style="max-height:28px;max-width:140px;object-fit:contain;display:block;border-radius:4px;" />` : ''}
           <span class="af-brand-bar-name">${escapeHtml(form.name)}</span>
         </div>
       </div>`
    : '';

  const formHeaderHtml =
    !embedded && config.description
      ? `<div class="af-form-head">
           <p class="af-form-desc" style="margin-top:0;">${escapeHtml(config.description)}</p>
         </div>`
      : '';

  const titleScaleCss =
    theme.typeScale === 'compact'
      ? 'clamp(19px, 2.6vw, 24px)'
      : theme.typeScale === 'comfortable'
        ? 'clamp(25px, 3.4vw, 32px)'
        : 'clamp(22px, 3vw, 28px)';
  const inputPadCss =
    theme.fieldDensity === 'compact'
      ? '7px 11px'
      : theme.fieldDensity === 'spacious'
        ? '13px 15px'
        : '10px 13px';
  const effectiveInputBg =
    theme.inputStyle === 'underline'
      ? 'transparent'
      : theme.inputStyle === 'filled' && theme.fieldBg === '#ffffff'
        ? '#f4f7f9'
        : theme.fieldBg;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${theme.logoUrl ? `<link rel="icon" href="${escapeHtml(theme.logoUrl)}" />` : '<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />\n  <link rel="alternate icon" href="/favicon.ico?v=3" />'}
  <title>${escapeHtml(form.name)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${GOOGLE_FONTS_LINK}" rel="stylesheet" />
  ${turnstileKey ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : ''}
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      height: ${embedded ? '100%' : 'auto'};
      overflow: ${embedded ? 'hidden' : 'visible'};
      background: ${embedded ? theme.surface : theme.bg};
      color: ${theme.ink};
      font-family: ${theme.bodyFont};
      -webkit-font-smoothing: antialiased;
    }
    .af-hidden, .af-field-hidden { display: none !important; }
    .af-shell {
      ${embedded ? 'height: 100%; overflow: hidden;' : 'min-height: 100vh;'}
      display: flex;
      flex-direction: column;
    }
    .af-scroll-area {
      flex: 1 1 auto;
      min-height: 0;
      ${embedded ? `overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 0 ${!removeBranding ? '46px' : '0'};` : `padding: 36px 18px ${!removeBranding ? '72px' : '32px'};`}
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .af-card {
      width: 100%;
      flex: 0 0 auto;
      max-width: ${embedded ? '100%' : theme.maxWidth};
      background: ${theme.surface};
      border: ${embedded ? '0' : `1px solid ${theme.border}`};
      border-radius: ${embedded ? '0' : theme.cardRadius};
      overflow: hidden;
      padding: 0;
      margin: 0;
      box-shadow: ${embedded ? 'none' : '0 10px 30px -10px rgba(20, 56, 62, 0.08)'};
    }
    .af-brand-banner {
      padding: 18px 36px;
      background: ${theme.headerBg};
      color: ${theme.headerText};
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .af-brand-banner-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .af-brand-bar-name {
      font-family: ${theme.headingFont};
      font-size: ${titleScaleCss};
      font-weight: ${theme.headingWeight};
      letter-spacing: ${theme.tracking};
      line-height: 1.2;
      color: ${theme.headerText};
    }
    .af-card-body {
      padding: ${embedded ? '20px 22px 24px' : '28px 36px 34px'};
    }
    .af-form-head { margin-bottom: 18px; }
    .af-form-title {
      margin: 0;
      font-family: ${theme.headingFont};
      font-size: ${titleScaleCss};
      font-weight: ${theme.headingWeight};
      letter-spacing: ${theme.tracking};
      line-height: 1.2;
      color: ${theme.ink};
    }
    .af-form-desc { margin: 8px 0 0; font-size: 14.5px; color: ${theme.muted}; line-height: 1.5; }
    .af-progress-wrap { margin-bottom: 20px; }
    .af-progress-meta { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: ${theme.muted}; margin-bottom: 6px; font-variant-numeric: tabular-nums; }
    .af-progress-track { height: 6px; border-radius: 999px; background: #e4edf1; overflow: hidden; }
    .af-progress-fill { height: 100%; background: ${theme.accent}; transition: width 0.22s ease; }
    .af-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 14px 16px; }
    .af-col-12 { grid-column: span 12; }
    .af-col-6 { grid-column: span 6; }
    .af-col-4 { grid-column: span 4; }
    .af-subgrid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .af-address-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .af-addr-full { grid-column: span 2; }
    .af-label { display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 600; color: ${theme.ink}; margin-bottom: 6px; }
    .af-hover-tip {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 16px;
      height: 16px;
      border-radius: 999px;
      background: #e4edf1;
      color: ${theme.ink};
      font-size: 11px;
      font-weight: 700;
      cursor: help;
    }
    .af-hover-bubble {
      display: none;
      position: absolute;
      left: 50%;
      bottom: calc(100% + 6px);
      transform: translateX(-50%);
      width: max-content;
      max-width: 220px;
      padding: 6px 9px;
      border-radius: 8px;
      background: #14383e;
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 500;
      line-height: 1.35;
      white-space: normal;
      z-index: 30;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
    }
    .af-hover-tip:hover .af-hover-bubble, .af-hover-tip:focus .af-hover-bubble { display: block; }
    .af-req { color: #c53030; margin-left: 2px; }
    .af-sublabel, .af-hint { font-size: 12px; color: ${theme.muted}; margin-bottom: 6px; line-height: 1.4; }
    .af-hint { margin-top: 5px; margin-bottom: 0; }
    .af-input {
      width: 100%;
      padding: ${inputPadCss};
      border-radius: ${theme.inputStyle === 'underline' ? '0' : theme.inputRadius};
      border: ${theme.inputStyle === 'underline' ? `0; border-bottom: 1.5px solid ${theme.border}` : `1px solid ${theme.border}`};
      background: ${effectiveInputBg};
      color: ${theme.ink};
      font: inherit;
      font-size: 14px;
      outline: none;
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }
    .af-input:focus { border-color: ${theme.accent}; box-shadow: ${theme.inputStyle === 'underline' ? 'none' : '0 0 0 3px rgba(20, 56, 62, 0.08)'}; }
    .af-textarea { min-height: 104px; resize: vertical; }
    .af-choice-list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
    .af-choice-list.af-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .af-choice-list.af-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .af-choice-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      border: 1px solid ${theme.border};
      border-radius: ${theme.inputRadius};
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      background: ${theme.surface};
    }
    .af-choice-row input[type="radio"], .af-choice-row input[type="checkbox"] { width: 16px; height: 16px; margin: 0; flex-shrink: 0; }
    .af-other-input { flex: 1; min-width: 80px; border: 0; border-bottom: 1px solid ${theme.border}; padding: 2px 4px; font: inherit; font-size: 13.5px; outline: none; background: transparent; }
    .af-rating-group { display: inline-flex; align-items: center; gap: 6px; }
    .af-rate-star {
      width: 40px;
      height: 40px;
      border-radius: ${theme.inputRadius};
      border: 1px solid ${theme.border};
      background: ${theme.surface};
      color: #94a3b0;
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
      transition: border-color 0.12s ease, color 0.12s ease, background 0.12s ease;
    }
    .af-rate-star:hover, .af-rate-star.lit { border-color: ${theme.accent}; background: rgba(13, 148, 136, 0.08); color: #d97706; }
    .af-scale-wrap { display: flex; flex-direction: column; gap: 6px; }
    .af-scale-pills { display: grid; grid-template-columns: repeat(auto-fit, minmax(34px, 1fr)); gap: 6px; }
    .af-scale-btn {
      height: 38px;
      border-radius: ${theme.inputRadius};
      border: 1px solid ${theme.border};
      background: ${theme.surface};
      color: ${theme.ink};
      font: inherit;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.12s ease;
    }
    .af-scale-btn:hover { border-color: ${theme.accent}; }
    .af-scale-btn.lit { background: ${theme.accent}; border-color: ${theme.accent}; color: ${theme.accentText}; }
    .af-scale-labels { display: flex; justify-content: space-between; font-size: 12px; color: ${theme.muted}; }
    .af-align-left .af-field:not([data-field-type="heading"]):not([data-field-type="paragraph"]):not([data-field-type="divider"]) {
      display: grid;
      grid-template-columns: 165px minmax(0, 1fr);
      gap: 4px 16px;
      align-items: start;
    }
    .af-align-left .af-label { padding-top: 9px; margin-bottom: 0; }
    .af-align-left .af-sublabel, .af-align-left .af-field-error, .af-align-left .af-hint { grid-column: 2; }
    .af-review-summary {
      padding: 16px;
      border: 1px solid ${theme.border};
      border-radius: ${theme.inputRadius};
      background: #f8fbfc;
      margin-top: 14px;
    }
    .af-review-summary h3 { margin: 0 0 10px; font-size: 15px; font-weight: 700; color: ${theme.ink}; }
    .af-review-row { display: grid; grid-template-columns: 150px 1fr; gap: 10px; padding: 6px 0; border-bottom: 1px solid #e6eef1; font-size: 13.5px; }
    .af-review-row:last-child { border-bottom: 0; }
    @media (max-width: 560px) {
      .af-col-6, .af-col-4 { grid-column: span 12; }
      .af-subgrid-2, .af-address-grid, .af-choice-list.af-cols-2, .af-choice-list.af-cols-3 { grid-template-columns: 1fr; }
      .af-addr-full { grid-column: span 1; }
      .af-align-left .af-field:not([data-field-type="heading"]) { grid-template-columns: 1fr; }
      .af-align-left .af-sublabel, .af-align-left .af-field-error, .af-align-left .af-hint { grid-column: 1; }
      .af-card { padding: 20px; }
    }
    .af-section-h2 { margin: 8px 0 0; font-family: ${theme.headingFont}; font-size: 18px; font-weight: 700; color: ${theme.ink}; }
    .af-paragraph { margin: 0; font-size: 14px; line-height: 1.55; color: ${theme.muted}; }
    .af-divider { border: 0; border-top: 1px solid ${theme.border}; margin: 6px 0; }
    .af-sig-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
    .af-sig-clear { border: 1px solid ${theme.border}; background: transparent; color: ${theme.muted}; border-radius: 999px; font: inherit; font-size: 11.5px; font-weight: 600; padding: 3px 10px; cursor: pointer; }
    .af-sig-clear:hover { color: ${theme.ink}; border-color: ${theme.ink}; }
    .af-sig-box { position: relative; border: 1px solid ${theme.border}; border-radius: ${theme.inputRadius}; background: #fbfdfe; overflow: hidden; touch-action: none; }
    .af-sig-canvas { display: block; width: 100%; height: 130px; cursor: crosshair; }
    .af-sig-placeholder { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: 12.5px; color: #94a3b0; pointer-events: none; }
    .af-field-error { color: #c53030; font-size: 12px; font-weight: 500; margin-top: 5px; display: none; }
    .af-field-error.visible { display: block; }
    .af-step-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 22px; }
    .af-step-actions.af-single-submit { justify-content: flex-start; }
    .af-btn {
      padding: 11px 24px;
      border-radius: ${theme.buttonRadius};
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: opacity 0.14s ease;
    }
    .af-btn-primary {
      border: ${theme.buttonStyle === 'outline' ? `1.5px solid ${theme.accent}` : '0'};
      background: ${theme.buttonStyle === 'outline' ? 'transparent' : theme.buttonStyle === 'soft' ? `${theme.accent}1a` : theme.accent};
      color: ${theme.buttonStyle === 'solid' ? theme.accentText : theme.accent};
      ${theme.buttonWidth === 'full' ? 'width: 100%;' : ''}
    }
    .af-btn-secondary { border: 1px solid ${theme.border}; background: ${theme.surface}; color: ${theme.ink}; }
    .af-btn:hover { opacity: 0.9; }
    .af-btn:active:not(:disabled) { transform: translateY(1px) scale(0.975); }
    .af-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .af-card-step-num { font-size: 12px; font-weight: 600; color: ${theme.muted}; margin-bottom: 10px; font-variant-numeric: tabular-nums; }
    .af-form-error { display: none; margin-top: 14px; padding: 10px 14px; border-radius: 10px; background: #fff5f5; border: 1px solid #fed7d7; color: #c53030; font-size: 13px; }
    .af-form-error.visible { display: block; }
    .af-done { padding: 10px 0; }
    .af-done-title { margin: 0 0 8px; font-family: ${theme.headingFont}; font-size: 24px; font-weight: 700; letter-spacing: ${theme.tracking}; }
    .af-done-body { margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: ${theme.muted}; }
    .af-star-row { display: flex; gap: 8px; }
    .af-star-btn { width: 44px; height: 44px; border-radius: 12px; border: 1px solid ${theme.border}; background: ${theme.surface}; color: #94a3b0; font-size: 20px; cursor: pointer; transition: border-color 140ms ease, color 140ms ease, transform 90ms ease; }
    .af-star-btn:active { transform: translateY(1px) scale(0.95); }
    .af-star-btn:hover, .af-star-btn.lit { border-color: ${theme.accent}; color: ${theme.accent}; }
    .af-powered {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      height: 42px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 0 16px;
      font-size: 12px;
      color: ${theme.muted};
      background: ${embedded ? '#ffffff' : 'rgba(238, 244, 246, 0.96)'};
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border-top: 1px solid ${theme.border};
      z-index: 40;
    }
    .af-powered a { color: ${theme.ink}; font-weight: 600; text-decoration: none; }
    .af-powered a:hover { text-decoration: underline; }
    ${theme.customCss}
  </style>
</head>
<body>
  <div class="af-shell">
    <div class="af-scroll-area" id="af-scroll-area">
      <main class="af-card" id="af-card">
        ${brandBannerHtml}
        <div class="af-card-body">
        ${formHeaderHtml}
        ${reviewGateHtml}
        <form id="af-public-form" class="${[reviewGateUrl ? 'af-hidden' : '', theme.labelAlign === 'left' ? 'af-align-left' : ''].filter(Boolean).join(' ')}" action="${escapeHtml(actionUrl)}" method="POST" enctype="multipart/form-data" novalidate>
          ${progressBarHtml}
          <input type="text" name="_gotcha" style="display:none !important" tabindex="-1" autocomplete="off" />
          <input type="hidden" id="af-rating-hidden" name="rating" value="" />
          ${bodyStepsHtml}
          <div id="af-review-summary" class="af-review-summary af-hidden"></div>
          <div id="af-form-error" class="af-form-error" role="alert"></div>
        </form>
        <div id="af-done-panel" class="af-done af-hidden" role="status">
          <h2 class="af-done-title" id="af-done-title">${escapeHtml(config.thankYou?.heading || 'Submission received')}</h2>
          <p class="af-done-body" id="af-done-body">${escapeHtml(config.thankYou?.body || 'Thank you for your response.')}</p>
          ${config.thankYou?.showFillAgain !== false ? `<button type="button" class="af-btn af-btn-secondary" id="af-reset-btn">Submit another response</button>` : ''}
        </div>
        </div>
      </main>
    </div>
    ${brandingFooterHtml}
  </div>

  <script>
    (function () {
      const CFG = ${JSON.stringify(publicCfg).replace(/</g, '\\u003c')};
      const SERVER_PREFILL = ${JSON.stringify(prefill).replace(/</g, '\\u003c')};
      const FORM_ID = ${JSON.stringify(form.id)};
      const FORM_NAME = ${JSON.stringify(form.name)};
      const IS_CARD = CFG.layout === 'card';
      const formEl = document.getElementById('af-public-form');
      const steps = Array.from(document.querySelectorAll('.af-step-pane'));
      const totalSteps = Math.max(1, steps.length);
      let currentStep = 0;

      function postHeight() {
        if (window.parent !== window) {
          const cardEl = document.getElementById('af-card');
          const poweredEl = document.querySelector('.af-powered');
          const cardH = cardEl ? cardEl.offsetHeight : document.body.scrollHeight;
          const footH = poweredEl ? poweredEl.offsetHeight : 0;
          const h = cardH + footH + 28;
          window.parent.postMessage({ type: 'askforms:resize', formId: FORM_ID, height: h }, '*');
          window.parent.postMessage({ type: 'formflow:resize', formId: FORM_ID, height: h }, '*');
        }
      }
      function postTheme() {
        if (window.parent !== window) {
          window.parent.postMessage(
            {
              type: 'askforms:theme',
              formId: FORM_ID,
              title: ${JSON.stringify(form.name || '')},
              headerBg: ${JSON.stringify(theme.headerBg)},
              headerText: ${JSON.stringify(theme.headerText)},
              logoUrl: ${JSON.stringify(theme.logoUrl || '')},
            },
            '*'
          );
        }
      }
      postTheme();
      window.addEventListener('load', function () {
        postHeight();
        postTheme();
      });
      window.addEventListener('resize', postHeight);

      // Signature pads
      document.querySelectorAll('[data-sig-canvas]').forEach((canvas) => {
        const fname = canvas.getAttribute('data-sig-canvas');
        const hiddenInput = document.getElementById('af_' + fname);
        const ph = document.querySelector('[data-sig-ph="' + fname + '"]');
        const ctx = canvas.getContext('2d');
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#14383e';
        let drawing = false;
        let hasInk = false;

        function pt(e) {
          const rect = canvas.getBoundingClientRect();
          const clientX = e.touches ? e.touches[0].clientX : e.clientX;
          const clientY = e.touches ? e.touches[0].clientY : e.clientY;
          return {
            x: ((clientX - rect.left) / rect.width) * canvas.width,
            y: ((clientY - rect.top) / rect.height) * canvas.height,
          };
        }
        function start(e) {
          drawing = true;
          const p = pt(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          if (ph) ph.style.display = 'none';
        }
        function move(e) {
          if (!drawing) return;
          e.preventDefault();
          const p = pt(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          hasInk = true;
        }
        function stop() {
          if (!drawing) return;
          drawing = false;
          if (hasInk && hiddenInput) hiddenInput.value = canvas.toDataURL('image/png');
        }
        canvas.addEventListener('pointerdown', start);
        canvas.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop);
        const clr = document.querySelector('[data-sig-clear="' + fname + '"]');
        if (clr) {
          clr.addEventListener('click', () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            hasInk = false;
            if (hiddenInput) hiddenInput.value = '';
            if (ph) ph.style.display = 'block';
          });
        }
      });

      // Input masking (@ letter, # digit, * alphanumeric)
      const MASK_RE = { '@': /[A-Za-z]/, '#': /[0-9]/, '*': /[A-Za-z0-9]/ };
      function applyMask(raw, mask) {
        let out = '', j = 0;
        for (let i = 0; i < mask.length && j < raw.length; i++) {
          const ch = mask[i], re = MASK_RE[ch];
          if (re) {
            while (j < raw.length && !re.test(raw[j])) j++;
            if (j < raw.length) out += raw[j++];
          } else {
            out += ch;
            if (raw[j] === ch) j++;
          }
        }
        return out;
      }
      document.querySelectorAll('[data-mask]').forEach((inp) => {
        const mask = inp.getAttribute('data-mask');
        inp.addEventListener('input', () => {
          inp.value = applyMask(inp.value, mask);
        });
      });

      // URL Prefill
      function applyPrefill() {
        const params = new URLSearchParams(window.location.search);
        const merged = { ...SERVER_PREFILL };
        params.forEach((v, k) => { merged[k] = v; });
        Object.entries(merged).forEach(([k, val]) => {
          const inputs = formEl.querySelectorAll('[name="' + CSS.escape(k) + '"]');
          if (inputs.length === 0) {
            const firstEl = formEl.querySelector('[name="' + CSS.escape(k + '__first') + '"]');
            const lastEl = formEl.querySelector('[name="' + CSS.escape(k + '__last') + '"]');
            if (firstEl || lastEl) {
              const parts = String(val ?? '').trim().split(/\\s+/).filter(Boolean);
              if (firstEl && merged[k + '__first'] === undefined && parts[0]) firstEl.value = parts[0];
              if (lastEl && merged[k + '__last'] === undefined && parts.length > 1) lastEl.value = parts.slice(1).join(' ');
            }
            return;
          }
          inputs.forEach((el) => {
            if (el.type === 'checkbox') {
              const list = String(val).split(',').map((s) => s.trim());
              el.checked = list.includes(el.value) || ['yes', 'true', '1'].includes(String(val).toLowerCase());
            } else if (el.type === 'radio') {
              el.checked = el.value === String(val);
            } else if (el.type !== 'file' && el.type !== 'hidden') {
              el.value = String(val);
            }
          });
        });
      }
      applyPrefill();

      function readFormValues() {
        const vals = {};
        for (const fld of CFG.fields) {
          if (['heading', 'paragraph', 'divider', 'page_break', 'file'].includes(fld.type)) continue;
          if (fld.type === 'fullname') {
            const f = (formEl.querySelector('[name="' + fld.name + '__first"]')?.value || '').trim();
            const l = (formEl.querySelector('[name="' + fld.name + '__last"]')?.value || '').trim();
            vals[fld.name + '__first'] = f;
            vals[fld.name + '__last'] = l;
            vals[fld.name] = (f + ' ' + l).trim();
          } else if (fld.type === 'address') {
            const parts = ['street', 'city', 'state', 'postcode', 'country'].map((sub) => {
              const v = (formEl.querySelector('[name="' + fld.name + '__' + sub + '"]')?.value || '').trim();
              vals[fld.name + '__' + sub] = v;
              return v;
            }).filter(Boolean);
            vals[fld.name] = parts.join(', ');
          } else if (fld.type === 'checkbox_group') {
            vals[fld.name] = Array.from(formEl.querySelectorAll('input[name="' + fld.name + '"]:checked')).map((c) => c.value);
          } else if (fld.type === 'radio') {
            const chk = formEl.querySelector('input[name="' + fld.name + '"]:checked');
            vals[fld.name] = chk ? chk.value : '';
          } else if (fld.type === 'checkbox') {
            const chk = formEl.querySelector('input[name="' + fld.name + '"]');
            vals[fld.name] = chk && chk.checked ? chk.value : '';
          } else {
            const el = formEl.querySelector('[name="' + fld.name + '"]');
            vals[fld.name] = el ? el.value : '';
          }
        }
        return vals;
      }

      function evalConditions() {
        const vals = readFormValues();
        const hidden = new Set(CFG.fields.filter((f) => f.hidden).map((f) => f.name));
        const showTargets = new Set(), showMatched = new Set(), hideMatched = new Set();
        const reqOverrides = new Map();
        let skipToPage = null, overrideRedirect = null, overrideThankYou = null;

        for (const c of (CFG.conditions || [])) {
          if (c.action === 'show' && c.target) showTargets.add(c.target);
        }
        for (const c of (CFG.conditions || [])) {
          const raw = Array.isArray(vals[c.ifField]) ? vals[c.ifField].join(', ') : String(vals[c.ifField] || '').trim();
          const low = raw.toLowerCase();
          const exp = String(c.value || '').trim();
          const expLow = exp.toLowerCase();
          let ok = false;
          if (c.operator === 'equals') ok = low === expLow;
          else if (c.operator === 'not_equals') ok = low !== expLow;
          else if (c.operator === 'contains') ok = expLow !== '' && low.includes(expLow);
          else if (c.operator === 'not_contains') ok = expLow === '' || !low.includes(expLow);
          else if (c.operator === 'empty') ok = raw.length === 0;
          else if (c.operator === 'not_empty') ok = raw.length > 0;
          else if (c.operator === 'gt') ok = Number.isFinite(Number(raw)) && Number(raw) > Number(exp);
          else if (c.operator === 'lt') ok = Number.isFinite(Number(raw)) && Number(raw) < Number(exp);

          if (c.action === 'show') { if (ok) showMatched.add(c.target); continue; }
          if (!ok) continue;
          if (c.action === 'hide') hideMatched.add(c.target);
          else if (c.action === 'require') reqOverrides.set(c.target, true);
          else if (c.action === 'unrequire') reqOverrides.set(c.target, false);
          else if (c.action === 'skip_page' && skipToPage === null) skipToPage = c.target === 'submit' ? 'submit' : Number(c.target);
          else if (c.action === 'redirect' && !overrideRedirect) overrideRedirect = c.target;
          else if (c.action === 'thank_you' && !overrideThankYou) overrideThankYou = c.target;
        }
        showTargets.forEach((t) => { if (showMatched.has(t)) hidden.delete(t); else hidden.add(t); });
        hideMatched.forEach((t) => hidden.add(t));

        CFG.fields.forEach((fld) => {
          const wrap = formEl.querySelector('[data-field-wrap="' + fld.name + '"]');
          if (!wrap) return;
          const isHidden = hidden.has(fld.name);
          wrap.classList.toggle('af-field-hidden', isHidden);
          wrap.querySelectorAll('input,select,textarea').forEach((inp) => { inp.disabled = isHidden; });
          const isReq = reqOverrides.has(fld.name) ? reqOverrides.get(fld.name) : Boolean(fld.required);
          wrap.setAttribute('data-required', isReq ? '1' : '0');
          const star = wrap.querySelector('.af-req');
          if (star) star.style.display = isReq ? 'inline' : 'none';
        });
        postHeight();
        return { hidden, reqOverrides, skipToPage, overrideRedirect, overrideThankYou };
      }

      formEl.addEventListener('input', evalConditions);
      formEl.addEventListener('change', evalConditions);
      let latestLogic = evalConditions();

      function showStep(idx) {
        currentStep = Math.max(0, Math.min(totalSteps - 1, idx));
        steps.forEach((s, i) => s.classList.toggle('af-hidden', i !== currentStep));
        const pct = Math.round(((currentStep + 1) / totalSteps) * 100);
        const lbl = document.getElementById('af-progress-label');
        const pctEl = document.getElementById('af-progress-pct');
        const fill = document.getElementById('af-progress-fill');
        if (lbl) lbl.textContent = (IS_CARD ? 'Question ' : 'Step ') + (currentStep + 1) + ' of ' + totalSteps;
        if (pctEl) pctEl.textContent = pct + '%';
        if (fill) fill.style.width = pct + '%';
        postHeight();
      }

      function validateStep(stepEl) {
        latestLogic = evalConditions();
        const vals = readFormValues();
        let valid = true;
        stepEl.querySelectorAll('.af-field-error').forEach((e) => { e.textContent = ''; e.classList.remove('visible'); });

        const wraps = Array.from(stepEl.querySelectorAll('[data-field-wrap]'));
        for (const wrap of wraps) {
          if (wrap.classList.contains('af-field-hidden')) continue;
          const name = wrap.getAttribute('data-field-wrap');
          const fld = CFG.fields.find((f) => f.name === name);
          if (!fld || ['heading', 'paragraph', 'divider', 'page_break'].includes(fld.type)) continue;
          const isReq = wrap.getAttribute('data-required') === '1';
          const errBox = wrap.querySelector('[data-error-for="' + name + '"]');
          let msg = '';

          if (fld.type === 'file') {
            const fInput = wrap.querySelector('input[type="file"]');
            const file = fInput?.files?.[0];
            if (isReq && !file) msg = fld.label + ' is required.';
            else if (file && file.size > (fld.fileMaxMb || 5) * 1024 * 1024) msg = 'File exceeds ' + (fld.fileMaxMb || 5) + ' MB limit.';
          } else if (fld.type === 'fullname') {
            if (isReq && (!vals[name + '__first'] || !vals[name + '__last'])) msg = 'Please enter both first and last name.';
          } else {
            const raw = vals[name];
            const str = Array.isArray(raw) ? raw.join(', ') : String(raw || '').trim();
            if (isReq && !str) msg = fld.label + ' is required.';
            else if (str) {
              if (fld.type === 'email' && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(str)) msg = 'Enter a valid email address.';
              else if (fld.mask && str.length !== fld.mask.length) msg = 'Must match format ' + fld.mask;
              else if (fld.validation?.preset === 'url') {
                try { const u = new URL(str); if (u.protocol !== 'http:' && u.protocol !== 'https:') msg = 'Enter a valid URL.'; }
                catch { msg = 'Enter a valid URL.'; }
              } else if (fld.validation?.preset === 'numeric' && !/^-?\\d+(?:\\.\\d+)?$/.test(str)) msg = 'Enter a valid number.';
              else if (fld.validation?.preset === 'regex' && fld.validation.pattern) {
                try { if (!new RegExp(fld.validation.pattern).test(str)) msg = 'Invalid format.'; } catch {}
              }
            }
          }

          if (msg && errBox) {
            errBox.textContent = msg;
            errBox.classList.add('visible');
            valid = false;
          }
        }
        postHeight();
        return valid;
      }

      formEl.addEventListener('click', (e) => {
        if (e.target.closest('[data-step-next]')) {
          if (!validateStep(steps[currentStep])) return;
          if (latestLogic.skipToPage === 'submit') {
            showStep(totalSteps - 1);
            return;
          }
          if (typeof latestLogic.skipToPage === 'number' && latestLogic.skipToPage > currentStep + 1) {
            showStep(latestLogic.skipToPage - 1);
            return;
          }
          // In Card mode, auto-skip cards whose single field is conditionally hidden
          let nextIdx = currentStep + 1;
          while (IS_CARD && nextIdx < totalSteps - 1) {
            const fName = steps[nextIdx].getAttribute('data-card-field');
            if (!latestLogic.hidden.has(fName)) break;
            nextIdx++;
          }
          showStep(nextIdx);
        }
        if (e.target.closest('[data-step-prev]')) {
          let prevIdx = currentStep - 1;
          while (IS_CARD && prevIdx > 0) {
            const fName = steps[prevIdx].getAttribute('data-card-field');
            if (!latestLogic.hidden.has(fName)) break;
            prevIdx--;
          }
          showStep(prevIdx);
        }
      });

      if (IS_CARD) {
        formEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'submit') {
            const nextBtn = steps[currentStep]?.querySelector('[data-step-next]');
            if (nextBtn) {
              e.preventDefault();
              nextBtn.click();
            }
          }
        });
      }

      // Optional star review gate
      const stars = document.querySelectorAll('[data-star]');
      stars.forEach((s) => {
        s.addEventListener('click', () => {
          const val = Number(s.getAttribute('data-star'));
          stars.forEach((b) => b.classList.toggle('lit', Number(b.getAttribute('data-star')) <= val));
          document.getElementById('af-review-gate')?.classList.add('af-hidden');
          if (val >= 4) {
            document.getElementById('af-review-positive')?.classList.remove('af-hidden');
          } else {
            const rHidden = document.getElementById('af-rating-hidden');
            if (rHidden) rHidden.value = val + ' / 5 stars';
            formEl.classList.remove('af-hidden');
          }
          postHeight();
        });
      });

      // Survey Star Rating & Numeric Scale interactive controls
      document.querySelectorAll('[data-rating-field]').forEach((group) => {
        const fname = group.getAttribute('data-rating-field');
        const hidden = formEl.querySelector('input[type="hidden"][name="' + fname + '"]');
        const btns = Array.from(group.querySelectorAll('[data-rate-val]'));
        if (hidden && hidden.value) {
          const cur = Number(hidden.value);
          btns.forEach((b) => b.classList.toggle('lit', Number(b.getAttribute('data-rate-val')) <= cur));
        }
        btns.forEach((btn) => {
          btn.addEventListener('click', () => {
            const val = Number(btn.getAttribute('data-rate-val'));
            if (hidden) hidden.value = String(val);
            btns.forEach((b) => b.classList.toggle('lit', Number(b.getAttribute('data-rate-val')) <= val));
            evalConditions();
          });
        });
      });

      document.querySelectorAll('[data-scale-field]').forEach((wrap) => {
        const fname = wrap.getAttribute('data-scale-field');
        const hidden = formEl.querySelector('input[type="hidden"][name="' + fname + '"]');
        const btns = Array.from(wrap.querySelectorAll('[data-scale-val]'));
        if (hidden && hidden.value) {
          const cur = Number(hidden.value);
          btns.forEach((b) => b.classList.toggle('lit', Number(b.getAttribute('data-scale-val')) === cur));
        }
        btns.forEach((btn) => {
          btn.addEventListener('click', () => {
            const val = Number(btn.getAttribute('data-scale-val'));
            if (hidden) hidden.value = String(val);
            btns.forEach((b) => b.classList.toggle('lit', Number(b.getAttribute('data-scale-val')) === val));
            evalConditions();
          });
        });
      });

      const formErr = document.getElementById('af-form-error');
      const donePanel = document.getElementById('af-done-panel');
      const reviewSummaryEl = document.getElementById('af-review-summary');
      let awaitingConfirm = false;

      formEl.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (formErr) { formErr.textContent = ''; formErr.classList.remove('visible'); }
        if (!validateStep(steps[currentStep])) return;

        if (CFG.reviewBeforeSubmit && !awaitingConfirm && reviewSummaryEl) {
          const vals = readFormValues();
          const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const rows = CFG.fields
            .filter((fld) => !['heading', 'paragraph', 'divider', 'page_break'].includes(fld.type) && !latestLogic.hidden.has(fld.name))
            .map((fld) => {
              const raw = vals[fld.name];
              const disp = Array.isArray(raw) ? raw.join(', ') : String(raw || '').trim() || '-';
              return '<div class="af-review-row"><strong>' + esc(fld.label) + '</strong><span>' + esc(disp) + '</span></div>';
            })
            .join('');
          reviewSummaryEl.innerHTML =
            '<h3>Review your answers</h3>' +
            rows +
            '<div class="af-step-actions" style="margin-top:14px;">' +
            '<button type="button" class="af-btn af-btn-secondary" id="af-review-back">Edit Answers</button>' +
            '<button type="button" class="af-btn af-btn-primary" id="af-review-confirm">Confirm &amp; ' + esc(CFG.submitLabel || 'Submit') + '</button>' +
            '</div>';
          steps.forEach((s) => s.classList.add('af-hidden'));
          reviewSummaryEl.classList.remove('af-hidden');
          awaitingConfirm = true;
          document.getElementById('af-review-back')?.addEventListener('click', () => {
            awaitingConfirm = false;
            reviewSummaryEl.classList.add('af-hidden');
            showStep(currentStep);
          });
          document.getElementById('af-review-confirm')?.addEventListener('click', () => {
            formEl.requestSubmit();
          });
          postHeight();
          return;
        }
        awaitingConfirm = false;

        const btn = document.getElementById('af-submit-btn');
        const origLabel = btn ? btn.textContent : 'Send';
        if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }

        try {
          const fd = new FormData(formEl);
          const res = await fetch(formEl.action, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: fd,
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok) {
            const firstErr = data.errors?.[0]?.message || data.error || 'Unable to submit form.';
            if (formErr) { formErr.textContent = firstErr; formErr.classList.add('visible'); }
            return;
          }

          if (window.parent !== window) {
            window.parent.postMessage({
              type: 'askforms:submitted',
              formId: FORM_ID,
              formName: FORM_NAME,
              submissionId: data.submissionId,
              createdAt: new Date().toISOString(),
            }, '*');
          }

          if (data.redirectUrl) {
            window.top.location.href = data.redirectUrl;
            return;
          }

          const titleEl = document.getElementById('af-done-title');
          const bodyEl = document.getElementById('af-done-body');
          if (titleEl && data.thankYouHeading) titleEl.textContent = data.thankYouHeading;
          if (bodyEl && data.thankYouBody) bodyEl.textContent = data.thankYouBody;

          formEl.classList.add('af-hidden');
          reviewSummaryEl?.classList.add('af-hidden');
          donePanel?.classList.remove('af-hidden');
          formEl.reset();
          document.querySelectorAll('.af-rate-star.lit, .af-scale-btn.lit').forEach((el) => el.classList.remove('lit'));
          postHeight();
        } catch {
          if (formErr) { formErr.textContent = 'Network error. Please try again.'; formErr.classList.add('visible'); }
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = origLabel; }
        }
      });

      document.getElementById('af-reset-btn')?.addEventListener('click', () => {
        donePanel?.classList.add('af-hidden');
        reviewSummaryEl?.classList.add('af-hidden');
        formEl.classList.remove('af-hidden');
        showStep(0);
        evalConditions();
      });
    })();
  </script>
</body>
</html>`;
}

export function renderThanksPage(form, workspace = {}, customHeading = '', customBody = '') {
  const theme = resolveTheme(workspace);
  const cfg = form ? normalizeFormConfig(form) : null;
  const heading = customHeading || cfg?.thankYou?.heading || workspace.thanks_heading || 'Submission received';
  const body = customBody || cfg?.thankYou?.body || workspace.thanks_body || 'Thank you for your response. Your details have been forwarded directly to our team.';
  const returnHref = workspace.website_url || 'javascript:history.back()';
  const returnLabel = workspace.website_url ? `Return to ${theme.brandName}` : 'Go back';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${theme.logoUrl ? `<link rel="icon" href="${escapeHtml(theme.logoUrl)}" />` : '<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />\n  <link rel="alternate icon" href="/favicon.ico?v=3" />'}
  <title>${escapeHtml(heading)} | ${escapeHtml(theme.brandName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${GOOGLE_FONTS_LINK}" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: ${theme.bg}; color: ${theme.ink}; font-family: ${theme.bodyFont}; }
    .card { width: 100%; max-width: 480px; background: ${theme.surface}; border: 1px solid ${theme.border}; border-radius: ${theme.cardRadius}; padding: 34px; box-shadow: 0 8px 24px rgba(20, 56, 62, 0.06); }
    .check { width: 40px; height: 40px; border-radius: 999px; background: #e6fffa; color: #0f766e; display: grid; place-items: center; margin-bottom: 18px; }
    h1 { margin: 0 0 10px; font-family: ${theme.headingFont}; font-size: 26px; font-weight: 700; letter-spacing: ${theme.tracking}; }
    p { margin: 0 0 24px; font-size: 15px; line-height: 1.6; color: ${theme.muted}; }
    .btn { display: inline-flex; align-items: center; padding: 11px 22px; border-radius: ${theme.buttonRadius}; background: ${theme.accent}; color: ${theme.accentText}; font-size: 14px; font-weight: 600; text-decoration: none; }
  </style>
</head>
<body>
  <main class="card">
    <div class="check" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
    </div>
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(body)}</p>
    <a class="btn" href="${escapeHtml(returnHref)}">${escapeHtml(returnLabel)}</a>
  </main>
</body>
</html>`;
}
