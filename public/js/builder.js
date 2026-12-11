import { escapeHtml } from '../api.js?v=9';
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
  const isCard = cfg.layout === 'card';
  const customCss = String(design.customCss || '').replace(/<\/style/gi, '/* blocked */');
  const brandName = ws.brand_name || 'Your Website';

  const renderControl = (f) => {
    const span = isCard ? '12' : f.shrink === 'half' ? '6' : f.shrink === 'third' ? '4' : '12';
    if (f.type === 'heading') {
      return `<div class="c-12"><h3 style="margin:8px 0 2px;font-size:16px;">${escapeHtml(f.label)}</h3></div>`;
    }
    if (f.type === 'paragraph') {
      return `<div class="c-12"><p style="margin:0;font-size:13px;color:#5f737d;">${escapeHtml(f.content || f.label)}</p></div>`;
    }
    if (f.type === 'divider') {
      return `<div class="c-12"><hr style="border:0;border-top:1px solid #d8e3e8;margin:4px 0;"/></div>`;
    }
    const req = f.required ? ' <span style="color:#c53030;">*</span>' : '';
    let inputHtml = `<input class="inp" type="text" placeholder="${escapeHtml(f.placeholder || f.mask || '')}" />`;
    if (f.type === 'textarea') {
      inputHtml = `<textarea class="inp" rows="3" placeholder="${escapeHtml(f.placeholder || '')}"></textarea>`;
    } else if (f.type === 'fullname') {
      inputHtml = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input class="inp" placeholder="First name" /><input class="inp" placeholder="Last name" /></div>`;
    } else if (f.type === 'address') {
      inputHtml = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><input class="inp" style="grid-column:span 2;" placeholder="Street address" /><input class="inp" placeholder="Suburb / City" /><input class="inp" placeholder="State & Postcode" /></div>`;
    } else if (f.type === 'dropdown') {
      inputHtml = `<select class="inp"><option>${escapeHtml(f.placeholder || 'Select an option...')}</option>${(f.options || []).map((o) => `<option>${escapeHtml(o)}</option>`).join('')}</select>`;
    } else if (f.type === 'radio' || f.type === 'checkbox_group') {
      const t = f.type === 'radio' ? 'radio' : 'checkbox';
      const cols = f.spreadColumns === 3 ? 'repeat(3,1fr)' : f.spreadColumns === 2 ? 'repeat(2,1fr)' : '1fr';
      inputHtml = `<div style="display:grid;grid-template-columns:${cols};gap:6px;">${(f.options || []).map((o) => `<label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid #d8e3e8;border-radius:8px;font-size:13px;"><input type="${t}" name="${escapeHtml(f.name)}" />${escapeHtml(o)}</label>`).join('')}</div>`;
    } else if (f.type === 'checkbox') {
      return `<div class="c-${span}"><label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #d8e3e8;border-radius:8px;font-size:13px;"><input type="checkbox" />${escapeHtml(f.label)}${req}</label></div>`;
    } else if (f.type === 'rating') {
      inputHtml = `<div style="display:flex;gap:6px;">${[1, 2, 3, 4, 5].map(() => `<button type="button" class="star-btn">&#9733;</button>`).join('')}</div>`;
    } else if (f.type === 'scale') {
      const max = Math.max(3, Math.min(10, Number(f.scaleMax) || 5));
      inputHtml = `<div><div style="display:flex;gap:5px;">${Array.from({ length: max }, (_, idx) => `<button type="button" class="scale-btn">${idx + 1}</button>`).join('')}</div><div style="display:flex;justify-content:space-between;font-size:11px;color:#5f737d;margin-top:4px;"><span>${escapeHtml(f.scaleMinLabel || 'Not at all')}</span><span>${escapeHtml(f.scaleMaxLabel || 'Extremely')}</span></div></div>`;
    } else if (f.type === 'file') {
      inputHtml = `<div style="border:1.5px dashed #b9cad3;border-radius:10px;padding:14px;text-align:center;font-size:12.5px;color:#5f737d;background:#f8fbfc;">Choose file (Max ${Number(f.fileMaxMb || 5)} MB)</div>`;
    } else if (f.type === 'signature') {
      inputHtml = `<div style="height:70px;border:1px solid #d8e3e8;border-radius:8px;background:#fbfdfe;display:grid;place-items:center;font-size:12px;color:#5f737d;">Sign here</div>`;
    } else if (f.type === 'date' || f.type === 'time') {
      inputHtml = `<input class="inp" type="${f.type}" />`;
    }
    return `<div class="c-${span} fld-row"><label class="lbl">${escapeHtml(f.label)}${req}</label><div class="ctrl">${inputHtml}</div></div>`;
  };

  const visibleFields = fields.filter((f) => f.type !== 'page_break');
  let bodyInsideCard = '';
  if (isCard && visibleFields.length > 0) {
    bodyInsideCard = `
      <div class="card-progress-bar"><div class="card-progress-fill" id="pv-prog" style="width:${Math.round(100 / visibleFields.length)}%"></div></div>
      <div id="pv-step-label" style="font-size:11.5px;color:#5f737d;font-weight:600;margin-bottom:12px;">Question 1 of ${visibleFields.length}</div>
      ${visibleFields
        .map((f, idx) => `<div class="pv-step" data-step="${idx}" style="${idx === 0 ? '' : 'display:none;'}"><div class="grid">${renderControl(f)}</div></div>`)
        .join('')}
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:18px;gap:8px;">
        <button type="button" id="pv-prev" class="btn-sec" style="visibility:hidden;">Back</button>
        <button type="button" id="pv-next" class="btn">${visibleFields.length > 1 ? 'Next' : escapeHtml(cfg.submitLabel || 'Send enquiry')}</button>
      </div>
      <script>
        (function(){
          var idx=0, total=${visibleFields.length}, steps=document.querySelectorAll('.pv-step');
          var prev=document.getElementById('pv-prev'), next=document.getElementById('pv-next'), lbl=document.getElementById('pv-step-label'), prog=document.getElementById('pv-prog');
          function sync(){
            steps.forEach(function(s,i){ s.style.display=i===idx?'':'none'; });
            if(prev) prev.style.visibility=idx>0?'visible':'hidden';
            if(next) next.textContent=idx<total-1?'Next':'${escapeHtml(cfg.submitLabel || 'Send enquiry').replace(/'/g, "\\'")}';
            if(lbl) lbl.textContent='Question '+(idx+1)+' of '+total;
            if(prog) prog.style.width=Math.round(((idx+1)/total)*100)+'%';
          }
          if(prev) prev.addEventListener('click',function(){ if(idx>0){ idx--; sync(); } });
          if(next) next.addEventListener('click',function(){ if(idx<total-1){ idx++; sync(); } });
        })();
      </script>
    `;
  } else {
    bodyInsideCard = `
      <div class="grid">${visibleFields.map(renderControl).join('')}</div>
      <button type="button" class="btn">${escapeHtml(cfg.submitLabel || 'Send enquiry')}</button>
    `;
  }

  const formCardHtml = `
    <div class="card">
      <h2 style="margin:0 0 4px;font-size:20px;">${escapeHtml(form.name)}</h2>
      ${cfg.description ? `<p style="margin:0 0 16px;font-size:13px;color:#5f737d;">${escapeHtml(cfg.description)}</p>` : '<div style="height:12px;"></div>'}
      ${bodyInsideCard}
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

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}
    body{margin:0;padding:${previewStyle === 'hosted' ? '24px 18px' : '0'};font-family:Inter,system-ui,sans-serif;background:${previewStyle === 'hosted' ? escapeHtml(bg) : '#f8fafc'};color:#14383e;min-height:100vh}
    .card{max-width:${previewStyle === 'drawer' || previewStyle === 'popover' ? '100%' : maxWidth};margin:0 auto;background:${escapeHtml(surface)};border:1px solid #d8e3e8;border-radius:${cardRadius};padding:${previewStyle === 'popover' ? '18px' : '26px'};box-shadow:0 8px 24px -12px rgba(20,56,62,.12)}
    .grid{display:grid;grid-template-columns:repeat(12,1fr);gap:12px}
    .c-12{grid-column:span 12}.c-6{grid-column:span 6}.c-4{grid-column:span 4}
    ${isLeft ? '.fld-row{display:grid;grid-template-columns:150px minmax(0,1fr);gap:10px;align-items:start}.lbl{padding-top:8px;margin-bottom:0!important}' : ''}
    .lbl{display:block;font-size:12.5px;font-weight:600;margin-bottom:5px}
    .inp{width:100%;padding:9px 11px;${inpBorder}font:inherit;font-size:13px;background:${inpBg};color:#14383e}
    .star-btn{width:34px;height:34px;border-radius:8px;border:1px solid #d8e3e8;background:#fff;color:#d97706;font-size:16px;cursor:pointer}
    .scale-btn{flex:1;height:32px;border-radius:8px;border:1px solid #d8e3e8;background:#fff;color:#14383e;font-weight:600;font-size:12.5px;cursor:pointer}
    .btn{margin-top:16px;padding:10px 22px;border:0;border-radius:999px;background:${escapeHtml(accent)};color:${escapeHtml(accentText)};font-weight:600;font-size:13px;cursor:pointer}
    .btn-sec{margin-top:16px;padding:9px 18px;border:1px solid #d8e3e8;border-radius:999px;background:#fff;color:#14383e;font-weight:600;font-size:13px;cursor:pointer}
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
  </style></head><body>${stageHtml}</body></html>`;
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
            <a class="btn btn-secondary btn-sm" href="/f/${escapeHtml(cfg.slug || form.slug || form.id)}" target="_blank" rel="noopener noreferrer">${icons.external} Live URL</a>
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
    bodyHtml = `
      <div class="field-group">
        <label class="field-label" for="fd-name">Unique Field Key (URL Prefill &amp; Email Token)</label>
        <div style="display:flex;gap:8px;align-items:center;">
          <input class="input mono" id="fd-name" name="name" value="${escapeHtml(field.name || '')}" required />
          <button type="button" class="btn btn-secondary btn-sm" data-copy-text="{${escapeHtml(field.name || '')}}" title="Copy email/thank-you merge tag">${icons.copy} {tag}</button>
        </div>
        <div class="field-hint">Prefill URL parameter: <code>?${escapeHtml(field.name)}=value</code></div>
      </div>
      <div class="field-group">
        <label class="field-label" for="fd-placeholder-adv">Placeholder</label>
        <input class="input" id="fd-placeholder-adv" name="placeholder" value="${escapeHtml(field.placeholder || '')}" />
      </div>
      <div class="field-group">
        <label class="field-label" for="fd-default-adv">Default Value</label>
        <input class="input" id="fd-default-adv" name="defaultValue" value="${escapeHtml(field.defaultValue || '')}" />
      </div>
      <div class="field-group">
        <label class="field-label" for="fd-preset">Validation Format</label>
        <select class="select" id="fd-preset" name="preset">
          ${VALIDATION_PRESETS.map((p) => `<option value="${p.id}" ${(v.preset || 'none') === p.id ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="fd-pattern">Custom Regex Pattern</label>
        <input class="input mono" id="fd-pattern" name="pattern" value="${escapeHtml(v.pattern || '')}" placeholder="e.g. ^INV-[0-9]{4}$" />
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
  const bg = design.bgColor || workspace.bg_color || '#eef4f6';
  const surface = design.surfaceColor || workspace.surface_color || '#ffffff';
  const accent = design.accentColor || workspace.accent_color || '#14383e';
  const accentText = design.accentTextColor || workspace.accent_text_color || '#ffffff';
  const fontPreset = design.fontPreset || workspace.font_preset || 'minimal';
  const radiusPreset = design.radiusPreset || workspace.radius_preset || 'balanced';
  const inputStyle = design.inputStyle || 'outlined';
  const labelAlign = design.labelAlign || 'top';
  const formWidth = design.formWidth || 'standard';

  const tabs = [
    { id: 'colors', label: 'Colors & Themes' },
    { id: 'styles', label: 'Styles & Layout' },
    { id: 'css', label: 'Custom CSS' },
  ];

  let bodyHtml = '';
  if (activeTab === 'colors') {
    bodyHtml = `
      <div class="field-group">
        <label class="field-label">Theme Presets</label>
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

      <div class="form-grid-2" style="margin-top:16px;">
        <div class="field-group">
          <label class="field-label" for="ds-bg">Page Canvas</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="color" value="${escapeHtml(bg)}" data-sync-color="ds-bg" style="width:36px;height:36px;border:0;background:transparent;cursor:pointer;" />
            <input class="input mono" id="ds-bg" name="bgColor" value="${escapeHtml(design.bgColor || '')}" placeholder="${escapeHtml(bg)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="ds-surface">Form Surface</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="color" value="${escapeHtml(surface)}" data-sync-color="ds-surface" style="width:36px;height:36px;border:0;background:transparent;cursor:pointer;" />
            <input class="input mono" id="ds-surface" name="surfaceColor" value="${escapeHtml(design.surfaceColor || '')}" placeholder="${escapeHtml(surface)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="ds-accent">Primary / Button Color</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="color" value="${escapeHtml(accent)}" data-sync-color="ds-accent" style="width:36px;height:36px;border:0;background:transparent;cursor:pointer;" />
            <input class="input mono" id="ds-accent" name="accentColor" value="${escapeHtml(design.accentColor || '')}" placeholder="${escapeHtml(accent)}" />
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="ds-accent-text">Button Text Color</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="color" value="${escapeHtml(accentText)}" data-sync-color="ds-accent-text" style="width:36px;height:36px;border:0;background:transparent;cursor:pointer;" />
            <input class="input mono" id="ds-accent-text" name="accentTextColor" value="${escapeHtml(design.accentTextColor || '')}" placeholder="${escapeHtml(accentText)}" />
          </div>
        </div>
      </div>
    `;
  } else if (activeTab === 'styles') {
    bodyHtml = `
      <div class="field-group">
        <label class="field-label">Form Width</label>
        <div class="seg-control">
          <button type="button" class="seg-btn ${formWidth === 'compact' ? 'active' : ''}" data-ds-seg="formWidth:compact">Compact</button>
          <button type="button" class="seg-btn ${formWidth === 'standard' ? 'active' : ''}" data-ds-seg="formWidth:standard">Standard</button>
          <button type="button" class="seg-btn ${formWidth === 'wide' ? 'active' : ''}" data-ds-seg="formWidth:wide">Wide</button>
        </div>
        <input type="hidden" name="formWidth" value="${escapeHtml(formWidth)}" />
      </div>

      <div class="field-group">
        <label class="field-label">Input Style</label>
        <div class="seg-control">
          <button type="button" class="seg-btn ${inputStyle === 'outlined' ? 'active' : ''}" data-ds-seg="inputStyle:outlined">Outlined</button>
          <button type="button" class="seg-btn ${inputStyle === 'filled' ? 'active' : ''}" data-ds-seg="inputStyle:filled">Filled</button>
          <button type="button" class="seg-btn ${inputStyle === 'underline' ? 'active' : ''}" data-ds-seg="inputStyle:underline">Underline</button>
        </div>
        <input type="hidden" name="inputStyle" value="${escapeHtml(inputStyle)}" />
      </div>

      <div class="field-group">
        <label class="field-label">Question Label Alignment</label>
        <div class="seg-control cols-2">
          <button type="button" class="seg-btn ${labelAlign === 'top' ? 'active' : ''}" data-ds-seg="labelAlign:top">Top Stacked</button>
          <button type="button" class="seg-btn ${labelAlign === 'left' ? 'active' : ''}" data-ds-seg="labelAlign:left">Left Inline</button>
        </div>
        <input type="hidden" name="labelAlign" value="${escapeHtml(labelAlign)}" />
      </div>

      <div class="form-grid-2">
        <div class="field-group">
          <label class="field-label" for="ds-font">Typography Preset</label>
          <select class="select" id="ds-font" name="fontPreset">
            <option value="minimal" ${fontPreset === 'minimal' ? 'selected' : ''}>Minimal (Inter)</option>
            <option value="modern" ${fontPreset === 'modern' ? 'selected' : ''}>Modern (Plus Jakarta)</option>
            <option value="editorial" ${fontPreset === 'editorial' ? 'selected' : ''}>Editorial (Newsreader)</option>
            <option value="bold" ${fontPreset === 'bold' ? 'selected' : ''}>Geometric (Manrope)</option>
          </select>
        </div>
        <div class="field-group">
          <label class="field-label" for="ds-radius">Corner Roundness</label>
          <select class="select" id="ds-radius" name="radiusPreset">
            <option value="sharp" ${radiusPreset === 'sharp' ? 'selected' : ''}>Sharp (6-8px)</option>
            <option value="balanced" ${radiusPreset === 'balanced' ? 'selected' : ''}>Balanced (10-16px)</option>
            <option value="soft" ${radiusPreset === 'soft' ? 'selected' : ''}>Soft (12-24px)</option>
          </select>
        </div>
      </div>

      <div class="field-group">
        <label class="field-label" for="ds-logo">Form Logo Override URL (Optional)</label>
        <input class="input mono" id="ds-logo" name="logoUrl" type="url" value="${escapeHtml(design.logoUrl || '')}" placeholder="https://yourdomain.com/logo.png" />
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
