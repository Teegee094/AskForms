import { escapeHtml, isDemoMode } from '../api.js?v=16';
import { icons } from '../icons.js?v=7';
import {
  DESIGN_THEME_PRESETS,
  FIELD_TYPE_LABELS,
  MASK_PRESETS,
  PALETTE_GROUPS,
  PREDEFINED_OPTION_SETS,
  VALIDATION_PRESETS,
} from './catalog.js?v=2';

function iconForFieldType(type) {
  switch (type) {
    case 'fullname': return icons.user;
    case 'email': return icons.mail;
    case 'phone': return icons.phone;
    case 'address': return icons.mapPin;
    case 'date': return icons.calendar;
    case 'time': return icons.clock;
    case 'text': return icons.type;
    case 'textarea': return icons.alignLeft;
    case 'number': return icons.hash;
    case 'dropdown': return icons.chevronDown;
    case 'radio': return icons.circleDot;
    case 'checkbox_group':
    case 'checkbox': return icons.checkSquare;
    case 'file': return icons.upload;
    case 'signature': return icons.pen;
    case 'rating': return icons.star;
    case 'scale': return icons.gauge;
    case 'heading': return icons.heading;
    case 'paragraph': return icons.pilcrow;
    case 'divider': return icons.minus;
    case 'page_break': return icons.scissors;
    default: return icons.sliders;
  }
}

export function buildClientPreviewDoc(form, cfg = {}, ws = {}, options = {}) {
  const design = cfg.design || {};
  const previewStyle = options.previewStyle || 'hosted';
  const accent = design.accentColor || ws.accent_color || '#14383e';
  const accentText = design.accentTextColor || ws.accent_text_color || '#ffffff';
  const bg = design.bgColor || ws.bg_color || '#eef4f6';
  const surface = design.surfaceColor || ws.surface_color || '#ffffff';
  const maxWidth =
    design.formWidth === 'compact' ? '520px' : design.formWidth === 'wide' ? '780px' : '640px';
  const inputStyle = design.inputStyle || 'outlined';
  const isLeft = design.labelAlign === 'left';
  const radiusPreset = design.radiusPreset || ws.radius_preset || 'balanced';
  const cardRadius = radiusPreset === 'sharp' ? '8px' : radiusPreset === 'soft' ? '22px' : '16px';
  const inpRadius = radiusPreset === 'sharp' ? '6px' : radiusPreset === 'soft' ? '12px' : '10px';
  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
  const conditions = Array.isArray(cfg.conditions) ? cfg.conditions.filter((c) => c && c.enabled !== false) : [];
  const isCard = cfg.layout === 'card';
  const reviewBeforeSubmit = Boolean(cfg.reviewBeforeSubmit);
  const ty = cfg.thankYou || {};
  const customCss = String(design.customCss || '').replace(/<\/style/gi, '/* blocked */');
  const brandName = ws.brand_name || 'AskForms';

  const renderControl = (f) => {
    const span = isCard ? '12' : f.shrink === 'half' ? '6' : f.shrink === 'third' ? '4' : '12';
    const key = escapeHtml(f.name || f.id || 'field');
    if (f.type === 'heading') {
      return `<div class="c-12 pv-field" data-field="${key}" data-type="heading"><h3 style="margin:8px 0 2px;font-size:16px;">${escapeHtml(f.label)}</h3>${f.sublabel ? `<p style="margin:2px 0 0;font-size:12.5px;color:#5f737d;">${escapeHtml(f.sublabel)}</p>` : ''}</div>`;
    }
    if (f.type === 'paragraph') {
      return `<div class="c-12 pv-field" data-field="${key}" data-type="paragraph"><p style="margin:0;font-size:13px;color:#5f737d;">${escapeHtml(f.content || f.label)}</p></div>`;
    }
    if (f.type === 'divider') {
      return `<div class="c-12 pv-field" data-field="${key}" data-type="divider"><hr style="border:0;border-top:1px solid #d8e3e8;margin:4px 0;"/></div>`;
    }

    const reqMark = `<span class="req-star" style="color:#c53030;${f.required ? '' : 'display:none;'}"> *</span>`;
    const tipHtml = f.hoverText ? ` <span class="tip-badge" title="${escapeHtml(f.hoverText)}">?</span>` : '';
    const subHtml = f.sublabel ? `<div class="sublbl">${escapeHtml(f.sublabel)}</div>` : '';
    const maskAttr = f.mask ? ` data-mask="${escapeHtml(f.mask)}"` : '';
    const roAttr = f.readOnly ? ' readonly' : '';
    const defVal = escapeHtml(f.defaultValue || '');

    let inputHtml = `<input class="inp" type="text" name="${key}" value="${defVal}" placeholder="${escapeHtml(f.placeholder || f.mask || '')}"${maskAttr}${roAttr} />`;
    if (f.type === 'email') {
      inputHtml = `<input class="inp" type="email" name="${key}" value="${defVal}" placeholder="${escapeHtml(f.placeholder || 'alex@company.com.au')}"${roAttr} />`;
    } else if (f.type === 'phone') {
      inputHtml = `<input class="inp" type="tel" name="${key}" value="${defVal}" placeholder="${escapeHtml(f.placeholder || f.mask || '0412 345 678')}"${maskAttr}${roAttr} />`;
    } else if (f.type === 'number') {
      inputHtml = `<input class="inp" type="number" name="${key}" value="${defVal}" placeholder="${escapeHtml(f.placeholder || '')}"${roAttr} />`;
    } else if (f.type === 'textarea') {
      inputHtml = `<textarea class="inp" rows="3" name="${key}" placeholder="${escapeHtml(f.placeholder || '')}"${roAttr}>${defVal}</textarea>`;
    } else if (f.type === 'fullname') {
      inputHtml = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input class="inp" type="text" name="${key}_first" placeholder="First name"${roAttr} /><input class="inp" type="text" name="${key}_last" placeholder="Last name"${roAttr} /></div>`;
    } else if (f.type === 'address') {
      inputHtml = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input class="inp" style="grid-column:span 2;" name="${key}_street" placeholder="Street address"${roAttr} /><input class="inp" name="${key}_city" placeholder="Suburb / City"${roAttr} /><input class="inp" name="${key}_state" placeholder="State & Postcode"${roAttr} /></div>`;
    } else if (f.type === 'dropdown') {
      inputHtml = `<select class="inp" name="${key}"><option value="">${escapeHtml(f.placeholder || 'Select an option...')}</option>${(f.options || []).map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join('')}</select>`;
    } else if (f.type === 'radio' || f.type === 'checkbox_group') {
      const t = f.type === 'radio' ? 'radio' : 'checkbox';
      const cols = f.spreadColumns === 3 ? 'repeat(3,1fr)' : f.spreadColumns === 2 ? 'repeat(2,1fr)' : '1fr';
      const opts = (f.options || []).map(
        (o) => `<label class="choice-opt"><input type="${t}" name="${key}" value="${escapeHtml(o)}" /><span>${escapeHtml(o)}</span></label>`
      );
      if (f.allowOther) {
        opts.push(
          `<label class="choice-opt choice-other-wrap"><input type="${t}" name="${key}" value="__other__" data-other-toggle="${key}" /><span>Other:</span><input type="text" class="inp other-inp" name="${key}_other" placeholder="Please specify..." /></label>`
        );
      }
      inputHtml = `<div style="display:grid;grid-template-columns:${cols};gap:6px;">${opts.join('')}</div>`;
    } else if (f.type === 'checkbox') {
      return `<div class="c-${span} pv-field" data-field="${key}" data-type="checkbox" data-req="${f.required ? '1' : '0'}" data-hidden-init="${f.hidden ? '1' : '0'}"><label class="choice-opt"><input type="checkbox" name="${key}" value="Yes" /><span>${escapeHtml(f.label)}${reqMark}</span></label><div class="fld-err"></div></div>`;
    } else if (f.type === 'rating') {
      inputHtml = `<div class="star-group" data-star-field="${key}"><input type="hidden" name="${key}" value="" />${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn" data-star-val="${n}" aria-label="${n} stars">&#9733;</button>`).join('')}</div>`;
    } else if (f.type === 'scale') {
      const max = Math.max(3, Math.min(10, Number(f.scaleMax) || 5));
      inputHtml = `<div class="scale-group" data-scale-field="${key}"><input type="hidden" name="${key}" value="" /><div style="display:flex;gap:5px;">${Array.from({ length: max }, (_, idx) => `<button type="button" class="scale-btn" data-scale-val="${idx + 1}">${idx + 1}</button>`).join('')}</div><div style="display:flex;justify-content:space-between;font-size:11px;color:#5f737d;margin-top:4px;"><span>${escapeHtml(f.scaleMinLabel || 'Not at all')}</span><span>${escapeHtml(f.scaleMaxLabel || 'Extremely')}</span></div></div>`;
    } else if (f.type === 'file') {
      inputHtml = `<label class="file-drop"><input type="file" name="${key}" style="display:none;" ${f.fileAccept ? `accept="${escapeHtml(f.fileAccept)}"` : ''} /><span class="file-drop-lbl">Choose file (Max ${Number(f.fileMaxMb || 5)} MB)</span></label>`;
    } else if (f.type === 'signature') {
      inputHtml = `<div class="sig-wrap" data-sig-field="${key}"><input type="hidden" name="${key}" value="" /><canvas class="sig-canvas" width="560" height="120"></canvas><div class="sig-bar"><span>Draw your signature above</span><button type="button" class="sig-clear">Clear</button></div></div>`;
    } else if (f.type === 'date' || f.type === 'time') {
      inputHtml = `<input class="inp" type="${f.type}" name="${key}" value="${defVal}"${roAttr} />`;
    }

    return `<div class="c-${span} fld-row pv-field" data-field="${key}" data-type="${escapeHtml(f.type)}" data-req="${f.required ? '1' : '0'}" data-hidden-init="${f.hidden ? '1' : '0'}"><label class="lbl">${escapeHtml(f.label)}${tipHtml}${reqMark}</label><div class="ctrl">${subHtml}${inputHtml}<div class="fld-err"></div></div></div>`;
  };

  const visibleFields = fields.filter((f) => f.type !== 'page_break');
  const runtimeMeta = JSON.stringify({
    formName: form.name || 'Form',
    isCard,
    reviewBeforeSubmit,
    submitLabel: cfg.submitLabel || 'Send enquiry',
    thankYou: {
      heading: ty.heading || 'Submission received',
      body: ty.body || 'Thank you. Your submission was validated cleanly.',
      showFillAgain: ty.showFillAgain !== false,
    },
    fields: visibleFields.map((f) => ({
      name: f.name || f.id || 'field',
      label: f.label || f.name || 'Field',
      type: f.type,
      required: Boolean(f.required),
      hidden: Boolean(f.hidden),
      validation: f.validation || {},
    })),
    conditions,
  }).replace(/<\/script/gi, '<\\/script');

  const formCardHtml = `
    <div class="card" id="pv-card">
      <div id="pv-form-view">
        <h2 style="margin:0 0 4px;font-size:20px;">${escapeHtml(form.name)}</h2>
        ${cfg.description ? `<p style="margin:0 0 16px;font-size:13px;color:#5f737d;">${escapeHtml(cfg.description)}</p>` : '<div style="height:12px;"></div>'}
        ${isCard ? `<div class="card-progress-bar"><div class="card-progress-fill" id="pv-prog" style="width:10%"></div></div><div id="pv-step-label" style="font-size:11.5px;color:#5f737d;font-weight:600;margin-bottom:12px;"></div>` : ''}
        <form id="pv-form" novalidate>
          <div class="grid" id="pv-grid">${visibleFields.map(renderControl).join('')}</div>
          <div id="pv-review-box" style="display:none;margin-top:12px;"></div>
          <div id="pv-form-err" class="form-err" style="display:none;"></div>
          <div class="pv-actions">
            <button type="button" id="pv-prev" class="btn-sec" style="display:none;">Back</button>
            <button type="button" id="pv-next" class="btn" style="display:none;">Next</button>
            <button type="submit" id="pv-submit" class="btn">${escapeHtml(cfg.submitLabel || 'Send enquiry')}</button>
          </div>
        </form>
      </div>
      <div id="pv-thanks-view" style="display:none;text-align:center;padding:18px 8px;">
        <div class="ty-badge">&#10003;</div>
        <h2 id="pv-ty-heading" style="margin:0 0 8px;font-size:21px;"></h2>
        <p id="pv-ty-body" style="margin:0 auto 14px;max-width:440px;font-size:13.5px;color:#5f737d;line-height:1.55;"></p>
        <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#eef4f6;color:#3e525c;font-size:11.5px;font-weight:600;margin-bottom:16px;">Interactive Preview · Validated locally (zero data stored)</div>
        <div><button type="button" id="pv-reset-btn" class="btn-sec">Submit another response</button></div>
      </div>
    </div>
  `;

  const mockHostNav = `
    <div class="host-nav">
      <div class="host-brand">${escapeHtml(brandName)}</div>
      <div class="host-links"><span>Services</span><span>About</span><span>Contact</span></div>
    </div>
  `;

  let stageHtml = formCardHtml;
  if (previewStyle === 'inline') {
    stageHtml = `
      <div class="host-page">
        ${mockHostNav}
        <div class="host-hero">
          <div class="host-hero-title">Get in touch with our team</div>
          <div class="host-hero-sub">Embedded directly inside your website container with responsive auto-height.</div>
        </div>
        <div class="host-embed-slot">${formCardHtml}</div>
      </div>
    `;
  } else if (previewStyle === 'drawer') {
    stageHtml = `
      <div class="host-overlay-stage">
        <div class="host-bg-page">
          ${mockHostNav}
          <div class="host-bg-content">
            <div class="host-skel-h"></div>
            <div class="host-skel-p"></div>
            <div class="host-skel-p short"></div>
            <div class="host-skel-grid"><div></div><div></div><div></div></div>
          </div>
        </div>
        <div class="host-dim"></div>
        <aside class="host-drawer">
          <div class="host-drawer-top">
            <span style="font-size:12px;font-weight:700;color:#5f737d;">Slide-Over Drawer Preview</span>
            <span class="host-close-x">&times;</span>
          </div>
          <div class="host-drawer-scroll">${formCardHtml}</div>
        </aside>
      </div>
    `;
  } else if (previewStyle === 'popover') {
    stageHtml = `
      <div class="host-overlay-stage">
        <div class="host-bg-page">
          ${mockHostNav}
          <div class="host-bg-content">
            <div class="host-skel-h"></div>
            <div class="host-skel-p"></div>
            <div class="host-skel-p short"></div>
            <div class="host-skel-grid"><div></div><div></div><div></div></div>
          </div>
        </div>
        <div class="host-popover-wrap">
          <div class="host-popover-box">
            <div class="host-drawer-top">
              <span style="font-size:12px;font-weight:700;color:#5f737d;">Floating Popover Preview</span>
              <span class="host-close-x">&times;</span>
            </div>
            <div class="host-popover-scroll">${formCardHtml}</div>
          </div>
          <div class="host-launcher-pill">${escapeHtml(form.name)}</div>
        </div>
      </div>
    `;
  }

  const inpBg = inputStyle === 'filled' ? '#f4f7f9' : inputStyle === 'underline' ? 'transparent' : '#ffffff';
  const inpBorder = inputStyle === 'underline' ? 'border:0;border-bottom:1.5px solid #c5d4dc;border-radius:0;' : `border:1px solid #d8e3e8;border-radius:${inpRadius};`;

  const runtimeScript = `
    (function(){
      var CFG = ${runtimeMeta};
      var form = document.getElementById('pv-form');
      if (!form) return;
      var fieldEls = Array.prototype.slice.call(form.querySelectorAll('.pv-field'));
      var prevBtn = document.getElementById('pv-prev');
      var nextBtn = document.getElementById('pv-next');
      var submitBtn = document.getElementById('pv-submit');
      var stepLbl = document.getElementById('pv-step-label');
      var progBar = document.getElementById('pv-prog');
      var formErr = document.getElementById('pv-form-err');
      var reviewBox = document.getElementById('pv-review-box');
      var formView = document.getElementById('pv-form-view');
      var thanksView = document.getElementById('pv-thanks-view');
      var resetBtn = document.getElementById('pv-reset-btn');
      var stepIdx = 0;
      var inReview = false;
      var fieldMap = {};
      CFG.fields.forEach(function(f){ fieldMap[f.name] = f; });

      var showTargets = {};
      CFG.conditions.forEach(function(c){
        if (c.action === 'show' && c.target) showTargets[c.target] = true;
      });

      function getFieldVal(name) {
        var f = fieldMap[name];
        if (!f) return '';
        if (f.type === 'fullname') {
          var a = (form.querySelector('[name="' + name + '_first"]') || {}).value || '';
          var b = (form.querySelector('[name="' + name + '_last"]') || {}).value || '';
          return (a.trim() + ' ' + b.trim()).trim();
        }
        if (f.type === 'address') {
          var s = (form.querySelector('[name="' + name + '_street"]') || {}).value || '';
          var c = (form.querySelector('[name="' + name + '_city"]') || {}).value || '';
          var st = (form.querySelector('[name="' + name + '_state"]') || {}).value || '';
          return [s.trim(), c.trim(), st.trim()].filter(Boolean).join(', ');
        }
        if (f.type === 'radio') {
          var ch = form.querySelector('input[type="radio"][name="' + name + '"]:checked');
          if (!ch) return '';
          if (ch.value === '__other__') {
            var ov = (form.querySelector('[name="' + name + '_other"]') || {}).value || '';
            return ov.trim() || 'Other';
          }
          return ch.value;
        }
        if (f.type === 'checkbox_group') {
          var vals = [];
          form.querySelectorAll('input[type="checkbox"][name="' + name + '"]:checked').forEach(function(el){
            if (el.value === '__other__') {
              var ov = (form.querySelector('[name="' + name + '_other"]') || {}).value || '';
              vals.push(ov.trim() || 'Other');
            } else vals.push(el.value);
          });
          return vals.join(', ');
        }
        if (f.type === 'checkbox') {
          var cb = form.querySelector('input[type="checkbox"][name="' + name + '"]');
          return cb && cb.checked ? 'Yes' : '';
        }
        if (f.type === 'file') {
          var fi = form.querySelector('input[type="file"][name="' + name + '"]');
          return fi && fi.files && fi.files[0] ? fi.files[0].name : '';
        }
        var el = form.querySelector('[name="' + name + '"]');
        return el ? String(el.value || '').trim() : '';
      }

      function matchCond(c) {
        var actual = getFieldVal(c.ifField).toLowerCase();
        var expected = String(c.value || '').trim().toLowerCase();
        switch (c.operator) {
          case 'equals': return actual === expected;
          case 'not_equals': return actual !== expected;
          case 'contains': return expected !== '' && actual.indexOf(expected) !== -1;
          case 'not_contains': return expected === '' || actual.indexOf(expected) === -1;
          case 'empty': return actual === '';
          case 'not_empty': return actual !== '';
          case 'gt': return Number(actual) > Number(expected);
          case 'lt': return Number(actual) < Number(expected);
          default: return false;
        }
      }

      function evalLogic() {
        var hiddenMap = {};
        var reqMap = {};
        CFG.fields.forEach(function(f){
          hiddenMap[f.name] = Boolean(f.hidden || showTargets[f.name]);
          reqMap[f.name] = Boolean(f.required);
        });
        var tyOverride = '';
        CFG.conditions.forEach(function(c){
          if (!matchCond(c)) return;
          if (c.action === 'show' && c.target) hiddenMap[c.target] = false;
          else if (c.action === 'hide' && c.target) hiddenMap[c.target] = true;
          else if (c.action === 'require' && c.target) reqMap[c.target] = true;
          else if (c.action === 'unrequire' && c.target) reqMap[c.target] = false;
          else if (c.action === 'thank_you' && c.target) tyOverride = c.target;
        });

        fieldEls.forEach(function(el){
          var n = el.dataset.field;
          var isHid = Boolean(hiddenMap[n]);
          el.dataset.logicHidden = isHid ? '1' : '0';
          el.dataset.dynReq = reqMap[n] ? '1' : '0';
          var star = el.querySelector('.req-star');
          if (star) star.style.display = reqMap[n] ? '' : 'none';
          if (!CFG.isCard) {
            el.style.display = isHid ? 'none' : '';
          }
        });
        return { hiddenMap: hiddenMap, reqMap: reqMap, tyOverride: tyOverride };
      }

      function getVisibleSteps() {
        return fieldEls.filter(function(el){ return el.dataset.logicHidden !== '1'; });
      }

      function syncCardView() {
        if (!CFG.isCard) {
          if (prevBtn) prevBtn.style.display = inReview ? '' : 'none';
          if (nextBtn) nextBtn.style.display = 'none';
          if (submitBtn) {
            submitBtn.style.display = '';
            submitBtn.textContent = inReview ? 'Confirm & Submit' : (CFG.reviewBeforeSubmit ? 'Review Answers' : CFG.submitLabel);
          }
          return;
        }
        var vis = getVisibleSteps();
        if (vis.length === 0) return;
        if (stepIdx >= vis.length) stepIdx = vis.length - 1;
        if (stepIdx < 0) stepIdx = 0;
        fieldEls.forEach(function(el){ el.style.display = 'none'; });
        if (!inReview) {
          vis[stepIdx].style.display = '';
        }
        if (stepLbl) stepLbl.textContent = inReview ? 'Review your answers' : ('Question ' + (stepIdx + 1) + ' of ' + vis.length);
        if (progBar) progBar.style.width = (inReview ? 100 : Math.round(((stepIdx + 1) / vis.length) * 100)) + '%';
        if (prevBtn) prevBtn.style.display = (stepIdx > 0 || inReview) ? '' : 'none';
        var isLast = stepIdx >= vis.length - 1;
        if (nextBtn) nextBtn.style.display = (!isLast && !inReview) ? '' : 'none';
        if (submitBtn) {
          submitBtn.style.display = (isLast || inReview) ? '' : 'none';
          submitBtn.textContent = inReview ? 'Confirm & Submit' : (CFG.reviewBeforeSubmit ? 'Review Answers' : CFG.submitLabel);
        }
      }

      function validateFieldEl(el) {
        var errBox = el.querySelector('.fld-err');
        if (errBox) errBox.textContent = '';
        el.classList.remove('has-err');
        if (el.dataset.logicHidden === '1') return true;
        var type = el.dataset.type;
        if (type === 'heading' || type === 'paragraph' || type === 'divider') return true;
        var n = el.dataset.field;
        var f = fieldMap[n] || {};
        var req = el.dataset.dynReq === '1';
        var val = getFieldVal(n);
        var msg = '';
        if (req && !val) {
          msg = (f.label || 'This field') + ' is required.';
        } else if (val) {
          var preset = (f.validation && f.validation.preset) || (type === 'email' ? 'email' : 'none');
          if ((type === 'email' || preset === 'email') && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(val)) {
            msg = 'Enter a valid email address.';
          } else if (preset === 'numeric' && !/^[0-9.\\-]+$/.test(val.replace(/\\s+/g, ''))) {
            msg = 'Enter numbers only.';
          } else if (preset === 'alphanumeric' && !/^[a-zA-Z0-9\\s]+$/.test(val)) {
            msg = 'Use letters and numbers only.';
          } else if (preset === 'url' && !/^https?:\\/\\/.+/.test(val)) {
            msg = 'Enter a valid URL starting with http:// or https://.';
          } else if (f.validation && f.validation.pattern) {
            try { if (!(new RegExp(f.validation.pattern)).test(val)) msg = 'Format does not match expected pattern.'; } catch (e) {}
          }
          if (!msg && f.validation && f.validation.minLength && val.length < Number(f.validation.minLength)) {
            msg = 'Minimum ' + f.validation.minLength + ' characters required.';
          }
          if (!msg && f.validation && f.validation.maxLength && val.length > Number(f.validation.maxLength)) {
            msg = 'Maximum ' + f.validation.maxLength + ' characters allowed.';
          }
          if (!msg && type === 'number') {
            var num = Number(val);
            if (f.validation && f.validation.min !== null && f.validation.min !== undefined && f.validation.min !== '' && num < Number(f.validation.min)) msg = 'Minimum value is ' + f.validation.min + '.';
            if (f.validation && f.validation.max !== null && f.validation.max !== undefined && f.validation.max !== '' && num > Number(f.validation.max)) msg = 'Maximum value is ' + f.validation.max + '.';
          }
        }
        if (msg) {
          if (errBox) errBox.textContent = msg;
          el.classList.add('has-err');
          return false;
        }
        return true;
      }

      function renderReview() {
        var rows = [];
        fieldEls.forEach(function(el){
          if (el.dataset.logicHidden === '1') return;
          var t = el.dataset.type;
          if (t === 'heading' || t === 'paragraph' || t === 'divider') return;
          var n = el.dataset.field;
          var f = fieldMap[n] || {};
          var val = getFieldVal(n);
          rows.push('<div class="rev-row"><span class="rev-k">' + (f.label || n) + '</span><span class="rev-v">' + (val ? val.replace(/</g, '&lt;') : '<em>Not provided</em>') + '</span></div>');
        });
        reviewBox.innerHTML = '<div class="rev-box"><div style="font-weight:700;font-size:14px;margin-bottom:8px;">Review your answers</div>' + rows.join('') + '</div>';
      }

      // Interactive Stars
      form.querySelectorAll('.star-group').forEach(function(grp){
        var inp = grp.querySelector('input[type="hidden"]');
        var btns = grp.querySelectorAll('.star-btn');
        btns.forEach(function(btn){
          btn.addEventListener('click', function(){
            var v = Number(btn.dataset.starVal || 0);
            inp.value = String(v);
            btns.forEach(function(b){ b.classList.toggle('is-on', Number(b.dataset.starVal) <= v); });
            evalLogic();
            syncCardView();
          });
        });
      });

      // Interactive Scale
      form.querySelectorAll('.scale-group').forEach(function(grp){
        var inp = grp.querySelector('input[type="hidden"]');
        var btns = grp.querySelectorAll('.scale-btn');
        btns.forEach(function(btn){
          btn.addEventListener('click', function(){
            var v = btn.dataset.scaleVal || '';
            inp.value = v;
            btns.forEach(function(b){ b.classList.toggle('is-on', b.dataset.scaleVal === v); });
            evalLogic();
            syncCardView();
          });
        });
      });

      // Interactive File Label
      form.querySelectorAll('.file-drop input[type="file"]').forEach(function(fi){
        fi.addEventListener('change', function(){
          var lbl = fi.parentElement.querySelector('.file-drop-lbl');
          if (lbl) lbl.textContent = fi.files && fi.files[0] ? ('Selected: ' + fi.files[0].name) : 'Choose file';
        });
      });

      // Interactive Signature Canvas
      form.querySelectorAll('.sig-wrap').forEach(function(wrap){
        var canvas = wrap.querySelector('canvas');
        var hidden = wrap.querySelector('input[type="hidden"]');
        var clearBtn = wrap.querySelector('.sig-clear');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        ctx.strokeStyle = '#14383e';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        var drawing = false;
        function pos(ev) {
          var r = canvas.getBoundingClientRect();
          var cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
          var cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
          return { x: (cx - r.left) * (canvas.width / r.width), y: (cy - r.top) * (canvas.height / r.height) };
        }
        function start(ev) {
          drawing = true;
          var p = pos(ev);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + 0.5, p.y + 0.5);
          ctx.stroke();
          hidden.value = 'signed';
          if (ev.cancelable) ev.preventDefault();
        }
        function move(ev) {
          if (!drawing) return;
          var p = pos(ev);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          if (ev.cancelable) ev.preventDefault();
        }
        function end() {
          if (!drawing) return;
          drawing = false;
          try { hidden.value = canvas.toDataURL('image/png'); } catch (e) { hidden.value = 'signed'; }
        }
        canvas.addEventListener('pointerdown', start);
        canvas.addEventListener('pointermove', move);
        window.addEventListener('pointerup', end);
        if (clearBtn) {
          clearBtn.addEventListener('click', function(){
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            hidden.value = '';
          });
        }
      });

      // Input Masks (@ letter, # digit, * alnum)
      form.querySelectorAll('[data-mask]').forEach(function(inp){
        var mask = inp.dataset.mask || '';
        if (!mask) return;
        inp.addEventListener('input', function(){
          var raw = inp.value.replace(/[^a-zA-Z0-9]/g, '');
          var out = '', ri = 0;
          for (var i = 0; i < mask.length && ri < raw.length; i++) {
            var m = mask[i], ch = raw[ri];
            if (m === '#') { if (/[0-9]/.test(ch)) { out += ch; ri++; } else { ri++; i--; } }
            else if (m === '@') { if (/[a-zA-Z]/.test(ch)) { out += ch; ri++; } else { ri++; i--; } }
            else if (m === '*') { out += ch; ri++; }
            else { out += m; }
          }
          inp.value = out;
        });
      });

      // Other write-in auto-check
      form.querySelectorAll('.other-inp').forEach(function(oi){
        oi.addEventListener('focus', function(){
          var cb = oi.parentElement.querySelector('input[data-other-toggle]');
          if (cb) { cb.checked = true; evalLogic(); syncCardView(); }
        });
      });

      form.addEventListener('input', function(){ evalLogic(); syncCardView(); });
      form.addEventListener('change', function(){ evalLogic(); syncCardView(); });

      if (prevBtn) {
        prevBtn.addEventListener('click', function(){
          if (inReview) {
            inReview = false;
            reviewBox.style.display = 'none';
            document.getElementById('pv-grid').style.display = '';
            syncCardView();
            return;
          }
          if (stepIdx > 0) { stepIdx--; syncCardView(); }
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', function(){
          var vis = getVisibleSteps();
          if (vis[stepIdx] && !validateFieldEl(vis[stepIdx])) return;
          if (stepIdx < vis.length - 1) { stepIdx++; syncCardView(); }
        });
      }

      form.addEventListener('submit', function(e){
        e.preventDefault();
        if (formErr) { formErr.style.display = 'none'; formErr.textContent = ''; }
        var stateRes = evalLogic();
        var allValid = true;
        fieldEls.forEach(function(el){
          if (!validateFieldEl(el)) allValid = false;
        });
        if (!allValid) {
          if (formErr) { formErr.style.display = ''; formErr.textContent = 'Please fix the highlighted fields before continuing.'; }
          return;
        }
        if (CFG.reviewBeforeSubmit && !inReview) {
          inReview = true;
          renderReview();
          document.getElementById('pv-grid').style.display = 'none';
          reviewBox.style.display = '';
          syncCardView();
          return;
        }
        var subId = 'prev_' + Math.random().toString(36).slice(2, 8);
        function subTokens(str) {
          return String(str || '').replace(/\\{([a-zA-Z0-9_]+)\\}/g, function(_, k){
            if (k === 'form_name') return CFG.formName;
            if (k === 'submission_id') return subId;
            return getFieldVal(k) || '';
          });
        }
        document.getElementById('pv-ty-heading').textContent = subTokens(CFG.thankYou.heading);
        document.getElementById('pv-ty-body').textContent = subTokens(stateRes.tyOverride || CFG.thankYou.body);
        if (resetBtn) resetBtn.style.display = CFG.thankYou.showFillAgain ? '' : 'none';
        formView.style.display = 'none';
        thanksView.style.display = '';
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', function(){
          form.reset();
          form.querySelectorAll('.sig-wrap').forEach(function(w){
            var c = w.querySelector('canvas');
            if (c && c.getContext) c.getContext('2d').clearRect(0, 0, c.width, c.height);
            var h = w.querySelector('input[type="hidden"]');
            if (h) h.value = '';
          });
          form.querySelectorAll('.star-btn.is-on, .scale-btn.is-on').forEach(function(b){ b.classList.remove('is-on'); });
          inReview = false;
          stepIdx = 0;
          reviewBox.style.display = 'none';
          document.getElementById('pv-grid').style.display = '';
          thanksView.style.display = 'none';
          formView.style.display = '';
          evalLogic();
          syncCardView();
        });
      }

      evalLogic();
      syncCardView();
    })();
  `;

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}
    body{margin:0;padding:${previewStyle === 'hosted' ? '24px 18px' : '0'};font-family:Inter,system-ui,sans-serif;background:${previewStyle === 'hosted' ? escapeHtml(bg) : '#f8fafc'};color:#14383e;min-height:100vh}
    .card{max-width:${previewStyle === 'drawer' || previewStyle === 'popover' ? '100%' : maxWidth};margin:0 auto;background:${escapeHtml(surface)};border:1px solid #d8e3e8;border-radius:${cardRadius};padding:${previewStyle === 'popover' ? '18px' : '26px'};box-shadow:0 8px 24px -12px rgba(20,56,62,.12)}
    .grid{display:grid;grid-template-columns:repeat(12,1fr);gap:12px}
    .c-12{grid-column:span 12}.c-6{grid-column:span 6}.c-4{grid-column:span 4}
    ${isLeft ? '.fld-row{display:grid;grid-template-columns:150px minmax(0,1fr);gap:10px;align-items:start}.lbl{padding-top:8px;margin-bottom:0!important}' : ''}
    .lbl{display:block;font-size:12.5px;font-weight:600;margin-bottom:5px}
    .sublbl{font-size:11.5px;color:#5f737d;margin:-2px 0 6px}
    .tip-badge{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:999px;background:#e4edf1;color:#14383e;font-size:10px;font-weight:700;cursor:help}
    .inp{width:100%;padding:9px 11px;${inpBorder}font:inherit;font-size:13px;background:${inpBg};color:#14383e;outline:none}
    .inp:focus{border-color:#0d9488;box-shadow:0 0 0 3px rgba(13,148,136,.14)}
    .has-err .inp,.has-err .sig-canvas{border-color:#c53030}
    .fld-err{font-size:11.5px;color:#c53030;margin-top:4px;font-weight:500}
    .form-err{margin-top:12px;padding:9px 12px;border-radius:10px;background:#fff5f5;border:1px solid #fecaca;color:#b91c1c;font-size:12.5px;font-weight:600}
    .choice-opt{display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid #d8e3e8;border-radius:8px;font-size:13px;cursor:pointer;background:#fff}
    .choice-other-wrap .other-inp{flex:1;min-width:100px;padding:4px 8px;font-size:12.5px}
    .star-group{display:flex;gap:6px}
    .star-btn{width:36px;height:36px;border-radius:8px;border:1px solid #d8e3e8;background:#fff;color:#cbd5e1;font-size:18px;cursor:pointer}
    .star-btn.is-on{color:#d97706;border-color:#f59e0b;background:#fffbeb}
    .scale-btn{flex:1;height:34px;border-radius:8px;border:1px solid #d8e3e8;background:#fff;color:#14383e;font-weight:600;font-size:12.5px;cursor:pointer}
    .scale-btn.is-on{background:${escapeHtml(accent)};color:${escapeHtml(accentText)};border-color:${escapeHtml(accent)}}
    .file-drop{display:block;border:1.5px dashed #b9cad3;border-radius:10px;padding:14px;text-align:center;font-size:12.5px;color:#5f737d;background:#f8fbfc;cursor:pointer}
    .sig-wrap{border:1px solid #d8e3e8;border-radius:10px;overflow:hidden;background:#fbfdfe}
    .sig-canvas{width:100%;height:110px;display:block;touch-action:none;cursor:crosshair}
    .sig-bar{display:flex;align-items:center;justify-content:space-between;padding:5px 10px;border-top:1px solid #e4edf1;font-size:11.5px;color:#5f737d;background:#fff}
    .sig-clear{border:0;background:transparent;color:#0f766e;font:inherit;font-weight:600;cursor:pointer}
    .pv-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px}
    .btn{padding:10px 22px;border:0;border-radius:999px;background:${escapeHtml(accent)};color:${escapeHtml(accentText)};font-weight:600;font-size:13px;cursor:pointer}
    .btn-sec{padding:9px 18px;border:1px solid #d8e3e8;border-radius:999px;background:#fff;color:#14383e;font-weight:600;font-size:13px;cursor:pointer}
    .rev-box{border:1px solid #d8e3e8;border-radius:12px;padding:14px;background:#f8fbfc}
    .rev-row{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid #e4edf1;font-size:13px}
    .rev-row:last-child{border-bottom:0}
    .rev-k{font-weight:600;color:#3e525c}.rev-v{color:#14383e;text-align:right}
    .ty-badge{width:46px;height:46px;border-radius:999px;background:#d6f3ef;color:#0f766e;display:inline-grid;place-items:center;font-size:22px;font-weight:700;margin-bottom:12px}
    .card-progress-bar{height:4px;background:#e4edf1;border-radius:999px;overflow:hidden;margin-bottom:10px}
    .card-progress-fill{height:100%;background:${escapeHtml(accent)};transition:width .2s ease}
    .host-page{min-height:100vh;background:#f8fafc}
    .host-nav{height:52px;padding:0 24px;background:#ffffff;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between}
    .host-brand{font-weight:800;font-size:15px;color:#14383e}
    .host-links{display:flex;gap:18px;font-size:13px;color:#64748b;font-weight:500}
    .host-hero{max-width:780px;margin:28px auto 18px;padding:0 18px;text-align:center}
    .host-hero-title{font-size:22px;font-weight:800;color:#14383e;margin-bottom:6px}
    .host-hero-sub{font-size:13.5px;color:#64748b}
    .host-embed-slot{padding:0 18px 36px}
    .host-overlay-stage{position:relative;min-height:660px;overflow:hidden;background:#f8fafc}
    .host-bg-page{min-height:660px}
    .host-bg-content{max-width:860px;margin:36px auto;padding:0 24px}
    .host-skel-h{height:28px;width:46%;background:#e2e8f0;border-radius:8px;margin-bottom:14px}
    .host-skel-p{height:14px;width:78%;background:#edf2f7;border-radius:6px;margin-bottom:10px}
    .host-skel-p.short{width:54%;margin-bottom:28px}
    .host-skel-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
    .host-skel-grid div{height:140px;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px}
    .host-dim{position:absolute;inset:0;background:rgba(14,42,47,.32)}
    .host-drawer{position:absolute;top:0;right:0;bottom:0;width:min(460px,92%);background:#ffffff;border-left:1px solid #d8e3e8;box-shadow:-12px 0 36px rgba(14,42,47,.18);display:flex;flex-direction:column}
    .host-drawer-top{padding:12px 16px;border-bottom:1px solid #e4edf1;display:flex;align-items:center;justify-content:space-between;background:#ffffff}
    .host-close-x{width:26px;height:26px;border-radius:999px;background:#eef4f6;color:#14383e;display:grid;place-items:center;font-size:16px;font-weight:700}
    .host-drawer-scroll{padding:16px;overflow-y:auto;flex:1;background:${escapeHtml(bg)}}
    .host-popover-wrap{position:absolute;right:20px;bottom:18px;display:flex;flex-direction:column;align-items:flex-end;gap:10px;width:min(420px,calc(100% - 32px))}
    .host-popover-box{width:100%;max-height:540px;background:#ffffff;border:1px solid #d8e3e8;border-radius:16px;box-shadow:0 20px 44px -10px rgba(14,42,47,.26);overflow:hidden;display:flex;flex-direction:column}
    .host-popover-scroll{padding:12px;overflow-y:auto;background:${escapeHtml(bg)}}
    .host-launcher-pill{padding:10px 18px;border-radius:999px;background:${escapeHtml(accent)};color:${escapeHtml(accentText)};font-size:13px;font-weight:700;box-shadow:0 10px 24px rgba(14,42,47,.24)}
    @media(max-width:520px){.c-6,.c-4{grid-column:span 12}.fld-row{grid-template-columns:1fr}.host-skel-grid{grid-template-columns:1fr}}
    ${customCss}
  </style></head><body>${stageHtml}<script>${runtimeScript}</script></body></html>`;
}

function renderWysiwygMockBody(f, accent) {
  if (f.type === 'heading') {
    return `<div style="font-size:17px;font-weight:700;color:var(--brand-petrol);margin:2px 0;">${escapeHtml(f.label || 'Section Heading')}</div>
      ${f.sublabel ? `<div style="font-size:12.5px;color:var(--ink-muted);margin-top:2px;">${escapeHtml(f.sublabel)}</div>` : ''}`;
  }
  if (f.type === 'paragraph') {
    return `<p style="margin:0;font-size:13.5px;color:var(--ink-secondary);line-height:1.5;">${escapeHtml(f.content || f.label || 'Supporting paragraph text.')}</p>`;
  }
  if (f.type === 'divider') {
    return `<hr style="border:0;border-top:1px solid #d4e0e6;margin:10px 0;" />`;
  }

  const reqMark = f.required ? '<span style="color:#c53030;">*</span>' : '';
  const hoverBadge = f.hoverText
    ? `<span title="${escapeHtml(f.hoverText)}" style="display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:999px;background:#e4edf1;font-size:10px;font-weight:700;">?</span>`
    : '';
  const labelRow =
    f.type === 'checkbox'
      ? ''
      : `<div class="wysiwyg-mock-label"><span>${escapeHtml(f.label || f.name)}</span>${hoverBadge}${reqMark}${f.hidden ? '<span class="tag" style="margin-left:auto;">Hidden</span>' : ''}</div>
         ${f.sublabel ? `<div style="font-size:11.5px;color:var(--ink-muted);margin:-2px 0 6px;">${escapeHtml(f.sublabel)}</div>` : ''}`;

  let ctrl = '';
  if (f.type === 'fullname') {
    ctrl = `<div class="wysiwyg-mock-subgrid">
      <div class="wysiwyg-mock-input">First name</div>
      <div class="wysiwyg-mock-input">Last name</div>
    </div>`;
  } else if (f.type === 'address') {
    ctrl = `<div class="wysiwyg-mock-subgrid">
      <div class="wysiwyg-mock-input" style="grid-column:span 2;">Street address</div>
      <div class="wysiwyg-mock-input">Suburb / City</div>
      <div class="wysiwyg-mock-input">State</div>
      <div class="wysiwyg-mock-input">Postcode</div>
      <div class="wysiwyg-mock-input">Country</div>
    </div>`;
  } else if (f.type === 'textarea') {
    ctrl = `<div class="wysiwyg-mock-input" style="min-height:68px;">${escapeHtml(f.placeholder || 'Multi-line response...')}</div>`;
  } else if (f.type === 'dropdown') {
    const firstOpt = f.options?.[0] ? `${f.options[0]} (${f.options.length} options)` : 'Select an option...';
    ctrl = `<div class="wysiwyg-mock-input" style="display:flex;justify-content:space-between;align-items:center;"><span>${escapeHtml(f.placeholder || firstOpt)}</span><span>&#9662;</span></div>`;
  } else if (f.type === 'radio' || f.type === 'checkbox_group') {
    const colsCls = f.spreadColumns === 3 ? 'cols-3' : f.spreadColumns === 2 ? 'cols-2' : '';
    const dotShape = f.type === 'radio' ? 'border-radius:999px;' : 'border-radius:4px;';
    ctrl = `<div class="wysiwyg-mock-choices ${colsCls}">
      ${(f.options || ['Option 1', 'Option 2']).slice(0, 6).map((opt) => `<div class="wysiwyg-mock-choice"><span style="width:14px;height:14px;border:1.5px solid #9db0ba;${dotShape}flex-shrink:0;"></span><span>${escapeHtml(opt)}</span></div>`).join('')}
      ${f.allowOther ? `<div class="wysiwyg-mock-choice"><span style="width:14px;height:14px;border:1.5px solid #9db0ba;${dotShape}flex-shrink:0;"></span><span>Other...</span></div>` : ''}
    </div>`;
  } else if (f.type === 'checkbox') {
    ctrl = `<div class="wysiwyg-mock-choice" style="pointer-events:none;">
      <span style="width:15px;height:15px;border:1.5px solid #9db0ba;border-radius:4px;flex-shrink:0;"></span>
      <span style="font-weight:600;color:var(--ink-primary);">${escapeHtml(f.label)}${reqMark}</span>
    </div>`;
  } else if (f.type === 'rating') {
    ctrl = `<div class="wysiwyg-mock-stars" style="color:${escapeHtml(accent)};">&#9733; &#9733; &#9733; &#9733; <span style="color:#cbd5e1;">&#9733;</span></div>`;
  } else if (f.type === 'scale') {
    const maxScale = Math.max(3, Math.min(10, Number(f.scaleMax) || 5));
    ctrl = `<div class="wysiwyg-mock-scale">${Array.from({ length: maxScale }, (_, idx) => `<span>${idx + 1}</span>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-muted);margin-top:4px;">
        <span>${escapeHtml(f.scaleMinLabel || 'Not at all')}</span>
        <span>${escapeHtml(f.scaleMaxLabel || 'Extremely')}</span>
      </div>`;
  } else if (f.type === 'file') {
    ctrl = `<div class="wysiwyg-mock-dropzone">Drop files here or click to upload (${escapeHtml(f.fileAccept || 'any')} up to ${Number(f.fileMaxMb || 5)} MB)</div>`;
  } else if (f.type === 'signature') {
    ctrl = `<div class="wysiwyg-mock-sig">Sign here</div>`;
  } else {
    const ph = f.placeholder || f.mask || (f.type === 'date' ? 'dd / mm / yyyy' : f.type === 'time' ? '-- : --' : 'Enter response...');
    ctrl = `<div class="wysiwyg-mock-input">${escapeHtml(ph)}</div>`;
  }

  return `${labelRow}${ctrl}`;
}

export function renderElementsSidebarHtml(cfg = {}, state = {}) {
  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
  const searchQ = String(state.elementSearch || '').trim().toLowerCase();
  const filteredGroups = PALETTE_GROUPS.map((grp) => {
    const items = grp.items.filter(
      (item) => !searchQ || item.label.toLowerCase().includes(searchQ) || item.type.toLowerCase().includes(searchQ)
    );
    return { ...grp, items };
  }).filter((grp) => grp.items.length > 0);

  return `
    <div class="sidebar-elements-wrap">
      <div class="elements-rail-head">
        <h2 class="elements-rail-title">Form Elements</h2>
        <span class="tag">${fields.length} on canvas</span>
      </div>
      <div class="elements-search">
        <span class="elements-search-icon">${icons.search}</span>
        <input id="elements-search-input" type="search" value="${escapeHtml(state.elementSearch || '')}" placeholder="Search elements..." autocomplete="off" />
      </div>
      <div id="elements-palette-body">
        ${
          filteredGroups.length
            ? filteredGroups
                .map(
                  (grp) => `
                  <div class="elements-group">
                    <div class="elements-group-title">${escapeHtml(grp.label)}</div>
                    <div class="elements-list">
                      ${grp.items
                        .map(
                          (item) => `
                          <button type="button" class="element-item" draggable="true" data-dnd-add="${item.type}" title="${escapeHtml(item.label)}">
                            <span class="element-item-ico">${iconForFieldType(item.type)}</span>
                            <span>${escapeHtml(item.label)}</span>
                          </button>`
                        )
                        .join('')}
                    </div>
                  </div>`
                )
                .join('')
            : '<div style="padding:12px;text-align:center;font-size:12.5px;color:var(--ink-muted);">No matching elements</div>'
        }
      </div>
    </div>
  `;
}

export function renderBuilderTab(form, state) {
  const cfg = state.builderConfig || form.config || {};
  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
  const design = cfg.design || {};
  const isCard = cfg.layout === 'card';
  const selectedIdx = Number.isInteger(state.selectedFieldIndex) ? state.selectedFieldIndex : -1;
  const previewMode = Boolean(state.builderPreviewMode);
  const previewDevice = state.previewDevice || 'desktop';
  const previewStyle = state.previewStyle || 'hosted';
  const paperSurface = design.surfaceColor || state.workspace?.surface_color || '#ffffff';
  const paperAccent = design.accentColor || state.workspace?.accent_color || '#14383e';
  const paperAccentText = design.accentTextColor || state.workspace?.accent_text_color || '#ffffff';

  if (previewMode) {
    const previewHtml =
      state.builderPreviewHtml || buildClientPreviewDoc(form, cfg, state.workspace, { previewStyle });
    const styleModes = [
      { id: 'hosted', label: 'Hosted Page' },
      { id: 'inline', label: 'Inline Embed' },
      { id: 'drawer', label: 'Drawer' },
      { id: 'popover', label: 'Popover' },
    ];
    return `
      <section class="wysiwyg-stage">
        <div class="wysiwyg-stage-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="preview-style-pills" role="group" aria-label="Preview display style">
              ${styleModes
                .map(
                  (m) =>
                    `<button type="button" class="preview-style-btn ${previewStyle === m.id ? 'active' : ''}" data-preview-style="${m.id}">${m.label}</button>`
                )
                .join('')}
            </div>
            <div class="seg-control cols-2" style="width:196px;">
              <button type="button" class="seg-btn ${!isCard ? 'active' : ''}" data-set-layout="classic">Classic Form</button>
              <button type="button" class="seg-btn ${isCard ? 'active' : ''}" data-set-layout="card">Card Flow</button>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div class="preview-style-pills" role="group" aria-label="Preview device">
              <button type="button" class="preview-style-btn ${previewDevice === 'desktop' ? 'active' : ''}" data-preview-device="desktop" title="Desktop">${icons.desktop}</button>
              <button type="button" class="preview-style-btn ${previewDevice === 'tablet' ? 'active' : ''}" data-preview-device="tablet" title="Tablet">${icons.tablet}</button>
              <button type="button" class="preview-style-btn ${previewDevice === 'mobile' ? 'active' : ''}" data-preview-device="mobile" title="Mobile">${icons.mobile}</button>
            </div>
            ${
              isDemoMode()
                ? `<button type="button" class="btn btn-secondary btn-sm" data-open-demo-form="${escapeHtml(form.id)}">${icons.external} Live URL</button>`
                : `<a class="btn btn-secondary btn-sm" href="/f/${escapeHtml(cfg.slug || form.slug || form.id)}" target="_blank" rel="noopener noreferrer">${icons.external} Live URL</a>`
            }
            <button type="button" class="btn btn-primary btn-sm" data-toggle-preview="0">Back to Editor</button>
          </div>
        </div>
        <div class="device-preview-wrap">
          <div class="device-frame is-${escapeHtml(previewDevice)}">
            <iframe id="bf-live-preview-iframe" title="Interactive Form Preview" srcdoc="${escapeHtml(previewHtml)}"></iframe>
          </div>
        </div>
      </section>
    `;
  }

  let pageNumber = 1;
  const fieldBlocksHtml = fields
    .map((fld, idx) => {
      const isSelected = idx === selectedIdx;
      if (fld.type === 'page_break') {
        pageNumber += 1;
        return `
          <div class="wysiwyg-page-break ${isSelected ? 'is-selected' : ''}" data-dnd-idx="${idx}" data-select-field="${idx}" draggable="true">
            <span class="tag tag-accent">Page ${pageNumber}</span>
            <span class="wysiwyg-page-break-line"></span>
            <span>${escapeHtml(fld.label || `Page ${pageNumber} Break`)}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-stop-prop="1" data-bf-remove="${idx}" title="Remove page break">${icons.trash}</button>
          </div>
        `;
      }

      const spanCols = fld.shrink === 'half' ? '6' : fld.shrink === 'third' ? '4' : '12';
      const widthLabel = fld.shrink === 'half' ? '1/2' : fld.shrink === 'third' ? '1/3' : 'Full';
      const isStruct = fld.type === 'heading' || fld.type === 'paragraph' || fld.type === 'divider';

      return `
        <div class="wysiwyg-field wysiwyg-span-${spanCols} ${isSelected ? 'is-selected' : ''}" data-dnd-idx="${idx}" data-select-field="${idx}" draggable="true">
          <div class="wysiwyg-quickbar" data-stop-prop="1">
            <button type="button" class="qb-btn" data-open-field-props="${idx}" title="Field properties">${icons.sliders} Props</button>
            ${
              !isStruct
                ? `<button type="button" class="qb-btn" data-cycle-shrink="${idx}" title="Cycle width">${widthLabel}</button>
                   <button type="button" class="qb-btn ${fld.required ? 'is-on' : ''}" data-bf-toggle-req="${idx}" title="Toggle required">Req</button>`
                : ''
            }
            <button type="button" class="qb-btn" data-bf-dup="${idx}" title="Duplicate field">${icons.duplicate}</button>
            <button type="button" class="qb-btn is-danger" data-bf-remove="${idx}" title="Delete field">${icons.trash}</button>
          </div>
          ${renderWysiwygMockBody(fld, paperAccent)}
        </div>
      `;
    })
    .join('');

  const canUndo = Array.isArray(state.undoStack) && state.undoStack.length > 0;
  const canRedo = Array.isArray(state.redoStack) && state.redoStack.length > 0;

  return `
    <section class="wysiwyg-stage">
      <div class="wysiwyg-stage-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm collapsed-only-btn" data-action="toggle-sidebar">${icons.plus} Elements</button>
          <div class="seg-control cols-2" style="width:210px;">
            <button type="button" class="seg-btn ${!isCard ? 'active' : ''}" data-set-layout="classic">Classic Form</button>
            <button type="button" class="seg-btn ${isCard ? 'active' : ''}" data-set-layout="card">Card Flow</button>
          </div>
          ${isCard ? '<span class="tag tag-accent">One question per card</span>' : `<span class="tag">${pageNumber} page${pageNumber > 1 ? 's' : ''}</span>`}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="preview-style-pills" role="group" aria-label="History">
            <button type="button" class="preview-style-btn" data-bf-undo="1" title="Undo (Ctrl+Z)" ${canUndo ? '' : 'disabled'}>Undo</button>
            <button type="button" class="preview-style-btn" data-bf-redo="1" title="Redo (Ctrl+Shift+Z)" ${canRedo ? '' : 'disabled'}>Redo</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-add-page-break="1">${icons.scissors} + Add New Page</button>
        </div>
      </div>

      <div class="wysiwyg-paper" style="--paper-surface:${escapeHtml(paperSurface)};--paper-accent:${escapeHtml(paperAccent)};--paper-accent-text:${escapeHtml(paperAccentText)};">
        <div class="wysiwyg-header">
          <input class="wysiwyg-title-input" id="bf-form-title" value="${escapeHtml(form.name || '')}" placeholder="Form heading..." aria-label="Form title" />
          <input class="wysiwyg-desc-input" id="bf-description" value="${escapeHtml(cfg.description || '')}" placeholder="Add optional subtitle or instructions..." aria-label="Form description" />
        </div>

        <div class="wysiwyg-grid" id="dnd-canvas-grid">
          ${
            fields.length > 0
              ? fieldBlocksHtml
              : `<div class="wysiwyg-span-12" style="padding:42px;text-align:center;border:1.5px dashed var(--border-subtle);border-radius:14px;color:var(--ink-muted);">
                   Click or drag any element from the sidebar to start building.
                 </div>`
          }
        </div>

        <div class="wysiwyg-footer-row">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <label for="bf-submit-label" style="font-size:12px;font-weight:600;color:var(--ink-muted);">Submit Label</label>
            <input class="input" id="bf-submit-label" style="width:190px;height:34px;font-size:13px;" value="${escapeHtml(cfg.submitLabel || 'Send enquiry')}" />
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink-secondary);cursor:pointer;">
              <input type="checkbox" id="bf-review-before-submit" ${cfg.reviewBeforeSubmit ? 'checked' : ''} /> Review before submit
            </label>
          </div>
          <div class="wysiwyg-submit-preview" id="wysiwyg-submit-preview">${escapeHtml(cfg.submitLabel || 'Send enquiry')}</div>
        </div>
      </div>
    </section>
  `;
}

export function renderFieldDrawer(fields, drawerCtx) {
  const idx = drawerCtx.fieldIndex;
  const field = drawerCtx.draftField || fields[idx];
  if (!field) return '';

  const isStruct = field.type === 'heading' || field.type === 'paragraph' || field.type === 'divider' || field.type === 'page_break';
  const tabs = [{ id: 'general', label: 'General' }];
  if (!isStruct) {
    tabs.push({ id: 'options', label: 'Options' });
    tabs.push({ id: 'advanced', label: 'Advanced' });
  }
  const activeTab = tabs.some((t) => t.id === drawerCtx.tab) ? drawerCtx.tab : 'general';
  const typeLabel = FIELD_TYPE_LABELS[field.type] || field.type;
  const hasChoices = field.type === 'dropdown' || field.type === 'radio' || field.type === 'checkbox_group';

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
               <label class="field-label" for="fd-content">Paragraph Copy</label>
               <textarea class="textarea" id="fd-content" name="content" rows="4">${escapeHtml(field.content || '')}</textarea>
             </div>`
          : ''
      }
      ${
        !isStruct
          ? `<div class="field-group">
               <label class="field-label" for="fd-sublabel">Sublabel / Instructions</label>
               <input class="input" id="fd-sublabel" name="sublabel" value="${escapeHtml(field.sublabel || '')}" placeholder="Shown quietly under the question label" />
             </div>
             <div class="field-group">
               <label class="field-label" for="fd-hover">Hover Help Tooltip (?)</label>
               <input class="input" id="fd-hover" name="hoverText" value="${escapeHtml(field.hoverText || '')}" placeholder="Helpful popup tip shown when hovering the ?" />
             </div>
             <div class="field-group">
               <label class="field-label">Column Width (Shrink)</label>
               <div class="seg-control">
                 <button type="button" class="seg-btn ${(field.shrink || 'full') === 'full' ? 'active' : ''}" data-fd-shrink="full">Full</button>
                 <button type="button" class="seg-btn ${field.shrink === 'half' ? 'active' : ''}" data-fd-shrink="half">Half (1/2)</button>
                 <button type="button" class="seg-btn ${field.shrink === 'third' ? 'active' : ''}" data-fd-shrink="third">Third (1/3)</button>
               </div>
               <input type="hidden" id="fd-shrink" name="shrink" value="${escapeHtml(field.shrink || 'full')}" />
             </div>
             <div class="toggle-row">
               <div><div class="cell-primary">Required field</div></div>
               <label class="toggle-switch"><input type="checkbox" name="required" ${field.required ? 'checked' : ''} /><span class="toggle-track"></span></label>
             </div>
             <div class="toggle-row">
               <div><div class="cell-primary">Read only</div></div>
               <label class="toggle-switch"><input type="checkbox" name="readOnly" ${field.readOnly ? 'checked' : ''} /><span class="toggle-track"></span></label>
             </div>
             <div class="toggle-row" style="border-bottom:0;">
               <div><div class="cell-primary">Hidden by default</div></div>
               <label class="toggle-switch"><input type="checkbox" name="hidden" ${field.hidden ? 'checked' : ''} /><span class="toggle-track"></span></label>
             </div>`
          : ''
      }
    `;
  } else if (activeTab === 'options') {
    if (hasChoices) {
      bodyHtml = `
        <div class="field-group">
          <label class="field-label" for="fd-predefined">Predefined Option Sets</label>
          <select class="select" id="fd-predefined" data-predefined-options="1">
            <option value="">Insert a preset list...</option>
            ${PREDEFINED_OPTION_SETS.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="fd-options">Options (one per line)</label>
          <textarea class="textarea" id="fd-options" name="options" rows="6">${escapeHtml((field.options || []).join('\n'))}</textarea>
        </div>
        ${
          field.type === 'radio' || field.type === 'checkbox_group'
            ? `<div class="field-group">
                 <label class="field-label">Spread to Columns</label>
                 <div class="seg-control">
                   <button type="button" class="seg-btn ${(field.spreadColumns || 1) === 1 ? 'active' : ''}" data-fd-spread="1">1 Col</button>
                   <button type="button" class="seg-btn ${field.spreadColumns === 2 ? 'active' : ''}" data-fd-spread="2">2 Cols</button>
                   <button type="button" class="seg-btn ${field.spreadColumns === 3 ? 'active' : ''}" data-fd-spread="3">3 Cols</button>
                 </div>
                 <input type="hidden" id="fd-spread" name="spreadColumns" value="${Number(field.spreadColumns || 1)}" />
               </div>
               <div class="toggle-row" style="border-bottom:0;">
                 <div>
                   <div class="cell-primary">Include "Other" write-in option</div>
                   <div class="cell-secondary">Lets visitors type a custom choice.</div>
                 </div>
                 <label class="toggle-switch"><input type="checkbox" name="allowOther" ${field.allowOther ? 'checked' : ''} /><span class="toggle-track"></span></label>
               </div>`
            : ''
        }
      `;
    } else if (field.type === 'scale') {
      bodyHtml = `
        <div class="field-group">
          <label class="field-label" for="fd-scale-max">Scale Range (1 to N)</label>
          <select class="select" id="fd-scale-max" name="scaleMax">
            ${[3, 5, 7, 10].map((n) => `<option value="${n}" ${Number(field.scaleMax || 5) === n ? 'selected' : ''}>1 to ${n}</option>`).join('')}
          </select>
        </div>
        <div class="form-grid-2">
          <div class="field-group">
            <label class="field-label" for="fd-scale-min-lbl">Lowest Label</label>
            <input class="input" id="fd-scale-min-lbl" name="scaleMinLabel" value="${escapeHtml(field.scaleMinLabel || 'Not at all')}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="fd-scale-max-lbl">Highest Label</label>
            <input class="input" id="fd-scale-max-lbl" name="scaleMaxLabel" value="${escapeHtml(field.scaleMaxLabel || 'Extremely')}" />
          </div>
        </div>
      `;
    } else if (field.type === 'file') {
      bodyHtml = `
        <div class="field-group">
          <label class="field-label" for="fd-accept">Allowed File Extensions</label>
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
          <label class="field-label" for="fd-placeholder">Placeholder Text</label>
          <input class="input" id="fd-placeholder" name="placeholder" value="${escapeHtml(field.placeholder || '')}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="fd-default">Default Value</label>
          <input class="input" id="fd-default" name="defaultValue" value="${escapeHtml(field.defaultValue || '')}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="fd-mask-preset">Input Mask (@ = letter, # = digit, * = alphanumeric)</label>
          <select class="select" id="fd-mask-preset" data-mask-preset="1" style="margin-bottom:8px;">
            ${MASK_PRESETS.map((m) => `<option value="${escapeHtml(m.value)}" ${(field.mask || '') === m.value ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
          </select>
          <input class="input mono" id="fd-mask" name="mask" value="${escapeHtml(field.mask || '')}" placeholder="e.g. #### ### ###" />
        </div>
      `;
    }
  } else if (activeTab === 'advanced') {
    const v = field.validation || {};
    const isTextLike = ['text', 'textarea', 'email', 'phone'].includes(field.type);
    const isNumeric = field.type === 'number';
    bodyHtml = `
      <div class="field-group">
        <label class="field-label" for="fd-name">Unique Field Key (URL Prefill &amp; Email Token)</label>
        <div style="display:flex;gap:8px;align-items:center;">
          <input class="input mono" id="fd-name" name="name" value="${escapeHtml(field.name || '')}" required />
          <button type="button" class="btn btn-secondary btn-sm" data-copy-text="{${escapeHtml(field.name || '')}}" title="Copy email/thank-you merge tag">${icons.copy} {tag}</button>
        </div>
        <div class="field-hint">Prefill URL parameter: <code>?${escapeHtml(field.name)}=value</code></div>
      </div>
      ${
        isTextLike
          ? `<div class="field-group">
               <label class="field-label" for="fd-preset">Validation Format</label>
               <select class="select" id="fd-preset" name="preset">
                 ${VALIDATION_PRESETS.map((p) => `<option value="${p.id}" ${(v.preset || 'none') === p.id ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
               </select>
             </div>
             <div class="field-group">
               <label class="field-label" for="fd-pattern">Custom Regex Pattern</label>
               <input class="input mono" id="fd-pattern" name="pattern" value="${escapeHtml(v.pattern || '')}" placeholder="e.g. ^INV-[0-9]{4}$" />
             </div>
             <div class="form-grid-2">
               <div class="field-group"><label class="field-label" for="fd-minlen">Min Length</label><input class="input" id="fd-minlen" name="minLength" type="number" min="0" value="${v.minLength ?? ''}" /></div>
               <div class="field-group"><label class="field-label" for="fd-maxlen">Max Length</label><input class="input" id="fd-maxlen" name="maxLength" type="number" min="1" value="${v.maxLength ?? ''}" /></div>
             </div>`
          : ''
      }
      ${
        isNumeric
          ? `<div class="form-grid-2">
               <div class="field-group"><label class="field-label" for="fd-min">Minimum Value</label><input class="input" id="fd-min" name="min" type="number" value="${v.min ?? ''}" /></div>
               <div class="field-group"><label class="field-label" for="fd-max">Maximum Value</label><input class="input" id="fd-max" name="max" type="number" value="${v.max ?? ''}" /></div>
             </div>`
          : ''
      }
    `;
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
        <button type="button" class="btn btn-danger btn-sm" style="margin-right:auto;" data-bf-remove="${idx}" data-close-after="1">Delete</button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Apply Changes</button>
      </div>
    </form>
  `;
}

export function renderDesignDrawer(cfg = {}, workspace = {}, drawerCtx = {}) {
  const activeTab = drawerCtx.tab || 'colors';
  const design = drawerCtx.draftDesign || cfg.design || {};
  const headerBg = design.headerColor || workspace.header_color || design.accentColor || workspace.accent_color || '#14383e';
  const headerText = design.headerTextColor || workspace.header_text_color || '#ffffff';
  const accent = design.accentColor || workspace.accent_color || '#14383e';
  const accentText = design.accentTextColor || workspace.accent_text_color || '#ffffff';
  const fieldBg = design.fieldColor || workspace.field_color || '#ffffff';
  const surface = design.surfaceColor || workspace.surface_color || '#ffffff';
  const bg = design.bgColor || workspace.bg_color || '#eef4f6';
  const fontPreset = design.fontPreset || workspace.font_preset || 'minimal';
  const headingWeight = String(design.headingWeight || workspace.heading_weight || '700');
  const typeScale = design.typeScale || workspace.type_scale || 'standard';
  const radiusPreset = design.radiusPreset || workspace.radius_preset || 'balanced';
  const inputStyle = design.inputStyle || workspace.input_style || 'outlined';
  const fieldRadius = design.fieldRadius || workspace.field_radius || 'soft';
  const fieldDensity = design.fieldDensity || workspace.field_density || 'standard';
  const buttonShape = design.buttonShape || workspace.button_shape || 'pill';
  const buttonStyle = design.buttonStyle || workspace.button_style || 'solid';
  const buttonWidth = design.buttonWidth || workspace.button_width || 'full';
  const labelAlign = design.labelAlign || 'top';
  const formWidth = design.formWidth || 'standard';
  const savedScan = design.websiteScan && typeof design.websiteScan === 'object' ? design.websiteScan : null;
  const canScanWebsite = drawerCtx.canScanWebsite !== false;
  const scanUrl = drawerCtx.scanUrl ?? savedScan?.url ?? workspace.website_url ?? '';
  const scanning = Boolean(drawerCtx.scanning);
  const scanResult = drawerCtx.scanResult || savedScan || null;
  const activeLogoUrl = design.logoUrl || scanResult?.logo_url || '';

  const askformsDefaultPalette = ['#14383e', '#0d262b', '#4fd1c5', '#2c7a7b', '#f7f9fa', '#eef4f6', '#ffffff'];
  const rawPalette =
    (Array.isArray(scanResult?.palette) && scanResult.palette.length > 0 ? scanResult.palette : null) ||
    (Array.isArray(design.brandPalette) && design.brandPalette.length > 0 ? design.brandPalette : null) ||
    (Array.isArray(workspace.brand_palette) && workspace.brand_palette.length > 0 ? workspace.brand_palette : null);
  const presetSwatches = Array.from(
    new Set(
      (rawPalette ? [...rawPalette, '#ffffff', '#0f172a'] : askformsDefaultPalette)
        .map((c) => String(c || '').trim().toLowerCase())
        .filter((c) => /^#[0-9a-f]{6}$/.test(c))
    )
  ).slice(0, 8);

  const renderColorControl = (id, name, label, effectiveVal, explicitVal) => `
    <div class="field-group" style="margin-bottom:0;">
      <label class="field-label" for="${id}">${escapeHtml(label)}</label>
      <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-bottom:6px;">
        ${presetSwatches
          .map(
            (hex) => `<button type="button" data-ds-preset-target="${id}" data-ds-preset-hex="${escapeHtml(hex)}" title="Use ${escapeHtml(hex)}" style="width:17px;height:17px;border-radius:5px;background:${escapeHtml(hex)};border:${String(effectiveVal).toLowerCase() === hex ? '2px solid var(--brand-petrol)' : '1px solid rgba(15,23,42,0.22)'};padding:0;cursor:pointer;flex-shrink:0;"></button>`
          )
          .join('')}
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <input type="color" id="${id}-picker" value="${escapeHtml(effectiveVal)}" data-sync-color="${id}" style="width:32px;height:32px;border:1px solid var(--border);border-radius:7px;background:transparent;cursor:pointer;padding:1px;flex-shrink:0;" />
        <input class="input mono" id="${id}" name="${name}" value="${escapeHtml(explicitVal || '')}" placeholder="${escapeHtml(effectiveVal)}" style="height:32px;font-size:12px;" />
      </div>
    </div>`;

  const tabs = [
    { id: 'colors', label: 'Colors & Website' },
    { id: 'styles', label: 'Type, Fields & Buttons' },
    { id: 'css', label: 'Custom CSS' },
  ];

  const websiteScanHtml = !canScanWebsite
    ? `<div style="padding:12px 14px;border-radius:10px;border:1px solid var(--border);background:var(--bg-canvas);margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-size:12.5px;font-weight:700;color:var(--ink-primary);">Pull Design from Website <span class="tag" style="margin-left:5px;background:#fef3c7;color:#92400e;">Starter+</span></div>
          <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">Scan any website URL to match this form's colours, logo, and typography.</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter">Upgrade</button>
      </div>`
    : `<div style="padding:12px 14px;border-radius:10px;border:1px solid var(--border);background:var(--bg-canvas);margin-bottom:16px;">
        <div style="font-size:12.5px;font-weight:700;color:var(--ink-primary);margin-bottom:3px;">Pull Design from Website</div>
        <div style="font-size:11.5px;color:var(--ink-muted);margin-bottom:9px;">Scan any website URL to pull recommended colours for header, buttons, fields, canvas, logo, and fonts for this form only.</div>
        <div style="display:flex;gap:8px;align-items:center;">
          <input class="input" id="ds-scan-url" type="url" value="${escapeHtml(scanUrl)}" placeholder="https://yourwebsite.com.au" style="height:34px;font-size:12.5px;flex:1;" />
          <button type="button" class="btn btn-secondary btn-sm" data-ds-scan-website="1" ${scanning ? 'disabled' : ''} style="white-space:nowrap;">${scanning ? 'Scanning...' : 'Scan Site'}</button>
        </div>
        ${
          scanResult
            ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                    ${scanResult.logo_url ? `<img src="${escapeHtml(scanResult.logo_url)}" alt="" style="width:26px;height:26px;object-fit:contain;border-radius:6px;background:#ffffff;border:1px solid var(--border);padding:2px;" />` : ''}
                    <div style="min-width:0;">
                      <div style="font-size:12.5px;font-weight:700;color:var(--ink-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(scanResult.brand_name || 'Website')}</div>
                      <div style="font-size:11px;color:var(--ink-muted);">${escapeHtml(scanResult.font_preset || 'minimal')} &middot; ${escapeHtml(scanResult.button_shape || 'pill')}</div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-ds-apply-scan="1">${icons.check} Apply to Form</button>
                </div>
                ${
                  Array.isArray(scanResult.palette) && scanResult.palette.length > 0
                    ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        ${scanResult.palette
                          .slice(0, 8)
                          .map(
                            (hex) => `<button type="button" data-ds-pick-swatch="${escapeHtml(hex)}" title="Use ${escapeHtml(hex)} as primary accent" style="display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border-radius:7px;border:1.5px solid ${String(scanResult.accent_color || '').toLowerCase() === String(hex).toLowerCase() ? 'var(--brand-petrol)' : 'var(--border)'};background:#ffffff;cursor:pointer;font-size:11px;font-family:var(--font-mono);color:var(--ink-secondary);"><span style="width:11px;height:11px;border-radius:3px;background:${escapeHtml(hex)};border:1px solid rgba(0,0,0,0.12);"></span>${escapeHtml(hex)}</button>`
                          )
                          .join('')}
                      </div>`
                    : ''
                }
                ${
                  Array.isArray(scanResult.logo_candidates) && scanResult.logo_candidates.length > 0
                    ? `<div>
                        <div style="font-size:11px;font-weight:600;color:var(--ink-muted);margin-bottom:5px;">Detected Logos (click to select)</div>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          ${scanResult.logo_candidates
                            .slice(0, 6)
                            .map((c) => {
                              const isPicked = activeLogoUrl === c.url;
                              return `<button type="button" data-ds-pick-logo="${escapeHtml(c.url)}" title="${escapeHtml(c.source || 'Logo')}" style="padding:4px 7px;border-radius:7px;border:2px solid ${isPicked ? 'var(--brand-petrol)' : 'var(--border)'};background:${isPicked ? '#f0fdfa' : '#ffffff'};cursor:pointer;display:inline-flex;align-items:center;gap:4px;"><img src="${escapeHtml(c.url)}" alt="" style="height:22px;max-width:64px;object-fit:contain;display:block;" /></button>`;
                            })
                            .join('')}
                        </div>
                      </div>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>`;

  let bodyHtml = '';
  if (activeTab === 'colors') {
    bodyHtml = `
      ${websiteScanHtml}
      <div class="field-group">
        <label class="field-label">Quick Theme Presets</label>
        <div class="theme-preset-grid">
          ${DESIGN_THEME_PRESETS.map(
            (p) => `
            <button type="button" class="theme-preset-card ${p.accentColor.toLowerCase() === accent.toLowerCase() && p.bgColor.toLowerCase() === bg.toLowerCase() ? 'is-selected' : ''}" data-apply-theme-preset="${escapeHtml(p.id)}">
              <span class="theme-dots"><span style="background:${escapeHtml(p.accentColor)};"></span><span style="background:${escapeHtml(p.bgColor)};"></span></span>
              <span>${escapeHtml(p.label)}</span>
            </button>`
          ).join('')}
        </div>
      </div>

      <div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:14px;">
        ${renderColorControl('ds-header', 'headerColor', 'Header Colour', headerBg, design.headerColor)}
        ${renderColorControl('ds-header-text', 'headerTextColor', 'Header Font', headerText, design.headerTextColor)}
        ${renderColorControl('ds-accent', 'accentColor', 'Button Colour', accent, design.accentColor)}
        ${renderColorControl('ds-accent-text', 'accentTextColor', 'Button Font', accentText, design.accentTextColor)}
        ${renderColorControl('ds-field', 'fieldColor', 'Field Fill', fieldBg, design.fieldColor)}
        ${renderColorControl('ds-surface', 'surfaceColor', 'Form Surface', surface, design.surfaceColor)}
        ${renderColorControl('ds-bg', 'bgColor', 'Page Canvas', bg, design.bgColor)}
      </div>
    `;
  } else if (activeTab === 'styles') {
    bodyHtml = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div style="padding-bottom:14px;border-bottom:1px solid var(--border-subtle);">
          <div style="font-size:12px;font-weight:700;color:var(--ink-primary);margin-bottom:10px;">Typography</div>
          <div class="form-grid-2">
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="ds-font">Font Family</label>
              <select class="select" id="ds-font" name="fontPreset">
                <option value="minimal" ${fontPreset === 'minimal' ? 'selected' : ''}>Minimal (Inter)</option>
                <option value="modern" ${fontPreset === 'modern' ? 'selected' : ''}>Modern (Plus Jakarta)</option>
                <option value="geometric" ${fontPreset === 'geometric' ? 'selected' : ''}>Geometric (DM Sans)</option>
                <option value="editorial" ${fontPreset === 'editorial' ? 'selected' : ''}>Editorial (Newsreader)</option>
                <option value="classic" ${fontPreset === 'classic' ? 'selected' : ''}>Classic Serif</option>
                <option value="technical" ${fontPreset === 'technical' ? 'selected' : ''}>Technical (Mono)</option>
              </select>
            </div>
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="ds-heading-weight">Heading Weight</label>
              <select class="select" id="ds-heading-weight" name="headingWeight">
                <option value="600" ${headingWeight === '600' ? 'selected' : ''}>Semibold (600)</option>
                <option value="700" ${headingWeight === '700' ? 'selected' : ''}>Bold (700)</option>
                <option value="800" ${headingWeight === '800' ? 'selected' : ''}>Extra Bold (800)</option>
              </select>
            </div>
          </div>
          <div class="field-group" style="margin:10px 0 0;">
            <label class="field-label">Type Scale</label>
            <div class="seg-control">
              <button type="button" class="seg-btn ${typeScale === 'compact' ? 'active' : ''}" data-ds-seg="typeScale:compact">Compact</button>
              <button type="button" class="seg-btn ${typeScale === 'standard' ? 'active' : ''}" data-ds-seg="typeScale:standard">Standard</button>
              <button type="button" class="seg-btn ${typeScale === 'comfortable' ? 'active' : ''}" data-ds-seg="typeScale:comfortable">Comfortable</button>
            </div>
            <input type="hidden" name="typeScale" value="${escapeHtml(typeScale)}" />
          </div>
        </div>

        <div style="padding-bottom:14px;border-bottom:1px solid var(--border-subtle);">
          <div style="font-size:12px;font-weight:700;color:var(--ink-primary);margin-bottom:10px;">Fields &amp; Layout</div>
          <div class="field-group">
            <label class="field-label">Input Style</label>
            <div class="seg-control">
              <button type="button" class="seg-btn ${inputStyle === 'outlined' ? 'active' : ''}" data-ds-seg="inputStyle:outlined">Outlined</button>
              <button type="button" class="seg-btn ${inputStyle === 'filled' ? 'active' : ''}" data-ds-seg="inputStyle:filled">Filled</button>
              <button type="button" class="seg-btn ${inputStyle === 'underline' ? 'active' : ''}" data-ds-seg="inputStyle:underline">Underline</button>
            </div>
            <input type="hidden" name="inputStyle" value="${escapeHtml(inputStyle)}" />
          </div>
          <div class="form-grid-2">
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="ds-field-radius">Field Corners</label>
              <select class="select" id="ds-field-radius" name="fieldRadius">
                <option value="sharp" ${fieldRadius === 'sharp' ? 'selected' : ''}>Sharp (4px)</option>
                <option value="soft" ${fieldRadius === 'soft' ? 'selected' : ''}>Soft (8px)</option>
                <option value="rounded" ${fieldRadius === 'rounded' ? 'selected' : ''}>Rounded (14px)</option>
              </select>
            </div>
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="ds-field-density">Field Spacing</label>
              <select class="select" id="ds-field-density" name="fieldDensity">
                <option value="compact" ${fieldDensity === 'compact' ? 'selected' : ''}>Compact</option>
                <option value="standard" ${fieldDensity === 'standard' ? 'selected' : ''}>Standard</option>
                <option value="spacious" ${fieldDensity === 'spacious' ? 'selected' : ''}>Spacious</option>
              </select>
            </div>
          </div>
          <div class="form-grid-2" style="margin-top:10px;">
            <div class="field-group" style="margin:0;">
              <label class="field-label">Form Width</label>
              <div class="seg-control">
                <button type="button" class="seg-btn ${formWidth === 'compact' ? 'active' : ''}" data-ds-seg="formWidth:compact">Compact</button>
                <button type="button" class="seg-btn ${formWidth === 'standard' ? 'active' : ''}" data-ds-seg="formWidth:standard">Std</button>
                <button type="button" class="seg-btn ${formWidth === 'wide' ? 'active' : ''}" data-ds-seg="formWidth:wide">Wide</button>
              </div>
              <input type="hidden" name="formWidth" value="${escapeHtml(formWidth)}" />
            </div>
            <div class="field-group" style="margin:0;">
              <label class="field-label">Label Position</label>
              <div class="seg-control cols-2">
                <button type="button" class="seg-btn ${labelAlign === 'top' ? 'active' : ''}" data-ds-seg="labelAlign:top">Top</button>
                <button type="button" class="seg-btn ${labelAlign === 'left' ? 'active' : ''}" data-ds-seg="labelAlign:left">Left</button>
              </div>
              <input type="hidden" name="labelAlign" value="${escapeHtml(labelAlign)}" />
            </div>
          </div>
        </div>

        <div style="padding-bottom:14px;border-bottom:1px solid var(--border-subtle);">
          <div style="font-size:12px;font-weight:700;color:var(--ink-primary);margin-bottom:10px;">Buttons</div>
          <div class="form-grid-2">
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="ds-btn-shape">Button Shape</label>
              <select class="select" id="ds-btn-shape" name="buttonShape">
                <option value="sharp" ${buttonShape === 'sharp' ? 'selected' : ''}>Sharp (4px)</option>
                <option value="rounded" ${buttonShape === 'rounded' ? 'selected' : ''}>Rounded (10px)</option>
                <option value="pill" ${buttonShape === 'pill' ? 'selected' : ''}>Pill (Full)</option>
              </select>
            </div>
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="ds-btn-style">Button Style</label>
              <select class="select" id="ds-btn-style" name="buttonStyle">
                <option value="solid" ${buttonStyle === 'solid' ? 'selected' : ''}>Solid Fill</option>
                <option value="outline" ${buttonStyle === 'outline' ? 'selected' : ''}>Outline</option>
                <option value="soft" ${buttonStyle === 'soft' ? 'selected' : ''}>Soft Tint</option>
              </select>
            </div>
          </div>
          <div class="field-group" style="margin:10px 0 0;">
            <label class="field-label">Button Width</label>
            <div class="seg-control cols-2">
              <button type="button" class="seg-btn ${buttonWidth === 'full' ? 'active' : ''}" data-ds-seg="buttonWidth:full">Full Width</button>
              <button type="button" class="seg-btn ${buttonWidth === 'auto' ? 'active' : ''}" data-ds-seg="buttonWidth:auto">Auto Fit</button>
            </div>
            <input type="hidden" name="buttonWidth" value="${escapeHtml(buttonWidth)}" />
          </div>
        </div>

        <div class="field-group" style="margin:0;">
          <label class="field-label" for="ds-logo">Form Logo Override (Optional)</label>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              Upload
              <input type="file" id="ds-logo-file" accept="image/svg+xml,image/png,image/jpeg,image/webp" style="display:none;" />
            </label>
            <input class="input mono" id="ds-logo" name="logoUrl" value="${escapeHtml(design.logoUrl || '')}" placeholder="https://yourdomain.com/logo.png" style="flex:1;min-width:160px;" />
          </div>
          <input type="hidden" name="radiusPreset" value="${escapeHtml(radiusPreset)}" />
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="field-group">
        <label class="field-label" for="ds-css">Custom CSS Override</label>
        <textarea class="textarea mono" id="ds-css" name="customCss" rows="11" placeholder=".af-card { border-width: 2px; }&#10;.af-btn-primary { letter-spacing: 0.02em; }">${escapeHtml(design.customCss || '')}</textarea>
        <div class="field-hint">Target <code>.af-card</code>, <code>.af-input</code>, <code>.af-label</code>, and <code>.af-btn-primary</code>. Applied directly on live hosted &amp; embedded views.</div>
      </div>
    `;
  }

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Form Designer</h2>
        <p class="drawer-subtitle">Customize colors, typography, layout width, and custom CSS for this form.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <div class="drawer-tabs">
      ${tabs.map((t) => `<button type="button" class="drawer-tab ${t.id === activeTab ? 'active' : ''}" data-drawer-tab="${t.id}">${escapeHtml(t.label)}</button>`).join('')}
    </div>
    <form id="drawer-design-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">${bodyHtml}</div>
      <div class="drawer-footer">
        <button type="button" class="btn btn-ghost btn-sm" style="margin-right:auto;" data-action="reset-form-design">Reset Defaults</button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Save Design</button>
      </div>
    </form>
  `;
}
