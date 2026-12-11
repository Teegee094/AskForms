import { api, copyText, escapeHtml, formatRelativeTime, isDemoMode } from './api.js?v=8';
import { icons } from './icons.js?v=5';
import { FORM_TEMPLATES, GOOGLE_SHEETS_APPS_SCRIPT, buildNewField } from './js/catalog.js?v=1';
import { buildClientPreviewDoc, renderBuilderTab, renderFieldDrawer } from './js/builder.js?v=1';
import { getFormPageCount, renderConditionDrawer, renderLogicTab } from './js/logic-ui.js?v=1';
import { renderDestinationDrawer, renderDestinationsTab } from './js/destinations.js?v=1';
import { defaultSampleValueForField, renderPasswordDrawer, renderPublishTab } from './js/publish.js?v=1';

const els = {
  app: document.getElementById('app'),
  brandLockup: document.getElementById('brand-lockup'),
  topbar: document.getElementById('topbar'),
  sidebarBackdrop: document.getElementById('sidebar-backdrop'),
  sidebar: document.getElementById('sidebar'),
  sidebarRailToggle: document.getElementById('sidebar-rail-toggle'),
  emergencyResetBanner: document.getElementById('emergency-reset-banner'),
  subTabBar: document.getElementById('sub-tab-bar'),
  content: document.getElementById('content'),
  drawerBackdrop: document.getElementById('drawer-backdrop'),
  drawer: document.getElementById('drawer'),
  toastContainer: document.getElementById('toast-container'),
};

function loadSavedCollapsed() {
  try {
    return localStorage.getItem('askforms_sidebar_collapsed') === '1';
  } catch {
    return false;
  }
}

const state = {
  authenticated: false,
  authEnabled: false,
  emergencyResetActive: false,
  hostedMode: false,
  hostedAccount: null,
  session: null,
  baseUrl: window.location.origin,
  stats: { activeForms: 0, archivedForms: 0, totalForms: 0, forwardedTotal: 0, spamBlocked: 0, deliveryRate: 100 },
  workspace: {},
  forms: [],
  view: 'forms', // 'forms' | 'form' | 'channels' | 'workspace' | 'partner'
  formTab: 'builder', // 'builder' | 'logic' | 'destinations' | 'publish' | 'settings'
  selectedFormId: null,
  selectedForm: null,
  builderConfig: null,
  builderPreviewHtml: '',
  projectFilter: 'ALL',
  statusFilter: 'active',
  searchQuery: '',
  searchOpen: false,
  sidebarCollapsed: loadSavedCollapsed(),
  sidebarMobileOpen: false,
  collapsedProjects: new Set(),
  channelsDefs: [],
  channelsConfig: {},
  partnerClients: [],
  partnerIssuedKey: null,
  testStatuses: {},
  publishEmbedMode: 'inline',
  publishPrefill: true,
  publishPrefillValues: { name: 'Alex Taylor', email: 'alex@company.com.au' },
  drawer: null,
  confirmDeleteFormId: null,
};

let lastRouteKey = '';
let previewTimer = null;
let dndState = { mode: null, fromIdx: -1, addType: null };

function cloneObj(val) {
  return JSON.parse(JSON.stringify(val || {}));
}

function showToast(message) {
  if (!message || !els.toastContainer) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  els.toastContainer.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3000);
}

function isPartnerUser() {
  return Boolean(state.workspace?.license?.isPartner || state.workspace?.is_partner);
}

function getUniqueFieldName(baseName, fields, ignoreIdx = -1) {
  const cleaned =
    String(baseName || 'field')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'field';
  const taken = new Set(fields.map((fld, idx) => (idx === ignoreIdx ? null : fld.name)).filter(Boolean));
  if (!taken.has(cleaned)) return cleaned;
  let suffix = 2;
  while (taken.has(`${cleaned}_${suffix}`)) suffix += 1;
  return `${cleaned}_${suffix}`;
}

function syncSidebarClasses() {
  if (!els.app) return;
  els.app.classList.toggle('sidebar-collapsed', Boolean(state.sidebarCollapsed));
  els.app.classList.toggle('sidebar-open', Boolean(state.sidebarMobileOpen));
  if (els.sidebarRailToggle) {
    els.sidebarRailToggle.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
    els.sidebarRailToggle.setAttribute('aria-label', state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
  }
}

function renderBrandLockup() {
  if (!els.brandLockup) return;
  const ws = state.workspace || {};
  if (ws.logo_url && state.sidebarCollapsed) {
    els.brandLockup.innerHTML = `<img src="${escapeHtml(ws.logo_url)}" alt="${escapeHtml(ws.brand_name || 'AskForms')}" class="brand-logo-img" />`;
    return;
  }
  els.brandLockup.innerHTML = `${icons.brand}<span class="brand-name">${escapeHtml(ws.brand_name || 'AskForms')}</span>`;
}

function renderSearchDropdownHtml() {
  if (!state.searchOpen) return '';
  const q = state.searchQuery.trim().toLowerCase();
  const matches = state.forms
    .filter((f) => {
      if (!q) return !f.is_archived;
      return (
        String(f.name || '').toLowerCase().includes(q) ||
        String(f.slug || '').toLowerCase().includes(q) ||
        String(f.client_name || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 8);

  if (matches.length === 0) {
    return `<div class="header-search-dropdown" id="header-search-dropdown"><div style="padding:12px;font-size:13px;color:var(--ink-muted);text-align:center;">No matching forms found</div></div>`;
  }

  return `
    <div class="header-search-dropdown" id="header-search-dropdown">
      ${matches
        .map(
          (f) => `
            <button type="button" class="header-search-item" data-select-form="${escapeHtml(f.id)}">
              <span style="font-weight:600;color:var(--ink-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(f.name)}</span>
              <span class="tag">${escapeHtml(f.client_name || 'Website')}</span>
            </button>
          `
        )
        .join('')}
    </div>
  `;
}

function updateSearchDropdownInPlace() {
  const container = els.topbar?.querySelector('.header-center');
  if (!container) return;
  const existing = document.getElementById('header-search-dropdown');
  if (existing) existing.remove();
  if (!state.searchOpen) return;
  container.insertAdjacentHTML('beforeend', renderSearchDropdownHtml());
}

function renderTopbar() {
  let screenTitle = 'Forms';
  if (state.view === 'form' && state.selectedForm) screenTitle = state.selectedForm.name;
  else if (state.view === 'channels' || state.view === 'workspace') screenTitle = 'Settings';
  else if (state.view === 'partner') screenTitle = 'Partner Clients';

  const isFormsActive = state.view === 'forms' || state.view === 'form';
  const isSettingsActive = state.view === 'channels' || state.view === 'workspace';
  const isPartnerActive = state.view === 'partner';
  const showPartner = isPartnerUser();
  const impersonating = Boolean(state.workspace?.license?.impersonating);

  els.topbar.innerHTML = `
    <div class="header-left">
      <h1 class="header-screen-title">${escapeHtml(screenTitle)}</h1>
      ${isDemoMode() ? '<span class="tag tag-accent">Demo</span>' : ''}
      ${
        impersonating
          ? `<button type="button" class="btn btn-secondary btn-sm" data-action="exit-impersonation">Exit Client View</button>`
          : ''
      }
    </div>

    <div class="header-center">
      <span class="header-search-icon">${icons.search}</span>
      <input
        id="global-search-input"
        class="header-search-input"
        type="search"
        placeholder="Search forms..."
        value="${escapeHtml(state.searchQuery)}"
        autocomplete="off"
        aria-label="Search forms"
      />
      ${renderSearchDropdownHtml()}
    </div>

    <div class="header-right">
      <nav class="header-nav" aria-label="Primary navigation">
        <button type="button" class="header-nav-link ${isFormsActive ? 'active' : ''}" data-nav="forms">Forms</button>
        <button type="button" class="header-nav-link ${isSettingsActive ? 'active' : ''}" data-nav="channels">Settings</button>
        ${showPartner ? `<button type="button" class="header-nav-link ${isPartnerActive ? 'active' : ''}" data-nav="partner">Partner</button>` : ''}
      </nav>
      <button type="button" class="icon-circle-btn quick-add" data-action="open-create-drawer" title="New form" aria-label="New form">
        ${icons.plus}
      </button>
      ${
        state.authEnabled && !isDemoMode()
          ? `<button type="button" class="icon-circle-btn" data-action="logout" title="Sign out" aria-label="Sign out">${icons.lock}</button>`
          : ''
      }
    </div>
  `;
}

function renderSidebar() {
  const isForms = state.view === 'forms';
  const isSettings = state.view === 'channels' || state.view === 'workspace';
  const isPartner = state.view === 'partner';
  const showPartner = isPartnerUser();

  const activeForms = state.forms.filter((f) => !f.is_archived);
  const groupsMap = new Map();
  for (const f of activeForms) {
    const project = String(f.client_name || 'Website').trim() || 'Website';
    if (!groupsMap.has(project)) groupsMap.set(project, []);
    groupsMap.get(project).push(f);
  }

  const treeHtml =
    groupsMap.size === 0
      ? `<div style="padding:12px 6px;font-size:12.5px;color:rgba(230,255,250,0.65);">No active forms yet.</div>`
      : Array.from(groupsMap.entries())
          .map(([project, items]) => {
            const isCollapsed = state.collapsedProjects.has(project);
            const hasActive = items.some((f) => state.view === 'form' && f.id === state.selectedFormId);
            return `
              <div class="project-group ${isCollapsed ? 'collapsed' : ''} ${hasActive ? 'has-active' : ''}">
                <button type="button" class="project-group-header" data-toggle-project="${escapeHtml(project)}">
                  <span class="project-group-name">${escapeHtml(project)}</span>
                  <span class="project-caret">${icons.chevron}</span>
                </button>
                <ul class="project-forms">
                  ${items
                    .map((f) => {
                      const active = state.view === 'form' && state.selectedFormId === f.id;
                      return `
                        <li>
                          <button type="button" class="tree-form-btn ${active ? 'active' : ''}" data-select-form="${escapeHtml(f.id)}">
                            <span class="tree-form-left">
                              <span class="form-dot ${f.is_active ? '' : 'paused'}"></span>
                              <span class="tree-form-name">${escapeHtml(f.name)}</span>
                            </span>
                            <span class="tree-count">${Number(f.forwarded_count || 0)}</span>
                          </button>
                        </li>
                      `;
                    })
                    .join('')}
                </ul>
              </div>
            `;
          })
          .join('');

  els.sidebar.innerHTML = `
    <div class="sidebar-inner">
      <div class="sidebar-brand-top"></div>

      <div class="sidebar-mobile-nav">
        <button type="button" class="sidebar-nav-btn ${isForms ? 'active' : ''}" data-nav="forms">${icons.forms} <span>Forms</span></button>
        <button type="button" class="sidebar-nav-btn ${isSettings ? 'active' : ''}" data-nav="channels">${icons.gear} <span>Settings</span></button>
        ${showPartner ? `<button type="button" class="sidebar-nav-btn ${isPartner ? 'active' : ''}" data-nav="partner">${icons.shield} <span>Partner</span></button>` : ''}
      </div>

      <div class="sidebar-nav-groups">
        <button type="button" class="sidebar-nav-btn ${isForms ? 'active' : ''}" data-nav="forms">${icons.forms} <span>All Forms</span></button>
        <button type="button" class="sidebar-nav-btn ${isSettings ? 'active' : ''}" data-nav="channels">${icons.gear} <span>Workspace Settings</span></button>
        ${showPartner ? `<button type="button" class="sidebar-nav-btn ${isPartner ? 'active' : ''}" data-nav="partner">${icons.shield} <span>Partner Clients</span></button>` : ''}
      </div>

      <div class="sidebar-divider"></div>

      <div class="sidebar-tree">${treeHtml}</div>

      <div class="sidebar-footer">
        Zero-storage edge pass-through
      </div>
    </div>
  `;
}

function renderSubTabBar() {
  if (state.view === 'form' && state.selectedForm) {
    const f = state.selectedForm;
    const slug = state.builderConfig?.slug || f.slug || f.id;
    const hostedUrl = `${state.baseUrl}/f/${encodeURIComponent(slug)}`;
    const tabs = [
      { id: 'builder', label: 'Builder' },
      { id: 'logic', label: 'Logic' },
      { id: 'destinations', label: 'Destinations' },
      { id: 'publish', label: 'Publish' },
      { id: 'settings', label: 'Settings' },
    ];
    els.subTabBar.classList.remove('hidden');
    els.subTabBar.innerHTML = `
      <div class="sub-tab-bar-inner">
        <nav class="underline-tabs" aria-label="Form workspace tabs">
          ${tabs
            .map(
              (t) =>
                `<button type="button" class="underline-tab ${state.formTab === t.id ? 'active' : ''}" data-form-tab="${t.id}">${t.label}</button>`
            )
            .join('')}
        </nav>
        <div class="toolbar-group" style="padding:6px 0;">
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(hostedUrl)}" target="_blank" rel="noopener">${icons.external} Open Form</a>
          <button type="button" class="btn btn-ghost btn-sm" data-toggle-archive="${escapeHtml(f.id)}">
            ${f.is_archived ? `${icons.restore} Restore` : `${icons.archive} Archive`}
          </button>
        </div>
      </div>
    `;
    return;
  }

  if (state.view === 'channels' || state.view === 'workspace') {
    const ws = state.workspace || {};
    els.subTabBar.classList.remove('hidden');
    els.subTabBar.innerHTML = `
      <div class="sub-tab-bar-inner">
        <nav class="underline-tabs" aria-label="Settings sections">
          <button type="button" class="underline-tab ${state.view === 'channels' ? 'active' : ''}" data-nav="channels">Alert Channels</button>
          <button type="button" class="underline-tab ${state.view === 'workspace' ? 'active' : ''}" data-nav="workspace">Brand &amp; Hosting</button>
        </nav>
        <div class="toolbar-group" style="padding:6px 0;">
          ${
            state.view === 'channels'
              ? `<button type="button" class="btn btn-primary btn-sm" data-action="save-channels">${icons.check} Save Changes</button>`
              : `<button type="button" class="btn btn-secondary btn-sm" data-action="export-brand-kit">${icons.download} Export Brand Kit</button>
                 <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                   Import Brand Kit
                   <input type="file" id="import-brand-input" accept="application/json,.json" style="display:none;" />
                 </label>`
          }
          ${ws.license?.isLicensed && !isDemoMode() ? `<span class="tag tag-success">${escapeHtml(ws.license.licensedDomain)}</span>` : ''}
        </div>
      </div>
    `;
    return;
  }

  els.subTabBar.classList.add('hidden');
  els.subTabBar.innerHTML = '';
}

function wrapContent(innerHtml, shouldAnimate) {
  els.content.innerHTML = `<div class="content-container${shouldAnimate ? ' view-animate' : ''}">${innerHtml}</div>`;
}

function renderFormsOverview(shouldAnimate) {
  const stats = state.stats || {};
  const projects = Array.from(new Set(state.forms.map((f) => String(f.client_name || 'Website').trim() || 'Website')));
  const filtered = state.forms.filter((f) => {
    const matchesStatus = state.statusFilter === 'archived' ? Boolean(f.is_archived) : !f.is_archived;
    const proj = String(f.client_name || 'Website').trim() || 'Website';
    const matchesProject = state.projectFilter === 'ALL' || proj === state.projectFilter;
    return matchesStatus && matchesProject;
  });

  const kpiHtml = `
    <section class="kpi-strip" aria-label="Workspace telemetry">
      <div class="kpi-card">
        <span class="kpi-label">Active Forms</span>
        <span class="kpi-value tabular-nums">${Number(stats.activeForms || 0)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Submissions Forwarded</span>
        <span class="kpi-value tabular-nums">${Number(stats.forwardedTotal || 0)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Spam Blocked</span>
        <span class="kpi-value tabular-nums">${Number(stats.spamBlocked || 0)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Delivery Rate</span>
        <span class="kpi-value tabular-nums">${Number(stats.deliveryRate ?? 100)}%</span>
      </div>
    </section>
  `;

  const toolbarHtml = `
    <div class="toolbar-row">
      <div class="toolbar-group">
        <select class="select" id="forms-project-filter" style="width:auto;min-height:36px;padding:4px 12px;font-size:13px;" aria-label="Filter by project">
          <option value="ALL" ${state.projectFilter === 'ALL' ? 'selected' : ''}>All Projects (${state.forms.filter((f) => !f.is_archived).length})</option>
          ${projects.map((p) => `<option value="${escapeHtml(p)}" ${state.projectFilter === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
        </select>
        <div class="filter-pills" role="group" aria-label="Status filter">
          <button type="button" class="filter-pill ${state.statusFilter === 'active' ? 'active' : ''}" data-status-filter="active">Active</button>
          <button type="button" class="filter-pill ${state.statusFilter === 'archived' ? 'active' : ''}" data-status-filter="archived">Archived</button>
        </div>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn-primary btn-sm" data-action="open-create-drawer">${icons.plus} New Form</button>
      </div>
    </div>
  `;

  const gridHtml =
    filtered.length === 0
      ? `<div class="card card-padded empty-state">
           <div class="empty-state-title">No ${state.statusFilter === 'archived' ? 'archived' : 'matching'} forms</div>
           <p style="margin:0 auto 16px;max-width:420px;font-size:13.5px;">
             ${state.statusFilter === 'archived' ? 'Forms you archive appear here for safe keeping.' : 'Create your first stateless form in seconds with Classic or Card layout.'}
           </p>
           ${state.statusFilter === 'active' ? `<button type="button" class="btn btn-primary btn-sm" data-action="open-create-drawer">${icons.plus} New Form</button>` : ''}
         </div>`
      : `<div class="tile-grid">
           ${filtered
             .map((f) => {
               const cfg = f.config || {};
               const layoutLabel = cfg.layout === 'card' ? 'Card Layout' : 'Classic Layout';
               const fieldCount = Array.isArray(cfg.fields) ? cfg.fields.length : f.fields?.length || 0;
               const ruleCount = Array.isArray(cfg.conditions) ? cfg.conditions.length : 0;
               const whCount = Array.isArray(cfg.destinations?.webhooks)
                 ? cfg.destinations.webhooks.filter((w) => w.enabled !== false).length
                 : 0;
               const emailOn = Boolean(cfg.destinations?.email?.enabled && cfg.destinations?.email?.to);
               const destTotal = whCount + (emailOn ? 1 : 0);
               const slug = cfg.slug || f.slug || f.id;
               const hostedUrl = `${state.baseUrl}/f/${encodeURIComponent(slug)}`;
               const statusBadge = f.is_archived
                 ? '<span class="tag">Archived</span>'
                 : f.is_active
                 ? '<span class="tag tag-success">Active</span>'
                 : '<span class="tag tag-warning">Paused</span>';

               return `
                 <article class="tile-card tile-card-clickable" data-select-form="${escapeHtml(f.id)}">
                   <div class="tile-head">
                     <div class="tile-head-left">
                       <div class="tile-icon-well">${icons.forms}</div>
                       <div class="tile-title-wrap">
                         <h2 class="tile-title">${escapeHtml(f.name)}</h2>
                         <div class="tile-sub">${escapeHtml(f.client_name || 'Website')} | ${layoutLabel}</div>
                       </div>
                     </div>
                     ${statusBadge}
                   </div>

                   <p class="tile-desc">
                     <span class="tabular-nums">${fieldCount}</span> fields | <span class="tabular-nums">${ruleCount}</span> logic rules | <span class="tabular-nums">${destTotal}</span> destinations<br />
                     <span class="tabular-nums">${Number(f.forwarded_count || 0)}</span> forwarded | Last: ${escapeHtml(formatRelativeTime(f.last_forwarded_at))}
                   </p>

                   <div class="tile-footer" data-stop-prop="1">
                     <div style="display:flex;align-items:center;gap:6px;">
                       <button type="button" class="btn btn-secondary btn-sm" data-select-form="${escapeHtml(f.id)}">Edit</button>
                       <button type="button" class="btn btn-ghost btn-sm" data-copy="${escapeHtml(hostedUrl)}" title="Copy hosted link">${icons.copy}</button>
                     </div>
                     <a class="btn btn-ghost btn-sm" href="${escapeHtml(hostedUrl)}" target="_blank" rel="noopener" title="Open form">${icons.external} Open</a>
                   </div>
                 </article>
               `;
             })
             .join('')}
         </div>`;

  wrapContent(`${kpiHtml}${toolbarHtml}${gridHtml}`, shouldAnimate);
}

function renderFormSettingsTab(f, cfg) {
  const sec = cfg.security || {};
  const ty = cfg.thankYou || {};
  const isConfirmDelete = state.confirmDeleteFormId === f.id;

  return `
    <form id="form-settings-form" style="display:flex;flex-direction:column;gap:20px;">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:20px;">
        <section class="card card-padded">
          <h3 class="section-title">Form Details</h3>
          <div class="field-group">
            <label class="field-label" for="fs-name">Form Name</label>
            <input class="input" id="fs-name" name="name" value="${escapeHtml(f.name)}" required />
          </div>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="fs-client">Project / Folder</label>
              <input class="input" id="fs-client" name="client_name" value="${escapeHtml(f.client_name || 'Website')}" />
            </div>
            <div class="field-group">
              <label class="field-label" for="fs-submit">Submit Button Label</label>
              <input class="input" id="fs-submit" name="submitLabel" value="${escapeHtml(cfg.submitLabel || 'Send enquiry')}" />
            </div>
          </div>
          <div class="toggle-row" style="border-bottom:0;padding-bottom:0;">
            <div>
              <div class="cell-primary">Accepting submissions</div>
              <div class="cell-secondary">Pause to temporarily disable public submission POST requests.</div>
            </div>
            <label class="toggle-switch"><input type="checkbox" name="is_active" ${f.is_active ? 'checked' : ''} /><span class="toggle-track"></span></label>
          </div>
        </section>

        <section class="card card-padded">
          <h3 class="section-title">After Submission</h3>
          <div class="field-group">
            <label class="field-label" for="fs-ty-mode">Completion Action</label>
            <select class="select" id="fs-ty-mode" name="thankYouMode">
              <option value="message" ${ty.mode !== 'redirect' ? 'selected' : ''}>Show Thank You Screen</option>
              <option value="redirect" ${ty.mode === 'redirect' ? 'selected' : ''}>Redirect to External URL</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="fs-ty-heading">Thank You Heading</label>
            <input class="input" id="fs-ty-heading" name="thankYouHeading" value="${escapeHtml(ty.heading || 'Submission received')}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="fs-ty-body">Thank You Message</label>
            <textarea class="textarea" id="fs-ty-body" name="thankYouBody" rows="2">${escapeHtml(ty.body || '')}</textarea>
          </div>
          <div class="form-grid-2">
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="fs-redirect">Redirect URL</label>
              <input class="input mono" id="fs-redirect" name="redirectUrl" type="url" value="${escapeHtml(ty.redirectUrl || '')}" placeholder="https://yoursite.com/thank-you" />
            </div>
            <div class="field-group" style="margin:0;">
              <label class="field-label" for="fs-review">Review Gate URL (Optional)</label>
              <input class="input mono" id="fs-review" name="reviewGateUrl" type="url" value="${escapeHtml(cfg.reviewGateUrl || '')}" placeholder="https://g.page/r/..." />
            </div>
          </div>
        </section>

        <section class="card card-padded">
          <h3 class="section-title">Security &amp; Spam Protection</h3>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="fs-origins">Allowed Embed Origins</label>
              <input class="input mono" id="fs-origins" name="allowedOrigins" value="${escapeHtml(sec.allowedOrigins || '*')}" placeholder="yourdomain.com, *" />
            </div>
            <div class="field-group">
              <label class="field-label" for="fs-rate">Hourly IP Rate Limit</label>
              <input class="input" id="fs-rate" name="rateLimitPerHour" type="number" min="1" max="5000" value="${Number(sec.rateLimitPerHour || 120)}" />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="fs-ts-site">Cloudflare Turnstile Site Key</label>
              <input class="input mono" id="fs-ts-site" name="turnstileSiteKey" value="${escapeHtml(sec.turnstileSiteKey || '')}" placeholder="0x4AAA..." />
            </div>
            <div class="field-group">
              <label class="field-label" for="fs-ts-secret">
                Turnstile Secret Key ${sec.hasTurnstileSecret ? '<span class="tag tag-success" style="margin-left:4px;">Saved</span>' : ''}
              </label>
              <input class="input mono" id="fs-ts-secret" name="turnstileSecretKey" type="password" placeholder="${sec.hasTurnstileSecret ? 'Leave blank to keep saved secret' : '0x4AAA...'}" />
            </div>
          </div>
          <div class="toggle-row">
            <div>
              <div class="cell-primary">Honeypot bot trap</div>
              <div class="cell-secondary">Silently drops automated bot submissions filling the hidden field.</div>
            </div>
            <label class="toggle-switch"><input type="checkbox" name="honeypot" ${sec.honeypot !== false ? 'checked' : ''} /><span class="toggle-track"></span></label>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:14px;">
            <span style="font-size:13px;color:var(--ink-secondary);">Password Gate: <strong>${sec.passwordEnabled ? 'Enabled' : 'Disabled'}</strong></span>
            <button type="button" class="btn btn-secondary btn-sm" data-open-password-drawer="1">${icons.lock} ${sec.passwordEnabled ? 'Manage Password' : 'Set Password'}</button>
          </div>
        </section>

        <section class="card card-padded" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
          <div>
            <h3 class="section-title">Form Lifecycle</h3>
            <p style="margin:0 0 14px;font-size:13px;color:var(--ink-secondary);line-height:1.5;">
              Zero respondent records are stored on disk or in SQLite. Deleting a form only removes the form schema and counters.
            </p>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:14px;border-top:1px solid var(--border-subtle);">
            <button type="button" class="btn btn-secondary btn-sm" data-toggle-archive="${escapeHtml(f.id)}">
              ${f.is_archived ? `${icons.restore} Restore Form` : `${icons.archive} Archive Form`}
            </button>
            ${
              isConfirmDelete
                ? `<div style="display:flex;align-items:center;gap:8px;">
                     <button type="button" class="btn btn-danger btn-sm" data-confirm-delete-form="${escapeHtml(f.id)}">Confirm Delete</button>
                     <button type="button" class="btn btn-ghost btn-sm" data-cancel-delete-form="1">Cancel</button>
                   </div>`
                : `<button type="button" class="btn btn-danger btn-sm" data-ask-delete-form="${escapeHtml(f.id)}">${icons.trash} Delete Form</button>`
            }
          </div>
        </section>
      </div>

      <div style="display:flex;justify-content:flex-end;">
        <button type="submit" class="btn btn-primary">${icons.check} Save Form Settings</button>
      </div>
    </form>
  `;
}

function renderFormWorkspace(shouldAnimate) {
  const f = state.selectedForm;
  if (!f) {
    wrapContent('<div class="card card-padded empty-state"><div class="empty-state-title">Select a form from the sidebar</div></div>', shouldAnimate);
    return;
  }

  let bodyHtml = '';
  if (state.formTab === 'builder') bodyHtml = renderBuilderTab(f, state);
  else if (state.formTab === 'logic') bodyHtml = renderLogicTab(f, state);
  else if (state.formTab === 'destinations') bodyHtml = renderDestinationsTab(f, state);
  else if (state.formTab === 'publish') bodyHtml = renderPublishTab(f, state);
  else if (state.formTab === 'settings') bodyHtml = renderFormSettingsTab(f, state.builderConfig || f.config || {});

  wrapContent(bodyHtml, shouldAnimate);
}

function channelIconForId(chId) {
  if (chId === 'email_resend') return icons.mail;
  if (chId === 'ntfy' || chId === 'gotify') return icons.bell;
  if (chId === 'telegram') return icons.send;
  if (chId === 'custom_webhook') return icons.webhook;
  return icons.chat;
}

function renderChannelsView(shouldAnimate) {
  const defs = state.channelsDefs || [];
  const cfg = state.channelsConfig || {};
  const enabledCount = Object.values(cfg).filter((c) => c && c.enabled).length;

  const toolbarHtml = `
    <div class="toolbar-row">
      <div class="toolbar-group">
        <span class="tag tag-accent tabular-nums">${enabledCount} enabled</span>
        <span style="font-size:13px;color:var(--ink-muted);">Global channels alert you whenever any form receives a verified submission.</span>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn-primary btn-sm" data-action="save-channels">${icons.check} Save Changes</button>
      </div>
    </div>
  `;

  const cardsHtml = defs
    .map((ch) => {
      const chCfg = cfg[ch.id] || {};
      const isOn = Boolean(chCfg.enabled);
      const testKey = `channel:${ch.id}`;
      const st = state.testStatuses[testKey];
      let testBtnHtml = '';
      if (isOn) {
        if (st?.state === 'running') {
          testBtnHtml = '<button type="button" class="btn btn-sm btn-secondary" disabled>Testing...</button>';
        } else if (st?.state === 'ok') {
          testBtnHtml = `<button type="button" class="btn btn-sm btn-test-ok" data-test-channel="${escapeHtml(ch.id)}" title="${escapeHtml(st.summary || 'Test alert sent')}">&#10003; OK</button>`;
        } else if (st?.state === 'fail') {
          testBtnHtml = `<button type="button" class="btn btn-sm btn-test-fail" data-test-channel="${escapeHtml(ch.id)}" title="${escapeHtml(st.error || 'Channel test failed')}">Failed</button>`;
        } else {
          testBtnHtml = `<button type="button" class="btn btn-sm btn-ghost" data-test-channel="${escapeHtml(ch.id)}">Test</button>`;
        }
      }

      return `
        <article class="tile-card ${isOn ? 'is-active' : ''}">
          <div class="tile-head">
            <div class="tile-head-left">
              <div class="tile-icon-well">${channelIconForId(ch.id)}</div>
              <div class="tile-title-wrap">
                <h2 class="tile-title">${escapeHtml(ch.name)}</h2>
                <div class="tile-sub">${escapeHtml(ch.cost || 'Free')}</div>
              </div>
            </div>
            <span class="tag ${isOn ? 'tag-success' : ''}">${isOn ? 'Active' : 'Off'}</span>
          </div>
          <p class="tile-desc">${escapeHtml(ch.description)}</p>
          <div class="tile-footer">
            <button type="button" class="btn btn-secondary btn-sm" data-open-channel-drawer="${escapeHtml(ch.id)}">${isOn ? 'Configure' : 'Connect'}</button>
            ${testBtnHtml}
          </div>
        </article>
      `;
    })
    .join('');

  wrapContent(`${toolbarHtml}<div class="tile-grid">${cardsHtml}</div>`, shouldAnimate);
}

function renderWorkspaceView(shouldAnimate) {
  const ws = state.workspace || {};
  const demo = isDemoMode();
  const activeAccent = ws.accent_color || '#14383e';
  const activeBg = ws.bg_color || '#eef4f6';
  const accentSwatches = [
    { hex: '#14383e', label: 'Deep Petrol' },
    { hex: '#0d9488', label: 'Teal' },
    { hex: '#2563eb', label: 'Cobalt' },
    { hex: '#7c3aed', label: 'Indigo' },
    { hex: '#c2410c', label: 'Terracotta' },
    { hex: '#111827', label: 'Obsidian' },
  ];
  const bgSwatches = [
    { hex: '#eef4f6', label: 'Cool Ice' },
    { hex: '#f7f5f2', label: 'Warm Alabaster' },
    { hex: '#ffffff', label: 'Pure White' },
    { hex: '#f3f6f4', label: 'Soft Sage' },
    { hex: '#f8fafc', label: 'Slate Mist' },
  ];

  const html = `
    <form id="workspace-settings-form" style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(290px,0.8fr);gap:24px;align-items:start;">
      <div style="display:flex;flex-direction:column;gap:20px;">
        <section class="card card-padded">
          <h2 class="section-title">Brand Identity</h2>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="ws-brand">Brand Name</label>
              <input class="input" id="ws-brand" name="brand_name" value="${escapeHtml(ws.brand_name || 'AskForms')}" required />
            </div>
            <div class="field-group">
              <label class="field-label" for="ws-website">Website URL</label>
              <input class="input" id="ws-website" name="website_url" type="url" value="${escapeHtml(ws.website_url || '')}" placeholder="https://yourbusiness.com.au" />
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="ws-support">Support Email</label>
              <input class="input" id="ws-support" name="support_email" type="email" value="${escapeHtml(ws.support_email || '')}" placeholder="hello@yourbusiness.com.au" />
            </div>
            <div class="field-group">
              <label class="field-label" for="ws-holder">Account Holder</label>
              <input class="input" id="ws-holder" name="license_holder" value="${escapeHtml(ws.license_holder || '')}" placeholder="Your Business Pty Ltd" />
            </div>
          </div>
          <div class="field-group" style="margin-bottom:0;">
            <label class="field-label" for="ws-logo-url">Brand Logo</label>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                Upload Logo
                <input type="file" id="ws-logo-file" accept="image/svg+xml,image/png,image/jpeg,image/webp" style="display:none;" />
              </label>
              <input class="input" id="ws-logo-url" name="logo_url" value="${escapeHtml(ws.logo_url || '')}" placeholder="Or paste image URL..." style="flex:1;min-width:180px;" />
              ${ws.logo_url ? `<button type="button" class="btn btn-ghost btn-sm" data-action="remove-logo">Remove</button>` : ''}
            </div>
          </div>
        </section>

        <section class="card card-padded">
          <h2 class="section-title">Hosted Form Appearance</h2>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="ws-accent">Primary Accent Colour</label>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <input type="color" class="color-picker-native" id="ws-accent-picker" value="${escapeHtml(activeAccent)}" aria-label="Pick accent colour" />
                <div class="swatch-row">
                  ${accentSwatches
                    .map((sw) => `<button type="button" class="swatch-btn ${activeAccent.toLowerCase() === sw.hex ? 'active' : ''}" style="background:${sw.hex};" data-swatch="${sw.hex}" title="${sw.label}"></button>`)
                    .join('')}
                </div>
                <input class="input mono" id="ws-accent" name="accent_color" value="${escapeHtml(activeAccent)}" style="width:96px;" pattern="^#[0-9a-fA-F]{6}$" />
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="ws-bg">Page Canvas Colour</label>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <input type="color" class="color-picker-native" id="ws-bg-picker" value="${escapeHtml(activeBg)}" aria-label="Pick background colour" />
                <div class="swatch-row">
                  ${bgSwatches
                    .map((sw) => `<button type="button" class="swatch-btn swatch-btn-light ${activeBg.toLowerCase() === sw.hex ? 'active' : ''}" style="background:${sw.hex};" data-bg-swatch="${sw.hex}" title="${sw.label}"></button>`)
                    .join('')}
                </div>
                <input class="input mono" id="ws-bg" name="bg_color" value="${escapeHtml(activeBg)}" style="width:96px;" pattern="^#[0-9a-fA-F]{6}$" />
              </div>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-font">Typography</label>
              <select class="select" id="ws-font" name="font_preset">
                <option value="minimal" ${ws.font_preset === 'minimal' ? 'selected' : ''}>Minimal (Inter)</option>
                <option value="editorial" ${ws.font_preset === 'editorial' ? 'selected' : ''}>Editorial (Merriweather + Inter)</option>
                <option value="modern" ${ws.font_preset === 'modern' ? 'selected' : ''}>Modern (Inter Clean)</option>
                <option value="classic" ${ws.font_preset === 'classic' ? 'selected' : ''}>Classic (Merriweather Serif)</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-radius">Corners &amp; Buttons</label>
              <select class="select" id="ws-radius" name="radius_preset">
                <option value="balanced" ${ws.radius_preset === 'balanced' ? 'selected' : ''}>Balanced (Pill buttons)</option>
                <option value="soft" ${ws.radius_preset === 'soft' ? 'selected' : ''}>Soft Studio (Rounded)</option>
                <option value="sharp" ${ws.radius_preset === 'sharp' ? 'selected' : ''}>Architectural (Crisp)</option>
              </select>
            </div>
          </div>
        </section>

        <section class="card card-padded">
          <h2 class="section-title">Confirmation &amp; White-Label</h2>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="ws-thanks-h">Default Thank You Heading</label>
              <input class="input" id="ws-thanks-h" name="thanks_heading" value="${escapeHtml(ws.thanks_heading || 'Submission received')}" />
            </div>
            <div class="field-group">
              <label class="field-label" for="ws-email-footer">Email Footer Line</label>
              <input class="input" id="ws-email-footer" name="email_footer" value="${escapeHtml(ws.email_footer || '')}" placeholder="Your Business | Sydney NSW" />
            </div>
          </div>
          <div class="field-group">
            <label class="field-label" for="ws-thanks-b">Default Thank You Body</label>
            <input class="input" id="ws-thanks-b" name="thanks_body" value="${escapeHtml(ws.thanks_body || '')}" />
          </div>
          <div class="toggle-row" style="border-bottom:0;padding-bottom:0;">
            <div>
              <div class="cell-primary">Remove AskForms footer branding</div>
              <div class="cell-secondary">Hide the small powered-by badge on public hosted forms.</div>
            </div>
            <label class="toggle-switch"><input type="checkbox" name="remove_branding" ${ws.remove_branding ? 'checked' : ''} /><span class="toggle-track"></span></label>
          </div>
        </section>

        ${
          !demo && state.hostedAccount?.isHosted
            ? (() => {
                const sub = state.hostedAccount.subscription || {};
                const policy = state.hostedAccount.policy || {};
                const doms = Array.isArray(state.hostedAccount.domains) ? state.hostedAccount.domains : [];
                return `<section class="card card-padded">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
                    <h2 class="section-title" style="margin:0;">Hosted Plan &amp; Custom Domains</h2>
                    <span class="tag tag-accent tabular-nums">${Number(policy.used || 0)} / ${Number(policy.limit || 2500)} forwarded (${escapeHtml(policy.usageMonth || '')})</span>
                  </div>
                  <div class="toggle-row" style="padding-top:4px;">
                    <div>
                      <div class="cell-primary">Remove AskForms branding badge</div>
                      <div class="cell-secondary">${sub.remove_branding ? 'White-label add-on active across your hosted forms.' : 'Subtle footer badge active unless the branding removal add-on is enabled.'}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" data-toggle-branding-addon="${sub.remove_branding ? '0' : '1'}">
                      ${sub.remove_branding ? 'Disable Add-on' : 'Enable Add-on'}
                    </button>
                  </div>
                  <div style="margin-top:16px;">
                    <div class="field-label">Custom Domains</div>
                    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
                      ${
                        doms.length === 0
                          ? '<div style="font-size:13px;color:var(--ink-muted);">No custom domains configured yet. Point a CNAME to askforms.app and add your hostname below.</div>'
                          : doms
                              .map(
                                (d) => `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;">
                                  <span class="mono" style="font-size:13px;">${escapeHtml(d.hostname)}</span>
                                  <div style="display:flex;align-items:center;gap:8px;">
                                    <span class="tag tag-success">${d.verified ? 'Active' : 'Pending'}</span>
                                    <button type="button" class="btn btn-ghost btn-sm" data-delete-domain="${escapeHtml(d.id)}">${icons.trash}</button>
                                  </div>
                                </div>`
                              )
                              .join('')
                      }
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      <input class="input mono" id="hosted-domain-input" placeholder="forms.yourcompany.com" style="flex:1;min-width:200px;" />
                      <button type="button" class="btn btn-primary btn-sm" data-add-hosted-domain="1">Add Domain</button>
                    </div>
                  </div>
                </section>`;
              })()
            : ''
        }

        ${
          demo
            ? ''
            : `<section class="card card-padded">
                 <h2 class="section-title">Default Email Provider &amp; Backup</h2>
                 <div class="form-grid-2">
                   <div class="field-group">
                     <label class="field-label" for="ws-provider">Default Provider</label>
                     <select class="select" id="ws-provider" name="email_provider">
                       <option value="local" ${ws.email_provider === 'local' ? 'selected' : ''}>Local / Per-Form Override</option>
                       <option value="resend" ${ws.email_provider === 'resend' ? 'selected' : ''}>Resend API</option>
                       <option value="postmark" ${ws.email_provider === 'postmark' ? 'selected' : ''}>Postmark API</option>
                       <option value="smtp_relay" ${ws.email_provider === 'smtp_relay' ? 'selected' : ''}>HTTP / SMTP Relay</option>
                     </select>
                   </div>
                   <div class="field-group">
                     <label class="field-label" for="ws-from">From Email Address</label>
                     <input class="input" id="ws-from" name="mail_from" value="${escapeHtml(ws.mail_from || '')}" placeholder="forms@yourdomain.com.au" />
                   </div>
                 </div>
                 <div class="field-group">
                   <label class="field-label" for="ws-resend">Workspace Email API Key</label>
                   <input class="input mono" id="ws-resend" name="resend_api_key" type="password" placeholder="${ws.has_resend_key ? `Saved (${ws.resend_api_key_preview || 're_***'}) : paste new key to replace` : 're_xxxxxxxxx'}" autocomplete="new-password" />
                 </div>
                 <div class="field-group">
                   <label class="field-label" for="ws-license-key-input">Single-Domain License Key</label>
                   <div style="display:flex;gap:8px;flex-wrap:wrap;">
                     <input class="input mono" id="ws-license-key-input" placeholder="${ws.has_license_key ? `Active (${escapeHtml(ws.license_key_preview)})` : 'Paste ASK1... key'}" style="flex:1;min-width:190px;" />
                     <button type="button" class="btn btn-secondary btn-sm" data-action="activate-license">Activate Key</button>
                   </div>
                 </div>
                 <div style="padding-top:14px;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                   <a class="btn btn-secondary btn-sm" href="/api/workspace/backup.json">${icons.download} Export Full Backup</a>
                 </div>
               </section>`
        }

        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary">${icons.check} Save Brand Settings</button>
        </div>
      </div>

      <div style="position:sticky;top:92px;">
        <div class="card" style="overflow:hidden;">
          <div id="brand-preview-head" style="padding:16px 20px;background:${escapeHtml(activeAccent)};color:${escapeHtml(ws.accent_text_color || '#ffffff')};display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div id="brand-preview-logo" style="min-width:0;font-size:14.5px;font-weight:700;">
              ${ws.logo_url ? `<img src="${escapeHtml(ws.logo_url)}" alt="" style="max-height:22px;max-width:130px;object-fit:contain;display:block;" />` : escapeHtml(ws.brand_name || 'AskForms')}
            </div>
            <span style="font-size:11px;opacity:0.8;">Hosted Preview</span>
          </div>
          <div id="brand-preview-stage" style="padding:20px;background:${escapeHtml(activeBg)};">
            <div style="background:#ffffff;border:1px solid var(--border);border-radius:14px;padding:18px;">
              <div style="font-size:17px;font-weight:700;color:var(--ink-primary);margin-bottom:12px;">Get a Quote</div>
              <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
                <div style="height:34px;border:1px solid var(--border);border-radius:8px;background:var(--bg-canvas);padding:0 11px;display:flex;align-items:center;font-size:12.5px;color:var(--ink-faint);">Alex Taylor</div>
                <div style="height:34px;border:1px solid var(--border);border-radius:8px;background:var(--bg-canvas);padding:0 11px;display:flex;align-items:center;font-size:12.5px;color:var(--ink-faint);">alex@example.com.au</div>
              </div>
              <div id="brand-preview-btn" style="height:38px;border-radius:999px;background:${escapeHtml(activeAccent)};color:${escapeHtml(ws.accent_text_color || '#ffffff')};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;">
                Send Enquiry
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  `;
  wrapContent(html, shouldAnimate);
}

function renderPartnerClientsView(shouldAnimate) {
  const ws = state.workspace || {};
  const clients = state.partnerClients || [];
  const issued = state.partnerIssuedKey;

  const createCard = `
    <section class="card card-padded">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
        <h2 class="section-title" style="margin:0;">Create Client Account &amp; Mint Key</h2>
        <span class="tag tag-accent">Reseller Partner | ${escapeHtml(ws.license_holder || 'Agency')}</span>
      </div>
      <form id="partner-create-client-form" class="form-grid-3" style="align-items:end;gap:12px;">
        <div class="field-group" style="margin:0;">
          <label class="field-label" for="partner-client-holder">Client Business Name</label>
          <input class="input" id="partner-client-holder" name="holder" placeholder="Harbour Plumbing Co" required />
        </div>
        <div class="field-group" style="margin:0;">
          <label class="field-label" for="partner-client-domain">Client Domain</label>
          <input class="input mono" id="partner-client-domain" name="domain" placeholder="harbourplumbing.com.au" required />
        </div>
        <div>
          <button type="submit" class="btn btn-primary" style="width:100%;">Create &amp; Mint Key</button>
        </div>
      </form>
      ${
        issued
          ? `<div style="margin-top:14px;padding:12px 14px;border-radius:10px;background:var(--bg-canvas);border:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
               <code class="mono" style="font-size:12px;word-break:break-all;">${escapeHtml(issued.key)}</code>
               <button type="button" class="btn btn-primary btn-sm" data-copy="${escapeHtml(issued.key)}">${icons.copy} Copy ASK1 Key</button>
             </div>`
          : ''
      }
    </section>
  `;

  const clientGrid =
    clients.length === 0
      ? `<div class="card card-padded empty-state"><div class="empty-state-title">No client accounts yet</div><p style="margin:0;">Create a client account above to mint a domain key and starter form.</p></div>`
      : `<div class="tile-grid">
           ${clients
             .map((c) => {
               const formCount =
                 state.forms.filter(
                   (f) => !f.is_archived && String(f.client_name || '').toLowerCase() === String(c.holder || c.domain).toLowerCase()
                 ).length ||
                 c.form_count ||
                 0;
               return `
                 <article class="tile-card">
                   <div class="tile-head">
                     <div class="tile-head-left">
                       <div class="tile-icon-well">${icons.shield}</div>
                       <div class="tile-title-wrap">
                         <h3 class="tile-title">${escapeHtml(c.holder || c.domain)}</h3>
                         <div class="tile-sub mono">${escapeHtml(c.domain)}</div>
                       </div>
                     </div>
                     <span class="tag tag-accent tabular-nums">${formCount} ${formCount === 1 ? 'Form' : 'Forms'}</span>
                   </div>
                   <p class="tile-desc">${c.license_key ? escapeHtml(c.license_key) : 'Ready for domain provisioning.'}</p>
                   <div class="tile-footer">
                     <button type="button" class="btn btn-secondary btn-sm" data-new-form-for="${escapeHtml(c.holder || c.domain)}">${icons.plus} Form</button>
                     <button type="button" class="btn btn-primary btn-sm" data-impersonate-domain="${escapeHtml(c.domain)}" data-impersonate-holder="${escapeHtml(c.holder || c.domain)}">Login as Client</button>
                   </div>
                 </article>
               `;
             })
             .join('')}
         </div>`;

  wrapContent(`${createCard}${clientGrid}`, shouldAnimate);
}

function renderLoginScreen(errorMessage = '') {
  els.brandLockup?.classList.add('hidden');
  els.sidebar.classList.add('hidden');
  els.sidebarRailToggle?.classList.add('hidden');
  els.emergencyResetBanner?.classList.add('hidden');
  els.topbar.classList.add('hidden');
  els.subTabBar.classList.add('hidden');
  els.content.style.padding = '0';

  els.content.innerHTML = `
    <div class="auth-screen">
      <form id="login-form" class="auth-card">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:22px;">
          ${icons.brand}
          <span class="brand-name">AskForms</span>
        </div>
        <h1 class="section-title" style="font-size:21px;margin-bottom:18px;">Sign in</h1>
        ${
          errorMessage
            ? `<div style="padding:10px 12px;border-radius:10px;margin-bottom:16px;background:var(--danger-soft);border:1px solid #fecaca;color:var(--danger);font-size:13px;">${escapeHtml(errorMessage)}</div>`
            : ''
        }
        <div class="field-group">
          <label class="field-label" for="login-identity">Email or Website Domain</label>
          <input class="input mono" id="login-identity" name="identity" type="text" placeholder="you@company.com.au" autofocus autocomplete="username" />
        </div>
        <div class="field-group">
          <label class="field-label" for="login-password">Password or License Key</label>
          <input class="input mono" id="login-password" name="password" type="password" placeholder="Admin password or ASK1... key" required autocomplete="current-password" />
        </div>
        <button type="submit" class="btn btn-primary" style="width:100%;margin-top:6px;">Sign In</button>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;font-size:13px;">
          <a href="/admin/forgot" style="color:var(--brand-teal-ink);font-weight:600;">Forgot Password?</a>
          <a href="/docs/password-reset" style="color:var(--ink-muted);">Recovery Guide</a>
        </div>
      </form>
    </div>
  `;
}

// ============================================================
// RIGHT-SIDE SLIDE-OVER DRAWER
// ============================================================
function openDrawer(drawerConfig) {
  state.drawer = drawerConfig;
  renderDrawer();
}

function closeDrawer() {
  state.drawer = null;
  els.drawer.classList.add('hidden');
  els.drawer.setAttribute('aria-hidden', 'true');
  els.drawerBackdrop.classList.add('hidden');
  els.drawer.innerHTML = '';
}

function renderCreateFormDrawer(presetClient = '') {
  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">New Form</h2>
        <p class="drawer-subtitle">Choose layout and starter fields.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-create-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">
        <div class="field-group">
          <label class="field-label" for="cf-name">Form Name</label>
          <input class="input" id="cf-name" name="name" placeholder="Client Intake Form" required autofocus />
        </div>
        <div class="form-grid-2">
          <div class="field-group">
            <label class="field-label" for="cf-client">Project / Folder</label>
            <input class="input" id="cf-client" name="client_name" value="${escapeHtml(presetClient || 'Website')}" placeholder="Website" />
          </div>
          <div class="field-group">
            <label class="field-label" for="cf-layout">Layout</label>
            <select class="select" id="cf-layout" name="layout">
              <option value="classic">Classic (Multi-field page)</option>
              <option value="card">Card (One question at a time)</option>
            </select>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="cf-template">Starter Template</label>
          <select class="select" id="cf-template" name="template">
            <option value="">Standard Contact Fields</option>
            ${Object.entries(FORM_TEMPLATES).map(([k, t]) => `<option value="${k}">${escapeHtml(t.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-email">Forward Submissions To (Optional)</label>
          <input class="input" id="cf-email" name="email_recipients" type="email" placeholder="hello@yourdomain.com.au" />
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Create Form</button>
      </div>
    </form>
  `;
}

function renderChannelDrawer(chId) {
  const ch = (state.channelsDefs || []).find((c) => c.id === chId);
  if (!ch) return '';
  const cfg = state.channelsConfig?.[chId] || {};
  const isOn = Boolean(cfg.enabled);

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">${escapeHtml(ch.name)}</h2>
        <p class="drawer-subtitle">${escapeHtml(ch.cost || 'Workspace Alert Channel')}</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-channel-form" data-channel-id="${escapeHtml(ch.id)}" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">
        <div class="toggle-row" style="padding-top:0;">
          <div>
            <div class="cell-primary">Channel enabled</div>
            <div class="cell-secondary">${escapeHtml(ch.description)}</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" name="enabled" ${isOn ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>
        <div style="margin-top:16px;">
          ${(ch.fields || [])
            .map(
              (fld) => `
                <div class="field-group">
                  <label class="field-label" for="ch-${escapeHtml(ch.id)}-${escapeHtml(fld.key)}">${escapeHtml(fld.label)}</label>
                  <input
                    class="input"
                    id="ch-${escapeHtml(ch.id)}-${escapeHtml(fld.key)}"
                    name="${escapeHtml(fld.key)}"
                    type="${escapeHtml(fld.type || 'text')}"
                    value="${escapeHtml(cfg[fld.key] || '')}"
                    placeholder="${escapeHtml(fld.placeholder || '')}"
                  />
                </div>
              `
            )
            .join('')}
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn btn-secondary btn-sm" style="margin-right:auto;" data-test-channel="${escapeHtml(ch.id)}">Send Test</button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Save Channel</button>
      </div>
    </form>
  `;
}

function renderDrawer() {
  const d = state.drawer;
  if (!d) {
    closeDrawer();
    return;
  }

  let html = '';
  if (d.kind === 'create-form') {
    html = renderCreateFormDrawer(d.presetClient || '');
  } else if (d.kind === 'field') {
    html = renderFieldDrawer(d.draftField, d.fieldIdx, d.tab || 'general');
  } else if (d.kind === 'logic') {
    const fields = state.builderConfig?.fields || [];
    html = renderConditionDrawer(d.draftRule || {}, d.ruleIdx ?? -1, fields, getFormPageCount(fields));
  } else if (d.kind === 'dest-email') {
    html = renderDestinationDrawer({ kind: 'email', draft: d.draft }, state.builderConfig || {}, state.workspace || {});
  } else if (d.kind === 'dest-autoresponder') {
    html = renderDestinationDrawer({ kind: 'autoresponder', draft: d.draft }, state.builderConfig || {}, state.workspace || {});
  } else if (d.kind === 'dest-webhook') {
    html = renderDestinationDrawer(
      { kind: 'webhook', hookIndex: d.hookIndex, preset: d.preset, draft: d.draft },
      state.builderConfig || {},
      state.workspace || {}
    );
  } else if (d.kind === 'password') {
    html = renderPasswordDrawer(state.selectedForm || {}, state.builderConfig || {});
  } else if (d.kind === 'channel') {
    html = renderChannelDrawer(d.channelId);
  }

  if (!html) {
    closeDrawer();
    return;
  }

  els.drawer.innerHTML = html;
  els.drawerBackdrop.classList.remove('hidden');
  els.drawer.classList.remove('hidden');
  els.drawer.setAttribute('aria-hidden', 'false');
}

function captureVisibleFieldDrawerInputs() {
  const formEl = document.getElementById('drawer-field-form');
  const d = state.drawer;
  if (!formEl || !d || d.kind !== 'field' || !d.draftField) return;

  const draft = d.draftField;
  const activeTab = d.tab || 'general';
  const fd = new FormData(formEl);

  if (activeTab === 'general') {
    if (fd.has('label')) draft.label = String(fd.get('label') || '');
    if (fd.has('content')) draft.content = String(fd.get('content') || '');
    if (fd.has('name')) draft.name = String(fd.get('name') || '');
    if (fd.has('shrink')) draft.shrink = String(fd.get('shrink') || 'full');
    if (fd.has('sublabel')) draft.sublabel = String(fd.get('sublabel') || '');
    if (fd.has('placeholder')) draft.placeholder = String(fd.get('placeholder') || '');
    if (fd.has('defaultValue')) draft.defaultValue = String(fd.get('defaultValue') || '');
    if (formEl.querySelector('input[name="required"]')) draft.required = fd.get('required') === 'on';
    if (formEl.querySelector('input[name="readOnly"]')) draft.readOnly = fd.get('readOnly') === 'on';
    if (formEl.querySelector('input[name="hidden"]')) draft.hidden = fd.get('hidden') === 'on';
  } else if (activeTab === 'validation') {
    draft.validation = draft.validation || {};
    if (fd.has('preset')) draft.validation.preset = String(fd.get('preset') || 'none');
    if (fd.has('pattern')) draft.validation.pattern = String(fd.get('pattern') || '');
    if (fd.has('mask')) draft.mask = String(fd.get('mask') || '');
    const toNumOrNull = (val) => {
      const s = String(val ?? '').trim();
      if (!s) return null;
      const n = Number(s);
      return Number.isFinite(n) ? n : null;
    };
    if (fd.has('min')) draft.validation.min = toNumOrNull(fd.get('min'));
    if (fd.has('max')) draft.validation.max = toNumOrNull(fd.get('max'));
    if (fd.has('minLength')) draft.validation.minLength = toNumOrNull(fd.get('minLength'));
    if (fd.has('maxLength')) draft.validation.maxLength = toNumOrNull(fd.get('maxLength'));
  } else if (activeTab === 'options') {
    if (fd.has('fileAccept')) draft.fileAccept = String(fd.get('fileAccept') || '');
    if (fd.has('fileMaxMb')) draft.fileMaxMb = Math.max(1, Number(fd.get('fileMaxMb') || 5));
    if (fd.has('options')) {
      draft.options = String(fd.get('options') || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (formEl.querySelector('input[name="allowOther"]')) draft.allowOther = fd.get('allowOther') === 'on';
  }
}

function captureLogicDrawerInputs() {
  const formEl = document.getElementById('drawer-logic-form');
  const d = state.drawer;
  if (!formEl || !d || d.kind !== 'logic') return;
  const fd = new FormData(formEl);
  d.draftRule = {
    id: d.draftRule?.id || `cond_${Date.now().toString(36)}`,
    ifField: String(fd.get('ifField') || ''),
    operator: String(fd.get('operator') || 'equals'),
    value: fd.has('value') ? String(fd.get('value') || '') : '',
    action: String(fd.get('action') || 'show'),
    target: fd.has('target') ? String(fd.get('target') || '') : '',
    enabled: fd.get('enabled') === 'on',
  };
}

function captureDestinationDrawerInputs() {
  const d = state.drawer;
  if (!d) return;
  if (d.kind === 'dest-email') {
    const emailForm = document.getElementById('drawer-dest-email-form');
    if (emailForm) {
      const fd = new FormData(emailForm);
      d.draft = {
        ...(state.builderConfig?.destinations?.email || {}),
        enabled: fd.get('enabled') === 'on',
        provider: String(fd.get('provider') || 'resend'),
        from: String(fd.get('from') || ''),
        to: String(fd.get('to') || ''),
        cc: String(fd.get('cc') || ''),
        smtpRelayUrl: String(fd.get('smtpRelayUrl') || ''),
        apiKey: String(fd.get('apiKey') || ''),
        subject: String(fd.get('subject') || ''),
        attachPdf: fd.get('attachPdf') === 'on',
        attachUploads: fd.get('attachUploads') === 'on',
        hideEmptyFields: fd.get('hideEmptyFields') === 'on',
      };
    }
  } else if (d.kind === 'dest-webhook') {
    const whForm = document.getElementById('drawer-dest-webhook-form');
    if (whForm) {
      const fd = new FormData(whForm);
      d.draft = {
        id: String(fd.get('id') || ''),
        enabled: fd.get('enabled') === 'on',
        label: String(fd.get('label') || ''),
        format: String(fd.get('format') || 'generic'),
        url: String(fd.get('url') || ''),
        secret: String(fd.get('secret') || ''),
      };
    }
  }
}

function downloadQrAsPng(slug) {
  const imgEl = document.getElementById('publish-qr-img');
  if (!imgEl) return;
  const size = 480;
  const pad = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  const exportCanvas = () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug || 'form'}-qr.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  if (imgEl.complete && imgEl.naturalWidth > 0) {
    ctx.drawImage(imgEl, pad, pad, size - pad * 2, size - pad * 2);
    exportCanvas();
  } else {
    const loader = new Image();
    loader.onload = () => {
      ctx.drawImage(loader, pad, pad, size - pad * 2, size - pad * 2);
      exportCanvas();
    };
    loader.src = imgEl.src;
  }
}

// ============================================================
// DATA LOADERS & PERSISTENCE
// ============================================================
async function refreshBootstrap() {
  const data = await api.bootstrap();
  state.baseUrl = data.baseUrl || window.location.origin;
  state.stats = data.stats || state.stats;
  state.forms = Array.isArray(data.forms) ? data.forms : [];
  state.workspace = data.workspace || state.workspace;
  if (state.selectedFormId) {
    state.selectedForm = state.forms.find((f) => f.id === state.selectedFormId) || state.selectedForm;
  }
}

async function selectForm(formId, tab = state.formTab || 'builder') {
  state.selectedFormId = formId;
  state.view = 'form';
  state.formTab = tab;
  state.builderPreviewHtml = '';
  state.confirmDeleteFormId = null;
  state.searchOpen = false;
  state.sidebarMobileOpen = false;

  const res = await api.getForm(formId);
  state.selectedForm = res.form;
  state.builderConfig = cloneObj(res.form?.config || {});
  render();
  refreshBuilderPreview(false);
}

async function persistBuilderConfig(extraPayload = {}, toastMsg = 'Saved') {
  if (!state.selectedForm || !state.builderConfig) return null;
  const payload = {
    ...extraPayload,
    config: state.builderConfig,
    fields: state.builderConfig.fields,
    submit_label: state.builderConfig.submitLabel,
    slug: state.builderConfig.slug,
  };
  const res = await api.updateForm(state.selectedForm.id, payload);
  state.selectedForm = res.form;
  state.builderConfig = cloneObj(res.form?.config || {});
  await refreshBootstrap();
  render();
  if (toastMsg) showToast(toastMsg);
  return res.form;
}

async function refreshBuilderPreview(forceServer = false) {
  if (state.view !== 'form' || state.formTab !== 'builder' || !state.selectedForm || !state.builderConfig) return;
  const iframe = document.getElementById('bf-live-preview-iframe');
  if (!isDemoMode() && forceServer) {
    try {
      const res = await api.previewFormHtml(state.selectedForm.id, {
        name: state.selectedForm.name,
        config: state.builderConfig,
      });
      if (res?.html) {
        state.builderPreviewHtml = res.html;
        if (iframe) iframe.srcdoc = res.html;
        return;
      }
    } catch {}
  }
  const clientHtml = buildClientPreviewDoc(state.selectedForm, state.builderConfig, state.workspace);
  state.builderPreviewHtml = clientHtml;
  if (iframe) iframe.srcdoc = clientHtml;
}

function scheduleBuilderPreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    refreshBuilderPreview(!isDemoMode());
  }, 220);
}

function addBuilderField(type, insertAt = -1) {
  if (!state.builderConfig) return;
  const fields = state.builderConfig.fields || [];
  const next = buildNewField(type, fields.length + 1);
  next.name = getUniqueFieldName(next.name, fields);
  if (insertAt >= 0 && insertAt < fields.length) {
    fields.splice(insertAt, 0, next);
  } else {
    fields.push(next);
  }
  state.builderConfig.fields = fields;
  state.builderPreviewHtml = '';
  render();
  refreshBuilderPreview(!isDemoMode());
}

function renderEmergencyBanner() {
  if (!els.emergencyResetBanner) return;
  if (!state.emergencyResetActive || !state.authenticated) {
    els.emergencyResetBanner.classList.add('hidden');
    els.emergencyResetBanner.innerHTML = '';
    return;
  }
  els.emergencyResetBanner.classList.remove('hidden');
  els.emergencyResetBanner.innerHTML = `
    <span>Security warning: <code class="mono" style="background:rgba(0,0,0,0.2);padding:2px 6px;border-radius:6px;">ADMIN_RESET_TOKEN</code> is still active in your Cloudflare environment variables. Delete it after resetting your password.</span>
    <a href="/docs/password-reset" target="_blank" rel="noopener">Removal Guide</a>
  `;
}

function render() {
  if (!state.authenticated) {
    renderLoginScreen();
    return;
  }

  const routeKey = `${state.view}:${state.selectedFormId || ''}:${state.formTab}:${state.statusFilter}:${state.projectFilter}`;
  const shouldAnimate = routeKey !== lastRouteKey;
  lastRouteKey = routeKey;

  els.brandLockup?.classList.remove('hidden');
  els.sidebar.classList.remove('hidden');
  els.sidebarRailToggle?.classList.remove('hidden');
  els.topbar.classList.remove('hidden');
  els.content.style.padding = '';
  syncSidebarClasses();

  renderBrandLockup();
  renderTopbar();
  renderSidebar();
  renderEmergencyBanner();
  renderSubTabBar();

  if (state.view === 'forms') renderFormsOverview(shouldAnimate);
  else if (state.view === 'form') renderFormWorkspace(shouldAnimate);
  else if (state.view === 'channels') renderChannelsView(shouldAnimate);
  else if (state.view === 'workspace') renderWorkspaceView(shouldAnimate);
  else if (state.view === 'partner') renderPartnerClientsView(shouldAnimate);

  if (state.drawer) renderDrawer();
}

// ============================================================
// EVENTS: CLICK DELEGATION
// ============================================================
document.addEventListener('click', async (e) => {
  if (state.searchOpen && !e.target.closest('.header-center')) {
    state.searchOpen = false;
    updateSearchDropdownInPlace();
  }

  if (e.target.id === 'drawer-backdrop' || e.target.closest('[data-action="close-drawer"]')) {
    closeDrawer();
    return;
  }

  if (e.target.id === 'sidebar-backdrop') {
    state.sidebarMobileOpen = false;
    syncSidebarClasses();
    return;
  }

  const copyBtn = e.target.closest('[data-copy]');
  if (copyBtn) {
    e.stopPropagation();
    await copyText(copyBtn.dataset.copy, showToast);
    return;
  }

  if (e.target.closest('[data-copy-sheets-script]')) {
    await copyText(GOOGLE_SHEETS_APPS_SCRIPT, showToast);
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'go-forms') {
      state.view = 'forms';
      state.selectedFormId = null;
      state.sidebarMobileOpen = false;
      closeDrawer();
      render();
      return;
    }
    if (action === 'toggle-sidebar') {
      if (window.innerWidth <= 1120) {
        state.sidebarMobileOpen = !state.sidebarMobileOpen;
      } else {
        state.sidebarCollapsed = !state.sidebarCollapsed;
        try {
          localStorage.setItem('askforms_sidebar_collapsed', state.sidebarCollapsed ? '1' : '0');
        } catch {}
      }
      syncSidebarClasses();
      renderBrandLockup();
      return;
    }
    if (action === 'open-create-drawer') {
      openDrawer({ kind: 'create-form', presetClient: state.projectFilter !== 'ALL' ? state.projectFilter : '' });
      return;
    }
    if (action === 'logout') {
      await api.logout();
      state.authenticated = false;
      closeDrawer();
      render();
      return;
    }
    if (action === 'refresh-preview') {
      await refreshBuilderPreview(true);
      showToast('Preview updated');
      return;
    }
    if (action === 'save-channels') {
      try {
        await api.saveChannels(state.channelsConfig);
        showToast('Channels saved');
      } catch (err) {
        showToast(err.message);
      }
      return;
    }
    if (action === 'remove-logo') {
      await api.updateWorkspace({ logo_url: '' });
      await refreshBootstrap();
      render();
      showToast('Logo removed');
      return;
    }
    if (action === 'export-brand-kit') {
      const ws = state.workspace || {};
      const kit = {
        brand_name: ws.brand_name,
        website_url: ws.website_url,
        support_email: ws.support_email,
        accent_color: ws.accent_color,
        accent_text_color: ws.accent_text_color,
        bg_color: ws.bg_color,
        font_preset: ws.font_preset,
        radius_preset: ws.radius_preset,
        thanks_heading: ws.thanks_heading,
        thanks_body: ws.thanks_body,
        email_footer: ws.email_footer,
        remove_branding: ws.remove_branding,
      };
      const blob = new Blob([JSON.stringify(kit, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'askforms-brand-kit.json';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    if (action === 'activate-license') {
      const key = document.getElementById('ws-license-key-input')?.value?.trim();
      if (!key) return showToast('Paste an ASK1 license key first.');
      try {
        await api.activateLicense(key);
        await refreshBootstrap();
        render();
        showToast('License key activated');
      } catch (err) {
        showToast(err.message);
      }
      return;
    }
    if (action === 'exit-impersonation') {
      try {
        await api.exitImpersonation();
        await init();
        showToast('Returned to Partner Console');
      } catch (err) {
        showToast(err.message);
      }
      return;
    }
  }

  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    const destView = navBtn.dataset.nav;
    state.view = destView === 'partner' ? 'partner' : destView;
    state.sidebarMobileOpen = false;
    closeDrawer();
    if (destView === 'channels') {
      try {
        const res = await api.getChannels();
        state.channelsDefs = res.definitions || [];
        state.channelsConfig = res.config || {};
      } catch {}
    } else if (destView === 'partner') {
      try {
        const res = await api.listPartnerClients();
        state.partnerClients = res.clients || [];
      } catch {}
    }
    render();
    return;
  }

  const projBtn = e.target.closest('[data-toggle-project]');
  if (projBtn) {
    const proj = projBtn.dataset.toggleProject;
    if (state.collapsedProjects.has(proj)) state.collapsedProjects.delete(proj);
    else state.collapsedProjects.add(proj);
    renderSidebar();
    return;
  }

  const selectFormBtn = e.target.closest('[data-select-form]');
  if (selectFormBtn && (selectFormBtn.tagName === 'BUTTON' || !e.target.closest('[data-stop-prop="1"]'))) {
    await selectForm(selectFormBtn.dataset.selectForm, 'builder');
    return;
  }

  const statusBtn = e.target.closest('[data-status-filter]');
  if (statusBtn) {
    state.statusFilter = statusBtn.dataset.statusFilter;
    render();
    return;
  }

  const formTabBtn = e.target.closest('[data-form-tab]');
  if (formTabBtn) {
    state.formTab = formTabBtn.dataset.formTab;
    closeDrawer();
    render();
    if (state.formTab === 'builder') refreshBuilderPreview(false);
    return;
  }

  const archiveBtn = e.target.closest('[data-toggle-archive]');
  if (archiveBtn && state.selectedForm) {
    const nextArchived = !state.selectedForm.is_archived;
    await api.updateForm(state.selectedForm.id, { is_archived: nextArchived ? 1 : 0 });
    await refreshBootstrap();
    if (nextArchived) {
      state.view = 'forms';
      state.selectedFormId = null;
      state.selectedForm = null;
    } else {
      await selectForm(archiveBtn.dataset.toggleArchive, state.formTab);
    }
    render();
    showToast(nextArchived ? 'Form archived' : 'Form restored');
    return;
  }

  const askDelBtn = e.target.closest('[data-ask-delete-form]');
  if (askDelBtn) {
    state.confirmDeleteFormId = askDelBtn.dataset.askDeleteForm;
    render();
    return;
  }
  if (e.target.closest('[data-cancel-delete-form]')) {
    state.confirmDeleteFormId = null;
    render();
    return;
  }
  const confirmDelBtn = e.target.closest('[data-confirm-delete-form]');
  if (confirmDelBtn) {
    await api.deleteForm(confirmDelBtn.dataset.confirmDeleteForm);
    state.confirmDeleteFormId = null;
    state.view = 'forms';
    state.selectedFormId = null;
    state.selectedForm = null;
    await refreshBootstrap();
    render();
    showToast('Form deleted');
    return;
  }

  // Builder Actions
  const addChip = e.target.closest('[data-dnd-add]');
  if (addChip) {
    addBuilderField(addChip.dataset.dndAdd);
    return;
  }

  const shrinkBtn = e.target.closest('[data-cycle-shrink]');
  if (shrinkBtn) {
    e.stopPropagation();
    const idx = Number(shrinkBtn.dataset.cycleShrink);
    const fld = state.builderConfig?.fields?.[idx];
    if (fld) {
      const order = ['full', 'half', 'third'];
      fld.shrink = order[(order.indexOf(fld.shrink || 'full') + 1) % order.length];
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
    }
    return;
  }

  const reqBtn = e.target.closest('[data-bf-toggle-req]');
  if (reqBtn) {
    e.stopPropagation();
    const idx = Number(reqBtn.dataset.bfToggleReq);
    const fld = state.builderConfig?.fields?.[idx];
    if (fld) {
      fld.required = !fld.required;
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
    }
    return;
  }

  const dupBtn = e.target.closest('[data-bf-dup]');
  if (dupBtn) {
    e.stopPropagation();
    const idx = Number(dupBtn.dataset.bfDup);
    const fields = state.builderConfig?.fields || [];
    const fld = fields[idx];
    if (fld) {
      const copy = cloneObj(fld);
      copy.id = `fld_${Date.now().toString(36)}`;
      copy.name = getUniqueFieldName(`${fld.name}_copy`, fields);
      fields.splice(idx + 1, 0, copy);
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
    }
    return;
  }

  const rmBtn = e.target.closest('[data-bf-remove]');
  if (rmBtn) {
    e.stopPropagation();
    const idx = Number(rmBtn.dataset.bfRemove);
    const fields = state.builderConfig?.fields || [];
    if (idx >= 0 && idx < fields.length) {
      fields.splice(idx, 1);
      if (rmBtn.dataset.closeAfter === '1') closeDrawer();
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
    }
    return;
  }

  const editFldCard = e.target.closest('[data-edit-field]');
  if (editFldCard && !e.target.closest('[data-stop-prop="1"]')) {
    const idx = Number(editFldCard.dataset.editField);
    const fld = state.builderConfig?.fields?.[idx];
    if (fld) {
      openDrawer({ kind: 'field', fieldIdx: idx, tab: 'general', draftField: cloneObj(fld) });
    }
    return;
  }

  const drawerTabBtn = e.target.closest('[data-drawer-tab]');
  if (drawerTabBtn && state.drawer?.kind === 'field') {
    captureVisibleFieldDrawerInputs();
    state.drawer.tab = drawerTabBtn.dataset.drawerTab;
    renderDrawer();
    return;
  }

  const layoutBtn = e.target.closest('[data-set-layout]');
  if (layoutBtn && state.builderConfig) {
    state.builderConfig.layout = layoutBtn.dataset.setLayout === 'card' ? 'card' : 'classic';
    state.builderPreviewHtml = '';
    render();
    refreshBuilderPreview(!isDemoMode());
    return;
  }

  if (e.target.closest('[data-bf-save="1"]')) {
    try {
      await persistBuilderConfig({}, 'Form changes saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  // Logic Drawer & Actions
  if (e.target.closest('[data-open-logic-drawer="new"]')) {
    openDrawer({
      kind: 'logic',
      ruleIdx: -1,
      draftRule: { id: `cond_${Date.now().toString(36)}`, enabled: true, operator: 'equals', action: 'show', value: '', target: '' },
    });
    return;
  }

  const deleteLogicBtn = e.target.closest('[data-delete-logic]');
  if (deleteLogicBtn) {
    e.stopPropagation();
    const idx = Number(deleteLogicBtn.dataset.deleteLogic);
    const conditions = state.builderConfig?.conditions || [];
    if (idx >= 0 && idx < conditions.length) {
      conditions.splice(idx, 1);
      if (deleteLogicBtn.dataset.closeAfter === '1') closeDrawer();
      await persistBuilderConfig({}, 'Rule deleted');
    }
    return;
  }

  const editLogicBtn = e.target.closest('[data-edit-logic]');
  if (editLogicBtn) {
    const idx = Number(editLogicBtn.dataset.editLogic);
    const rule = state.builderConfig?.conditions?.[idx];
    if (rule) {
      openDrawer({ kind: 'logic', ruleIdx: idx, draftRule: cloneObj(rule) });
    }
    return;
  }

  const pickValChip = e.target.closest('[data-logic-pick-val]');
  if (pickValChip) {
    const input = document.getElementById('logic-value');
    if (input) input.value = pickValChip.dataset.logicPickVal;
    return;
  }

  // Destinations Drawer & Inline Tests
  const openDestBtn = e.target.closest('[data-open-dest-drawer]');
  if (openDestBtn) {
    const spec = openDestBtn.dataset.openDestDrawer;
    if (spec === 'email') {
      openDrawer({ kind: 'dest-email', draft: null });
    } else if (spec === 'autoresponder') {
      openDrawer({ kind: 'dest-autoresponder', draft: null });
    } else if (spec.startsWith('webhook:')) {
      const idx = Number(spec.slice(8));
      openDrawer({ kind: 'dest-webhook', hookIndex: idx, preset: 'generic', draft: null });
    } else if (spec.startsWith('preset:')) {
      const preset = spec.slice(7);
      openDrawer({ kind: 'dest-webhook', hookIndex: -1, preset, draft: null });
    }
    return;
  }

  const deleteWhBtn = e.target.closest('[data-delete-webhook]');
  if (deleteWhBtn) {
    const idx = Number(deleteWhBtn.dataset.deleteWebhook);
    const webhooks = state.builderConfig?.destinations?.webhooks || [];
    if (idx >= 0 && idx < webhooks.length) {
      webhooks.splice(idx, 1);
      closeDrawer();
      await persistBuilderConfig({}, 'Destination removed');
    }
    return;
  }

  const testDestBtn = e.target.closest('[data-test-dest]');
  if (testDestBtn && state.selectedForm) {
    const spec = testDestBtn.dataset.testDest;
    state.testStatuses[spec] = { state: 'running' };
    render();
    try {
      if (spec === 'email') {
        const emailForm = document.getElementById('drawer-dest-email-form');
        let emailCfg = cloneObj(state.builderConfig?.destinations?.email || {});
        if (emailForm) {
          const fd = new FormData(emailForm);
          emailCfg = {
            ...emailCfg,
            provider: String(fd.get('provider') || emailCfg.provider || 'resend'),
            from: String(fd.get('from') || ''),
            to: String(fd.get('to') || ''),
            cc: String(fd.get('cc') || ''),
            smtpRelayUrl: String(fd.get('smtpRelayUrl') || ''),
            apiKey: String(fd.get('apiKey') || ''),
            subject: String(fd.get('subject') || ''),
            attachPdf: fd.get('attachPdf') === 'on',
          };
        }
        const res = await api.testEmail(state.selectedForm.id, emailCfg);
        state.testStatuses[spec] = res.ok
          ? { state: 'ok', summary: `Sent via ${res.provider || 'provider'}` }
          : { state: 'fail', error: res.error || 'Email delivery test failed' };
        showToast(res.ok ? 'Test email sent' : res.error || 'Email test failed');
      } else if (spec.startsWith('webhook:')) {
        const hookId = spec.slice(8);
        const hook = (state.builderConfig?.destinations?.webhooks || []).find((w) => w.id === hookId);
        const res = await api.testWebhook(state.selectedForm.id, hook || { id: hookId });
        state.testStatuses[spec] = res.ok
          ? { state: 'ok', summary: `HTTP ${res.status || 200} (${res.durationMs || 0}ms)` }
          : { state: 'fail', error: res.error || `HTTP ${res.status || 'Error'}` };
        showToast(res.ok ? 'Webhook responded OK' : res.error || 'Webhook test failed');
      }
    } catch (err) {
      state.testStatuses[spec] = { state: 'fail', error: err.message };
      showToast(err.message);
    }
    render();
    return;
  }

  const tokenBtn = e.target.closest('[data-insert-subject-token]');
  if (tokenBtn) {
    const input = document.getElementById('dest-email-subject');
    if (input) {
      const token = tokenBtn.dataset.insertSubjectToken;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      const prefix = start > 0 && input.value[start - 1] !== ' ' ? ' ' : '';
      input.value = `${input.value.slice(0, start)}${prefix}${token}${input.value.slice(end)}`;
      input.focus();
    }
    return;
  }

  // Publish Tab Controls
  const pubModeBtn = e.target.closest('[data-publish-mode]');
  if (pubModeBtn) {
    state.publishEmbedMode = pubModeBtn.dataset.publishMode;
    render();
    return;
  }

  const prefillKeyBtn = e.target.closest('[data-toggle-prefill-key]');
  if (prefillKeyBtn) {
    const key = prefillKeyBtn.dataset.togglePrefillKey;
    const fields = state.builderConfig?.fields || [];
    const fld = fields.find((x) => x.name === key);
    if (Object.prototype.hasOwnProperty.call(state.publishPrefillValues, key)) {
      delete state.publishPrefillValues[key];
    } else {
      state.publishPrefillValues[key] = defaultSampleValueForField(fld);
    }
    render();
    return;
  }

  const dlPngBtn = e.target.closest('[data-download-qr-png]');
  if (dlPngBtn) {
    downloadQrAsPng(dlPngBtn.dataset.downloadQrPng);
    return;
  }

  if (e.target.closest('[data-open-password-drawer="1"]')) {
    openDrawer({ kind: 'password' });
    return;
  }

  if (e.target.closest('[data-clear-form-password="1"]') && state.selectedForm) {
    try {
      const res = await api.updateForm(state.selectedForm.id, { clear_form_password: true });
      state.selectedForm = res.form;
      state.builderConfig = cloneObj(res.form?.config || {});
      await refreshBootstrap();
      closeDrawer();
      render();
      showToast('Form password removed');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  // Alert Channels Drawer & Inline Test
  const chDrawerBtn = e.target.closest('[data-open-channel-drawer]');
  if (chDrawerBtn) {
    openDrawer({ kind: 'channel', channelId: chDrawerBtn.dataset.openChannelDrawer });
    return;
  }

  const testChBtn = e.target.closest('[data-test-channel]');
  if (testChBtn) {
    const chId = testChBtn.dataset.testChannel;
    const testKey = `channel:${chId}`;
    let cfg = cloneObj(state.channelsConfig?.[chId] || {});
    const chForm = document.getElementById('drawer-channel-form');
    if (chForm && chForm.dataset.channelId === chId) {
      const fd = new FormData(chForm);
      for (const [k, v] of fd.entries()) {
        if (k !== 'enabled') cfg[k] = String(v);
      }
      cfg.enabled = fd.get('enabled') === 'on';
    }
    state.testStatuses[testKey] = { state: 'running' };
    render();
    try {
      const res = await api.testChannel(chId, cfg);
      state.testStatuses[testKey] = res.ok
        ? { state: 'ok', summary: 'Alert delivered' }
        : { state: 'fail', error: res.error || 'Channel test failed' };
      showToast(res.ok ? 'Test alert delivered' : res.error || 'Channel test failed');
    } catch (err) {
      state.testStatuses[testKey] = { state: 'fail', error: err.message };
      showToast(err.message);
    }
    render();
    return;
  }

  // Brand Swatches
  const accentSwatch = e.target.closest('[data-swatch]');
  if (accentSwatch) {
    const hex = accentSwatch.dataset.swatch;
    const hexInput = document.getElementById('ws-accent');
    const picker = document.getElementById('ws-accent-picker');
    const head = document.getElementById('brand-preview-head');
    const btn = document.getElementById('brand-preview-btn');
    if (hexInput) hexInput.value = hex;
    if (picker) picker.value = hex;
    if (head) head.style.background = hex;
    if (btn) btn.style.background = hex;
    document.querySelectorAll('[data-swatch]').forEach((el) => el.classList.toggle('active', el === accentSwatch));
    return;
  }

  const bgSwatch = e.target.closest('[data-bg-swatch]');
  if (bgSwatch) {
    const hex = bgSwatch.dataset.bgSwatch;
    const bgInput = document.getElementById('ws-bg');
    const picker = document.getElementById('ws-bg-picker');
    const stage = document.getElementById('brand-preview-stage');
    if (bgInput) bgInput.value = hex;
    if (picker) picker.value = hex;
    if (stage) stage.style.background = hex;
    document.querySelectorAll('[data-bg-swatch]').forEach((el) => el.classList.toggle('active', el === bgSwatch));
    return;
  }

  // Hosted Plan & Custom Domain Controls
  const toggleBrandingBtn = e.target.closest('[data-toggle-branding-addon]');
  if (toggleBrandingBtn) {
    const enable = toggleBrandingBtn.dataset.toggleBrandingAddon === '1';
    try {
      await api.toggleBrandingAddon(enable);
      state.hostedAccount = await api.getHostedAccount();
      render();
      showToast(enable ? 'Branding removal add-on enabled' : 'Branding badge restored');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  const delDomainBtn = e.target.closest('[data-delete-domain]');
  if (delDomainBtn) {
    try {
      await api.deleteHostedDomain(delDomainBtn.dataset.deleteDomain);
      state.hostedAccount = await api.getHostedAccount();
      render();
      showToast('Custom domain removed');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  const addDomainBtn = e.target.closest('[data-add-hosted-domain]');
  if (addDomainBtn) {
    const input = document.getElementById('hosted-domain-input');
    const hostname = String(input?.value || '').trim();
    if (!hostname) {
      showToast('Enter a custom hostname first');
      return;
    }
    try {
      await api.addHostedDomain(hostname);
      if (input) input.value = '';
      state.hostedAccount = await api.getHostedAccount();
      render();
      showToast('Custom domain added');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  // Partner Client Controls
  const newFormForBtn = e.target.closest('[data-new-form-for]');
  if (newFormForBtn) {
    openDrawer({ kind: 'create-form', presetClient: newFormForBtn.dataset.newFormFor });
    return;
  }

  const impBtn = e.target.closest('[data-impersonate-domain]');
  if (impBtn) {
    try {
      await api.impersonateClient(impBtn.dataset.impersonateDomain, impBtn.dataset.impersonateHolder);
      await init();
      showToast(`Signed in as ${impBtn.dataset.impersonateHolder}`);
    } catch (err) {
      showToast(err.message);
    }
  }
});

// ============================================================
// EVENTS: CHANGE / INPUT / SUBMIT / DRAG & DROP / KEYBOARD
// ============================================================
document.addEventListener('change', async (e) => {
  if (e.target.id === 'forms-project-filter') {
    state.projectFilter = e.target.value;
    render();
    return;
  }

  if (e.target.id === 'builder-template-select' && e.target.value && state.builderConfig) {
    const tpl = FORM_TEMPLATES[e.target.value];
    if (tpl) {
      state.builderConfig.fields = cloneObj(tpl.fields);
      state.builderConfig.layout = tpl.layout || 'classic';
      state.builderConfig.submitLabel = tpl.submitLabel || 'Send enquiry';
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
      showToast(`Loaded "${tpl.label}" template`);
    }
    e.target.value = '';
    return;
  }

  if (e.target.matches('[data-mask-preset]')) {
    const maskInput = document.getElementById('fd-mask');
    if (maskInput) maskInput.value = e.target.value;
    return;
  }

  if (e.target.matches('[data-logic-refresh="1"]')) {
    captureLogicDrawerInputs();
    renderDrawer();
    return;
  }

  if (e.target.matches('[data-dest-refresh]')) {
    captureDestinationDrawerInputs();
    renderDrawer();
    return;
  }

  if (e.target.matches('[data-toggle-publish-prefill]')) {
    state.publishPrefill = e.target.checked;
    render();
    return;
  }

  if (e.target.id === 'ws-accent-picker') {
    const hex = e.target.value;
    const hexInput = document.getElementById('ws-accent');
    const head = document.getElementById('brand-preview-head');
    const btn = document.getElementById('brand-preview-btn');
    if (hexInput) hexInput.value = hex;
    if (head) head.style.background = hex;
    if (btn) btn.style.background = hex;
    return;
  }

  if (e.target.id === 'ws-bg-picker') {
    const hex = e.target.value;
    const bgInput = document.getElementById('ws-bg');
    const stage = document.getElementById('brand-preview-stage');
    if (bgInput) bgInput.value = hex;
    if (stage) stage.style.background = hex;
    return;
  }

  if (e.target.id === 'ws-logo-file' && e.target.files?.[0]) {
    const file = e.target.files[0];
    if (file.size > 512 * 1024) {
      showToast('Logo image must be under 512 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const urlInput = document.getElementById('ws-logo-url');
      if (urlInput) urlInput.value = String(reader.result || '');
      const slot = document.getElementById('brand-preview-logo');
      if (slot) slot.innerHTML = `<img src="${escapeHtml(String(reader.result || ''))}" alt="" style="max-height:22px;max-width:130px;object-fit:contain;display:block;" />`;
    };
    reader.readAsDataURL(file);
    return;
  }

  if (e.target.id === 'import-brand-input' && e.target.files?.[0]) {
    try {
      const txt = await e.target.files[0].text();
      const imported = JSON.parse(txt);
      await api.updateWorkspace(imported);
      await refreshBootstrap();
      render();
      showToast('Brand Kit imported');
    } catch {
      showToast('Invalid Brand Kit JSON file');
    }
    e.target.value = '';
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'global-search-input') {
    state.searchQuery = e.target.value;
    state.searchOpen = true;
    updateSearchDropdownInPlace();
    return;
  }

  if (e.target.id === 'bf-submit-label' && state.builderConfig) {
    state.builderConfig.submitLabel = e.target.value;
    scheduleBuilderPreview();
    return;
  }

  if (e.target.id === 'bf-description' && state.builderConfig) {
    state.builderConfig.description = e.target.value;
    scheduleBuilderPreview();
    return;
  }

  if (e.target.id === 'ws-accent' && /^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
    const hex = e.target.value.trim();
    const head = document.getElementById('brand-preview-head');
    const btn = document.getElementById('brand-preview-btn');
    if (head) head.style.background = hex;
    if (btn) btn.style.background = hex;
    return;
  }

  if (e.target.id === 'ws-bg' && /^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
    const stage = document.getElementById('brand-preview-stage');
    if (stage) stage.style.background = e.target.value.trim();
  }
});

document.addEventListener('focusin', (e) => {
  if (e.target.id === 'global-search-input') {
    state.searchOpen = true;
    updateSearchDropdownInPlace();
  }
});

document.addEventListener('submit', async (e) => {
  const formEl = e.target;

  if (formEl.id === 'login-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    const identity = String(fd.get('identity') || fd.get('domain') || '').trim();
    const password = String(fd.get('password') || '');
    const email = identity.includes('@') ? identity : '';
    const domain = identity.includes('@') ? '' : identity;
    try {
      await api.login(password, domain, email);
      await init();
    } catch (err) {
      renderLoginScreen(err.message || 'Sign in failed');
    }
    return;
  }

  if (formEl.id === 'drawer-create-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    const tplKey = String(fd.get('template') || '');
    const tpl = FORM_TEMPLATES[tplKey];
    const layout = String(fd.get('layout') || tpl?.layout || 'classic');
    try {
      const res = await api.createForm({
        name: String(fd.get('name') || 'New Form').trim(),
        client_name: String(fd.get('client_name') || 'Website').trim() || 'Website',
        email_recipients: String(fd.get('email_recipients') || '').trim(),
        submit_label: tpl?.submitLabel || 'Send enquiry',
        fields: tpl ? cloneObj(tpl.fields) : undefined,
        config: {
          layout,
          ...(tpl ? { fields: cloneObj(tpl.fields), submitLabel: tpl.submitLabel } : {}),
        },
      });
      await refreshBootstrap();
      closeDrawer();
      await selectForm(res.form.id, 'builder');
      showToast('Form created');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'drawer-field-form' && state.drawer?.kind === 'field') {
    e.preventDefault();
    captureVisibleFieldDrawerInputs();
    const idx = Number(formEl.dataset.fieldIdx);
    const fields = state.builderConfig?.fields || [];
    const draft = cloneObj(state.drawer.draftField);
    draft.name = getUniqueFieldName(draft.name || draft.label || `field_${idx + 1}`, fields, idx);
    if (idx >= 0 && idx < fields.length) {
      fields[idx] = draft;
    }
    closeDrawer();
    try {
      await persistBuilderConfig({}, 'Field updated');
      refreshBuilderPreview(!isDemoMode());
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'drawer-logic-form' && state.drawer?.kind === 'logic') {
    e.preventDefault();
    captureLogicDrawerInputs();
    const ruleIdx = Number(formEl.dataset.ruleIdx);
    const draft = cloneObj(state.drawer.draftRule);
    const conditions = Array.isArray(state.builderConfig?.conditions) ? state.builderConfig.conditions : [];
    if (ruleIdx >= 0 && ruleIdx < conditions.length) conditions[ruleIdx] = draft;
    else conditions.push(draft);
    state.builderConfig.conditions = conditions;
    closeDrawer();
    try {
      await persistBuilderConfig({}, 'Conditional rule saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'drawer-dest-email-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const clearKey = fd.get('clearApiKey') === 'on';
    const nextEmail = {
      ...(state.builderConfig?.destinations?.email || {}),
      enabled: fd.get('enabled') === 'on',
      provider: String(fd.get('provider') || 'resend'),
      from: String(fd.get('from') || '').trim(),
      to: String(fd.get('to') || '').trim(),
      cc: String(fd.get('cc') || '').trim(),
      smtpRelayUrl: String(fd.get('smtpRelayUrl') || '').trim(),
      apiKey: String(fd.get('apiKey') || '').trim(),
      subject: String(fd.get('subject') || 'New submission: {form_name}').trim(),
      attachPdf: fd.get('attachPdf') === 'on',
      attachUploads: fd.get('attachUploads') === 'on',
      hideEmptyFields: fd.get('hideEmptyFields') === 'on',
    };
    state.builderConfig.destinations = {
      ...(state.builderConfig.destinations || {}),
      email: nextEmail,
    };
    closeDrawer();
    try {
      await persistBuilderConfig(clearKey ? { clear_email_api_key: true } : {}, 'Email destination saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'drawer-dest-auto-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    state.builderConfig.destinations = {
      ...(state.builderConfig.destinations || {}),
      autoresponder: {
        enabled: fd.get('enabled') === 'on',
        emailField: String(fd.get('emailField') || 'email'),
        subject: String(fd.get('subject') || 'We received your enquiry').trim(),
        body: String(fd.get('body') || '').trim(),
        attachPdf: fd.get('attachPdf') === 'on',
      },
    };
    closeDrawer();
    try {
      await persistBuilderConfig({}, 'Autoresponder saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'drawer-dest-webhook-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const hookIdx = Number(formEl.dataset.hookIdx);
    const hooks = Array.isArray(state.builderConfig?.destinations?.webhooks)
      ? state.builderConfig.destinations.webhooks
      : [];
    const nextHook = {
      id: String(fd.get('id') || '').trim() || `wh_${Date.now().toString(36)}`,
      label: String(fd.get('label') || 'Webhook').trim(),
      format: String(fd.get('format') || 'generic'),
      url: String(fd.get('url') || '').trim(),
      secret: String(fd.get('secret') || '').trim(),
      enabled: fd.get('enabled') === 'on',
    };
    if (hookIdx >= 0 && hookIdx < hooks.length) hooks[hookIdx] = nextHook;
    else hooks.push(nextHook);
    state.builderConfig.destinations = {
      ...(state.builderConfig.destinations || {}),
      webhooks: hooks,
    };
    closeDrawer();
    try {
      await persistBuilderConfig({}, 'Destination saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'drawer-password-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const pw = String(fd.get('new_form_password') || '').trim();
    if (!pw) return showToast('Enter a password to set.');
    try {
      const res = await api.updateForm(state.selectedForm.id, { new_form_password: pw });
      state.selectedForm = res.form;
      state.builderConfig = cloneObj(res.form?.config || {});
      await refreshBootstrap();
      closeDrawer();
      render();
      showToast('Form password enabled');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'drawer-channel-form') {
    e.preventDefault();
    const chId = formEl.dataset.channelId;
    const fd = new FormData(formEl);
    const next = { enabled: fd.get('enabled') === 'on' };
    for (const [k, v] of fd.entries()) {
      if (k !== 'enabled') next[k] = String(v);
    }
    state.channelsConfig[chId] = next;
    try {
      await api.saveChannels(state.channelsConfig);
      closeDrawer();
      render();
      showToast('Channel updated');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'publish-slug-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const slug = String(fd.get('slug') || '').trim();
    if (!slug) return;
    try {
      const res = await api.updateForm(state.selectedForm.id, { slug });
      state.selectedForm = res.form;
      state.builderConfig = cloneObj(res.form?.config || {});
      await refreshBootstrap();
      render();
      showToast('Hosted URL slug updated');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'form-settings-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const cfg = state.builderConfig || {};
    cfg.submitLabel = String(fd.get('submitLabel') || 'Send enquiry').trim();
    cfg.reviewGateUrl = String(fd.get('reviewGateUrl') || '').trim();
    cfg.thankYou = {
      ...(cfg.thankYou || {}),
      mode: String(fd.get('thankYouMode') || 'message'),
      heading: String(fd.get('thankYouHeading') || 'Submission received').trim(),
      body: String(fd.get('thankYouBody') || '').trim(),
      redirectUrl: String(fd.get('redirectUrl') || '').trim(),
    };
    cfg.security = {
      ...(cfg.security || {}),
      allowedOrigins: String(fd.get('allowedOrigins') || '*').trim() || '*',
      rateLimitPerHour: Math.max(1, Number(fd.get('rateLimitPerHour') || 120)),
      turnstileSiteKey: String(fd.get('turnstileSiteKey') || '').trim(),
      honeypot: fd.get('honeypot') === 'on',
    };
    const secretVal = String(fd.get('turnstileSecretKey') || '').trim();
    const payload = {
      name: String(fd.get('name') || state.selectedForm.name).trim(),
      client_name: String(fd.get('client_name') || 'Website').trim() || 'Website',
      is_active: fd.get('is_active') === 'on' ? 1 : 0,
      ...(secretVal ? { turnstile_secret_key: secretVal } : {}),
    };
    state.builderConfig = cfg;
    try {
      await persistBuilderConfig(payload, 'Form settings saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'workspace-settings-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    const payload = {
      brand_name: String(fd.get('brand_name') || 'AskForms').trim(),
      website_url: String(fd.get('website_url') || '').trim(),
      support_email: String(fd.get('support_email') || '').trim(),
      license_holder: String(fd.get('license_holder') || '').trim(),
      logo_url: String(fd.get('logo_url') || '').trim(),
      accent_color: String(fd.get('accent_color') || '#14383e').trim(),
      bg_color: String(fd.get('bg_color') || '#eef4f6').trim(),
      font_preset: String(fd.get('font_preset') || 'minimal'),
      radius_preset: String(fd.get('radius_preset') || 'balanced'),
      thanks_heading: String(fd.get('thanks_heading') || 'Submission received').trim(),
      email_footer: String(fd.get('email_footer') || '').trim(),
      thanks_body: String(fd.get('thanks_body') || '').trim(),
      remove_branding: fd.get('remove_branding') === 'on',
    };
    if (!isDemoMode()) {
      payload.email_provider = String(fd.get('email_provider') || 'local');
      payload.mail_from = String(fd.get('mail_from') || '').trim();
      const resendKey = String(fd.get('resend_api_key') || '').trim();
      if (resendKey) payload.resend_api_key = resendKey;
    }
    try {
      await api.updateWorkspace(payload);
      await refreshBootstrap();
      render();
      showToast('Brand & hosting settings saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'hosted-add-domain-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    const hostname = String(fd.get('hostname') || '').trim();
    if (!hostname) return;
    try {
      await api.addHostedDomain(hostname);
      state.hostedAccount = await api.getHostedAccount();
      render();
      showToast('Custom domain added');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'partner-create-client-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    try {
      const res = await api.createPartnerClient(String(fd.get('domain') || '').trim(), String(fd.get('holder') || '').trim());
      state.partnerIssuedKey = { domain: res.domain, holder: res.holder, key: res.license_key };
      const listRes = await api.listPartnerClients();
      state.partnerClients = listRes.clients || [];
      await refreshBootstrap();
      render();
      showToast('Client account & ASK1 key minted');
    } catch (err) {
      showToast(err.message);
    }
  }
});

// HTML5 Drag & Drop for Builder Grid
document.addEventListener('dragstart', (e) => {
  const chip = e.target.closest('[data-dnd-add]');
  if (chip) {
    dndState = { mode: 'add', fromIdx: -1, addType: chip.dataset.dndAdd };
    e.dataTransfer.effectAllowed = 'copy';
    return;
  }
  const card = e.target.closest('[data-dnd-idx]');
  if (card) {
    dndState = { mode: 'move', fromIdx: Number(card.dataset.dndIdx), addType: null };
    card.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
  }
});

document.addEventListener('dragover', (e) => {
  if (!dndState.mode) return;
  const card = e.target.closest('[data-dnd-idx]');
  const canvas = e.target.closest('#dnd-canvas-grid');
  if (card || canvas) {
    e.preventDefault();
    document.querySelectorAll('.dnd-field-card.is-over').forEach((el) => el.classList.remove('is-over'));
    if (card) card.classList.add('is-over');
  }
});

document.addEventListener('drop', (e) => {
  if (!dndState.mode || !state.builderConfig) return;
  const card = e.target.closest('[data-dnd-idx]');
  const canvas = e.target.closest('#dnd-canvas-grid');
  if (!card && !canvas) return;
  e.preventDefault();
  document.querySelectorAll('.dnd-field-card.is-over,.dnd-field-card.is-dragging').forEach((el) => el.classList.remove('is-over', 'is-dragging'));

  const fields = state.builderConfig.fields || [];
  if (dndState.mode === 'add' && dndState.addType) {
    const targetIdx = card ? Number(card.dataset.dndIdx) : fields.length;
    addBuilderField(dndState.addType, targetIdx);
  } else if (dndState.mode === 'move' && dndState.fromIdx >= 0) {
    const toIdx = card ? Number(card.dataset.dndIdx) : fields.length - 1;
    if (toIdx >= 0 && dndState.fromIdx !== toIdx) {
      const [moved] = fields.splice(dndState.fromIdx, 1);
      fields.splice(toIdx, 0, moved);
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
    }
  }
  dndState = { mode: null, fromIdx: -1, addType: null };
});

document.addEventListener('dragend', () => {
  dndState = { mode: null, fromIdx: -1, addType: null };
  document.querySelectorAll('.dnd-field-card.is-over,.dnd-field-card.is-dragging').forEach((el) => el.classList.remove('is-over', 'is-dragging'));
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.drawer) closeDrawer();
    if (state.searchOpen) {
      state.searchOpen = false;
      updateSearchDropdownInPlace();
    }
  }
});

async function init() {
  try {
    const status = await api.authStatus();
    state.authEnabled = Boolean(status.authEnabled);
    state.authenticated = Boolean(status.authenticated || !status.authEnabled);
    state.workspace = status.workspace || {};
    state.emergencyResetActive = Boolean(status.emergencyResetActive);
    state.hostedMode = Boolean(status.hostedMode);
    state.session = status.session || null;

    if (!state.authenticated) {
      if (!isDemoMode() && status.setupCompleted === false && !status.hostedMode) {
        window.location.href = '/admin/setup';
        return;
      }
      renderLoginScreen();
      return;
    }

    await refreshBootstrap();

    try {
      const chRes = await api.getChannels();
      state.channelsDefs = chRes.definitions || [];
      state.channelsConfig = chRes.config || {};
    } catch {}

    if (!isDemoMode()) {
      try {
        const hosted = await api.getHostedAccount();
        if (hosted?.isHosted) state.hostedAccount = hosted;
      } catch {}
    }

    if (isPartnerUser()) {
      try {
        const pRes = await api.listPartnerClients();
        state.partnerClients = pRes.clients || [];
      } catch {}
    }

    const params = new URLSearchParams(window.location.search);
    const reqView = params.get('view');
    const reqForm = params.get('form');
    const reqTab = params.get('tab');

    if (reqForm && state.forms.some((f) => f.id === reqForm || f.slug === reqForm)) {
      const match = state.forms.find((f) => f.id === reqForm || f.slug === reqForm);
      await selectForm(match.id, reqTab || 'builder');
      return;
    }

    if (reqView === 'channels' || reqView === 'workspace' || reqView === 'partner') {
      state.view = reqView === 'partner' && !isPartnerUser() ? 'forms' : reqView;
    } else {
      state.view = 'forms';
    }

    render();
  } catch (err) {
    renderLoginScreen(err.message || 'Unable to connect to AskForms API');
  }
}

init();
