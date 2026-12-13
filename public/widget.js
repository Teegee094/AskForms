/**
 * AskForms Universal Embed & Popout Script
 * Supports 4 JS widget modes:
 *   - data-mode="inline"   (auto-resizing iframe mounted in place or into data-target)
 *   - data-mode="drawer"   (slide-over panel from right or left)
 *   - data-mode="lightbox" (centered modal dialog)
 *   - data-mode="popover"  (compact corner floating window)
 * Supports data-prefill="true" to forward page query parameters into the form.
 */
(function () {
  if (window.__AskFormsWidgetLoaded) return;
  window.__AskFormsWidgetLoaded = true;

  var scriptEl =
    document.currentScript ||
    document.querySelector('script[data-form][src*="widget.js"]') ||
    document.querySelector('script[data-askforms-script]');

  var scriptSrc = (scriptEl && scriptEl.getAttribute('src')) || '';
  var hostOrigin = window.location.origin;
  try {
    if (scriptSrc) hostOrigin = new URL(scriptSrc, window.location.origin).origin;
  } catch (e) {}

  var defaultFormId = (scriptEl && scriptEl.getAttribute('data-form')) || 'client-intake';
  var defaultMode = (scriptEl && scriptEl.getAttribute('data-mode')) || 'drawer';
  var launcherLabel = (scriptEl && scriptEl.getAttribute('data-label')) || 'Get a Quote';
  var accentColor = (scriptEl && scriptEl.getAttribute('data-accent')) || '#14383e';
  var position = (scriptEl && scriptEl.getAttribute('data-position')) || 'right';
  var prefillEnabled = Boolean(scriptEl && scriptEl.getAttribute('data-prefill') === 'true');
  var inlineTargetSel = (scriptEl && scriptEl.getAttribute('data-target')) || '';
  var showLauncher =
    defaultMode === 'inline'
      ? Boolean(scriptEl && scriptEl.getAttribute('data-launcher') === 'true')
      : !scriptEl || scriptEl.getAttribute('data-launcher') !== 'false';
  var panelTitle = (scriptEl && scriptEl.getAttribute('data-title')) || launcherLabel;

  function buildEmbedUrl(formId, extraPrefill) {
    var base = hostOrigin + '/embed/' + encodeURIComponent(formId || defaultFormId);
    var params = new URLSearchParams();
    if (prefillEnabled && window.location.search) {
      var cur = new URLSearchParams(window.location.search);
      cur.forEach(function (v, k) {
        params.set(k, v);
      });
    }
    if (extraPrefill && typeof extraPrefill === 'object') {
      Object.keys(extraPrefill).forEach(function (k) {
        if (extraPrefill[k] !== undefined && extraPrefill[k] !== null) {
          params.set(k, String(extraPrefill[k]));
        }
      });
    }
    var qs = params.toString();
    return qs ? base + '?' + qs : base;
  }

  var style = document.createElement('style');
  style.id = 'askforms-widget-styles';
  style.textContent = [
    '.af-launcher{position:fixed;bottom:24px;' + (position === 'left' ? 'left:24px;' : 'right:24px;') + 'z-index:2147483640;height:50px;padding:0 22px;border-radius:9999px;border:1px solid rgba(255,255,255,0.16);background:' + accentColor + ';color:#ffffff;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14.5px;font-weight:700;letter-spacing:-0.01em;box-shadow:0 12px 32px -6px rgba(14,42,47,0.34),0 2px 6px rgba(14,42,47,0.14);display:inline-flex;align-items:center;gap:10px;cursor:pointer;transition:transform 0.18s cubic-bezier(0.22,1,0.36,1),box-shadow 0.18s ease;}',
    '.af-launcher:hover{transform:translateY(-2px);box-shadow:0 16px 38px -6px rgba(14,42,47,0.42),0 3px 8px rgba(14,42,47,0.18);}',
    '.af-launcher svg{flex-shrink:0;}',
    '.af-backdrop{position:fixed;inset:0;background:rgba(14,42,47,0.44);backdrop-filter:blur(3px);z-index:2147483641;opacity:0;pointer-events:none;transition:opacity 0.22s ease;}',
    '.af-backdrop.af-open{opacity:1;pointer-events:auto;}',
    '.af-panel{position:fixed;z-index:2147483642;background:#ffffff;color:#14383e;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px -12px rgba(14,42,47,0.28),0 4px 16px rgba(14,42,47,0.1);transition:transform 0.26s cubic-bezier(0.22,1,0.36,1),opacity 0.2s ease;opacity:0;pointer-events:none;}',
    '.af-panel.af-mode-drawer{top:12px;bottom:12px;' + (position === 'left' ? 'left:12px;transform:translateX(-106%);' : 'right:12px;transform:translateX(106%);') + 'width:min(460px,calc(100vw - 24px));border-radius:20px;border:1px solid rgba(20,56,62,0.1);}',
    '.af-panel.af-mode-drawer.af-open{transform:translateX(0);opacity:1;pointer-events:auto;}',
    '.af-panel.af-mode-popover{bottom:86px;' + (position === 'left' ? 'left:24px;' : 'right:24px;') + 'width:min(400px,calc(100vw - 32px));height:min(600px,calc(100vh - 116px));border-radius:20px;border:1px solid rgba(20,56,62,0.12);transform:translateY(18px) scale(0.97);}',
    '.af-panel.af-mode-popover.af-open{transform:translateY(0) scale(1);opacity:1;pointer-events:auto;}',
    '.af-panel.af-mode-lightbox{top:50%;left:50%;width:min(640px,calc(100vw - 28px));max-height:calc(100vh - 48px);height:min(660px,calc(100vh - 48px));border-radius:20px;border:1px solid rgba(20,56,62,0.12);transform:translate(-50%,-48%) scale(0.96);}',
    '.af-panel.af-mode-lightbox.af-open{transform:translate(-50%,-50%) scale(1);opacity:1;pointer-events:auto;}',
    '.af-head{padding:16px 20px;background:' + accentColor + ';color:#ffffff;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0;}',
    '.af-head-left{display:flex;align-items:center;gap:10px;min-width:0;}',
    '.af-head-logo{height:26px;max-width:120px;object-fit:contain;display:block;border-radius:6px;background:#ffffff;padding:2px 4px;flex-shrink:0;}',
    '.af-head-title{font-size:15px;font-weight:700;letter-spacing:-0.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.af-close{width:32px;height:32px;border-radius:999px;border:0;background:rgba(255,255,255,0.14);color:#ffffff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background 0.14s ease;}',
    '.af-close:hover{background:rgba(255,255,255,0.24);}',
    '.af-frame-wrap{flex:1;min-height:0;overflow:hidden;background:#ffffff;display:flex;flex-direction:column;}',
    '.af-iframe{width:100%;height:100%;flex:1;min-height:0;border:0;display:block;background:transparent;}',
    '.af-inline-iframe{width:100%;min-height:420px;border:0;display:block;background:transparent;}'
  ].join('\n');
  document.head.appendChild(style);

  var markSvg =
    '<svg width="18" height="17" viewBox="0 0 256 240" fill="none" aria-hidden="true">' +
    '<rect x="0" y="0" width="252" height="32" rx="16" fill="currentColor"/>' +
    '<rect x="0" y="56" width="252" height="32" rx="16" fill="currentColor"/>' +
    '<path d="M16 112H236A16 16 0 0 1 236 144H229.1L204.8 124.8A27 27 0 0 0 161.1 144H16A16 16 0 0 1 16 112Z" fill="currentColor"/>' +
    '<rect x="0" y="168" width="154" height="32" rx="16" fill="currentColor"/>' +
    '<path d="M188 146L236 184L188 222" stroke="#4FD1C5" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  var closeSvg =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  // Inline Mode Mounting
  var inlineIframe = null;
  if (defaultMode === 'inline') {
    inlineIframe = document.createElement('iframe');
    inlineIframe.className = 'af-inline-iframe';
    inlineIframe.title = panelTitle || 'AskForms';
    inlineIframe.src = buildEmbedUrl(defaultFormId);
    var mountContainer = inlineTargetSel ? document.querySelector(inlineTargetSel) : null;
    if (mountContainer) {
      mountContainer.appendChild(inlineIframe);
    } else if (scriptEl && scriptEl.parentNode) {
      scriptEl.parentNode.insertBefore(inlineIframe, scriptEl.nextSibling);
    } else {
      document.body.appendChild(inlineIframe);
    }
  }

  var isOpen = false;
  var activeFormId = defaultFormId;
  var activeMode = defaultMode === 'inline' ? 'drawer' : defaultMode;

  var backdrop = document.createElement('div');
  backdrop.className = 'af-backdrop';

  var panel = document.createElement('aside');
  panel.className = 'af-panel af-mode-' + activeMode;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', panelTitle);
  panel.innerHTML =
    '<div class="af-head">' +
    '  <div class="af-head-left">' +
    '    <span id="af-panel-logo" style="display:inline-flex;align-items:center;flex-shrink:0;">' + markSvg + '</span>' +
    '    <div class="af-head-title" id="af-panel-title">' + panelTitle + '</div>' +
    '  </div>' +
    '  <button type="button" class="af-close" aria-label="Close">' + closeSvg + '</button>' +
    '</div>' +
    '<div class="af-frame-wrap">' +
    '  <iframe class="af-iframe" id="af-widget-iframe" title="' + panelTitle + '"></iframe>' +
    '</div>';

  var launcher = null;
  if (showLauncher) {
    launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'af-launcher';
    launcher.setAttribute('aria-expanded', 'false');
    launcher.innerHTML = markSvg + '<span>' + launcherLabel + '</span>';
    document.body.appendChild(launcher);
  }

  document.body.appendChild(backdrop);
  document.body.appendChild(panel);

  var iframe = panel.querySelector('#af-widget-iframe');
  var loadedSrc = '';

  function ensureFrameLoaded(formId, prefill) {
    var targetSrc = buildEmbedUrl(formId, prefill);
    if (loadedSrc !== targetSrc) {
      loadedSrc = targetSrc;
      iframe.src = targetSrc;
    }
  }

  function applyPanelModeClass(mode) {
    var safeMode = mode === 'popover' || mode === 'lightbox' ? mode : 'drawer';
    activeMode = safeMode;
    panel.className = 'af-panel af-mode-' + safeMode + (isOpen ? ' af-open' : '');
  }

  function openWidget(opts) {
    opts = opts || {};
    if (opts.formId) activeFormId = opts.formId;
    if (opts.mode) applyPanelModeClass(opts.mode);
    if (opts.title) {
      var titleEl = panel.querySelector('#af-panel-title');
      if (titleEl) titleEl.textContent = opts.title;
    }
    if (opts.accent) {
      var headEl = panel.querySelector('.af-head');
      if (headEl) headEl.style.background = opts.accent;
    }
    if (opts.srcdoc) {
      loadedSrc = '';
      iframe.removeAttribute('src');
      iframe.srcdoc = opts.srcdoc;
    } else {
      iframe.removeAttribute('srcdoc');
      ensureFrameLoaded(activeFormId, opts.prefill);
    }
    isOpen = true;
    panel.classList.add('af-open');
    if (activeMode === 'drawer' || activeMode === 'lightbox') {
      backdrop.classList.add('af-open');
    } else {
      backdrop.classList.remove('af-open');
    }
    if (launcher) launcher.setAttribute('aria-expanded', 'true');
  }

  function closeWidget() {
    isOpen = false;
    panel.classList.remove('af-open');
    backdrop.classList.remove('af-open');
    if (launcher) launcher.setAttribute('aria-expanded', 'false');
  }

  function toggleWidget(opts) {
    if (isOpen && (!opts || !opts.mode || opts.mode === activeMode)) closeWidget();
    else openWidget(opts);
  }

  if (launcher) {
    launcher.addEventListener('click', function () {
      toggleWidget();
    });
  }

  panel.querySelector('.af-close').addEventListener('click', closeWidget);
  backdrop.addEventListener('click', closeWidget);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) closeWidget();
  });

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-askforms], [data-askforms-open], a[href^="#askforms"]');
    if (!trigger) return;
    e.preventDefault();
    var attrForm = trigger.getAttribute('data-askforms') || trigger.getAttribute('data-askforms-open');
    var attrMode = trigger.getAttribute('data-askforms-mode');
    var attrTitle = trigger.getAttribute('data-askforms-title');
    var href = trigger.getAttribute('href') || '';
    var hashForm = href.indexOf('#askforms-') === 0 ? href.slice('#askforms-'.length) : '';
    openWidget({
      formId: attrForm || hashForm || defaultFormId,
      mode: attrMode || activeMode,
      title: attrTitle || undefined,
    });
  });

  window.addEventListener('message', function (e) {
    if (!e.data) return;
    if (e.data.type === 'askforms:resize' || e.data.type === 'formflow:resize') {
      var h = Math.max(320, Number(e.data.height) || 0);
      if (inlineIframe && h > 0) {
        inlineIframe.style.height = (h + 12) + 'px';
      }
      return;
    }
    if (e.data.type === 'askforms:theme') {
      var headEl = panel.querySelector('.af-head');
      var closeEl = panel.querySelector('.af-close');
      var titleEl = panel.querySelector('#af-panel-title');
      var logoSlot = panel.querySelector('#af-panel-logo');
      if (headEl && e.data.headerBg) headEl.style.background = String(e.data.headerBg);
      if (headEl && e.data.headerText) headEl.style.color = String(e.data.headerText);
      if (closeEl && e.data.headerText) closeEl.style.color = String(e.data.headerText);
      if (titleEl && e.data.title) titleEl.textContent = String(e.data.title);
      if (logoSlot && e.data.logoUrl) {
        var img = document.createElement('img');
        img.className = 'af-head-logo';
        img.alt = '';
        img.src = String(e.data.logoUrl);
        logoSlot.innerHTML = '';
        logoSlot.appendChild(img);
      }
    }
  });

  window.AskForms = {
    open: openWidget,
    close: closeWidget,
    toggle: toggleWidget,
  };
})();
