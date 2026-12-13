/**
 * AskForms Live Form Hub Embed (Zero-Maintenance Auto-Updating Portal)
 * Embed once on any website. Whenever forms are created, edited, or archived in
 * AskForms, the embedded hub updates automatically without editing your website.
 *
 * Modes:
 *   - data-mode="inline"  (mounts directly into data-target or after the script tag)
 *   - data-mode="drawer"  (floating launcher button + slide-over drawer)
 *   - data-mode="popover" (floating launcher button + corner popover)
 *   - data-mode="modal"   (floating launcher button + centered lightbox modal)
 */
(function () {
  if (window.__AskFormsHubLoaded) return;
  window.__AskFormsHubLoaded = true;

  var scriptEl =
    document.currentScript ||
    document.querySelector('script[data-workspace][src*="hub.js"]');

  var scriptSrc = (scriptEl && scriptEl.getAttribute('src')) || '';
  var hostOrigin = 'https://askforms.app';
  try {
    if (scriptSrc) hostOrigin = new URL(scriptSrc, window.location.origin).origin;
  } catch (e) {}

  var workspaceId = (scriptEl && scriptEl.getAttribute('data-workspace')) || 'default';
  var mode = (scriptEl && scriptEl.getAttribute('data-mode')) || 'inline';
  var targetSel = (scriptEl && scriptEl.getAttribute('data-target')) || '';
  var launcherLabel = (scriptEl && scriptEl.getAttribute('data-label')) || 'Forms & Enquiries';
  var position = (scriptEl && scriptEl.getAttribute('data-position')) || 'right';
  var accentOverride = (scriptEl && scriptEl.getAttribute('data-accent')) || '';
  var showLauncher = mode === 'inline' ? false : !scriptEl || scriptEl.getAttribute('data-launcher') !== 'false';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var styleEl = document.createElement('style');
  styleEl.id = 'askforms-hub-styles';
  styleEl.textContent = [
    '.afh-root{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#14383e;box-sizing:border-box;}',
    '.afh-root *,.afh-root *::before,.afh-root *::after{box-sizing:border-box;}',
    '.afh-card-shell{background:#ffffff;border:1px solid rgba(20,56,62,0.12);border-radius:16px;overflow:hidden;box-shadow:0 12px 32px -12px rgba(14,42,47,0.14);}',
    '.afh-head{padding:16px 20px;color:#ffffff;display:flex;align-items:center;justify-content:space-between;gap:12px;}',
    '.afh-head-left{display:flex;align-items:center;gap:10px;min-width:0;}',
    '.afh-logo{height:26px;max-width:120px;object-fit:contain;display:block;border-radius:6px;background:#ffffff;padding:2px 4px;}',
    '.afh-title{font-size:15.5px;font-weight:700;letter-spacing:-0.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.afh-back{height:30px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,0.28);background:rgba(255,255,255,0.14);color:#ffffff;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px;}',
    '.afh-back:hover{background:rgba(255,255,255,0.24);}',
    '.afh-body{padding:18px 20px;background:#f7f9fa;}',
    '.afh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;}',
    '.afh-item{text-align:left;padding:16px;border-radius:12px;border:1px solid rgba(20,56,62,0.12);background:#ffffff;cursor:pointer;display:flex;flex-direction:column;gap:6px;transition:transform 0.14s ease,border-color 0.14s ease,box-shadow 0.14s ease;}',
    '.afh-item:hover{transform:translateY(-2px);border-color:rgba(20,56,62,0.34);box-shadow:0 8px 20px -8px rgba(14,42,47,0.16);}',
    '.afh-item-title{font-size:14.5px;font-weight:700;color:#14383e;}',
    '.afh-item-desc{font-size:12.5px;color:#4f686c;line-height:1.45;}',
    '.afh-item-cta{margin-top:auto;padding-top:6px;font-size:12.5px;font-weight:700;display:inline-flex;align-items:center;gap:5px;}',
    '.afh-iframe{width:100%;min-height:460px;border:0;display:block;background:#ffffff;}',
    '.afh-foot{padding:10px 18px;border-top:1px solid rgba(20,56,62,0.08);background:#ffffff;font-size:11.5px;color:#5c7478;display:flex;align-items:center;justify-content:center;gap:6px;}',
    '.afh-foot a{color:inherit;text-decoration:none;font-weight:600;}',
    '.afh-launcher{position:fixed;bottom:24px;' + (position === 'left' ? 'left:24px;' : 'right:24px;') + 'z-index:2147483640;height:50px;padding:0 22px;border-radius:9999px;border:1px solid rgba(255,255,255,0.16);color:#ffffff;font-family:inherit;font-size:14.5px;font-weight:700;box-shadow:0 12px 32px -6px rgba(14,42,47,0.34);display:inline-flex;align-items:center;gap:10px;cursor:pointer;transition:transform 0.18s ease;}',
    '.afh-launcher:hover{transform:translateY(-2px);}',
    '.afh-backdrop{position:fixed;inset:0;background:rgba(14,42,47,0.44);backdrop-filter:blur(3px);z-index:2147483641;opacity:0;pointer-events:none;transition:opacity 0.2s ease;}',
    '.afh-backdrop.afh-open{opacity:1;pointer-events:auto;}',
    '.afh-panel{position:fixed;z-index:2147483642;background:#ffffff;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px -12px rgba(14,42,47,0.28);transition:transform 0.24s cubic-bezier(0.22,1,0.36,1),opacity 0.2s ease;opacity:0;pointer-events:none;}',
    '.afh-panel.afh-mode-drawer{top:12px;bottom:12px;' + (position === 'left' ? 'left:12px;transform:translateX(-106%);' : 'right:12px;transform:translateX(106%);') + 'width:min(480px,calc(100vw - 24px));border-radius:18px;}',
    '.afh-panel.afh-mode-drawer.afh-open{transform:translateX(0);opacity:1;pointer-events:auto;}',
    '.afh-panel.afh-mode-popover{bottom:86px;' + (position === 'left' ? 'left:24px;' : 'right:24px;') + 'width:min(420px,calc(100vw - 32px));height:min(620px,calc(100vh - 116px));border-radius:18px;transform:translateY(16px) scale(0.97);}',
    '.afh-panel.afh-mode-popover.afh-open{transform:translateY(0) scale(1);opacity:1;pointer-events:auto;}',
    '.afh-panel.afh-mode-modal{top:50%;left:50%;width:min(680px,calc(100vw - 28px));height:min(680px,calc(100vh - 48px));border-radius:18px;transform:translate(-50%,-48%) scale(0.96);}',
    '.afh-panel.afh-mode-modal.afh-open{transform:translate(-50%,-50%) scale(1);opacity:1;pointer-events:auto;}',
    '.afh-close{width:30px;height:30px;border-radius:999px;border:0;background:rgba(255,255,255,0.16);color:#ffffff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1;}',
    '.afh-close:hover{background:rgba(255,255,255,0.28);}',
    '.afh-panel-scroll{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;}',
  ].join('\n');
  document.head.appendChild(styleEl);

  var hubData = null;
  var activeSlug = null;
  var activeCategory = 'all';
  var isOpen = false;
  var inlineHost = null;
  var panelEl = null;
  var backdropEl = null;
  var launcherEl = null;

  function getAccent() {
    return accentOverride || (hubData && hubData.workspace && hubData.workspace.accent_color) || '#14383e';
  }

  function getHeaderBg() {
    return (hubData && hubData.workspace && hubData.workspace.header_color) || accentOverride || (hubData && hubData.workspace && hubData.workspace.accent_color) || '#14383e';
  }

  function getHeaderText() {
    return (hubData && hubData.workspace && hubData.workspace.header_text_color) || '#ffffff';
  }

  function renderInnerHtml(container, isOverlay) {
    if (!hubData) {
      container.innerHTML = '<div class="afh-body" style="text-align:center;padding:32px;font-size:13px;color:#5c7478;">Loading forms...</div>';
      return;
    }
    var ws = hubData.workspace || {};
    var forms = Array.isArray(hubData.forms) ? hubData.forms : [];
    var accent = getAccent();
    var headerBg = getHeaderBg();
    var headerText = getHeaderText();
    var selectedForm = activeSlug ? forms.find(function (f) { return f.slug === activeSlug || f.id === activeSlug; }) : null;

    var logoTag = ws.logo_url ? '<img class="afh-logo" src="' + esc(ws.logo_url) + '" alt="" />' : '';
    var headerLeft = selectedForm
      ? logoTag + '<span class="afh-title" style="color:' + esc(headerText) + ';">' + esc(selectedForm.name) + '</span>'
      : logoTag + '<span class="afh-title" style="color:' + esc(headerText) + ';">' + esc(launcherLabel || ws.brand_name || 'Enquiries') + '</span>';

    var backIconSvg =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>';
    var closeBtn = selectedForm
      ? '<button type="button" class="afh-close" data-afh-back="1" aria-label="Back to all forms" title="Back to all forms" style="color:' + esc(headerText) + ';flex-shrink:0;">' + backIconSvg + '</button>'
      : isOverlay
        ? '<button type="button" class="afh-close" data-afh-close="1" aria-label="Close" title="Close" style="color:' + esc(headerText) + ';flex-shrink:0;">&times;</button>'
        : '';

    var bodyHtml = '';
    if (forms.length === 0) {
      bodyHtml = '<div class="afh-body" style="text-align:center;padding:36px 20px;font-size:13.5px;color:#5c7478;">No active forms published yet.</div>';
    } else if (selectedForm) {
      var frameHeight = isOverlay ? 'height:100%;flex:1;min-height:440px;' : 'min-height:520px;';
      var sep = selectedForm.embed_url.indexOf('?') === -1 ? '?' : '&';
      var frameSrc = selectedForm.embed_url + sep + 'hub=1';
      bodyHtml = '<iframe class="afh-iframe" style="' + frameHeight + '" src="' + esc(frameSrc) + '" title="' + esc(selectedForm.name) + '"></iframe>';
    } else {
      var cats = [];
      forms.forEach(function (f) {
        var c = String(f.category || '').trim();
        if (c && cats.indexOf(c) === -1) cats.push(c);
      });
      var filterHtml =
        cats.length > 1
          ? '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px;">' +
            '<button type="button" data-afh-cat="all" style="padding:5px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid ' +
            (activeCategory === 'all' ? esc(accent) : 'rgba(20,56,62,0.16)') +
            ';background:' +
            (activeCategory === 'all' ? esc(accent) : '#ffffff') +
            ';color:' +
            (activeCategory === 'all' ? '#ffffff' : '#14383e') +
            ';">All (' + forms.length + ')</button>' +
            cats
              .map(function (c) {
                var on = activeCategory === c;
                return (
                  '<button type="button" data-afh-cat="' + esc(c) + '" style="padding:5px 11px;border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid ' +
                  (on ? esc(accent) : 'rgba(20,56,62,0.16)') +
                  ';background:' +
                  (on ? esc(accent) : '#ffffff') +
                  ';color:' +
                  (on ? '#ffffff' : '#14383e') +
                  ';">' + esc(c) + '</button>'
                );
              })
              .join('') +
            '</div>'
          : '';
      var visibleForms =
        activeCategory === 'all'
          ? forms
          : forms.filter(function (f) {
              return String(f.category || '').trim() === activeCategory;
            });

      bodyHtml =
        '<div class="afh-body" style="background:' + esc(ws.bg_color || '#f7f9fa') + ';flex:1;">' +
        filterHtml +
        '<div class="afh-grid">' +
        visibleForms
          .map(function (f) {
            return (
              '<button type="button" class="afh-item" data-afh-open-form="' + esc(f.slug) + '">' +
              (f.category && cats.length > 1 ? '<div style="font-size:11px;font-weight:600;color:#5c7478;">' + esc(f.category) + '</div>' : '') +
              '<div class="afh-item-title">' + esc(f.name) + '</div>' +
              (f.description ? '<div class="afh-item-desc">' + esc(f.description) + '</div>' : '') +
              '<div class="afh-item-cta" style="color:' + esc(accent) + ';">Open form &rarr;</div>' +
              '</button>'
            );
          })
          .join('') +
        '</div></div>';
    }

    var footerHtml = ws.remove_branding
      ? ''
      : '<div class="afh-foot">Powered by <a href="https://askforms.app" target="_blank" rel="noopener noreferrer">AskForms</a></div>';

    var scrollStyle = selectedForm ? 'overflow:hidden;' : '';
    container.innerHTML =
      '<div class="afh-head" style="background:' + esc(headerBg) + ';color:' + esc(headerText) + ';">' +
      '<div class="afh-head-left">' + headerLeft + '</div>' +
      closeBtn +
      '</div>' +
      '<div class="afh-panel-scroll" style="' + scrollStyle + '">' + bodyHtml + '</div>' +
      footerHtml;

    container.querySelectorAll('[data-afh-open-form]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeSlug = btn.getAttribute('data-afh-open-form');
        renderAll();
      });
    });
    container.querySelectorAll('[data-afh-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeCategory = btn.getAttribute('data-afh-cat') || 'all';
        renderAll();
      });
    });
    var backBtn = container.querySelector('[data-afh-back]');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        activeSlug = null;
        renderAll();
      });
    }
    var closeEl = container.querySelector('[data-afh-close]');
    if (closeEl) {
      closeEl.addEventListener('click', closeHub);
    }
  }

  function renderAll() {
    if (launcherEl) {
      launcherEl.style.background = getAccent();
    }
    if (inlineHost) {
      renderInnerHtml(inlineHost, false);
    }
    if (panelEl) {
      renderInnerHtml(panelEl, true);
    }
  }

  function openHub(slug) {
    if (slug) activeSlug = slug;
    if (mode === 'inline') {
      renderAll();
      if (inlineHost) inlineHost.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    isOpen = true;
    renderAll();
    if (backdropEl) backdropEl.classList.add('afh-open');
    if (panelEl) panelEl.classList.add('afh-open');
  }

  function closeHub() {
    isOpen = false;
    if (backdropEl) backdropEl.classList.remove('afh-open');
    if (panelEl) panelEl.classList.remove('afh-open');
  }

  // Mount DOM
  if (mode === 'inline') {
    inlineHost = document.createElement('div');
    inlineHost.className = 'afh-root afh-card-shell';
    var target = targetSel ? document.querySelector(targetSel) : null;
    if (target) {
      target.appendChild(inlineHost);
    } else if (scriptEl && scriptEl.parentNode) {
      scriptEl.parentNode.insertBefore(inlineHost, scriptEl.nextSibling);
    } else {
      document.body.appendChild(inlineHost);
    }
  } else {
    backdropEl = document.createElement('div');
    backdropEl.className = 'afh-backdrop';
    backdropEl.addEventListener('click', closeHub);
    document.body.appendChild(backdropEl);

    panelEl = document.createElement('aside');
    panelEl.className = 'afh-root afh-panel afh-mode-' + (mode === 'popover' || mode === 'modal' ? mode : 'drawer');
    document.body.appendChild(panelEl);

    if (showLauncher) {
      launcherEl = document.createElement('button');
      launcherEl.type = 'button';
      launcherEl.className = 'afh-launcher';
      launcherEl.style.background = getAccent();
      launcherEl.innerHTML = '<span>' + esc(launcherLabel) + '</span>';
      launcherEl.addEventListener('click', function () {
        if (isOpen) closeHub();
        else openHub();
      });
      document.body.appendChild(launcherEl);
    }
  }

  // Auto-resize inline iframes & sync per-form header theme/logo when embedded AskForms posts messages
  window.addEventListener('message', function (ev) {
    if (!ev.data) return;
    if (ev.data.type === 'askforms:resize') {
      var h = Number(ev.data.height);
      if (!h || h < 200) return;
      if (inlineHost) {
        var frame = inlineHost.querySelector('iframe.afh-iframe');
        if (frame) frame.style.height = Math.min(2600, h + 16) + 'px';
      }
      return;
    }
    if (ev.data.type === 'askforms:theme' && activeSlug) {
      [inlineHost, panelEl].forEach(function (host) {
        if (!host) return;
        var head = host.querySelector('.afh-head');
        var titleEl = host.querySelector('.afh-title');
        var closeBtnEl = host.querySelector('.afh-close');
        var logoEl = host.querySelector('.afh-logo');
        if (head && ev.data.headerBg) head.style.background = String(ev.data.headerBg);
        if (head && ev.data.headerText) head.style.color = String(ev.data.headerText);
        if (titleEl && ev.data.headerText) titleEl.style.color = String(ev.data.headerText);
        if (closeBtnEl && ev.data.headerText) closeBtnEl.style.color = String(ev.data.headerText);
        if (ev.data.logoUrl) {
          if (logoEl) {
            logoEl.src = String(ev.data.logoUrl);
          } else if (head) {
            var left = head.querySelector('.afh-head-left');
            if (left) {
              var img = document.createElement('img');
              img.className = 'afh-logo';
              img.alt = '';
              img.src = String(ev.data.logoUrl);
              left.insertBefore(img, left.firstChild);
            }
          }
        }
      });
    }
  });

  // Delegate clicks on [data-askforms-hub-open]
  document.addEventListener('click', function (ev) {
    var trigger = ev.target && ev.target.closest ? ev.target.closest('[data-askforms-hub-open]') : null;
    if (!trigger) return;
    ev.preventDefault();
    var slug = trigger.getAttribute('data-askforms-hub-open');
    openHub(slug && slug !== '1' && slug !== 'true' ? slug : null);
  });

  window.AskFormsHub = { open: openHub, close: closeHub, refresh: loadManifest };

  function loadManifest() {
    renderAll();
    fetch(hostOrigin + '/api/public/hub/' + encodeURIComponent(workspaceId))
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        if (data && data.ok) {
          hubData = data;
          renderAll();
        }
      })
      .catch(function () {});
  }

  loadManifest();
})();
