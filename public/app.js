import { api, copyText, escapeHtml, formatRelativeTime, isDemoMode } from './api.js?v=18';
import { icons } from './icons.js?v=8';
import { DESIGN_THEME_PRESETS, FORM_TEMPLATES, GOOGLE_SHEETS_APPS_SCRIPT, PREDEFINED_OPTION_SETS, TEMPLATE_INDUSTRIES, buildNewField } from './js/catalog.js?v=3';
import { buildClientPreviewDoc, renderBuilderTab, renderDesignDrawer, renderElementsSidebarHtml, renderFieldDrawer } from './js/builder.js?v=8';
import { getFormPageCount, renderConditionDrawer, renderLogicTab } from './js/logic-ui.js?v=4';
import { renderDestinationDrawer, renderDestinationsTab, renderEmailsSection, renderIntegrationsSection } from './js/destinations.js?v=6';
import { PUBLISH_NAV_ITEMS, defaultSampleValueForField, renderPasswordDrawer, renderPublishTab } from './js/publish.js?v=9';
import { renderSuperAdminAccountDrawer, renderSuperAdminView } from './js/superadmin.js?v=5';
import { renderClientAnalyticsView } from './js/analytics.js?v=1';

const SETTINGS_NAV_ITEMS = [
  { id: 'general', label: 'General & Status', icon: 'sliders' },
  { id: 'emails', label: 'Emails', icon: 'mail' },
  { id: 'conditions', label: 'Conditions', icon: 'logic' },
  { id: 'integrations', label: 'Integrations', icon: 'webhook' },
  { id: 'thankyou', label: 'Thank You Page', icon: 'checkCircle' },
  { id: 'security', label: 'Security & Lifecycle', icon: 'shield' },
];

const els = {
  app: document.getElementById('app'),
  topbar: document.getElementById('topbar'),
  sidebarBackdrop: document.getElementById('sidebar-backdrop'),
  sidebar: document.getElementById('sidebar'),
  emergencyResetBanner: document.getElementById('emergency-reset-banner'),
  content: document.getElementById('content'),
  drawerBackdrop: document.getElementById('drawer-backdrop'),
  drawer: document.getElementById('drawer'),
  modalBackdrop: document.getElementById('modal-backdrop'),
  modal: document.getElementById('modal'),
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
  formTab: 'builder', // 'builder' | 'settings' | 'publish' (also 'logic' | 'destinations' aliases)
  settingsSubTab: 'general', // 'general' | 'emails' | 'conditions' | 'integrations' | 'thankyou' | 'security'
  publishSubTab: 'share', // 'share' | 'embed' | 'prefill' | 'qr'
  selectedFormId: null,
  selectedForm: null,
  selectedFieldIndex: -1,
  elementSearch: '',
  builderPreviewMode: false,
  previewDevice: 'desktop', // 'desktop' | 'tablet' | 'mobile'
  previewStyle: 'hosted', // 'hosted' | 'inline' | 'drawer' | 'popover'
  builderConfig: null,
  builderPreviewHtml: '',
  undoStack: [],
  redoStack: [],
  openCardMenuId: null,
  createMode: 'scratch', // 'scratch' | 'template' | 'prompt' | 'import'
  createLayout: 'classic',
  createSelectedTemplate: 'trades_quote',
  createTemplateIndustry: 'all',
  createTemplateSearch: '',
  createPromptDraft: null,
  createPromptLoading: false,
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

function pushUndoSnapshot() {
  if (!state.builderConfig) return;
  state.undoStack.push(cloneObj(state.builderConfig));
  if (state.undoStack.length > 40) state.undoStack.shift();
  state.redoStack = [];
}

function applyUndo() {
  if (!state.builderConfig || !state.undoStack.length) return;
  state.redoStack.push(cloneObj(state.builderConfig));
  state.builderConfig = state.undoStack.pop();
  const fieldLen = state.builderConfig?.fields?.length || 0;
  if (state.selectedFieldIndex >= fieldLen) state.selectedFieldIndex = fieldLen - 1;
  state.builderPreviewHtml = '';
  render();
  refreshBuilderPreview(!isDemoMode());
  showToast('Undid last change');
}

function applyRedo() {
  if (!state.builderConfig || !state.redoStack.length) return;
  state.undoStack.push(cloneObj(state.builderConfig));
  state.builderConfig = state.redoStack.pop();
  const fieldLen = state.builderConfig?.fields?.length || 0;
  if (state.selectedFieldIndex >= fieldLen) state.selectedFieldIndex = fieldLen - 1;
  state.builderPreviewHtml = '';
  render();
  refreshBuilderPreview(!isDemoMode());
  showToast('Redid change');
}

function openStandaloneDemoForm(formId) {
  const form =
    (state.selectedForm && state.selectedForm.id === formId ? state.selectedForm : null) ||
    state.forms.find((f) => f.id === formId || f.slug === formId);
  if (!form) {
    showToast('Form not found');
    return;
  }
  const cfg = state.selectedForm && state.selectedForm.id === form.id && state.builderConfig ? state.builderConfig : form.config || {};
  const html = buildClientPreviewDoc(form, cfg, state.workspace, { previewStyle: 'hosted' });
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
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
  const isMobile = window.innerWidth <= 1024;
  const isExpanded = isMobile ? Boolean(state.sidebarMobileOpen) : !state.sidebarCollapsed;
  const label = isMobile
    ? isExpanded ? 'Close menu' : 'Open menu'
    : isExpanded ? 'Collapse sidebar' : 'Expand sidebar';
  const toggleBtn = document.getElementById('sidebar-toggle-btn');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', String(isExpanded));
    toggleBtn.setAttribute('aria-label', label);
    toggleBtn.classList.toggle('is-active', isExpanded);
  }
  const railBtn = document.getElementById('sidebar-rail-collapse-btn');
  if (railBtn) {
    railBtn.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
    railBtn.setAttribute('aria-label', state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
    railBtn.setAttribute('title', state.sidebarCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)');
  }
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
  const isStudio = state.view === 'form' && Boolean(state.selectedForm);
  els.topbar.classList.toggle('is-studio', isStudio);

  let screenTitle = 'Forms';
  if (isStudio) screenTitle = state.selectedForm.name;
  else if (state.view === 'analytics') screenTitle = 'Analytics';
  else if (state.view === 'channels') screenTitle = 'Alert Channels';
  else if (state.view === 'workspace') screenTitle = 'Brand Kit';
  else if (state.view === 'addons') screenTitle = 'Add-ons & Integrations';
  else if (state.view === 'superadmin') screenTitle = 'Platform Admin';
  else if (state.view === 'partner') screenTitle = 'Partner Clients';

  const ws = state.workspace || {};
  const pt = getPlanTierState();
  const canBrandTopbar = Boolean(isDemoMode() || !pt.isHosted || !pt.isFree);
  const impersonating = Boolean(ws.license?.impersonating);
  const showPersonalLogo = Boolean(canBrandTopbar && ws.use_custom_portal_logo && ws.logo_url);
  const brandHtml = showPersonalLogo
    ? `<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:7px;background:#ffffff;border:1px solid var(--border);padding:3px;flex-shrink:0;overflow:hidden;"><img src="${escapeHtml(ws.logo_url)}" alt="" style="max-width:100%;max-height:100%;object-fit:contain;display:block;" onerror="this.parentElement.style.display='none'" /></span><span class="brand-name">${escapeHtml(ws.brand_name || 'AskForms')}</span>`
    : `${icons.brand}<span class="brand-name">AskForms</span>`;

  const isMobile = window.innerWidth <= 1024;
  const isExpanded = isMobile ? Boolean(state.sidebarMobileOpen) : !state.sidebarCollapsed;
  const mobileLabel = isMobile
    ? isExpanded ? 'Close menu' : 'Open menu'
    : isExpanded ? 'Collapse sidebar' : 'Expand sidebar';
  const leftHtml = `
    <div class="header-left">
      <button type="button" id="sidebar-toggle-btn" class="header-icon-btn header-mobile-menu-btn ${isExpanded ? 'is-active' : ''}" data-action="toggle-sidebar" aria-label="${mobileLabel}" aria-expanded="${String(isExpanded)}" title="Toggle menu">
        ${icons.panelLeft}
      </button>
      <button type="button" class="header-brand-btn" data-action="go-forms" title="AskForms Home">${brandHtml}</button>
      <span class="header-divider" aria-hidden="true"></span>
      <h1 class="header-screen-title">${escapeHtml(screenTitle)}</h1>
      ${isDemoMode() ? '<span class="tag tag-accent">Demo</span>' : ''}
      ${
        impersonating
          ? `<button type="button" class="btn btn-secondary btn-sm" data-action="exit-impersonation">Exit Client View</button>`
          : ''
      }
    </div>
  `;

  if (isStudio) {
    const f = state.selectedForm;
    const cfg = state.builderConfig || f.config || {};
    const statusState = cfg.status?.state || (f.is_active ? 'active' : 'paused');
    const isFormActive = !f.is_archived && f.is_active !== 0 && f.is_active !== false && statusState !== 'paused';
    const isSettingsTab = ['settings', 'logic', 'destinations'].includes(state.formTab);
    const studioTabs = [
      { id: 'builder', label: 'Build', active: state.formTab === 'builder' },
      { id: 'settings', label: 'Settings', active: isSettingsTab },
      { id: 'publish', label: 'Publish', active: state.formTab === 'publish' },
    ];
    const statusControlHtml = f.is_archived
      ? `<span class="tag" title="Restore this form in Settings to accept submissions">Archived</span>`
      : `<button type="button" class="status-pill-btn ${isFormActive ? 'is-active' : ''}" data-toggle-form-status="1" title="Toggle form open/paused">
           <span class="status-pill-dot"></span>
           <span>${statusState === 'disable_on_date' ? 'Scheduled' : statusState === 'disable_at_limit' ? 'Capped' : isFormActive ? 'Active' : 'Paused'}</span>
         </button>`;

    els.topbar.innerHTML = `
      ${leftHtml}
      <nav class="header-studio-tabs" aria-label="Form studio navigation">
        ${studioTabs
          .map((t) => `<button type="button" class="header-studio-tab ${t.active ? 'active' : ''}" data-form-tab="${t.id}">${t.label}</button>`)
          .join('')}
      </nav>
      <div class="header-right">
        ${statusControlHtml}
        <button type="button" class="btn btn-secondary btn-sm" data-action="open-design-drawer">${icons.palette} Design</button>
        <button type="button" class="btn btn-sm ${state.builderPreviewMode ? 'btn-primary' : 'btn-secondary'}" data-toggle-preview="${state.builderPreviewMode ? '0' : '1'}">${icons.eye} ${state.builderPreviewMode ? 'Exit Preview' : 'Preview'}</button>
        <button type="button" class="btn btn-primary btn-sm" data-bf-save="1">${icons.check} Save</button>
      </div>
    `;
    return;
  }

  els.topbar.innerHTML = `
    ${leftHtml}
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
      <button type="button" class="icon-circle-btn quick-add" data-action="open-create-drawer" title="New form" aria-label="New form">
        ${icons.plus}
      </button>
      ${
        state.authEnabled && !isDemoMode()
          ? `<button type="button" class="icon-circle-btn" data-action="open-profile-drawer" title="Profile &amp; Billing" aria-label="Profile &amp; Billing">${icons.user}</button>`
          : ''
      }
    </div>
  `;
}

function getPlanTierState() {
  const ha = state.hostedAccount;
  const isHosted = Boolean(!isDemoMode() && ha?.isHosted);
  const policy = ha?.policy || {};
  const sub = ha?.subscription || {};
  const plan = isHosted ? String(policy.plan || sub.plan || 'free').toLowerCase() : 'self_hosted';
  const planLabel = plan === 'unlimited' ? 'Unlimited' : plan === 'starter' ? 'Starter' : plan === 'free' ? 'Free' : 'Self-Hosted';
  const activeFormsCount = (state.forms || []).filter((f) => !f.is_archived).length;
  const domainsCount = Array.isArray(ha?.domains) ? ha.domains.length : 0;
  const maxForms = isHosted ? (plan === 'free' ? 3 : null) : null;
  const maxDomains = isHosted ? (plan === 'free' ? 0 : plan === 'starter' ? 1 : 5) : null;
  const limit = isHosted ? Number(policy.limit || (plan === 'free' ? 250 : plan === 'starter' ? 2500 : 50000)) : null;
  const used = isHosted ? Number(policy.used || 0) : 0;
  return {
    isHosted,
    plan,
    planLabel,
    isFree: isHosted && plan === 'free',
    isStarter: isHosted && plan === 'starter',
    isUnlimited: isHosted && plan === 'unlimited',
    canRemoveBranding: !isHosted || plan !== 'free',
    canAddDomain: !isHosted || (maxDomains !== null && domainsCount < maxDomains),
    atFormLimit: isHosted && maxForms !== null && activeFormsCount >= maxForms,
    maxForms,
    maxDomains,
    activeFormsCount,
    domainsCount,
    used,
    limit,
    usageMonth: policy.usageMonth || '',
  };
}

let activeStripeCheckout = null;
let stripeJsPromise = null;

function loadStripeJs() {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  if (stripeJsPromise) return stripeJsPromise;
  stripeJsPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://js.stripe.com/v3/';
    s.async = true;
    s.onload = () => (window.Stripe ? resolve(window.Stripe) : reject(new Error('Stripe.js failed to initialize.')));
    s.onerror = () => reject(new Error('Unable to load Stripe.js.'));
    document.head.appendChild(s);
  });
  return stripeJsPromise;
}

function destroyEmbeddedCheckout() {
  if (activeStripeCheckout) {
    try {
      activeStripeCheckout.destroy();
    } catch {}
    activeStripeCheckout = null;
  }
}

function openUpgradeModal(recommendedPlan = 'starter') {
  destroyEmbeddedCheckout();
  openDrawer({
    kind: 'upgrade',
    recommendedPlan: recommendedPlan || 'starter',
    billing: 'monthly',
    step: 'plans',
    error: '',
    loadingPlan: '',
    selectedPlan: '',
    clientSecret: '',
    publishableKey: '',
  });
}

function renderUpgradeDrawer(d) {
  const pt = getPlanTierState();
  const isAnnual = d.billing === 'annual';
  const email = state.hostedAccount?.account?.email || state.session?.email || '';
  const starterAmt = isAnnual ? '$199' : '$19';
  const unlimitedAmt = isAnnual ? '$399' : '$39';
  const unitLabel = isAnnual ? '/ yr AUD' : '/ mo AUD';
  const checkSvg = `<svg class="up-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;

  if (d.step === 'checkout') {
    const chosenName = d.selectedPlan === 'unlimited' ? 'Unlimited' : 'Starter';
    const chosenAmt = d.selectedPlan === 'unlimited' ? unlimitedAmt : starterAmt;
    return `
      <div class="drawer-header">
        <div>
          <button type="button" class="btn btn-ghost btn-sm" id="upgrade-back-btn" style="padding:4px 8px;margin-bottom:6px;margin-left:-8px;">${icons.arrowLeft} Back to plans</button>
          <h2 class="drawer-title">Complete ${escapeHtml(chosenName)} Upgrade</h2>
          <p class="drawer-subtitle">${escapeHtml(chosenAmt)} ${escapeHtml(unitLabel)} &middot; ${escapeHtml(email || 'Workspace')}</p>
        </div>
        <button type="button" class="icon-circle-btn" data-action="close-drawer" aria-label="Close drawer">&times;</button>
      </div>
      <div class="drawer-body" style="padding:18px 20px 28px;">
        ${d.error ? `<div class="upgrade-err">${escapeHtml(d.error)}</div>` : ''}
        <div id="stripe-embedded-checkout" style="min-height:420px;"></div>
      </div>
    `;
  }

  const starterFeatures = [
    'Unlimited active forms',
    '2,500 submissions / month',
    'Remove AskForms branding',
    '1 custom domain with SSL',
    'PDF attachments & webhooks',
  ];
  const unlimitedFeatures = [
    'Unlimited active forms',
    '50,000 submissions / month',
    'Remove AskForms branding',
    'Up to 5 custom domains',
    'Priority edge delivery',
  ];

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Upgrade your plan</h2>
        <p class="drawer-subtitle">Current plan: <strong>${escapeHtml(pt.planLabel)}</strong> &middot; ${escapeHtml(email || 'Workspace')}</p>
      </div>
      <button type="button" class="icon-circle-btn" data-action="close-drawer" aria-label="Close drawer">&times;</button>
    </div>
    <div class="drawer-body" style="padding:20px 22px 28px;">
      <div class="upgrade-billing-row" style="margin-bottom:18px;">
        <div class="upgrade-seg" role="group" aria-label="Billing interval">
          <button type="button" class="upgrade-seg-btn ${!isAnnual ? 'active' : ''}" data-up-billing="monthly">Monthly</button>
          <button type="button" class="upgrade-seg-btn ${isAnnual ? 'active' : ''}" data-up-billing="annual">Yearly</button>
        </div>
      </div>
      ${d.error ? `<div class="upgrade-err">${escapeHtml(d.error)}</div>` : ''}
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="upgrade-card ${d.recommendedPlan === 'starter' && !pt.isStarter ? 'is-featured' : ''}">
          <div class="upgrade-card-top">
            <div class="upgrade-card-head">
              <span class="upgrade-card-name">Starter</span>
              ${pt.isStarter ? '<span class="tag tag-accent">Current</span>' : ''}
            </div>
            <div class="upgrade-price-row">
              <span class="upgrade-price tabular-nums">${starterAmt}</span>
              <span class="upgrade-unit">${unitLabel}</span>
            </div>
            <ul class="upgrade-list">
              ${starterFeatures.map((f) => `<li>${checkSvg}<span>${f}</span></li>`).join('')}
            </ul>
          </div>
          <button type="button" class="btn ${pt.isStarter ? 'btn-secondary' : 'btn-primary'} upgrade-cta" data-start-upgrade="starter" ${pt.isStarter || d.loadingPlan ? 'disabled' : ''}>
            ${d.loadingPlan === 'starter' ? 'Preparing checkout...' : pt.isStarter ? 'Current Plan' : 'Choose Starter'}
          </button>
        </div>
        <div class="upgrade-card ${d.recommendedPlan === 'unlimited' && !pt.isUnlimited ? 'is-featured' : ''}">
          <div class="upgrade-card-top">
            <div class="upgrade-card-head">
              <span class="upgrade-card-name">Unlimited</span>
              ${pt.isUnlimited ? '<span class="tag tag-accent">Current</span>' : ''}
            </div>
            <div class="upgrade-price-row">
              <span class="upgrade-price tabular-nums">${unlimitedAmt}</span>
              <span class="upgrade-unit">${unitLabel}</span>
            </div>
            <ul class="upgrade-list">
              ${unlimitedFeatures.map((f) => `<li>${checkSvg}<span>${f}</span></li>`).join('')}
            </ul>
          </div>
          <button type="button" class="btn ${pt.isUnlimited ? 'btn-secondary' : 'btn-primary'} upgrade-cta" data-start-upgrade="unlimited" ${pt.isUnlimited || d.loadingPlan ? 'disabled' : ''}>
            ${d.loadingPlan === 'unlimited' ? 'Preparing checkout...' : pt.isUnlimited ? 'Current Plan' : 'Choose Unlimited'}
          </button>
        </div>
      </div>
    </div>
  `;
}

async function wireUpgradeDrawerEvents(d) {
  if (d.step === 'checkout') {
    document.getElementById('upgrade-back-btn')?.addEventListener('click', () => {
      destroyEmbeddedCheckout();
      if (state.drawer?.kind === 'upgrade') {
        state.drawer.step = 'plans';
        state.drawer.clientSecret = '';
        state.drawer.error = '';
        renderDrawer();
      }
    });
    const mountEl = document.getElementById('stripe-embedded-checkout');
    if (mountEl && d.clientSecret && d.publishableKey) {
      try {
        destroyEmbeddedCheckout();
        const StripeCtor = await loadStripeJs();
        const stripe = StripeCtor(d.publishableKey);
        activeStripeCheckout = await stripe.initEmbeddedCheckout({ clientSecret: d.clientSecret });
        activeStripeCheckout.mount('#stripe-embedded-checkout');
      } catch (err) {
        if (state.drawer?.kind === 'upgrade') {
          state.drawer.error = err.message || 'Unable to load embedded checkout.';
          state.drawer.step = 'plans';
          renderDrawer();
        }
      }
    }
    return;
  }

  els.drawer.querySelectorAll('[data-up-billing]').forEach((b) => {
    b.addEventListener('click', () => {
      if (state.drawer?.kind === 'upgrade') {
        state.drawer.billing = b.getAttribute('data-up-billing') || 'monthly';
        state.drawer.error = '';
        renderDrawer();
      }
    });
  });

  els.drawer.querySelectorAll('[data-start-upgrade]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetPlan = btn.getAttribute('data-start-upgrade');
      if (!targetPlan || state.drawer?.kind !== 'upgrade') return;
      const email = state.hostedAccount?.account?.email || state.session?.email || '';
      const orgName = state.hostedAccount?.account?.org_name || state.workspace?.brand_name || '';
      state.drawer.loadingPlan = targetPlan;
      state.drawer.error = '';
      renderDrawer();
      try {
        const res = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plan: targetPlan,
            interval: state.drawer.billing === 'annual' ? 'year' : 'month',
            email,
            holder: orgName,
            embedded: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Checkout unavailable right now.');
        if (data.embedded && data.clientSecret && data.publishableKey) {
          state.drawer.loadingPlan = '';
          state.drawer.selectedPlan = targetPlan;
          state.drawer.clientSecret = data.clientSecret;
          state.drawer.publishableKey = data.publishableKey;
          state.drawer.step = 'checkout';
          renderDrawer();
          return;
        }
        if (data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
          return;
        }
        throw new Error('Checkout unavailable right now.');
      } catch (err) {
        if (state.drawer?.kind === 'upgrade') {
          state.drawer.loadingPlan = '';
          state.drawer.error = err.message || 'Unable to start checkout.';
          renderDrawer();
        }
      }
    });
  });
}

function renderSidebar() {
  const pt = getPlanTierState();
  const modeLabel = isDemoMode()
    ? 'Demo Workspace'
    : pt.isHosted
    ? `${pt.planLabel} Plan`
    : 'Self-Hosted Edge';

  const showUpgrade = pt.isHosted && !pt.isUnlimited;
  const nextPlan = pt.isFree ? 'starter' : 'unlimited';
  const nextLabel = pt.isFree ? 'Upgrade to Starter' : 'Upgrade to Unlimited';
  const summaryText = pt.isFree
    ? `${pt.activeFormsCount}/${pt.maxForms} forms &middot; ${pt.used}/${pt.limit} mo`
    : pt.isStarter
    ? `${pt.used.toLocaleString()}/${pt.limit.toLocaleString()} mo`
    : '';

  const footerHtml = `
    <div class="sidebar-footer ${showUpgrade ? 'has-upgrade' : ''}" title="${modeLabel}">
      <div class="sidebar-footer-plan-row">
        <span class="sidebar-footer-plan-left"><span class="form-dot"></span><span class="sidebar-footer-label">${escapeHtml(modeLabel)}</span></span>
        ${summaryText ? `<span class="sidebar-footer-meta tabular-nums">${summaryText}</span>` : ''}
      </div>
      ${
        showUpgrade
          ? `<button type="button" class="btn btn-primary btn-sm sidebar-upgrade-btn" data-open-upgrade="${nextPlan}">${nextLabel}</button>
             <button type="button" class="sidebar-upgrade-rail-btn" data-open-upgrade="${nextPlan}" title="${nextLabel}" aria-label="${nextLabel}">
               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>
             </button>`
          : ''
      }
    </div>
  `;
  const railToggleBtnHtml = `
    <button type="button" id="sidebar-rail-collapse-btn" class="sidebar-rail-toggle-btn" data-action="toggle-sidebar" aria-expanded="${String(!state.sidebarCollapsed)}" aria-label="${state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}" title="${state.sidebarCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}">
      ${icons.panelLeft}
    </button>
  `;

  if (state.view === 'form' && state.selectedForm) {
    const f = state.selectedForm;
    const cfg = state.builderConfig || f.config || {};
    const activeForms = state.forms.filter((item) => !item.is_archived);
    const switcherHtml =
      activeForms.length > 1
        ? `<div class="sidebar-studio-switcher">
             <select id="sidebar-form-switcher" class="sidebar-form-select" aria-label="Switch form">
               ${activeForms
                 .map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === f.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`)
                 .join('')}
             </select>
           </div>`
        : '';

    const studioTopHtml = `
      <div class="sidebar-collapse-row">
        <button type="button" class="sidebar-back-btn" data-action="go-forms" title="All Forms">
          ${icons.arrowLeft}
          <span>All Forms</span>
        </button>
        ${railToggleBtnHtml}
      </div>
      ${switcherHtml}
    `;

    let bodyHtml = '';
    if (state.formTab === 'builder') {
      bodyHtml = renderElementsSidebarHtml(cfg, state);
    } else if (state.formTab === 'publish') {
      const subTab = state.publishSubTab || 'share';
      bodyHtml = `
        <div class="sidebar-nav-groups">
          <div class="sidebar-section-label">Publish</div>
          ${PUBLISH_NAV_ITEMS.map(
            (item) => `
              <button type="button" class="sidebar-nav-btn ${subTab === item.id ? 'active' : ''}" data-publish-subtab="${item.id}" title="${escapeHtml(item.label)}">
                ${icons[item.icon] || icons.link}
                <span>${escapeHtml(item.label)}</span>
              </button>`
          ).join('')}
        </div>
      `;
    } else {
      const activeSub =
        state.formTab === 'logic'
          ? 'conditions'
          : state.formTab === 'destinations'
          ? 'integrations'
          : state.settingsSubTab || 'general';
      bodyHtml = `
        <div class="sidebar-nav-groups">
          <div class="sidebar-section-label">Form Settings</div>
          ${SETTINGS_NAV_ITEMS.map(
            (item) => `
              <button type="button" class="sidebar-nav-btn ${activeSub === item.id ? 'active' : ''}" data-settings-subtab="${item.id}" title="${escapeHtml(item.label)}">
                ${icons[item.icon] || icons.sliders}
                <span>${escapeHtml(item.label)}</span>
              </button>`
          ).join('')}
        </div>
      `;
    }

    els.sidebar.innerHTML = `<div class="sidebar-inner">${studioTopHtml}${bodyHtml}${footerHtml}</div>`;
    return;
  }

  const isForms = state.view === 'forms';
  const isChannels = state.view === 'channels';
  const isWorkspace = state.view === 'workspace';
  const isAddons = state.view === 'addons';
  const isSuperAdminView = state.view === 'superadmin';
  const isPartner = state.view === 'partner';
  const showPartner = isPartnerUser();
  const showSuperAdmin = Boolean(state.hostedAccount?.isSuperAdmin === true && !isDemoMode());

  const activeForms = state.forms.filter((f) => !f.is_archived);
  const groupsMap = new Map();
  for (const f of activeForms) {
    const project = String(f.client_name || 'Website').trim() || 'Website';
    if (!groupsMap.has(project)) groupsMap.set(project, []);
    groupsMap.get(project).push(f);
  }

  const treeHtml =
    groupsMap.size === 0
      ? `<div style="padding:10px 12px;font-size:12.5px;color:var(--ink-muted);">No active forms yet.</div>`
      : Array.from(groupsMap.entries())
          .map(([project, items]) => {
            const isCollapsed = state.collapsedProjects.has(project);
            const hasActive = items.some((f) => state.view === 'form' && f.id === state.selectedFormId);
            return `
              <div class="project-group ${isCollapsed ? 'collapsed' : ''} ${hasActive ? 'has-active' : ''}">
                <div style="display:flex;align-items:center;gap:2px;">
                  <button type="button" class="project-group-header" data-toggle-project="${escapeHtml(project)}" style="flex:1;min-width:0;">
                    <span class="project-group-name">${escapeHtml(project)}</span>
                    <span class="project-caret">${icons.chevron}</span>
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" data-rename-project="${escapeHtml(project)}" title="Rename project" aria-label="Rename ${escapeHtml(project)}" style="width:24px;height:24px;padding:0;justify-content:center;color:var(--ink-faint);flex-shrink:0;">
                    ${icons.pen}
                  </button>
                </div>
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
      <div class="sidebar-collapse-row">
        <span class="sidebar-collapse-title">Workspace</span>
        ${railToggleBtnHtml}
      </div>

      <div class="sidebar-nav-groups">
        <button type="button" class="sidebar-nav-btn ${isForms ? 'active' : ''}" data-nav="forms" title="All Forms">${icons.forms} <span>All Forms</span></button>
        <button type="button" class="sidebar-nav-btn ${state.view === 'analytics' ? 'active' : ''}" data-nav="analytics" title="Analytics">${icons.chart} <span>Analytics</span></button>
        <button type="button" class="sidebar-nav-btn ${isChannels ? 'active' : ''}" data-nav="channels" title="Alert Channels">${icons.bell} <span>Alert Channels</span></button>
        <button type="button" class="sidebar-nav-btn ${isWorkspace ? 'active' : ''}" data-nav="workspace" title="Brand Kit">${icons.palette} <span>Brand Kit</span></button>
        <button type="button" class="sidebar-nav-btn ${isAddons ? 'active' : ''}" data-nav="addons" title="Add-ons &amp; Integrations">${icons.sliders} <span>Add-ons &amp; Integrations</span></button>
        ${showSuperAdmin ? `<button type="button" class="sidebar-nav-btn ${isSuperAdminView ? 'active' : ''}" data-nav="superadmin" title="Platform Admin">${icons.shield} <span>Platform Admin</span></button>` : ''}
        ${showPartner ? `<button type="button" class="sidebar-nav-btn ${isPartner ? 'active' : ''}" data-nav="partner" title="Partner Clients">${icons.shield} <span>Partner Clients</span></button>` : ''}
      </div>

      <div class="sidebar-projects-section">
        <div class="sidebar-divider"></div>
        <div class="sidebar-nav-groups" style="padding-top:0;">
          <div class="sidebar-section-label">Projects</div>
        </div>
        <div class="sidebar-tree">${treeHtml}</div>
      </div>

      ${footerHtml}
    </div>
  `;
}

function wrapContent(innerHtml, shouldAnimate) {
  els.content.innerHTML = `<div class="content-container${shouldAnimate ? ' view-animate' : ''}">${innerHtml}</div>`;
}

function renderFormsOverview(shouldAnimate) {
  const stats = state.stats || {};
  const pt = getPlanTierState();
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
        <span class="kpi-value tabular-nums">${Number(stats.activeForms || 0)}${pt.maxForms !== null ? ` <small style="font-size:13px;font-weight:600;color:var(--ink-muted);">/ ${pt.maxForms}</small>` : ''}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Submissions Forwarded</span>
        <span class="kpi-value tabular-nums">${Number(stats.forwardedTotal || 0)}${pt.limit !== null ? ` <small style="font-size:13px;font-weight:600;color:var(--ink-muted);">/ ${pt.limit.toLocaleString()}</small>` : ''}</span>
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

  const newFormBtnHtml = pt.atFormLimit
    ? `<button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter">Upgrade for Unlimited Forms</button>`
    : `<button type="button" class="btn btn-primary btn-sm" data-action="open-create-drawer">${icons.plus} New Form</button>`;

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
        ${pt.atFormLimit ? `<span class="tag" style="background:#fef3c7;color:#92400e;">Free limit reached (${pt.activeFormsCount}/${pt.maxForms})</span>` : ''}
      </div>
      <div class="toolbar-group">
        ${newFormBtnHtml}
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
           ${state.statusFilter === 'active' ? newFormBtnHtml : ''}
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

               const isMenuOpen = state.openCardMenuId === f.id;
               const openActionHtml = isDemoMode()
                 ? `<button type="button" class="btn btn-ghost btn-sm" data-open-demo-form="${escapeHtml(f.id)}" title="Open form preview">${icons.external} Open</button>`
                 : `<a class="btn btn-ghost btn-sm" href="${escapeHtml(hostedUrl)}" target="_blank" rel="noopener" title="Open form">${icons.external} Open</a>`;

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
                       <div class="card-menu-wrap">
                         <button type="button" class="btn btn-ghost btn-sm card-menu-trigger" data-card-menu="${escapeHtml(f.id)}" aria-label="More actions" aria-expanded="${String(isMenuOpen)}" title="More actions">&#8943;</button>
                         ${
                           isMenuOpen
                             ? `<div class="card-menu-popover" role="menu">
                                  <button type="button" class="card-menu-item" role="menuitem" data-card-action="duplicate" data-form-id="${escapeHtml(f.id)}">Duplicate</button>
                                  <button type="button" class="card-menu-item" role="menuitem" data-card-action="rename" data-form-id="${escapeHtml(f.id)}">Rename</button>
                                  ${
                                    !f.is_archived
                                      ? `<button type="button" class="card-menu-item" role="menuitem" data-card-action="toggle-active" data-form-id="${escapeHtml(f.id)}">${f.is_active ? 'Pause form' : 'Resume form'}</button>`
                                      : ''
                                  }
                                  <button type="button" class="card-menu-item" role="menuitem" data-card-action="toggle-archive" data-form-id="${escapeHtml(f.id)}">${f.is_archived ? 'Restore form' : 'Archive form'}</button>
                                  <div class="card-menu-sep"></div>
                                  <button type="button" class="card-menu-item is-danger" role="menuitem" data-card-action="delete" data-form-id="${escapeHtml(f.id)}">Delete form</button>
                                </div>`
                             : ''
                         }
                       </div>
                     </div>
                     ${openActionHtml}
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

function renderSplitSettingsWorkspace(f, st) {
  const cfg = st.builderConfig || f.config || {};
  const ty = cfg.thankYou || {};
  const sec = cfg.security || {};
  const statusObj = cfg.status || { state: f.is_active ? 'active' : 'paused', disableAt: '', maxSubmissions: null, pausedMessage: '' };
  const statusState = statusObj.state || (f.is_active ? 'active' : 'paused');
  const activeSub =
    st.formTab === 'logic'
      ? 'conditions'
      : st.formTab === 'destinations'
      ? 'integrations'
      : st.settingsSubTab || 'general';
  const isConfirmDelete = st.confirmDeleteFormId === f.id;
  const inputFields = (cfg.fields || []).filter((fld) => !['heading', 'paragraph', 'divider', 'page_break'].includes(fld.type));
  const tyTokens = ['name', 'email', ...inputFields.map((fld) => fld.name).filter((n) => n !== 'name' && n !== 'email')].slice(0, 6);

  let mainHtml = '';
  if (activeSub === 'general') {
    mainHtml = `
      <form id="settings-general-form" style="display:flex;flex-direction:column;gap:20px;">
        <section class="card card-padded">
          <h3 class="section-title">Form Identity &amp; Flow</h3>
          <div class="field-group">
            <label class="field-label" for="fs-name">Form Title</label>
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
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="fs-layout">Presentation Mode</label>
              <select class="select" id="fs-layout" name="layout">
                <option value="classic" ${cfg.layout !== 'card' ? 'selected' : ''}>Classic Form (Single or Multi-Page)</option>
                <option value="card" ${cfg.layout === 'card' ? 'selected' : ''}>Card Flow (One Question per Screen)</option>
              </select>
            </div>
            <div class="field-group" style="display:flex;align-items:flex-end;gap:18px;padding-bottom:8px;">
              <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer;">
                <input type="checkbox" name="showProgressBar" ${cfg.showProgressBar !== false ? 'checked' : ''} /> Show progress bar
              </label>
              <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer;">
                <input type="checkbox" name="reviewBeforeSubmit" ${cfg.reviewBeforeSubmit ? 'checked' : ''} /> Review before submit
              </label>
            </div>
          </div>
        </section>

        <section class="card card-padded">
          <h3 class="section-title">Form Status</h3>
          <div class="field-group">
            <label class="field-label" for="fs-status-state">Submission Availability</label>
            <select class="select" id="fs-status-state" name="statusState" data-settings-refresh="1">
              <option value="active" ${statusState === 'active' ? 'selected' : ''}>Enabled (Accepting submissions)</option>
              <option value="paused" ${statusState === 'paused' ? 'selected' : ''}>Disabled (Paused)</option>
              <option value="disable_on_date" ${statusState === 'disable_on_date' ? 'selected' : ''}>Disable on Specific Date</option>
              <option value="disable_at_limit" ${statusState === 'disable_at_limit' ? 'selected' : ''}>Disable at Submission Limit</option>
            </select>
          </div>
          <div class="form-grid-2" id="fs-status-extra">
            <div class="field-group">
              <label class="field-label" for="fs-disable-at">Auto-Close Date &amp; Time</label>
              <input class="input" id="fs-disable-at" name="disableAt" type="datetime-local" value="${escapeHtml(statusObj.disableAt || '')}" />
            </div>
            <div class="field-group">
              <label class="field-label" for="fs-max-subs">Submission Limit Counter</label>
              <input class="input" id="fs-max-subs" name="maxSubmissions" type="number" min="1" value="${statusObj.maxSubmissions ? Number(statusObj.maxSubmissions) : ''}" placeholder="e.g. 250" />
            </div>
          </div>
          <div class="field-group" style="margin-bottom:0;">
            <label class="field-label" for="fs-paused-msg">Message Shown When Closed</label>
            <input class="input" id="fs-paused-msg" name="pausedMessage" value="${escapeHtml(statusObj.pausedMessage || 'This form is currently closed and not accepting new responses.')}" />
          </div>
        </section>

        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary">${icons.check} Save General Settings</button>
        </div>
      </form>
    `;
  } else if (activeSub === 'emails') {
    mainHtml = renderEmailsSection(f, st);
  } else if (activeSub === 'conditions') {
    mainHtml = renderLogicTab(f, st);
  } else if (activeSub === 'integrations') {
    mainHtml = renderIntegrationsSection(f, st);
  } else if (activeSub === 'thankyou') {
    mainHtml = `
      <form id="settings-thankyou-form" style="display:flex;flex-direction:column;gap:20px;">
        <div class="ty-preview-card">
          <div class="ty-check-badge">${icons.check}</div>
          <h3 id="ty-live-heading" style="margin:0 0 6px;font-size:20px;color:var(--brand-petrol);">${escapeHtml(ty.heading || 'Submission received')}</h3>
          <p id="ty-live-body" style="margin:0 auto;max-width:460px;font-size:14px;color:var(--ink-secondary);line-height:1.55;">${escapeHtml(ty.body || 'Thank you for your response.')}</p>
        </div>

        <section class="card card-padded">
          <h3 class="section-title">Thank You Screen &amp; Redirect</h3>
          <div class="field-group">
            <label class="field-label" for="fs-ty-mode">After Submission Action</label>
            <select class="select" id="fs-ty-mode" name="thankYouMode">
              <option value="message" ${ty.mode !== 'redirect' ? 'selected' : ''}>Show Custom Thank You Screen</option>
              <option value="redirect" ${ty.mode === 'redirect' ? 'selected' : ''}>Redirect to External URL</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="fs-ty-heading">Heading</label>
            <input class="input" id="fs-ty-heading" name="thankYouHeading" value="${escapeHtml(ty.heading || 'Submission received')}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="fs-ty-body">Message Body</label>
            <textarea class="textarea" id="fs-ty-body" name="thankYouBody" rows="3">${escapeHtml(ty.body || '')}</textarea>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;">
              <span style="font-size:12px;color:var(--ink-muted);">Insert field tag:</span>
              <button type="button" class="dnd-chip" data-insert-ty-token="{form_name}">{form_name}</button>
              <button type="button" class="dnd-chip" data-insert-ty-token="{submission_id}">{submission_id}</button>
              ${tyTokens.map((tok) => `<button type="button" class="dnd-chip" data-insert-ty-token="{${escapeHtml(tok)}}">{${escapeHtml(tok)}}</button>`).join('')}
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="fs-redirect">External Redirect URL</label>
              <input class="input mono" id="fs-redirect" name="redirectUrl" type="url" value="${escapeHtml(ty.redirectUrl || '')}" placeholder="https://yoursite.com/thank-you" />
            </div>
            <div class="field-group">
              <label class="field-label" for="fs-review">Google Review Gate URL (Optional)</label>
              <input class="input mono" id="fs-review" name="reviewGateUrl" type="url" value="${escapeHtml(cfg.reviewGateUrl || '')}" placeholder="https://g.page/r/..." />
            </div>
          </div>
          <div class="toggle-row" style="border-bottom:0;padding-bottom:0;">
            <div>
              <div class="cell-primary">Show "Submit another response" button</div>
              <div class="cell-secondary">Allows respondents to reset and fill the form again cleanly.</div>
            </div>
            <label class="toggle-switch"><input type="checkbox" name="showFillAgain" ${ty.showFillAgain !== false ? 'checked' : ''} /><span class="toggle-track"></span></label>
          </div>
        </section>

        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary">${icons.check} Save Thank You Page</button>
        </div>
      </form>
    `;
  } else {
    mainHtml = `
      <form id="settings-security-form" style="display:flex;flex-direction:column;gap:20px;">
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

        <section class="card card-padded">
          <h3 class="section-title">Form Lifecycle</h3>
          <p style="margin:0 0 14px;font-size:13px;color:var(--ink-secondary);line-height:1.5;">
            Zero respondent records are stored on disk or in SQLite. Deleting a form only removes the schema and counters.
          </p>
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

        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary">${icons.check} Save Security Settings</button>
        </div>
      </form>
    `;
  }

  return `
    <div class="studio-panel-container">
      <div class="studio-collapsed-nav" role="tablist" aria-label="Form Settings Sections">
        ${SETTINGS_NAV_ITEMS.map(
          (item) => `<button type="button" class="filter-pill ${activeSub === item.id ? 'active' : ''}" data-settings-subtab="${item.id}">${escapeHtml(item.label)}</button>`
        ).join('')}
      </div>
      ${mainHtml}
    </div>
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
  else if (state.formTab === 'publish') bodyHtml = renderPublishTab(f, state);
  else bodyHtml = renderSplitSettingsWorkspace(f, state);

  wrapContent(bodyHtml, shouldAnimate);
}

function channelIconForId(chId) {
  const logos = {
    email_resend: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#111827"/><path d="M7.5 6.8h5.3c2.3 0 3.7 1.2 3.7 3.2 0 1.4-.8 2.5-2.1 2.9l2.6 4.3h-2.6l-2.3-3.9H9.7v3.9H7.5V6.8zm2.2 1.8v3h2.8c1.1 0 1.7-.5 1.7-1.5s-.6-1.5-1.7-1.5H9.7z" fill="#ffffff"/></svg>`,
    ntfy: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#338574"/><path d="M5.5 7.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H10l-3.5 2.5V16.5h1a2 2 0 0 1-2-2v-7z" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 10.2 10.7 12l-2.2 1.8M12 13.8h3" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    telegram: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#26A5E4"/><path d="M17.3 7.3 15.4 16.4c-.14.65-.52.81-1.05.5l-2.9-2.14-1.4 1.35c-.16.16-.29.29-.59.29l.21-2.96 5.39-4.87c.23-.21-.05-.32-.36-.12L8.04 12.66l-2.86-.9c-.62-.19-.63-.62.13-.92l11.18-4.31c.52-.19.97.13.81.77z" fill="#ffffff"/></svg>`,
    discord: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#5865F2"/><path d="M17.6 7.5a12.3 12.3 0 0 0-3-.93l-.35.72a11.3 11.3 0 0 0-4.5 0L9.4 6.57a12.3 12.3 0 0 0-3 .93C4.5 10.3 4 13.05 4.25 15.75a12.4 12.4 0 0 0 3.7 1.88l.78-1.28a8 8 0 0 1-1.24-.6l.3-.23a8.8 8.8 0 0 0 8.42 0l.3.23c-.4.24-.81.44-1.24.6l.78 1.28a12.4 12.4 0 0 0 3.7-1.88c.3-3.13-.52-5.85-2.15-8.25zM9.6 14.1c-.72 0-1.3-.66-1.3-1.46s.57-1.46 1.3-1.46c.73 0 1.32.66 1.3 1.46 0 .8-.57 1.46-1.3 1.46zm4.8 0c-.72 0-1.3-.66-1.3-1.46s.57-1.46 1.3-1.46c.73 0 1.32.66 1.3 1.46 0 .8-.57 1.46-1.3 1.46z" fill="#ffffff"/></svg>`,
    slack: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#4A154B"/><g transform="translate(2.4 2.4) scale(0.8)"><path d="M6.2 14.8a1.9 1.9 0 1 1-1.9-1.9h1.9v1.9zm1 0a1.9 1.9 0 1 1 3.8 0v4.8a1.9 1.9 0 1 1-3.8 0v-4.8z" fill="#E01E5A"/><path d="M9.1 6.2a1.9 1.9 0 1 1 1.9-1.9v1.9H9.1zm0 1a1.9 1.9 0 1 1 0 3.8H4.3a1.9 1.9 0 1 1 0-3.8h4.8z" fill="#36C5F0"/><path d="M17.8 9.1a1.9 1.9 0 1 1 1.9 1.9h-1.9V9.1zm-1 0a1.9 1.9 0 1 1-3.8 0V4.3a1.9 1.9 0 1 1 3.8 0v4.8z" fill="#2EB67D"/><path d="M14.9 17.8a1.9 1.9 0 1 1-1.9 1.9v-1.9h1.9zm0-1a1.9 1.9 0 1 1 0-3.8h4.8a1.9 1.9 0 1 1 0 3.8h-4.8z" fill="#ECB22E"/></g></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#25D366"/><path d="M12 5.4a6.5 6.5 0 0 0-5.6 9.8l-.8 3 3.1-.8A6.5 6.5 0 1 0 12 5.4zm3.7 9.1c-.16.45-.92.86-1.28.91-.33.05-.75.07-1.21-.08-.28-.09-.64-.21-1.1-.41-1.93-.83-3.19-2.78-3.29-2.91-.1-.13-.78-1.04-.78-1.99 0-.95.5-1.42.68-1.61.18-.19.39-.24.52-.24h.38c.12 0 .28-.05.44.33.16.39.55 1.35.6 1.45.05.1.08.22.02.35-.06.13-.1.22-.19.33-.1.11-.2.25-.29.34-.1.1-.2.2-.08.4.11.2.51.84 1.1 1.36.75.67 1.39.88 1.59.98.2.1.31.08.43-.05.12-.13.49-.57.62-.77.13-.2.26-.16.44-.1.18.06 1.15.54 1.35.64.2.1.33.15.38.23.05.08.05.47-.11.92z" fill="#ffffff"/></svg>`,
    teams: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#464EB8"/><g transform="translate(1.2 1.2) scale(0.9)"><circle cx="17.2" cy="8.2" r="2.1" fill="#A6A9DC"/><path d="M14.6 11.4h4.2a1.5 1.5 0 0 1 1.5 1.5v3.1a3.1 3.1 0 0 1-3.1 3.1 3.1 3.1 0 0 1-3.1-3.1v-4a.6.6 0 0 1 .5-.6z" fill="#A6A9DC"/><circle cx="12.5" cy="7.2" r="2.5" fill="#ffffff"/><path d="M8.6 10.8h6.8a1.7 1.7 0 0 1 1.7 1.7v4.1a4.4 4.4 0 0 1-4.4 4.4h-.4a4.4 4.4 0 0 1-4.4-4.4v-5a.8.8 0 0 1 .7-.8z" fill="#ffffff"/><rect x="3.2" y="7.5" width="8.6" height="8.6" rx="1.6" fill="#2E358F"/><path d="M9.5 10.2H8.1v4.2H6.8v-4.2H5.4V9h4.1v1.2z" fill="#ffffff"/></g></svg>`,
    google_chat: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#00AC47"/><path d="M6 6.2a2 2 0 0 1 2-2h8.5a2 2 0 0 1 2 2v7.3a2 2 0 0 1-2 2H11l-3.5 3.3V15.5H8a2 2 0 0 1-2-2V6.2z" fill="#ffffff"/><rect x="9" y="8.2" width="6.5" height="3.6" rx="0.8" fill="#00AC47"/></svg>`,
    line: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#06C755"/><path d="M19.5 11.4c0-3.4-3.4-6.2-7.5-6.2S4.5 8 4.5 11.4c0 3 2.7 5.6 6.3 6.1.25.05.58.16.66.37.08.19.05.49.02.68l-.11.65c-.03.19-.15.75.66.41.81-.34 4.37-2.57 5.96-4.4 1.1-1.21 1.41-2.44 1.41-3.82z" fill="#ffffff"/></svg>`,
    wechat: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#07C160"/><ellipse cx="10" cy="10.5" rx="5.2" ry="4.2" fill="#ffffff"/><ellipse cx="15" cy="14.3" rx="4.4" ry="3.5" fill="#d1fae5"/><circle cx="8.3" cy="9.8" r="0.7" fill="#07C160"/><circle cx="11.7" cy="9.8" r="0.7" fill="#07C160"/><circle cx="13.8" cy="13.8" r="0.6" fill="#07C160"/><circle cx="16.4" cy="13.8" r="0.6" fill="#07C160"/></svg>`,
    gotify: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#00A8E8"/><path d="M12 5.2a4.6 4.6 0 0 0-4.6 4.6v2.7L6 14.8v.8h12v-.8l-1.4-2.3V9.8A4.6 4.6 0 0 0 12 5.2zm0 13.6a1.9 1.9 0 0 0 1.8-1.4h-3.6A1.9 1.9 0 0 0 12 18.8z" fill="#ffffff"/></svg>`,
    custom_webhook: `<svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><rect width="24" height="24" fill="#0d9488"/><path d="M15.6 15.8a2.6 2.6 0 1 1 2.2-4l-1.5.9a.9.9 0 1 0-.7 1.4h-3.4l-1.7-3a2.6 2.6 0 1 1 3.7-3.4l-1.5.9a.9.9 0 1 0-1.5.9l1.7 3-1.7 3a2.6 2.6 0 1 1-3.7-1.1l1.5.9a.9.9 0 1 0 1.5.9l1.7-3h3.4a.9.9 0 0 0 .8 1.6z" fill="#ffffff"/></svg>`,
  };
  return logos[chId] || icons.webhook;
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
              <div class="tile-icon-well is-brand-logo">${channelIconForId(ch.id)}</div>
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

  const ownDomainLabel = (() => {
    try {
      const raw = String(ws.website_url || '').trim();
      if (!raw) return '';
      const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      return u.hostname.replace(/^www\./i, '');
    } catch {
      return '';
    }
  })();

  const toolbarHtml = `
    <div class="toolbar-row">
      <div class="toolbar-group">
        ${ownDomainLabel ? `<span class="tag tag-success">${escapeHtml(ownDomainLabel)}</span>` : '<span style="font-size:13px;color:var(--ink-muted);">Default logo, colours, typography, and confirmation styling applied to your hosted forms.</span>'}
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn-secondary btn-sm" data-action="export-brand-kit">${icons.download} Export Brand Kit</button>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          Import Brand Kit
          <input type="file" id="import-brand-input" accept="application/json,.json" style="display:none;" />
        </label>
      </div>
    </div>
  `;

  const html = `
    ${toolbarHtml}
    <form id="workspace-settings-form" style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(290px,0.8fr);gap:24px;align-items:start;">
      <div style="display:flex;flex-direction:column;gap:20px;">
        ${(() => {
          const pt = getPlanTierState();
          const locked = !demo && pt.isHosted && pt.isFree;
          const analyzed = state.brandAnalysisResult || null;
          return `<section class="card card-padded">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;flex-wrap:wrap;">
              <h2 class="section-title" style="margin:0;">Pull Branding from Your Website</h2>
              ${locked ? `<span class="tag" style="background:#fef3c7;color:#92400e;">Starter+</span>` : `<span class="tag tag-accent">Instant Scan</span>`}
            </div>
            <p style="margin:0 0 12px;font-size:13px;color:var(--ink-muted);line-height:1.5;">
              Enter your website URL to automatically extract your logo, brand colours, font style, and button shape into your Brand Kit.
            </p>
            ${
              locked
                ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 14px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;">
                    <span style="font-size:13px;color:var(--ink-secondary);">Website Brand Analysis is included on Starter ($19/mo) and Unlimited ($39/mo).</span>
                    <button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter">Upgrade to Starter</button>
                  </div>`
                : `<div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input class="input" id="brand-analyze-url" type="url" value="${escapeHtml(state.brandAnalyzeInput ?? ws.website_url ?? '')}" placeholder="https://yourbusiness.com.au" style="flex:1;min-width:200px;" />
                    <button type="button" class="btn btn-primary btn-sm" data-analyze-brand="1" ${state.brandAnalyzing ? 'disabled' : ''}>
                      ${state.brandAnalyzing ? 'Scanning...' : 'Scan Website'}
                    </button>
                  </div>
                  ${
                    analyzed
                      ? `<div style="margin-top:14px;padding:14px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:12px;display:flex;flex-direction:column;gap:12px;">
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                              ${analyzed.logo_url ? `<img src="${escapeHtml(analyzed.logo_url)}" alt="" style="width:34px;height:34px;object-fit:contain;border-radius:8px;background:#ffffff;border:1px solid var(--border);padding:4px;" />` : ''}
                              <div style="min-width:0;">
                                <div style="font-size:13.5px;font-weight:700;color:var(--ink-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(analyzed.brand_name)}</div>
                                <div style="font-size:12px;color:var(--ink-muted);">
                                  ${analyzed.detected_fonts?.length ? `Fonts: ${escapeHtml(analyzed.detected_fonts.join(', '))} · ` : ''}Preset: ${escapeHtml(analyzed.font_preset)} / ${escapeHtml(analyzed.radius_preset)}
                                </div>
                              </div>
                            </div>
                            <button type="button" class="btn btn-primary btn-sm" data-apply-analyzed-brand="1">${icons.check} Apply to Brand Kit</button>
                          </div>
                          ${
                            analyzed.palette?.length
                              ? `<div>
                                  <div style="font-size:11.5px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Extracted Colours (click to pick primary accent)</div>
                                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                    ${analyzed.palette
                                      .map(
                                        (hex) => `<button type="button" data-pick-analyzed-swatch="${escapeHtml(hex)}" style="display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:8px;border:1.5px solid ${analyzed.accent_color === hex ? 'var(--brand-petrol)' : 'var(--border)'};background:#ffffff;cursor:pointer;font-size:11.5px;font-family:var(--font-mono);color:var(--ink-primary);">
                                          <span style="width:14px;height:14px;border-radius:4px;background:${escapeHtml(hex)};border:1px solid rgba(0,0,0,0.12);"></span>
                                          ${escapeHtml(hex)}
                                        </button>`
                                      )
                                      .join('')}
                                  </div>
                                </div>`
                              : ''
                          }
                          ${
                            analyzed.logo_candidates?.length > 1
                              ? `<div>
                                  <div style="font-size:11.5px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Detected Logos</div>
                                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                    ${analyzed.logo_candidates
                                      .map(
                                        (c) => `<button type="button" data-pick-analyzed-logo="${escapeHtml(c.url)}" title="${escapeHtml(c.source || 'Logo')}" style="padding:5px 8px;border-radius:8px;border:1.5px solid ${analyzed.logo_url === c.url ? 'var(--brand-petrol)' : 'var(--border)'};background:#ffffff;cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
                                          <img src="${escapeHtml(c.url)}" alt="" style="height:20px;max-width:64px;object-fit:contain;display:block;" />
                                        </button>`
                                      )
                                      .join('')}
                                  </div>
                                </div>`
                              : ''
                          }
                        </div>`
                      : ''
                  }`
            }
          </section>`;
        })()}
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
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <h2 class="section-title" style="margin:0;">Colours &amp; Canvas</h2>
            <span style="font-size:12px;color:var(--ink-muted);">
              ${
                (Array.isArray(ws.brand_palette) && ws.brand_palette.length > 0) || (state.brandAnalysisResult?.palette?.length > 0)
                  ? 'Presets from your scanned website'
                  : 'AskForms brand presets'
              }
            </span>
          </div>
          ${(() => {
            const cHeader = ws.header_color || activeAccent;
            const cHeaderText = ws.header_text_color || '#ffffff';
            const cBtn = activeAccent;
            const cBtnText = ws.accent_text_color || '#ffffff';
            const cField = ws.field_color || '#ffffff';
            const cSurface = ws.surface_color || '#ffffff';
            const cBg = activeBg;

            const askformsDefaultPalette = ['#14383e', '#0d262b', '#4fd1c5', '#2c7a7b', '#f7f9fa', '#eef4f6', '#ffffff'];
            const rawSitePalette =
              (state.brandAnalysisResult?.palette?.length ? state.brandAnalysisResult.palette : null) ||
              (Array.isArray(ws.brand_palette) && ws.brand_palette.length ? ws.brand_palette : null);
            const presetSwatches = rawSitePalette
              ? Array.from(
                  new Set([
                    ...rawSitePalette.map((h) => String(h).toLowerCase()),
                    String(state.brandAnalysisResult?.bg_color || ws.bg_color || '#eef4f6').toLowerCase(),
                    '#ffffff',
                    '#14383e',
                  ])
                ).slice(0, 8)
              : askformsDefaultPalette;

            const colorRow = (id, name, label, val) => `
              <div class="field-group" style="margin-bottom:0;">
                <label class="field-label" for="${id}">${label}</label>
                <div class="swatch-row" style="margin-bottom:7px;flex-wrap:wrap;">
                  ${presetSwatches
                    .map(
                      (hex) => `<button type="button" class="swatch-btn ${String(val).toLowerCase() === hex ? 'active' : ''}" data-preset-color-target="${id}" data-preset-color-hex="${escapeHtml(hex)}" style="background:${escapeHtml(hex)};border:1px solid rgba(20,56,62,0.2);" title="${escapeHtml(hex)}"></button>`
                    )
                    .join('')}
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <input type="color" class="color-picker-native" data-color-pair="${id}" id="${id}-picker" value="${escapeHtml(val)}" aria-label="${label}" />
                  <input class="input mono" data-color-hex="${id}" id="${id}" name="${name}" value="${escapeHtml(val)}" style="flex:1;min-width:96px;" pattern="^#[0-9a-fA-F]{6}$" />
                </div>
              </div>
            `;
            return `
              <div class="form-grid-2" style="gap:16px 18px;">
                ${colorRow('ws-header-color', 'header_color', 'Header Colour', cHeader)}
                ${colorRow('ws-header-text', 'header_text_color', 'Header Font Colour', cHeaderText)}
                ${colorRow('ws-accent', 'accent_color', 'Button Colour', cBtn)}
                ${colorRow('ws-accent-text', 'accent_text_color', 'Button Font Colour', cBtnText)}
                ${colorRow('ws-field-color', 'field_color', 'Field Colour', cField)}
                ${colorRow('ws-surface', 'surface_color', 'Form Card / Canvas Colour', cSurface)}
                ${colorRow('ws-bg', 'bg_color', 'Page Background Colour', cBg)}
              </div>
            `;
          })()}
        </section>

        <section class="card card-padded">
          <h2 class="section-title">Typography</h2>
          <div class="form-grid-3" style="gap:12px;">
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-font">Font Pairing</label>
              <select class="select" id="ws-font" name="font_preset">
                <option value="minimal" ${(ws.font_preset || 'minimal') === 'minimal' ? 'selected' : ''}>Minimal (Inter)</option>
                <option value="modern" ${ws.font_preset === 'modern' ? 'selected' : ''}>Modern (Plus Jakarta)</option>
                <option value="geometric" ${ws.font_preset === 'geometric' ? 'selected' : ''}>Geometric (DM Sans)</option>
                <option value="editorial" ${ws.font_preset === 'editorial' ? 'selected' : ''}>Editorial (Fraunces + Sans)</option>
                <option value="classic" ${ws.font_preset === 'classic' ? 'selected' : ''}>Classic Serif (Newsreader)</option>
                <option value="technical" ${ws.font_preset === 'technical' ? 'selected' : ''}>Technical (JetBrains Mono)</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-heading-weight">Heading Weight</label>
              <select class="select" id="ws-heading-weight" name="heading_weight">
                <option value="600" ${String(ws.heading_weight || '700') === '600' ? 'selected' : ''}>Semibold (600)</option>
                <option value="700" ${String(ws.heading_weight || '700') === '700' ? 'selected' : ''}>Bold (700)</option>
                <option value="800" ${String(ws.heading_weight || '700') === '800' ? 'selected' : ''}>Extra Bold (800)</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-type-scale">Type Scale</label>
              <select class="select" id="ws-type-scale" name="type_scale">
                <option value="compact" ${ws.type_scale === 'compact' ? 'selected' : ''}>Compact</option>
                <option value="standard" ${(ws.type_scale || 'standard') === 'standard' ? 'selected' : ''}>Standard</option>
                <option value="comfortable" ${ws.type_scale === 'comfortable' ? 'selected' : ''}>Comfortable</option>
              </select>
            </div>
          </div>
        </section>

        <section class="card card-padded">
          <h2 class="section-title">Input Fields</h2>
          <div class="form-grid-3" style="gap:12px;">
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-input-style">Field Style</label>
              <select class="select" id="ws-input-style" name="input_style">
                <option value="outlined" ${(ws.input_style || 'outlined') === 'outlined' ? 'selected' : ''}>Outlined (Crisp border)</option>
                <option value="filled" ${ws.input_style === 'filled' ? 'selected' : ''}>Filled (Soft tint)</option>
                <option value="underline" ${ws.input_style === 'underline' ? 'selected' : ''}>Underline (Minimal)</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-field-radius">Field Corners</label>
              <select class="select" id="ws-field-radius" name="field_radius">
                <option value="sharp" ${ws.field_radius === 'sharp' ? 'selected' : ''}>Sharp (4px)</option>
                <option value="soft" ${(ws.field_radius || 'soft') === 'soft' ? 'selected' : ''}>Soft (8px)</option>
                <option value="rounded" ${ws.field_radius === 'rounded' ? 'selected' : ''}>Rounded (12px)</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-field-density">Field Density</label>
              <select class="select" id="ws-field-density" name="field_density">
                <option value="compact" ${ws.field_density === 'compact' ? 'selected' : ''}>Compact</option>
                <option value="standard" ${(ws.field_density || 'standard') === 'standard' ? 'selected' : ''}>Standard</option>
                <option value="spacious" ${ws.field_density === 'spacious' ? 'selected' : ''}>Spacious</option>
              </select>
            </div>
          </div>
        </section>

        <section class="card card-padded">
          <h2 class="section-title">Buttons</h2>
          <div class="form-grid-3" style="gap:12px;">
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-button-shape">Button Shape</label>
              <select class="select" id="ws-button-shape" name="button_shape">
                <option value="pill" ${(ws.button_shape || 'pill') === 'pill' ? 'selected' : ''}>Pill (Full round)</option>
                <option value="rounded" ${ws.button_shape === 'rounded' ? 'selected' : ''}>Rounded (10px)</option>
                <option value="sharp" ${ws.button_shape === 'sharp' ? 'selected' : ''}>Crisp (4px)</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-button-style">Button Style</label>
              <select class="select" id="ws-button-style" name="button_style">
                <option value="solid" ${(ws.button_style || 'solid') === 'solid' ? 'selected' : ''}>Solid Filled</option>
                <option value="outline" ${ws.button_style === 'outline' ? 'selected' : ''}>Outline</option>
                <option value="soft" ${ws.button_style === 'soft' ? 'selected' : ''}>Soft Tinted</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0;">
              <label class="field-label" for="ws-button-width">Button Width</label>
              <select class="select" id="ws-button-width" name="button_width">
                <option value="full" ${(ws.button_width || 'full') === 'full' ? 'selected' : ''}>Full Width</option>
                <option value="auto" ${ws.button_width === 'auto' ? 'selected' : ''}>Auto / Compact</option>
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
          ${(() => {
            const pt = getPlanTierState();
            if (pt.isHosted && pt.isFree) {
              return `
                <div class="toggle-row">
                  <div>
                    <div class="cell-primary">Use personal logo in workspace header <span class="tag" style="margin-left:6px;background:#fef3c7;color:#92400e;">Starter+</span></div>
                    <div class="cell-secondary">Replace the AskForms mark in your portal top bar with your uploaded brand logo.</div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter">Upgrade</button>
                </div>
                <div class="toggle-row" style="border-bottom:0;padding-bottom:0;">
                  <div>
                    <div class="cell-primary">Remove AskForms footer branding <span class="tag" style="margin-left:6px;background:#fef3c7;color:#92400e;">Starter+</span></div>
                    <div class="cell-secondary">Upgrade to Starter ($19/mo) to remove the AskForms badge from all public forms.</div>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter">Upgrade</button>
                </div>`;
            }
            return `
              <div class="toggle-row">
                <div>
                  <div class="cell-primary">Use personal logo in workspace header</div>
                  <div class="cell-secondary">Replace the AskForms logo in the top-left of your workspace with your Brand Logo.</div>
                </div>
                <label class="toggle-switch"><input type="checkbox" id="ws-custom-portal-logo" name="use_custom_portal_logo" ${ws.use_custom_portal_logo ? 'checked' : ''} /><span class="toggle-track"></span></label>
              </div>
              <div class="toggle-row" style="border-bottom:0;padding-bottom:0;">
                <div>
                  <div class="cell-primary">Remove AskForms footer branding</div>
                  <div class="cell-secondary">Hide the small powered-by badge on public hosted forms.</div>
                </div>
                <label class="toggle-switch"><input type="checkbox" id="ws-remove-branding" name="remove_branding" ${ws.remove_branding ? 'checked' : ''} /><span class="toggle-track"></span></label>
              </div>`;
          })()}
        </section>

        <div style="display:flex;justify-content:flex-end;">
          <button type="submit" class="btn btn-primary">${icons.check} Save Brand Settings</button>
        </div>
      </div>

      ${(() => {
        const fp = ws.font_preset || 'minimal';
        const hw = String(ws.heading_weight || '700');
        const ts = ws.type_scale || 'standard';
        const iStyle = ws.input_style || 'outlined';
        const fRad = ws.field_radius || 'soft';
        const fDen = ws.field_density || 'standard';
        const bShape = ws.button_shape || 'pill';
        const bStyle = ws.button_style || 'solid';
        const bWidth = ws.button_width || 'full';

        const headFont =
          fp === 'editorial' || fp === 'classic'
            ? 'Georgia, "Times New Roman", serif'
            : fp === 'technical'
              ? '"JetBrains Mono", ui-monospace, monospace'
              : fp === 'geometric'
                ? '"DM Sans", Inter, -apple-system, sans-serif'
                : fp === 'modern'
                  ? '"Plus Jakarta Sans", Inter, -apple-system, sans-serif'
                  : 'Inter, -apple-system, BlinkMacSystemFont, sans-serif';
        const bodyFont =
          fp === 'classic'
            ? 'Georgia, "Times New Roman", serif'
            : fp === 'geometric'
              ? '"DM Sans", Inter, -apple-system, sans-serif'
              : fp === 'modern'
                ? '"Plus Jakarta Sans", Inter, -apple-system, sans-serif'
                : 'Inter, -apple-system, BlinkMacSystemFont, sans-serif';
        const cHeader = ws.header_color || activeAccent;
        const cHeaderText = ws.header_text_color || '#ffffff';
        const cSurface = ws.surface_color || '#ffffff';
        const cField = ws.field_color || '#ffffff';
        const headingSize = ts === 'compact' ? '15px' : ts === 'comfortable' ? '19px' : '17px';
        const inputHeight = fDen === 'compact' ? '30px' : fDen === 'spacious' ? '40px' : '34px';
        const inputR = iStyle === 'underline' ? '0px' : fRad === 'sharp' ? '4px' : fRad === 'rounded' ? '12px' : '8px';
        const inputBg = iStyle === 'underline' ? 'transparent' : iStyle === 'filled' && cField === '#ffffff' ? '#f1f5f7' : cField;
        const inputBorder = iStyle === 'underline' ? '0;border-bottom:1.5px solid var(--border)' : '1px solid var(--border)';
        const btnR = bShape === 'sharp' ? '4px' : bShape === 'rounded' ? '10px' : '999px';
        const btnBg = bStyle === 'outline' ? 'transparent' : bStyle === 'soft' ? `${activeAccent}1f` : activeAccent;
        const btnColor = bStyle === 'solid' ? (ws.accent_text_color || '#ffffff') : activeAccent;
        const btnBorder = bStyle === 'outline' ? `1.5px solid ${activeAccent}` : '0';
        const btnWidthCss = bWidth === 'auto' ? 'width:fit-content;padding:0 22px;' : 'width:100%;';

        return `<div style="position:sticky;top:84px;">
          <div class="card" id="brand-preview-shell" style="overflow:hidden;font-family:${bodyFont};">
            <div id="brand-preview-stage" style="padding:20px;background:${escapeHtml(activeBg)};">
              <div id="brand-preview-card" style="background:${escapeHtml(cSurface)};border:1px solid var(--border);border-radius:14px;overflow:hidden;">
                <div id="brand-preview-head" style="padding:14px 18px;background:${escapeHtml(cHeader)};color:${escapeHtml(cHeaderText)};display:flex;align-items:center;justify-content:space-between;gap:10px;">
                  <div id="brand-preview-logo" style="min-width:0;font-size:14.5px;font-weight:${hw};font-family:${headFont};color:${escapeHtml(cHeaderText)};">
                    ${ws.logo_url ? `<img src="${escapeHtml(ws.logo_url)}" alt="" style="max-height:24px;max-width:140px;object-fit:contain;display:block;" />` : escapeHtml(ws.brand_name || 'AskForms')}
                  </div>
                  <span style="font-size:11px;opacity:0.8;color:${escapeHtml(cHeaderText)};">Live Preview</span>
                </div>
                <div style="padding:18px;">
                  <div id="brand-preview-heading" style="font-size:${headingSize};font-weight:${hw};color:var(--ink-primary);margin-bottom:12px;font-family:${headFont};">Get a Quote</div>
                  <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
                    <div class="brand-preview-input" style="height:${inputHeight};border:${inputBorder};border-radius:${inputR};background:${escapeHtml(inputBg)};padding:0 11px;display:flex;align-items:center;font-size:12.5px;color:var(--ink-faint);">Alex Taylor</div>
                    <div class="brand-preview-input" style="height:${inputHeight};border:${inputBorder};border-radius:${inputR};background:${escapeHtml(inputBg)};padding:0 11px;display:flex;align-items:center;font-size:12.5px;color:var(--ink-faint);">alex@example.com.au</div>
                  </div>
                  <div id="brand-preview-btn" style="height:38px;border-radius:${btnR};background:${escapeHtml(btnBg)};color:${escapeHtml(btnColor)};border:${btnBorder};${btnWidthCss}display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;">
                    Send Enquiry
                  </div>
                </div>
              </div>
              <div id="brand-preview-footer" style="margin-top:12px;text-align:center;font-size:11px;color:var(--ink-muted);display:${ws.remove_branding ? 'none' : 'block'};">
                Powered by AskForms
              </div>
            </div>
          </div>
        </div>`;
      })()}
    </form>
  `;
  wrapContent(html, shouldAnimate);
}

function renderAddonsView(shouldAnimate) {
  const ws = state.workspace || {};
  const demo = isDemoMode();
  const pt = getPlanTierState();
  const doms = Array.isArray(state.hostedAccount?.domains) ? state.hostedAccount.domains : [];
  const hubLocked = !demo && pt.isHosted && pt.isFree;

  const tiles = [
    {
      id: 'hub',
      icon: icons.popout,
      title: 'Website Contact Hub',
      badge: hubLocked ? '<span class="tag" style="background:#fef3c7;color:#92400e;">Starter+</span>' : '<span class="tag tag-success">Active</span>',
      desc: 'Add an always-visible floating Contact button or inline form directory to your website. New forms appear automatically without touching code.',
      meta: hubLocked ? 'Included on Starter ($19/mo) & Unlimited ($39/mo)' : 'Floating button, slide-over drawer, or inline directory',
      cta: hubLocked
        ? `<button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter">Upgrade to Unlock</button>`
        : `<button type="button" class="btn btn-primary btn-sm" data-open-addon-drawer="hub">Configure Hub Embed</button>`,
    },
    {
      id: 'domains',
      icon: icons.link,
      title: 'Plan, Domains & Access',
      badge: `<span class="tag tag-accent">${escapeHtml(demo ? 'Demo Sandbox' : `${pt.planLabel} Plan`)}</span>`,
      desc: 'Publish forms on your own custom subdomain with automatic SSL, review monthly usage, and manage your account login password.',
      meta: `${pt.used.toLocaleString()} / ${(pt.limit || 250).toLocaleString()} forwarded · ${doms.length} custom domain${doms.length === 1 ? '' : 's'}`,
      cta: `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary btn-sm" data-open-addon-drawer="domains">Manage Domains &amp; Access</button>
        ${!demo && !pt.isUnlimited ? `<button type="button" class="btn btn-primary btn-sm" data-open-upgrade="${pt.isFree ? 'starter' : 'unlimited'}">Upgrade</button>` : ''}
      </div>`,
    },
    {
      id: 'mcp',
      icon: icons.code,
      title: 'AI & MCP Form Architect',
      badge: `<span class="tag tag-accent">MCP JSON-RPC</span>`,
      desc: 'Connect Claude Desktop, Cursor, or Antigravity to your workspace so AI can design and publish multi-step forms with conditional logic for you.',
      meta: state.mcpToken ? 'Personal MCP token generated' : 'Endpoint ready at workspace.askforms.app/api/mcp',
      cta: `<button type="button" class="btn btn-secondary btn-sm" data-open-addon-drawer="mcp">Configure MCP Connection</button>`,
    },
    {
      id: 'email',
      icon: icons.mail,
      title: 'Email Provider & Backup',
      badge: `<span class="tag">${escapeHtml((ws.email_provider || 'local').toUpperCase())}</span>`,
      desc: 'Set a workspace-wide transactional email provider (Resend, Postmark, or SMTP relay) and export your full form configuration backup.',
      meta: ws.mail_from ? `Sender: ${ws.mail_from}` : 'Using default AskForms / per-form routing',
      cta: `<button type="button" class="btn btn-secondary btn-sm" data-open-addon-drawer="email">Configure Email &amp; Backup</button>`,
    },
  ];

  const html = `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:18px;align-items:stretch;">
      ${tiles
        .map(
          (t) => `
          <section class="card card-padded" style="display:flex;flex-direction:column;gap:12px;height:100%;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                <span style="width:36px;height:36px;border-radius:10px;background:var(--bg-canvas);border:1px solid var(--border);display:inline-flex;align-items:center;justify-content:center;color:var(--brand-petrol);flex-shrink:0;">${t.icon}</span>
                <h2 class="section-title" style="margin:0;font-size:15.5px;">${escapeHtml(t.title)}</h2>
              </div>
              ${t.badge}
            </div>
            <p style="margin:0;font-size:13px;color:var(--ink-secondary);line-height:1.55;">${escapeHtml(t.desc)}</p>
            <div style="font-size:12px;color:var(--ink-muted);padding-top:4px;">${escapeHtml(t.meta)}</div>
            <div style="margin-top:auto;padding-top:12px;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:flex-start;">
              ${t.cta}
            </div>
          </section>`
        )
        .join('')}
    </div>
  `;
  wrapContent(html, shouldAnimate);
}

function renderAddonDrawer(kind) {
  const ws = state.workspace || {};
  const demo = isDemoMode();
  const pt = getPlanTierState();
  const doms = Array.isArray(state.hostedAccount?.domains) ? state.hostedAccount.domains : [];
  const workspaceId = ws.account_id || state.hostedAccount?.account?.id || 'default';
  const rawBase = state.baseUrl || window.location.origin;
  const publicBase = rawBase.replace(/^https:\/\/(workspace|demo)\.askforms\.app$/i, 'https://askforms.app');

  if (kind === 'hub') {
    const hubMode = state.addonsHubMode || 'popover';
    const hubLabel = state.addonsHubLabel || 'Contact Us';
    const hubPos = state.addonsHubPos || 'right';
    const accent = ws.accent_color || '#14383e';
    const isCustomTrigger = hubMode === 'button' || hubMode === 'button-modal';
    const triggerOverlayMode = hubMode === 'button-modal' ? 'modal' : 'drawer';
    const snippet =
      hubMode === 'inline'
        ? `<div id="askforms-hub"></div>\n<script src="${publicBase}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="inline" data-target="#askforms-hub" async></script>`
        : isCustomTrigger
          ? `<!-- 1. Add data-askforms-hub-open to any existing button or link -->\n<button data-askforms-hub-open>${escapeHtml(hubLabel)}</button>\n\n<!-- 2. Paste once before </body> -->\n<script src="${publicBase}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="${triggerOverlayMode}" data-launcher="false" data-accent="${escapeHtml(accent)}" async></script>`
          : `<script src="${publicBase}/hub.js?v=2" data-workspace="${escapeHtml(workspaceId)}" data-mode="${escapeHtml(hubMode)}" data-label="${escapeHtml(hubLabel)}" data-position="${escapeHtml(hubPos)}" data-accent="${escapeHtml(accent)}" async></script>`;

    return `
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">Website Contact Hub</h2>
          <p class="drawer-subtitle">Embed once. New forms appear on your website automatically.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
      </div>
      <div class="drawer-body" style="display:flex;flex-direction:column;gap:16px;">
        <div class="field-group" style="margin:0;">
          <label class="field-label" for="addons-hub-mode">Display Mode</label>
          <select class="select" id="addons-hub-mode" data-addons-hub-mode="1">
            <option value="popover" ${hubMode === 'popover' ? 'selected' : ''}>Floating Contact Button (Always visible corner popup)</option>
            <option value="drawer" ${hubMode === 'drawer' ? 'selected' : ''}>Floating Button + Slide-Over Drawer</option>
            <option value="button" ${hubMode === 'button' ? 'selected' : ''}>Attach to Your Existing Button (Slide-Over Drawer)</option>
            <option value="button-modal" ${hubMode === 'button-modal' ? 'selected' : ''}>Attach to Your Existing Button (Centered Modal)</option>
            <option value="inline" ${hubMode === 'inline' ? 'selected' : ''}>Inline Form Directory (Embedded in a page)</option>
          </select>
        </div>
        ${
          hubMode !== 'inline' && !isCustomTrigger
            ? `<div class="form-grid-2">
                <div class="field-group" style="margin:0;">
                  <label class="field-label" for="addons-hub-label">Floating Button Text</label>
                  <input class="input" id="addons-hub-label" data-addons-hub-label="1" value="${escapeHtml(hubLabel)}" placeholder="Contact Us" />
                </div>
                <div class="field-group" style="margin:0;">
                  <label class="field-label" for="addons-hub-pos">Screen Corner</label>
                  <select class="select" id="addons-hub-pos" data-addons-hub-pos="1">
                    <option value="right" ${hubPos === 'right' ? 'selected' : ''}>Bottom Right</option>
                    <option value="left" ${hubPos === 'left' ? 'selected' : ''}>Bottom Left</option>
                  </select>
                </div>
              </div>`
            : ''
        }
        <div class="code-box" style="margin:0;">
          <div class="code-box-head">
            <span>Contact Hub Embed Code</span>
            <button type="button" class="btn btn-primary btn-sm" data-copy="${escapeHtml(snippet)}">${icons.copy} Copy Code</button>
          </div>
          <pre class="code-block" style="white-space:pre-wrap;word-break:break-all;">${escapeHtml(snippet)}</pre>
        </div>
        <div style="font-size:12.5px;color:var(--ink-muted);line-height:1.5;">
          ${
            isCustomTrigger
              ? `Add the <code class="mono">data-askforms-hub-open</code> attribute to any existing button or link on your website (no floating launcher is shown). You can also use <code class="mono">data-askforms-hub-open="form-slug"</code> to jump straight to a specific form.`
              : `Paste this snippet before your website's closing <code class="mono">&lt;/body&gt;</code> tag (or inside a Custom HTML block). It automatically inherits your Brand Kit colours, logo, and active forms.`
          }
        </div>
      </div>
    `;
  }

  if (kind === 'domains') {
    return `
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">Plan, Domains &amp; Access</h2>
          <p class="drawer-subtitle">${escapeHtml(demo ? 'Demo Sandbox' : `${pt.planLabel} Plan`)} &middot; ${pt.used.toLocaleString()} / ${(pt.limit || 250).toLocaleString()} forwarded</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
      </div>
      <div class="drawer-body" style="display:flex;flex-direction:column;gap:18px;">
        ${
          !demo && pt.isHosted && !pt.isFree
            ? `<div style="padding:12px 14px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div>
                  <div style="font-size:13.5px;font-weight:700;color:var(--ink-primary);">Subscription &amp; Invoices</div>
                  <div style="font-size:12px;color:var(--ink-muted);">Update payment card, download GST receipts, switch billing cycle, or cancel.</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-open-billing-portal="1">Manage Billing</button>
              </div>`
            : ''
        }
        <div>
          <div class="field-label" style="display:flex;align-items:center;gap:8px;">
            <span>Custom Domains</span>
            ${!demo && pt.isFree ? `<span class="tag" style="background:#fef3c7;color:#92400e;">Starter+</span>` : `<span class="tag tabular-nums">${doms.length} / ${pt.maxDomains || 5}</span>`}
          </div>
          ${
            !demo && pt.isFree
              ? `<div style="padding:12px 14px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;display:flex;flex-direction:column;gap:10px;">
                  <div style="font-size:13px;color:var(--ink-muted);">Publish forms on <code class="mono">forms.yourcompany.com</code> with automatic SSL. Included on Starter (1 domain) and Unlimited (5 domains).</div>
                  <button type="button" class="btn btn-primary btn-sm" data-open-upgrade="starter" style="width:fit-content;">Upgrade to Starter</button>
                </div>`
              : `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
                  ${
                    doms.length === 0
                      ? '<div style="font-size:13px;color:var(--ink-muted);">No custom domains added yet. Point a CNAME to askforms.app and add your hostname below.</div>'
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
                ${
                  demo || pt.canAddDomain
                    ? `<div style="display:flex;gap:8px;">
                        <input class="input mono" id="hosted-domain-input" placeholder="forms.yourcompany.com" style="flex:1;" />
                        <button type="button" class="btn btn-primary btn-sm" data-add-hosted-domain="1">Add</button>
                      </div>`
                    : `<div style="font-size:12.5px;color:var(--ink-muted);">Domain limit reached (${doms.length}/${pt.maxDomains}).</div>`
                }`
          }
        </div>
        <div style="padding-top:16px;border-top:1px solid var(--border-subtle);">
          <div class="field-label">${state.hostedAccount?.account?.hasPassword ? 'Update Account Password' : 'Set an Account Password'}</div>
          <div style="font-size:12.5px;color:var(--ink-muted);margin-bottom:10px;">
            ${demo ? 'Settings stay isolated in your browser only.' : 'Enable direct email + password login alongside magic links.'}
          </div>
          <div style="display:flex;gap:8px;">
            <input class="input" id="hosted-password-input" type="password" minlength="8" placeholder="New password (8+ characters)" style="flex:1;" autocomplete="new-password" />
            <button type="button" class="btn btn-secondary btn-sm" data-save-hosted-password="1">Save</button>
          </div>
        </div>
      </div>
    `;
  }

  if (kind === 'mcp') {
    const cfgJson = state.mcpToken
      ? JSON.stringify(
          {
            mcpServers: {
              askforms: {
                url: state.mcpToken.endpoint || 'https://workspace.askforms.app/api/mcp',
                headers: { Authorization: `Bearer ${state.mcpToken.token}` },
              },
            },
          },
          null,
          2
        )
      : '';
    return `
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">AI &amp; MCP Form Architect</h2>
          <p class="drawer-subtitle">Connect Claude Desktop, Cursor, or Antigravity to AskForms.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
      </div>
      <div class="drawer-body" style="display:flex;flex-direction:column;gap:16px;">
        <div class="field-group" style="margin:0;">
          <label class="field-label">MCP Server Endpoint</label>
          <div style="display:flex;gap:8px;">
            <input class="input mono" value="https://workspace.askforms.app/api/mcp" readonly style="flex:1;" />
            <button type="button" class="btn btn-secondary btn-sm" data-copy="https://workspace.askforms.app/api/mcp">${icons.copy} Copy</button>
          </div>
        </div>
        <div>
          <button type="button" class="btn btn-primary btn-sm" data-generate-mcp-token="1">
            ${state.mcpToken ? 'Rotate MCP Token' : 'Generate MCP Token'}
          </button>
          ${demo ? `<div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">Demo preview. Sign in at workspace.askforms.app for a live token.</div>` : ''}
        </div>
        ${
          cfgJson
            ? `<div class="code-box" style="margin:0;">
                <div class="code-box-head">
                  <span>Personal MCP Config (shown once)</span>
                  <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(cfgJson)}">${icons.copy} Copy JSON</button>
                </div>
                <pre class="code-block" style="white-space:pre-wrap;word-break:break-all;">${escapeHtml(cfgJson)}</pre>
              </div>`
            : ''
        }
      </div>
    `;
  }

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Email Provider &amp; Backup</h2>
        <p class="drawer-subtitle">Configure workspace mail defaults or export a config backup.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="addons-email-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body" style="display:flex;flex-direction:column;gap:14px;">
        <div class="field-group" style="margin:0;">
          <label class="field-label" for="ws-provider">Default Provider</label>
          <select class="select" id="ws-provider" name="email_provider">
            <option value="local" ${ws.email_provider === 'local' ? 'selected' : ''}>Local / Per-Form Override</option>
            <option value="resend" ${ws.email_provider === 'resend' ? 'selected' : ''}>Resend API</option>
            <option value="postmark" ${ws.email_provider === 'postmark' ? 'selected' : ''}>Postmark API</option>
            <option value="smtp_relay" ${ws.email_provider === 'smtp_relay' ? 'selected' : ''}>HTTP / SMTP Relay</option>
          </select>
        </div>
        <div class="field-group" style="margin:0;">
          <label class="field-label" for="ws-from">From Email Address</label>
          <input class="input" id="ws-from" name="mail_from" value="${escapeHtml(ws.mail_from || '')}" placeholder="forms@yourdomain.com.au" />
        </div>
        <div class="field-group" style="margin:0;">
          <label class="field-label" for="ws-resend">Workspace Email API Key</label>
          <input class="input mono" id="ws-resend" name="resend_api_key" type="password" placeholder="${ws.has_resend_key ? `Saved (${ws.resend_api_key_preview || 're_***'})` : 'Enter API key'}" autocomplete="new-password" />
        </div>
        <div style="padding-top:14px;border-top:1px solid var(--border-subtle);">
          ${
            demo
              ? `<button type="button" class="btn btn-secondary btn-sm" data-reset-demo="1">Reset Local Demo Sandbox</button>`
              : `<a class="btn btn-secondary btn-sm" href="/api/workspace/backup.json">${icons.download} Export Full Config Backup</a>`
          }
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">${icons.check} Save Email Settings</button>
      </div>
    </form>
  `;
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

function redirectToLogin(errorMessage = '') {
  if (errorMessage) {
    els.sidebar.classList.add('hidden');
    els.emergencyResetBanner?.classList.add('hidden');
    els.topbar.classList.add('hidden');
    els.content.style.padding = '0';
    els.content.innerHTML = `
      <div class="auth-screen">
        <div class="auth-card" style="text-align:center;">
          <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:18px;">
            ${icons.brand}
            <span class="brand-name">AskForms</span>
          </div>
          <h1 class="section-title" style="font-size:20px;margin-bottom:8px;">Unable to load workspace</h1>
          <p style="font-size:13.5px;color:var(--ink-muted);margin:0 0 18px;">${escapeHtml(errorMessage)}</p>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button type="button" class="btn btn-secondary" onclick="window.location.reload()">Retry</button>
            <a class="btn btn-primary" href="/admin/login">Sign In</a>
          </div>
        </div>
      </div>
    `;
    return;
  }
  window.location.replace('/admin/login');
}

// ============================================================
// RIGHT-SIDE SLIDE-OVER DRAWER
// ============================================================
function openDrawer(drawerConfig) {
  state.drawer = drawerConfig;
  renderDrawer();
}

function closeDrawer() {
  destroyEmbeddedCheckout();
  state.drawer = null;
  els.drawer.classList.add('hidden');
  els.drawer.setAttribute('aria-hidden', 'true');
  els.drawerBackdrop.classList.add('hidden');
  els.drawer.innerHTML = '';
}

function renderCreateFormDrawer(presetClient = '') {
  const dc = state.drawer?.draftCreate || {};
  const mode = state.createMode || 'scratch';
  const layout = state.createLayout || 'classic';
  const selectedTpl = state.createSelectedTemplate || 'contact';
  const nameVal = dc.name ?? '';
  const clientVal = dc.client_name ?? presetClient ?? 'Website';
  const emailVal = dc.email_recipients ?? '';

  let bodyFields = '';
  if (mode === 'scratch') {
    bodyFields = `
      <div class="field-group">
        <label class="field-label" for="cf-name">Form Name</label>
        <input class="input" id="cf-name" name="name" value="${escapeHtml(nameVal)}" placeholder="Client Intake Form" required autofocus />
      </div>
      <div class="field-group">
        <label class="field-label">Form Layout Style</label>
        <div class="create-mode-grid" style="margin-bottom:0;">
          <button type="button" class="create-mode-card ${layout === 'classic' ? 'is-selected' : ''}" data-create-layout="classic">
            <span class="create-mode-title">Classic Form</span>
            <span class="create-mode-desc">All questions stacked in 1-3 columns, with optional page breaks.</span>
          </button>
          <button type="button" class="create-mode-card ${layout === 'card' ? 'is-selected' : ''}" data-create-layout="card">
            <span class="create-mode-title">Card Flow</span>
            <span class="create-mode-desc">Guided one-question-at-a-time presentation for higher mobile completion.</span>
          </button>
        </div>
        <input type="hidden" name="layout" value="${escapeHtml(layout)}" />
      </div>
      <div class="form-grid-2">
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-client">Project / Folder</label>
          <input class="input" id="cf-client" name="client_name" value="${escapeHtml(clientVal)}" placeholder="Website" />
        </div>
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-email">Forward To Email (Optional)</label>
          <input class="input" id="cf-email" name="email_recipients" type="email" value="${escapeHtml(emailVal)}" placeholder="hello@yourdomain.com.au" />
        </div>
      </div>
    `;
  } else if (mode === 'template') {
    const industryFilter = state.createTemplateIndustry || 'all';
    const tplQuery = String(state.createTemplateSearch || '').trim().toLowerCase();
    const allEntries = Object.entries(FORM_TEMPLATES);
    const industryCounts = { all: allEntries.length };
    const industryLabelMap = {};
    for (const ind of TEMPLATE_INDUSTRIES) {
      industryLabelMap[ind.id] = ind.label;
      if (ind.id !== 'all') industryCounts[ind.id] = 0;
    }
    for (const [, t] of allEntries) {
      const ind = t.industry || 'general';
      industryCounts[ind] = (industryCounts[ind] || 0) + 1;
    }
    const visibleEntries = allEntries.filter(([k, t]) => {
      const ind = t.industry || 'general';
      if (industryFilter !== 'all' && ind !== industryFilter) return false;
      if (!tplQuery) return true;
      const hay = `${k} ${t.label} ${t.description || ''} ${industryLabelMap[ind] || ''}`.toLowerCase();
      return hay.includes(tplQuery);
    });

    bodyFields = `
      <div class="field-group">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <label class="field-label" style="margin:0;">Choose an Industry Template (${visibleEntries.length})</label>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
          <select class="select" id="cf-tpl-industry" style="height:34px;font-size:12.5px;">
            ${TEMPLATE_INDUSTRIES.map(
              (ind) => `<option value="${escapeHtml(ind.id)}" ${industryFilter === ind.id ? 'selected' : ''}>${escapeHtml(ind.label)} (${industryCounts[ind.id] || 0})</option>`
            ).join('')}
          </select>
          <input class="input" id="cf-tpl-search" type="search" value="${escapeHtml(state.createTemplateSearch || '')}" placeholder="Search templates (e.g. plumber, salon, NDIS)..." style="height:34px;font-size:12.5px;" />
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;max-height:270px;overflow-y:auto;padding-right:2px;">
          ${
            visibleEntries.length === 0
              ? `<div style="text-align:center;padding:24px 12px;font-size:13px;color:var(--ink-muted);border:1px solid var(--border-subtle);border-radius:10px;">No templates match your filter.</div>`
              : visibleEntries
                  .map(([k, t]) => {
                    const indLabel = industryLabelMap[t.industry || 'general'] || 'General';
                    return `
            <button type="button" class="create-mode-card ${selectedTpl === k ? 'is-selected' : ''}" data-create-template="${escapeHtml(k)}" style="padding:10px 12px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;">
                <span class="create-mode-title">${escapeHtml(t.label)}</span>
                <span class="tag" style="flex-shrink:0;">${t.layout === 'card' ? 'Card' : 'Classic'} &middot; ${t.fields.length} fields</span>
              </div>
              <span class="create-mode-desc">${escapeHtml(t.description || '')}</span>
              <span style="font-size:11px;font-weight:600;color:var(--ink-muted);margin-top:2px;">${escapeHtml(indLabel)}</span>
            </button>`;
                  })
                  .join('')
          }
        </div>
        <input type="hidden" name="template" value="${escapeHtml(selectedTpl)}" />
      </div>
      <div class="form-grid-2">
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-name">Form Name</label>
          <input class="input" id="cf-name" name="name" value="${escapeHtml(nameVal || FORM_TEMPLATES[selectedTpl]?.label || '')}" required />
        </div>
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-client">Project / Folder</label>
          <input class="input" id="cf-client" name="client_name" value="${escapeHtml(clientVal)}" placeholder="Website" />
        </div>
      </div>
    `;
  } else if (mode === 'prompt') {
    const draft = state.createPromptDraft;
    bodyFields = `
      <div class="field-group">
        <label class="field-label" for="cf-prompt">Describe Your Form</label>
        <textarea class="textarea" id="cf-prompt" name="prompt" rows="3" placeholder="Example: Post-service NPS survey with 5-star rating, recommendation scale 1-10, and comment box">${escapeHtml(dc.prompt || '')}</textarea>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;">
          <button type="button" class="dnd-chip" data-fill-prompt="Client feedback survey with star rating, recommendation score, and feedback box">Feedback Survey</button>
          <button type="button" class="dnd-chip" data-fill-prompt="NDIS participant referral with phone, address, file upload, and signature">Care Referral</button>
          <button type="button" class="dnd-chip" data-fill-prompt="Property inspection booking card flow with date, time, and photo upload">Site Booking</button>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
        <button type="button" class="btn btn-secondary btn-sm" data-action="generate-prompt-draft" ${state.createPromptLoading ? 'disabled' : ''}>
          ${icons.wand} ${state.createPromptLoading ? 'Generating...' : 'Generate Draft Preview'}
        </button>
        ${draft ? `<span class="tag tag-teal">${draft.fields?.length || 0} fields generated</span>` : ''}
      </div>
      ${
        draft
          ? `<div style="padding:12px;border:1px solid var(--border-subtle);border-radius:12px;background:var(--surface-canvas);margin-bottom:14px;">
               <div style="font-size:12.5px;font-weight:700;color:var(--brand-petrol);margin-bottom:6px;">Draft Fields (${escapeHtml(draft.layout === 'card' ? 'Card Flow' : 'Classic')})</div>
               <div style="display:flex;flex-wrap:wrap;gap:6px;">
                 ${(draft.fields || []).map((f) => `<span class="tag">${escapeHtml(f.label || f.type)}</span>`).join('')}
               </div>
             </div>`
          : ''
      }
      <div class="form-grid-2">
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-name">Form Name</label>
          <input class="input" id="cf-name" name="name" value="${escapeHtml(nameVal || draft?.name || '')}" placeholder="Auto-filled from prompt or enter a name" />
        </div>
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-client">Project / Folder</label>
          <input class="input" id="cf-client" name="client_name" value="${escapeHtml(clientVal)}" placeholder="Website" />
        </div>
      </div>
    `;
  } else {
    bodyFields = `
      <div class="field-group">
        <label class="field-label" for="cf-clone-from">Clone an Existing Form (Optional)</label>
        <select class="select" id="cf-clone-from" name="cloneFormId">
          <option value="">Or paste JSON schema below...</option>
          ${(state.forms || []).filter((fm) => !fm.is_archived).map((fm) => `<option value="${escapeHtml(fm.id)}">${escapeHtml(fm.name)} (${fm.fields?.length || fm.config?.fields?.length || 0} fields)</option>`).join('')}
        </select>
      </div>
      <div class="field-group">
        <label class="field-label" for="cf-import-json">Or Paste AskForms JSON Schema</label>
        <textarea class="textarea mono" id="cf-import-json" name="importJson" rows="4" placeholder='{"name":"Imported Form","fields":[...]}'>${escapeHtml(dc.importJson || '')}</textarea>
      </div>
      <div class="form-grid-2">
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-name">New Form Name</label>
          <input class="input" id="cf-name" name="name" value="${escapeHtml(nameVal)}" placeholder="Cloned Form" />
        </div>
        <div class="field-group" style="margin-bottom:0;">
          <label class="field-label" for="cf-client">Project / Folder</label>
          <input class="input" id="cf-client" name="client_name" value="${escapeHtml(clientVal)}" placeholder="Website" />
        </div>
      </div>
    `;
  }

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Create New Form</h2>
        <p class="drawer-subtitle">Choose how you would like to build your form.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-create-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">
        <div class="create-mode-grid">
          <button type="button" class="create-mode-card ${mode === 'scratch' ? 'is-selected' : ''}" data-create-mode="scratch">
            <span class="create-mode-title">Start from Scratch</span>
            <span class="create-mode-desc">Choose Classic or Card layout cleanly.</span>
          </button>
          <button type="button" class="create-mode-card ${mode === 'template' ? 'is-selected' : ''}" data-create-mode="template">
            <span class="create-mode-title">Use Template</span>
            <span class="create-mode-desc">Ready-made booking, NDIS, or survey flows.</span>
          </button>
          <button type="button" class="create-mode-card ${mode === 'prompt' ? 'is-selected' : ''}" data-create-mode="prompt">
            <span class="create-mode-title">Generate from Prompt</span>
            <span class="create-mode-desc">Describe fields needed and preview instantly.</span>
          </button>
          <button type="button" class="create-mode-card ${mode === 'import' ? 'is-selected' : ''}" data-create-mode="import">
            <span class="create-mode-title">Import / Clone JSON</span>
            <span class="create-mode-desc">Duplicate an existing form or paste JSON.</span>
          </button>
        </div>
        ${bodyFields}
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
  const isNewConfig = Object.keys(cfg).length === 0;
  const isOn = isNewConfig ? true : Boolean(cfg.enabled);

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

function renderProfileDrawer() {
  const ws = state.workspace || {};
  const pt = getPlanTierState();
  const ha = state.hostedAccount || {};
  const acc = ha.account || {};
  const email = acc.email || state.session?.email || '';
  const orgName = ws.brand_name || acc.org_name || state.session?.holder || 'Workspace';
  const initials = String(orgName || email || 'A')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'A';
  const used = Number(pt.used || 0);
  const limit = Math.max(1, Number(pt.limit || 250));
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const barColor = pct >= 85 ? '#d97706' : '#14383e';
  const isAdmin = Boolean(ha.isSuperAdmin || ha.policy?.isAdminTier);
  const planBadge = isAdmin
    ? `<span class="tag tag-accent">Admin Unlimited</span>`
    : pt.plan === 'unlimited'
      ? `<span class="tag tag-success">Unlimited</span>`
      : pt.plan === 'starter'
        ? `<span class="tag" style="background:#e0f2fe;color:#075985;">Starter</span>`
        : `<span class="tag">${escapeHtml(pt.planLabel || 'Free')}</span>`;

  const avatarHtml = ws.logo_url
    ? `<div style="width:42px;height:42px;border-radius:10px;background:#ffffff;border:1px solid var(--border);padding:4px;display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden;"><img src="${escapeHtml(ws.logo_url)}" alt="" style="max-width:100%;max-height:100%;object-fit:contain;display:block;" onerror="this.parentElement.textContent='${escapeHtml(initials)}'" /></div>`
    : `<div style="width:42px;height:42px;border-radius:10px;background:#ffffff;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;color:var(--ink-primary);flex-shrink:0;">${escapeHtml(initials)}</div>`;

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Profile &amp; Billing</h2>
        <p class="drawer-subtitle">Manage your account, subscription, and session.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <div class="drawer-body" style="display:flex;flex-direction:column;gap:18px;">
      <div style="display:flex;align-items:center;gap:12px;padding:14px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:12px;">
        ${avatarHtml}
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:15px;font-weight:700;color:var(--ink-primary);">${escapeHtml(orgName)}</span>
            ${planBadge}
          </div>
          ${email ? `<div class="mono" style="font-size:12px;color:var(--ink-muted);margin-top:2px;word-break:break-all;">${escapeHtml(email)}</div>` : ''}
        </div>
      </div>

      ${
        pt.isHosted
          ? `<div style="padding:14px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:12px;display:flex;flex-direction:column;gap:12px;">
              <div>
                <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:12.5px;margin-bottom:6px;">
                  <span style="font-weight:600;color:var(--ink-secondary);">Monthly Submissions</span>
                  <span class="tabular-nums" style="font-weight:700;color:var(--ink-primary);">${used.toLocaleString()} / ${limit.toLocaleString()}</span>
                </div>
                <div style="height:6px;border-radius:999px;background:#e2e8f0;overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:${barColor};border-radius:999px;"></div>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;padding-top:6px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="btn btn-primary btn-sm" data-open-billing-portal="1" style="justify-content:center;">Manage Billing &amp; Invoices</button>
                <button type="button" class="btn btn-secondary btn-sm" data-open-upgrade="${pt.isFree ? 'starter' : 'unlimited'}" style="justify-content:center;">${pt.isFree ? 'Upgrade Plan' : 'View Plans &amp; Upgrades'}</button>
              </div>
            </div>`
          : ''
      }

      <div style="display:flex;flex-direction:column;gap:8px;">
        <div class="field-label" style="margin-bottom:2px;">Workspace Settings</div>
        <button type="button" class="btn btn-secondary btn-sm" data-nav="workspace" style="justify-content:flex-start;">${icons.palette} Brand Kit &amp; White-Label</button>
        <button type="button" class="btn btn-secondary btn-sm" data-open-addon-drawer="domains" style="justify-content:flex-start;">${icons.sliders} Custom Domains &amp; Access</button>
      </div>

      <div style="padding-top:16px;border-top:1px solid var(--border-subtle);margin-top:auto;">
        <button type="button" class="btn btn-secondary" data-action="logout" style="width:100%;justify-content:center;color:#991b1b;border-color:#fecaca;background:#fef2f2;">
          ${icons.lock} Sign Out
        </button>
      </div>
    </div>
  `;
}

function renderRenameProjectDrawer(projectName) {
  const cur = String(projectName || '').trim() || 'Website';
  const count = (state.forms || []).filter((f) => (String(f.client_name || 'Website').trim() || 'Website') === cur).length;
  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">Rename Project</h2>
        <p class="drawer-subtitle">Updates ${count} ${count === 1 ? 'form' : 'forms'} in this project folder.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-rename-project-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body" style="display:flex;flex-direction:column;gap:14px;">
        <input type="hidden" name="from" value="${escapeHtml(cur)}" />
        <div class="field-group" style="margin:0;">
          <label class="field-label" for="rp-to">New Project Name</label>
          <input class="input" id="rp-to" name="to" value="${escapeHtml(cur)}" maxlength="80" required autofocus />
        </div>
        <div style="font-size:12.5px;color:var(--ink-muted);line-height:1.5;">
          All forms currently grouped under <strong>${escapeHtml(cur)}</strong> will move to the new project name (including any Contact Hub category grouping).
        </div>
      </div>
      <div class="drawer-footer">
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">${icons.check} Rename Project</button>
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
  } else if (d.kind === 'profile') {
    html = renderProfileDrawer();
  } else if (d.kind === 'rename-project') {
    html = renderRenameProjectDrawer(d.project);
  } else if (d.kind === 'field') {
    html = renderFieldDrawer(state.builderConfig?.fields || [], {
      fieldIndex: d.fieldIdx,
      draftField: d.draftField,
      tab: d.tab || 'general',
    });
  } else if (d.kind === 'design') {
    const pt = getPlanTierState();
    html = renderDesignDrawer(state.builderConfig || {}, state.workspace || {}, {
      ...d,
      canScanWebsite: Boolean(isDemoMode() || !pt.isHosted || !pt.isFree),
    });
  } else if (d.kind === 'logic') {
    const fields = state.builderConfig?.fields || [];
    html = renderConditionDrawer(d.draftRule || {}, d.ruleIdx ?? -1, fields, getFormPageCount(fields));
  } else if (d.kind === 'dest-email') {
    html = renderDestinationDrawer({ kind: 'email', draft: d.draft, planTier: getPlanTierState() }, state.builderConfig || {}, state.workspace || {});
  } else if (d.kind === 'dest-autoresponder') {
    html = renderDestinationDrawer({ kind: 'autoresponder', draft: d.draft }, state.builderConfig || {}, state.workspace || {});
  } else if (d.kind === 'dest-webhook') {
    html = renderDestinationDrawer(
      { kind: 'webhook', hookIndex: d.hookIndex, preset: d.preset, draft: d.draft },
      state.builderConfig || {},
      state.workspace || {}
    );
  } else if (d.kind === 'password') {
    html = renderPasswordDrawer(state.builderConfig || {});
  } else if (d.kind === 'channel') {
    html = renderChannelDrawer(d.channelId);
  } else if (d.kind === 'upgrade') {
    html = renderUpgradeDrawer(d);
  } else if (d.kind === 'superadmin-account') {
    html = renderSuperAdminAccountDrawer(d.account);
  } else if (d.kind === 'addon') {
    html = renderAddonDrawer(d.addonId);
  }

  if (!html) {
    closeDrawer();
    return;
  }

  const prevDrawerKind = els.drawer.getAttribute('data-drawer-kind') || '';
  const prevScrollTop = prevDrawerKind === d.kind ? (els.drawer.querySelector('.drawer-body')?.scrollTop || 0) : 0;
  els.drawer.setAttribute('data-drawer-kind', d.kind || '');
  els.drawer.innerHTML = html;
  els.drawer.classList.toggle('drawer-upgrade', d.kind === 'upgrade' || d.kind === 'profile' || d.kind === 'rename-project');
  els.drawer.classList.toggle('drawer-upgrade-checkout', d.kind === 'upgrade' && d.step === 'checkout');
  els.drawerBackdrop.classList.remove('hidden');
  els.drawer.classList.remove('hidden');
  els.drawer.setAttribute('aria-hidden', 'false');
  if (prevScrollTop > 0) {
    const nextBody = els.drawer.querySelector('.drawer-body');
    if (nextBody) nextBody.scrollTop = prevScrollTop;
  }

  if (d.kind === 'upgrade') {
    wireUpgradeDrawerEvents(d);
  }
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
    if (fd.has('sublabel')) draft.sublabel = String(fd.get('sublabel') || '');
    if (fd.has('hoverText')) draft.hoverText = String(fd.get('hoverText') || '');
    if (fd.has('shrink')) draft.shrink = String(fd.get('shrink') || 'full');
    if (formEl.querySelector('input[name="required"]')) draft.required = fd.get('required') === 'on';
    if (formEl.querySelector('input[name="readOnly"]')) draft.readOnly = fd.get('readOnly') === 'on';
    if (formEl.querySelector('input[name="hidden"]')) draft.hidden = fd.get('hidden') === 'on';
  } else if (activeTab === 'options') {
    if (fd.has('fileAccept')) draft.fileAccept = String(fd.get('fileAccept') || '');
    if (fd.has('fileMaxMb')) draft.fileMaxMb = Math.max(1, Number(fd.get('fileMaxMb') || 5));
    if (fd.has('placeholder')) draft.placeholder = String(fd.get('placeholder') || '');
    if (fd.has('defaultValue')) draft.defaultValue = String(fd.get('defaultValue') || '');
    if (fd.has('mask')) draft.mask = String(fd.get('mask') || '');
    if (fd.has('spreadColumns')) draft.spreadColumns = Math.max(1, Math.min(3, Number(fd.get('spreadColumns') || 1)));
    if (fd.has('scaleMax')) draft.scaleMax = Math.max(3, Math.min(10, Number(fd.get('scaleMax') || 5)));
    if (fd.has('scaleMinLabel')) draft.scaleMinLabel = String(fd.get('scaleMinLabel') || '');
    if (fd.has('scaleMaxLabel')) draft.scaleMaxLabel = String(fd.get('scaleMaxLabel') || '');
    if (fd.has('options')) {
      draft.options = String(fd.get('options') || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (formEl.querySelector('input[name="allowOther"]')) draft.allowOther = fd.get('allowOther') === 'on';
  } else if (activeTab === 'advanced' || activeTab === 'validation') {
    if (fd.has('name')) draft.name = String(fd.get('name') || '');
    if (fd.has('placeholder')) draft.placeholder = String(fd.get('placeholder') || '');
    if (fd.has('defaultValue')) draft.defaultValue = String(fd.get('defaultValue') || '');
    draft.validation = draft.validation || {};
    if (fd.has('preset')) draft.validation.preset = String(fd.get('preset') || 'none');
    if (fd.has('pattern')) draft.validation.pattern = String(fd.get('pattern') || '');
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
  }
}

function captureDesignDrawerInputs() {
  const formEl = document.getElementById('drawer-design-form');
  const d = state.drawer;
  if (!formEl || !d || d.kind !== 'design') return;
  d.draftDesign = d.draftDesign || {};
  const fd = new FormData(formEl);
  [
    'headerColor',
    'headerTextColor',
    'bgColor',
    'surfaceColor',
    'fieldColor',
    'accentColor',
    'accentTextColor',
    'formWidth',
    'inputStyle',
    'fieldRadius',
    'fieldDensity',
    'buttonShape',
    'buttonStyle',
    'buttonWidth',
    'labelAlign',
    'fontPreset',
    'headingWeight',
    'typeScale',
    'radiusPreset',
    'logoUrl',
    'customCss',
  ].forEach((k) => {
    if (fd.has(k)) d.draftDesign[k] = String(fd.get(k) || '').trim();
  });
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
  state.selectedFieldIndex = -1;
  state.builderPreviewMode = false;
  state.builderPreviewHtml = '';
  state.undoStack = [];
  state.redoStack = [];
  state.openCardMenuId = null;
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
    name: state.selectedForm.name,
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
  const previewStyle = state.previewStyle || 'hosted';
  if (!isDemoMode() && forceServer && previewStyle === 'hosted') {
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
  const clientHtml = buildClientPreviewDoc(state.selectedForm, state.builderConfig, state.workspace, { previewStyle });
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
  pushUndoSnapshot();
  const fields = state.builderConfig.fields || [];
  const next = buildNewField(type, fields.length + 1, fields.map((f) => f.name));
  next.name = getUniqueFieldName(next.name, fields);
  let insertedIdx = fields.length;
  if (insertAt >= 0 && insertAt < fields.length) {
    fields.splice(insertAt, 0, next);
    insertedIdx = insertAt;
  } else {
    fields.push(next);
  }
  state.selectedFieldIndex = insertedIdx;
  state.builderConfig.fields = fields;
  state.builderPreviewHtml = '';
  render();
  refreshBuilderPreview(!isDemoMode());
}

function captureCreateDrawerInputs() {
  const formEl = document.getElementById('drawer-create-form');
  if (!formEl || !state.drawer || state.drawer.kind !== 'create-form') return;
  const prev = state.drawer.draftCreate || {};
  const fd = new FormData(formEl);
  state.drawer.draftCreate = {
    ...prev,
    ...(fd.has('name') ? { name: String(fd.get('name') || '') } : {}),
    ...(fd.has('client_name') ? { client_name: String(fd.get('client_name') || '') } : {}),
    ...(fd.has('email_recipients') ? { email_recipients: String(fd.get('email_recipients') || '') } : {}),
    ...(fd.has('prompt') ? { prompt: String(fd.get('prompt') || '') } : {}),
    ...(fd.has('importJson') ? { importJson: String(fd.get('importJson') || '') } : {}),
  };
}

function updateElementsFilterInPlace() {
  const paletteBody = document.getElementById('elements-palette-body');
  if (!paletteBody) return;
  const q = String(state.elementSearch || '').trim().toLowerCase();
  paletteBody.querySelectorAll('.elements-group').forEach((grp) => {
    let anyVisible = false;
    grp.querySelectorAll('.element-item').forEach((btn) => {
      const text = (btn.textContent || '').toLowerCase();
      const type = (btn.dataset.dndAdd || '').toLowerCase();
      const match = !q || text.includes(q) || type.includes(q);
      btn.style.display = match ? '' : 'none';
      if (match) anyVisible = true;
    });
    grp.style.display = anyVisible ? '' : 'none';
  });
}

function updatePrefillUrlInPlace() {
  if (!state.selectedForm) return;
  const cfg = state.builderConfig || state.selectedForm.config || {};
  const slug = cfg.slug || state.selectedForm.slug || state.selectedForm.id;
  const directUrl = `${state.baseUrl || window.location.origin}/f/${encodeURIComponent(slug)}`;
  const entries = Object.entries(state.publishPrefillValues || {}).filter(([, v]) => String(v || '').trim() !== '');
  const qs =
    state.publishPrefill && entries.length > 0
      ? `?${entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')}`
      : '';
  const full = `${directUrl}${qs}`;
  const urlInp = document.getElementById('publish-prefill-url');
  const copyBtn = document.getElementById('publish-prefill-copy-btn');
  if (urlInp) urlInp.value = full;
  if (copyBtn) copyBtn.setAttribute('data-copy-text', full);
}

function renderEmergencyBanner() {
  if (!els.emergencyResetBanner) return;
  const imp = state.hostedAccount?.supportImpersonation;
  if (imp && state.authenticated) {
    els.emergencyResetBanner.classList.remove('hidden');
    els.emergencyResetBanner.innerHTML = `
      <span>Support Mode: Viewing <strong>${escapeHtml(imp.targetOrg)}</strong> (<code class="mono" style="background:rgba(0,0,0,0.2);padding:2px 6px;border-radius:6px;">${escapeHtml(imp.targetEmail)}</code>) as ${escapeHtml(imp.adminEmail)}</span>
      <button type="button" class="btn btn-secondary btn-sm" data-exit-support-impersonation="1" style="background:#ffffff;color:#14383e;border:0;">Exit back to Admin</button>
    `;
    return;
  }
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
    redirectToLogin();
    return;
  }

  const routeKey = `${state.view}:${state.selectedFormId || ''}:${state.formTab}:${state.settingsSubTab}:${state.publishSubTab}:${state.builderPreviewMode}:${state.previewDevice}:${state.previewStyle}:${state.statusFilter}:${state.projectFilter}`;
  const shouldAnimate = routeKey !== lastRouteKey;
  lastRouteKey = routeKey;

  els.sidebar.classList.remove('hidden');
  els.topbar.classList.remove('hidden');
  els.content.style.padding = '';

  renderTopbar();
  syncSidebarClasses();
  renderSidebar();
  renderEmergencyBanner();

  if (state.view === 'forms') renderFormsOverview(shouldAnimate);
  else if (state.view === 'analytics') wrapContent(renderClientAnalyticsView(state.forms, state.stats, getPlanTierState(), isDemoMode()), shouldAnimate);
  else if (state.view === 'form') renderFormWorkspace(shouldAnimate);
  else if (state.view === 'channels') renderChannelsView(shouldAnimate);
  else if (state.view === 'workspace') renderWorkspaceView(shouldAnimate);
  else if (state.view === 'addons') renderAddonsView(shouldAnimate);
  else if (state.view === 'superadmin') {
    if (state.hostedAccount?.isSuperAdmin === true && !isDemoMode()) {
      wrapContent(renderSuperAdminView(state.superAdminData, state.superAdminUi || {}), shouldAnimate);
    } else {
      state.view = 'forms';
      renderFormsOverview(shouldAnimate);
    }
  } else if (state.view === 'partner') renderPartnerClientsView(shouldAnimate);

  if (state.drawer) renderDrawer();
}

// ============================================================
// EVENTS: CLICK DELEGATION
// ============================================================
document.addEventListener('click', async (e) => {
  const renameProjBtn = e.target.closest('[data-rename-project]');
  if (renameProjBtn) {
    e.stopPropagation();
    const project = renameProjBtn.getAttribute('data-rename-project');
    if (project) openDrawer({ kind: 'rename-project', project });
    return;
  }

  const billingPortalBtn = e.target.closest('[data-open-billing-portal]');
  if (billingPortalBtn) {
    billingPortalBtn.disabled = true;
    const prevText = billingPortalBtn.textContent;
    billingPortalBtn.textContent = 'Opening...';
    try {
      const res = await api.openBillingPortal();
      if (res?.url) {
        window.location.href = res.url;
        return;
      }
      throw new Error('Billing portal URL unavailable.');
    } catch (err) {
      showToast(err.message || 'Unable to open billing portal.');
      billingPortalBtn.disabled = false;
      billingPortalBtn.textContent = prevText;
    }
    return;
  }

  if (state.searchOpen && !e.target.closest('.header-center')) {
    state.searchOpen = false;
    updateSearchDropdownInPlace();
  }

  if (state.openCardMenuId && !e.target.closest('.card-menu-wrap')) {
    state.openCardMenuId = null;
    render();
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

  const demoOpenBtn = e.target.closest('[data-open-demo-form]');
  if (demoOpenBtn) {
    e.stopPropagation();
    openStandaloneDemoForm(demoOpenBtn.dataset.openDemoForm);
    return;
  }

  const cardMenuBtn = e.target.closest('[data-card-menu]');
  if (cardMenuBtn) {
    e.stopPropagation();
    const fid = cardMenuBtn.dataset.cardMenu;
    state.openCardMenuId = state.openCardMenuId === fid ? null : fid;
    render();
    return;
  }

  const cardActBtn = e.target.closest('[data-card-action]');
  if (cardActBtn) {
    e.stopPropagation();
    const act = cardActBtn.dataset.cardAction;
    const fid = cardActBtn.dataset.formId;
    const targetForm = state.forms.find((item) => item.id === fid);
    state.openCardMenuId = null;
    if (!targetForm) {
      render();
      return;
    }
    try {
      if (act === 'duplicate') {
        const cfgCopy = cloneObj(targetForm.config || {});
        delete cfgCopy.slug;
        const created = await api.createForm({
          name: `${targetForm.name} (Copy)`,
          client_name: targetForm.client_name || 'Website',
          submit_label: cfgCopy.submitLabel || 'Send enquiry',
          fields: cfgCopy.fields || targetForm.fields || [],
          config: cfgCopy,
        });
        await refreshBootstrap();
        render();
        showToast(`Duplicated "${created?.form?.name || targetForm.name}"`);
      } else if (act === 'rename') {
        const nextName = window.prompt('Rename form:', targetForm.name);
        if (nextName && nextName.trim() && nextName.trim() !== targetForm.name) {
          await api.updateForm(targetForm.id, { name: nextName.trim() });
          await refreshBootstrap();
          render();
          showToast('Form renamed');
        } else {
          render();
        }
      } else if (act === 'toggle-active') {
        const nextActive = !targetForm.is_active;
        const nextCfg = cloneObj(targetForm.config || {});
        nextCfg.status = { ...(nextCfg.status || {}), state: nextActive ? 'active' : 'paused' };
        await api.updateForm(targetForm.id, { is_active: nextActive ? 1 : 0, config: nextCfg });
        await refreshBootstrap();
        render();
        showToast(nextActive ? 'Form resumed' : 'Form paused');
      } else if (act === 'toggle-archive') {
        const nextArchived = !targetForm.is_archived;
        await api.updateForm(targetForm.id, { is_archived: nextArchived ? 1 : 0 });
        await refreshBootstrap();
        render();
        showToast(nextArchived ? 'Form archived' : 'Form restored');
      } else if (act === 'delete') {
        if (window.confirm(`Delete "${targetForm.name}"? This removes the form schema and counters.`)) {
          await api.deleteForm(targetForm.id);
          await refreshBootstrap();
          render();
          showToast('Form deleted');
        } else {
          render();
        }
      }
    } catch (err) {
      render();
      showToast(err.message || 'Action failed');
    }
    return;
  }

  const copyBtn = e.target.closest('[data-copy], [data-copy-text]');
  if (copyBtn) {
    e.stopPropagation();
    await copyText(copyBtn.dataset.copy ?? copyBtn.dataset.copyText ?? '', showToast);
    return;
  }

  if (e.target.closest('[data-copy-sheets-script]')) {
    await copyText(GOOGLE_SHEETS_APPS_SCRIPT, showToast);
    return;
  }

  const upgradeBtn = e.target.closest('[data-open-upgrade]');
  if (upgradeBtn) {
    e.preventDefault();
    openUpgradeModal(upgradeBtn.getAttribute('data-open-upgrade') || 'starter');
    return;
  }

  if (e.target.closest('[data-generate-mcp-token]')) {
    try {
      const res = await api.generateMcpToken();
      state.mcpToken = res;
      render();
      showToast(res.demo ? 'Demo MCP config preview generated' : 'MCP token generated, copy and save it now');
    } catch (err) {
      showToast(err.message || 'Unable to generate MCP token');
    }
    return;
  }

  if (e.target.closest('[data-analyze-brand]')) {
    const inputEl = document.getElementById('brand-analyze-url');
    const urlVal = String(inputEl?.value || '').trim();
    if (!urlVal) {
      showToast('Enter your website URL first');
      inputEl?.focus();
      return;
    }
    state.brandAnalyzeInput = urlVal;
    state.brandAnalyzing = true;
    render();
    try {
      const res = await api.analyzeWebsiteBrand(urlVal);
      state.brandAnalysisResult = res.brand || null;
      state.brandAnalyzing = false;
      render();
      showToast('Website brand kit extracted! Review and click Apply to Brand Kit.');
    } catch (err) {
      state.brandAnalyzing = false;
      render();
      showToast(err.message || 'Could not analyze that website');
    }
    return;
  }

  if (e.target.closest('[data-ds-scan-website]') && state.drawer?.kind === 'design') {
    const inputEl = document.getElementById('ds-scan-url');
    const urlVal = String(inputEl?.value || '').trim();
    if (!urlVal) {
      showToast('Enter a website URL to scan');
      inputEl?.focus();
      return;
    }
    state.drawer.scanUrl = urlVal;
    state.drawer.scanning = true;
    renderDrawer();
    try {
      const res = await api.analyzeWebsiteBrand(urlVal);
      const scanned = res.brand ? { ...res.brand, url: urlVal } : null;
      state.drawer.scanResult = scanned;
      if (scanned) {
        state.drawer.draftDesign = {
          ...(state.drawer.draftDesign || state.builderConfig?.design || {}),
          websiteScan: scanned,
        };
      }
      state.drawer.scanning = false;
      renderDrawer();
      showToast('Website design scanned! Click Apply to Form.');
    } catch (err) {
      state.drawer.scanning = false;
      renderDrawer();
      showToast(err.message || 'Could not scan that website');
    }
    return;
  }

  const dsPickSwatch = e.target.closest('[data-ds-pick-swatch]');
  if (dsPickSwatch && state.drawer?.kind === 'design') {
    const curScan = state.drawer.scanResult || state.drawer.draftDesign?.websiteScan || null;
    if (curScan) {
      const nextScan = { ...curScan, accent_color: dsPickSwatch.getAttribute('data-ds-pick-swatch') };
      state.drawer.scanResult = nextScan;
      state.drawer.draftDesign = {
        ...(state.drawer.draftDesign || state.builderConfig?.design || {}),
        websiteScan: nextScan,
      };
      renderDrawer();
    }
    return;
  }

  const dsPickLogo = e.target.closest('[data-ds-pick-logo]');
  if (dsPickLogo && state.drawer?.kind === 'design') {
    const pickedUrl = dsPickLogo.getAttribute('data-ds-pick-logo') || '';
    const curScan = state.drawer.scanResult || state.drawer.draftDesign?.websiteScan || null;
    const nextScan = curScan ? { ...curScan, logo_url: pickedUrl } : null;
    if (nextScan) state.drawer.scanResult = nextScan;
    state.drawer.draftDesign = {
      ...(state.drawer.draftDesign || state.builderConfig?.design || {}),
      logoUrl: pickedUrl,
      ...(nextScan ? { websiteScan: nextScan } : {}),
    };
    renderDrawer();
    showToast('Logo selected! Click Save Design to publish.');
    return;
  }

  if (e.target.closest('[data-ds-apply-scan]') && state.drawer?.kind === 'design') {
    const b = state.drawer.scanResult || state.drawer.draftDesign?.websiteScan || null;
    if (!b) return;
    const baseDraft = state.drawer.draftDesign || { ...(state.builderConfig?.design || {}) };
    const savedScan = { ...b, url: state.drawer.scanUrl || b.url || '' };
    state.drawer.scanResult = savedScan;
    state.drawer.draftDesign = {
      ...baseDraft,
      headerColor: b.header_color || b.accent_color || baseDraft.headerColor || '#14383e',
      headerTextColor: b.header_text_color || baseDraft.headerTextColor || '#ffffff',
      accentColor: b.accent_color || baseDraft.accentColor || '#14383e',
      accentTextColor: b.accent_text_color || baseDraft.accentTextColor || '#ffffff',
      fieldColor: b.field_color || baseDraft.fieldColor || '#ffffff',
      surfaceColor: b.surface_color || baseDraft.surfaceColor || '#ffffff',
      bgColor: b.bg_color || baseDraft.bgColor || '#eef4f6',
      brandPalette: Array.isArray(b.palette) ? b.palette : baseDraft.brandPalette || [],
      fontPreset: b.font_preset || baseDraft.fontPreset || 'minimal',
      radiusPreset: b.radius_preset || baseDraft.radiusPreset || 'balanced',
      buttonShape: b.button_shape || baseDraft.buttonShape || 'pill',
      fieldRadius: b.field_radius || baseDraft.fieldRadius || 'soft',
      logoUrl: b.logo_url || baseDraft.logoUrl || '',
      websiteScan: savedScan,
    };
    renderDrawer();
    showToast('Website design applied! Click Save Design to publish.');
    return;
  }

  const dsPresetBtn = e.target.closest('[data-ds-preset-target]');
  if (dsPresetBtn && state.drawer?.kind === 'design') {
    const targetId = dsPresetBtn.getAttribute('data-ds-preset-target');
    const hex = String(dsPresetBtn.getAttribute('data-ds-preset-hex') || '').toLowerCase();
    const hexEl = document.getElementById(targetId);
    const pickerEl = document.getElementById(`${targetId}-picker`);
    if (hexEl && hex) hexEl.value = hex;
    if (pickerEl && hex) pickerEl.value = hex;
    const group = dsPresetBtn.parentElement;
    if (group) {
      group.querySelectorAll('[data-ds-preset-target]').forEach((btn) => {
        const bHex = String(btn.getAttribute('data-ds-preset-hex') || '').toLowerCase();
        btn.style.border = bHex === hex ? '2px solid var(--brand-petrol)' : '1px solid rgba(15,23,42,0.22)';
      });
    }
    captureDesignDrawerInputs();
    return;
  }

  const pickSwatchBtn = e.target.closest('[data-pick-analyzed-swatch]');
  if (pickSwatchBtn && state.brandAnalysisResult) {
    state.brandAnalysisResult = {
      ...state.brandAnalysisResult,
      accent_color: pickSwatchBtn.getAttribute('data-pick-analyzed-swatch'),
    };
    render();
    return;
  }

  const pickLogoBtn = e.target.closest('[data-pick-analyzed-logo]');
  if (pickLogoBtn && state.brandAnalysisResult) {
    state.brandAnalysisResult = {
      ...state.brandAnalysisResult,
      logo_url: pickLogoBtn.getAttribute('data-pick-analyzed-logo'),
    };
    render();
    return;
  }

  if (e.target.closest('[data-apply-analyzed-brand]') && state.brandAnalysisResult) {
    const b = state.brandAnalysisResult;
    const patch = {
      brand_name: b.brand_name || state.workspace?.brand_name || 'AskForms',
      website_url: b.website_url || state.workspace?.website_url || '',
      logo_url: b.logo_url || '',
      header_color: b.header_color || b.accent_color || '#14383e',
      header_text_color: b.header_text_color || '#ffffff',
      accent_color: b.accent_color || '#14383e',
      accent_text_color: b.accent_text_color || '#ffffff',
      field_color: b.field_color || '#ffffff',
      surface_color: b.surface_color || '#ffffff',
      bg_color: b.bg_color || '#eef4f6',
      brand_palette: Array.isArray(b.palette) ? b.palette : [],
      font_preset: b.font_preset || 'minimal',
      radius_preset: b.radius_preset || 'soft',
      button_shape: b.button_shape || 'pill',
      field_radius: b.field_radius || 'soft',
    };
    try {
      const res = await api.updateWorkspace(patch);
      state.workspace = res.workspace || { ...state.workspace, ...patch };
      render();
      showToast('Brand Kit updated from your website!');
    } catch (err) {
      state.workspace = { ...state.workspace, ...patch };
      render();
      showToast(err.message || 'Applied to preview');
    }
    return;
  }

  const presetSwatchBtn = e.target.closest('[data-preset-color-target]');
  if (presetSwatchBtn) {
    const targetId = presetSwatchBtn.getAttribute('data-preset-color-target');
    const hex = presetSwatchBtn.getAttribute('data-preset-color-hex');
    const hexEl = document.getElementById(targetId);
    const pickerEl = document.getElementById(`${targetId}-picker`);
    if (hexEl) hexEl.value = hex;
    if (pickerEl) pickerEl.value = hex;
    document
      .querySelectorAll(`[data-preset-color-target="${targetId}"]`)
      .forEach((btn) => btn.classList.toggle('active', btn === presetSwatchBtn));
    syncBrandPreviewFromDom();
    return;
  }

  if (e.target.closest('[data-reset-demo]')) {
    await api.resetDemoSandbox();
    window.location.reload();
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
      if (window.innerWidth <= 1024) {
        state.sidebarMobileOpen = !state.sidebarMobileOpen;
      } else {
        state.sidebarCollapsed = !state.sidebarCollapsed;
        try {
          localStorage.setItem('askforms_sidebar_collapsed', state.sidebarCollapsed ? '1' : '0');
        } catch {}
      }
      syncSidebarClasses();
      return;
    }
    if (action === 'open-create-drawer') {
      state.createMode = 'scratch';
      state.createLayout = 'classic';
      state.createSelectedTemplate = 'contact';
      state.createPromptDraft = null;
      state.createPromptLoading = false;
      openDrawer({ kind: 'create-form', presetClient: state.projectFilter !== 'ALL' ? state.projectFilter : '', draftCreate: {} });
      return;
    }
    if (action === 'open-design-drawer' && state.selectedForm) {
      openDrawer({ kind: 'design', tab: 'colors', draftDesign: cloneObj(state.builderConfig?.design || {}) });
      return;
    }
    if (action === 'reset-form-design' && state.builderConfig) {
      state.builderConfig.design = {};
      if (state.drawer?.kind === 'design') state.drawer.draftDesign = {};
      renderDrawer();
      render();
      refreshBuilderPreview(!isDemoMode());
      showToast('Form design reset to workspace defaults');
      return;
    }
    if (action === 'generate-prompt-draft') {
      captureCreateDrawerInputs();
      const prompt = String(document.getElementById('cf-prompt')?.value || state.drawer?.draftCreate?.prompt || '').trim();
      if (!prompt) return showToast('Describe what fields or workflow you want first.');
      state.createPromptLoading = true;
      renderDrawer();
      try {
        const res = await api.generateFormDraft(prompt);
        state.createPromptDraft = res.draft || null;
        if (state.drawer?.draftCreate && res.draft?.name && !state.drawer.draftCreate.name) {
          state.drawer.draftCreate.name = res.draft.name;
        }
      } catch (err) {
        showToast(err.message);
      } finally {
        state.createPromptLoading = false;
        renderDrawer();
      }
      return;
    }
    if (action === 'open-profile-drawer') {
      state.drawer = { kind: 'profile' };
      renderDrawer();
      return;
    }

    if (action === 'logout') {
      await api.logout();
      state.authenticated = false;
      closeDrawer();
      window.location.href = '/admin/login';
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
    } else if (destView === 'superadmin') {
      state.superAdminData = null;
      render();
      try {
        state.superAdminData = await api.getSuperAdminOverview();
      } catch (err) {
        state.superAdminData = { error: err.message || 'Unable to load platform overview' };
        showToast(err.message || 'Unable to load platform overview');
      }
    } else if (destView === 'partner') {
      try {
        const res = await api.listPartnerClients();
        state.partnerClients = res.clients || [];
      } catch {}
    }
    render();
    return;
  }

  if (e.target.closest('[data-refresh-superadmin]')) {
    try {
      state.superAdminData = await api.getSuperAdminOverview();
      render();
      showToast('Platform analytics refreshed');
    } catch (err) {
      state.superAdminData = { error: err.message || 'Unable to refresh' };
      render();
      showToast(err.message || 'Unable to refresh');
    }
    return;
  }

  const saAcctBtn = e.target.closest('[data-open-superadmin-account]');
  if (saAcctBtn) {
    const accId = saAcctBtn.getAttribute('data-open-superadmin-account');
    const acc = (state.superAdminData?.accounts || []).find((a) => a.id === accId);
    if (acc) openDrawer({ kind: 'superadmin-account', account: acc });
    return;
  }

  const addonDrawerBtn = e.target.closest('[data-open-addon-drawer]');
  if (addonDrawerBtn) {
    openDrawer({ kind: 'addon', addonId: addonDrawerBtn.getAttribute('data-open-addon-drawer') });
    return;
  }

  const saImpBtn = e.target.closest('[data-sa-impersonate]');
  if (saImpBtn) {
    const accId = saImpBtn.getAttribute('data-sa-impersonate');
    try {
      await api.superAdminImpersonate(accId);
      window.location.reload();
    } catch (err) {
      showToast(err.message || 'Unable to start support session');
    }
    return;
  }

  if (e.target.closest('[data-exit-support-impersonation]')) {
    try {
      await api.superAdminExitImpersonation();
      window.location.reload();
    } catch (err) {
      showToast(err.message || 'Unable to exit support session');
    }
    return;
  }

  const saLinkBtn = e.target.closest('[data-sa-send-link]');
  if (saLinkBtn) {
    const accId = saLinkBtn.getAttribute('data-sa-send-link');
    try {
      const res = await api.superAdminSendLoginLink(accId);
      showToast(`Magic sign-in link sent to ${res.sentTo}`);
    } catch (err) {
      showToast(err.message || 'Unable to send login link');
    }
    return;
  }

  const saRevokeBtn = e.target.closest('[data-sa-revoke-sessions]');
  if (saRevokeBtn) {
    const accId = saRevokeBtn.getAttribute('data-sa-revoke-sessions');
    try {
      await api.superAdminRevokeSessions(accId);
      showToast('All active sessions revoked for this user');
    } catch (err) {
      showToast(err.message || 'Unable to revoke sessions');
    }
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

  const setSubBtn = e.target.closest('[data-settings-subtab]');
  if (setSubBtn) {
    state.formTab = 'settings';
    state.settingsSubTab = setSubBtn.dataset.settingsSubtab || 'general';
    state.sidebarMobileOpen = false;
    closeDrawer();
    render();
    return;
  }

  const pubSubBtn = e.target.closest('[data-publish-subtab]');
  if (pubSubBtn) {
    state.formTab = 'publish';
    state.publishSubTab = pubSubBtn.dataset.publishSubtab || 'share';
    state.sidebarMobileOpen = false;
    render();
    return;
  }

  const toggleStatusBtn = e.target.closest('[data-toggle-form-status]');
  if (toggleStatusBtn && state.selectedForm && state.builderConfig) {
    const curActive =
      state.selectedForm.is_active !== 0 &&
      state.selectedForm.is_active !== false &&
      state.builderConfig.status?.state !== 'paused';
    const nextActive = !curActive;
    state.builderConfig.status = {
      ...(state.builderConfig.status || {}),
      state: nextActive ? 'active' : 'paused',
    };
    try {
      await persistBuilderConfig({ is_active: nextActive ? 1 : 0 }, nextActive ? 'Form enabled' : 'Form paused');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  const togglePrevBtn = e.target.closest('[data-toggle-preview]');
  if (togglePrevBtn) {
    state.formTab = 'builder';
    state.builderPreviewMode = togglePrevBtn.dataset.togglePreview === '1';
    closeDrawer();
    render();
    if (state.builderPreviewMode) refreshBuilderPreview(!isDemoMode());
    return;
  }

  const devBtn = e.target.closest('[data-preview-device]');
  if (devBtn) {
    state.previewDevice = devBtn.dataset.previewDevice || 'desktop';
    render();
    return;
  }

  const styleBtn = e.target.closest('[data-preview-style]');
  if (styleBtn) {
    state.previewStyle = styleBtn.dataset.previewStyle || 'hosted';
    state.builderPreviewHtml = '';
    render();
    refreshBuilderPreview(!isDemoMode());
    return;
  }

  const createModeBtn = e.target.closest('[data-create-mode]');
  if (createModeBtn) {
    captureCreateDrawerInputs();
    const prevMode = state.createMode;
    const nextMode = createModeBtn.dataset.createMode || 'scratch';
    if (prevMode !== nextMode && state.drawer?.draftCreate) {
      const currentName = String(state.drawer.draftCreate.name || '').trim();
      const templateLabels = new Set(Object.values(FORM_TEMPLATES).map((t) => String(t.label || '').trim()));
      if (templateLabels.has(currentName) || prevMode === 'template') {
        state.drawer.draftCreate.name = '';
      }
    }
    state.createMode = nextMode;
    renderDrawer();
    return;
  }

  const createLayoutBtn = e.target.closest('[data-create-layout]');
  if (createLayoutBtn) {
    captureCreateDrawerInputs();
    state.createLayout = createLayoutBtn.dataset.createLayout || 'classic';
    renderDrawer();
    return;
  }

  const createTplBtn = e.target.closest('[data-create-template]');
  if (createTplBtn) {
    captureCreateDrawerInputs();
    state.createSelectedTemplate = createTplBtn.dataset.createTemplate || 'contact';
    if (state.drawer?.draftCreate) state.drawer.draftCreate.name = '';
    renderDrawer();
    return;
  }

  const fillPromptBtn = e.target.closest('[data-fill-prompt]');
  if (fillPromptBtn) {
    const ta = document.getElementById('cf-prompt');
    if (ta) {
      ta.value = fillPromptBtn.dataset.fillPrompt || '';
      ta.focus();
    }
    captureCreateDrawerInputs();
    return;
  }

  const tyTokBtn = e.target.closest('[data-insert-ty-token]');
  if (tyTokBtn) {
    const ta = document.getElementById('fs-ty-body');
    if (ta) {
      const token = tyTokBtn.dataset.insertTyToken;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? start;
      const prefix = start > 0 && ta.value[start - 1] !== ' ' ? ' ' : '';
      ta.value = `${ta.value.slice(0, start)}${prefix}${token}${ta.value.slice(end)}`;
      ta.focus();
      const liveBody = document.getElementById('ty-live-body');
      if (liveBody) liveBody.textContent = ta.value;
    }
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
  if (e.target.closest('[data-bf-undo="1"]')) {
    applyUndo();
    return;
  }

  if (e.target.closest('[data-bf-redo="1"]')) {
    applyRedo();
    return;
  }

  const addChip = e.target.closest('[data-dnd-add]');
  if (addChip) {
    addBuilderField(addChip.dataset.dndAdd);
    return;
  }

  if (e.target.closest('[data-add-page-break="1"]')) {
    addBuilderField('page_break');
    return;
  }

  const shrinkBtn = e.target.closest('[data-cycle-shrink]');
  if (shrinkBtn) {
    e.stopPropagation();
    const idx = Number(shrinkBtn.dataset.cycleShrink);
    const fld = state.builderConfig?.fields?.[idx];
    if (fld) {
      pushUndoSnapshot();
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
      pushUndoSnapshot();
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
      pushUndoSnapshot();
      const copy = cloneObj(fld);
      copy.id = `fld_${Date.now().toString(36)}`;
      copy.name = getUniqueFieldName(`${fld.name}_copy`, fields);
      fields.splice(idx + 1, 0, copy);
      state.selectedFieldIndex = idx + 1;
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
      pushUndoSnapshot();
      fields.splice(idx, 1);
      if (state.selectedFieldIndex >= fields.length) state.selectedFieldIndex = fields.length - 1;
      if (rmBtn.dataset.closeAfter === '1') closeDrawer();
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
    }
    return;
  }

  const propsBtn = e.target.closest('[data-open-field-props]');
  if (propsBtn) {
    e.stopPropagation();
    const idx = Number(propsBtn.dataset.openFieldProps);
    state.selectedFieldIndex = idx;
    const fld = state.builderConfig?.fields?.[idx];
    if (fld) {
      openDrawer({ kind: 'field', fieldIdx: idx, tab: 'general', draftField: cloneObj(fld) });
    }
    return;
  }

  const selectFldCard = e.target.closest('[data-select-field]');
  if (selectFldCard && !e.target.closest('[data-stop-prop="1"]')) {
    const idx = Number(selectFldCard.dataset.selectField);
    state.selectedFieldIndex = idx;
    document.querySelectorAll('.wysiwyg-field, .wysiwyg-page-break').forEach((el) => {
      el.classList.toggle('is-selected', Number(el.dataset.selectField) === idx);
    });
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
  if (drawerTabBtn && state.drawer) {
    if (state.drawer.kind === 'field') {
      captureVisibleFieldDrawerInputs();
      state.drawer.tab = drawerTabBtn.dataset.drawerTab;
      renderDrawer();
    } else if (state.drawer.kind === 'design') {
      captureDesignDrawerInputs();
      state.drawer.tab = drawerTabBtn.dataset.drawerTab;
      renderDrawer();
    }
    return;
  }

  const fdShrinkBtn = e.target.closest('[data-fd-shrink]');
  if (fdShrinkBtn) {
    const val = fdShrinkBtn.dataset.fdShrink;
    const hidden = document.getElementById('fd-shrink');
    if (hidden) hidden.value = val;
    fdShrinkBtn.parentElement?.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === fdShrinkBtn));
    if (state.drawer?.draftField) state.drawer.draftField.shrink = val;
    return;
  }

  const fdSpreadBtn = e.target.closest('[data-fd-spread]');
  if (fdSpreadBtn) {
    const val = Number(fdSpreadBtn.dataset.fdSpread || 1);
    const hidden = document.getElementById('fd-spread');
    if (hidden) hidden.value = String(val);
    fdSpreadBtn.parentElement?.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === fdSpreadBtn));
    if (state.drawer?.draftField) state.drawer.draftField.spreadColumns = val;
    return;
  }

  const dsSegBtn = e.target.closest('[data-ds-seg]');
  if (dsSegBtn && state.drawer?.kind === 'design') {
    const [key, val] = (dsSegBtn.dataset.dsSeg || '').split(':');
    if (key) {
      const hidden = document.querySelector(`#drawer-design-form input[name="${key}"]`);
      if (hidden) hidden.value = val;
      dsSegBtn.parentElement?.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === dsSegBtn));
      state.drawer.draftDesign = state.drawer.draftDesign || {};
      state.drawer.draftDesign[key] = val;
    }
    return;
  }

  const presetCard = e.target.closest('[data-apply-theme-preset]');
  if (presetCard && state.drawer?.kind === 'design') {
    captureDesignDrawerInputs();
    const preset = DESIGN_THEME_PRESETS.find((p) => p.id === presetCard.dataset.applyThemePreset);
    if (preset) {
      state.drawer.draftDesign = {
        ...(state.drawer.draftDesign || {}),
        bgColor: preset.bgColor,
        surfaceColor: preset.surfaceColor,
        accentColor: preset.accentColor,
        accentTextColor: preset.accentTextColor,
        fontPreset: preset.fontPreset,
        radiusPreset: preset.radiusPreset,
      };
      renderDrawer();
    }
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

  const pubHubBtn = e.target.closest('[data-publish-hub-display]');
  if (pubHubBtn) {
    state.publishHubDisplay = pubHubBtn.dataset.publishHubDisplay;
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

  const saveHostedPwBtn = e.target.closest('[data-save-hosted-password]');
  if (saveHostedPwBtn) {
    const input = document.getElementById('hosted-password-input');
    const pw = String(input?.value || '');
    if (pw.length < 8) {
      showToast('Password must be at least 8 characters');
      return;
    }
    try {
      await api.setHostedPassword(pw);
      if (input) input.value = '';
      state.hostedAccount = await api.getHostedAccount();
      render();
      showToast('Account password saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  // Partner Client Controls
  const newFormForBtn = e.target.closest('[data-new-form-for]');
  if (newFormForBtn) {
    state.createMode = 'scratch';
    state.createLayout = 'classic';
    state.createSelectedTemplate = 'contact';
    state.createPromptDraft = null;
    state.createPromptLoading = false;
    openDrawer({ kind: 'create-form', presetClient: newFormForBtn.dataset.newFormFor, draftCreate: {} });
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
  if (e.target.id === 'sidebar-form-switcher' && e.target.value) {
    await selectForm(e.target.value, state.formTab || 'builder');
    return;
  }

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

  if (e.target.matches('[data-predefined-options="1"]') && e.target.value) {
    const preset = PREDEFINED_OPTION_SETS.find((s) => s.id === e.target.value);
    const ta = document.getElementById('fd-options');
    if (preset && ta) {
      ta.value = preset.options.join('\n');
      if (state.drawer?.draftField) state.drawer.draftField.options = [...preset.options];
    }
    e.target.value = '';
    return;
  }

  if (e.target.id === 'bf-review-before-submit' && state.builderConfig) {
    state.builderConfig.reviewBeforeSubmit = e.target.checked;
    refreshBuilderPreview(!isDemoMode());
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

  if (e.target.matches('[data-toggle-prefill-key]')) {
    const key = e.target.dataset.togglePrefillKey;
    const fields = state.builderConfig?.fields || [];
    const fld = fields.find((x) => x.name === key);
    if (e.target.checked) {
      state.publishPrefillValues[key] = defaultSampleValueForField(fld);
    } else {
      delete state.publishPrefillValues[key];
    }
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

  if (
    [
      'ws-font',
      'ws-heading-weight',
      'ws-type-scale',
      'ws-input-style',
      'ws-field-radius',
      'ws-field-density',
      'ws-button-shape',
      'ws-button-style',
      'ws-button-width',
      'ws-remove-branding',
    ].includes(e.target.id)
  ) {
    syncBrandPreviewFromDom();
    return;
  }

  if (e.target.matches('[data-addons-hub-mode]')) {
    state.addonsHubMode = e.target.value;
    render();
    return;
  }

  if (e.target.matches('[data-addons-hub-pos]')) {
    state.addonsHubPos = e.target.value;
    render();
    return;
  }

  if (e.target.matches('[data-publish-mode-select]')) {
    state.publishEmbedMode = e.target.value;
    render();
    return;
  }

  if (e.target.matches('[data-publish-hub-select]')) {
    state.publishHubDisplay = e.target.value;
    render();
    return;
  }

  if (e.target.id === 'superadmin-plan-filter') {
    state.superAdminUi = { ...(state.superAdminUi || {}), planFilter: e.target.value };
    render();
    return;
  }

  if (e.target.id === 'superadmin-sort') {
    state.superAdminUi = { ...(state.superAdminUi || {}), sortBy: e.target.value };
    render();
    return;
  }

  if (e.target.id === 'cf-tpl-industry') {
    state.createTemplateIndustry = e.target.value || 'all';
    renderDrawer();
    return;
  }

  if (e.target.id === 'ds-logo-file' && e.target.files?.[0]) {
    const file = e.target.files[0];
    if (file.size > 512 * 1024) {
      showToast('Logo image must be under 512 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const urlInput = document.getElementById('ds-logo');
      if (urlInput) urlInput.value = String(reader.result || '');
      captureDesignDrawerInputs();
      showToast('Logo attached! Click Save Design to publish.');
    };
    reader.readAsDataURL(file);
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

  if (e.target.id === 'elements-search-input') {
    state.elementSearch = e.target.value;
    updateElementsFilterInPlace();
    return;
  }

  if (e.target.id === 'bf-form-title' && state.selectedForm) {
    state.selectedForm.name = e.target.value;
    const topHeading = els.topbar?.querySelector('h1');
    if (topHeading) topHeading.textContent = e.target.value || 'Form';
    scheduleBuilderPreview();
    return;
  }

  if (e.target.id === 'bf-submit-label' && state.builderConfig) {
    state.builderConfig.submitLabel = e.target.value;
    const btnPrev = document.getElementById('wysiwyg-submit-preview');
    if (btnPrev) btnPrev.textContent = e.target.value || 'Send enquiry';
    scheduleBuilderPreview();
    return;
  }

  if (e.target.id === 'bf-description' && state.builderConfig) {
    state.builderConfig.description = e.target.value;
    scheduleBuilderPreview();
    return;
  }

  if (e.target.id === 'fs-ty-heading') {
    const el = document.getElementById('ty-live-heading');
    if (el) el.textContent = e.target.value || 'Submission received';
    return;
  }

  if (e.target.id === 'fs-ty-body') {
    const el = document.getElementById('ty-live-body');
    if (el) el.textContent = e.target.value;
    return;
  }

  if (e.target.matches('[data-prefill-val]')) {
    const key = e.target.dataset.prefillVal;
    if (key) {
      state.publishPrefillValues[key] = e.target.value;
      updatePrefillUrlInPlace();
    }
    return;
  }

  if (e.target.matches('[data-sync-color]')) {
    const targetInp = document.getElementById(e.target.dataset.syncColor);
    if (targetInp) targetInp.value = e.target.value;
    return;
  }

  if (e.target.id === 'addons-hub-label') {
    state.addonsHubLabel = e.target.value;
    const pos = e.target.selectionStart || e.target.value.length;
    renderDrawer();
    const nextEl = document.getElementById('addons-hub-label');
    if (nextEl) {
      nextEl.focus();
      try {
        nextEl.setSelectionRange(pos, pos);
      } catch {}
    }
    return;
  }

  if (e.target.matches('[data-color-pair]')) {
    const hexId = e.target.getAttribute('data-color-pair');
    const hexEl = document.getElementById(hexId);
    if (hexEl) hexEl.value = e.target.value;
    syncBrandPreviewFromDom();
    return;
  }

  if (e.target.matches('[data-color-hex]') && /^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
    const hexId = e.target.getAttribute('data-color-hex');
    const pickerEl = document.getElementById(`${hexId}-picker`);
    if (pickerEl) pickerEl.value = e.target.value.trim();
    syncBrandPreviewFromDom();
    return;
  }

  if (e.target.id === 'superadmin-search') {
    state.superAdminUi = { ...(state.superAdminUi || {}), search: e.target.value };
    const pos = e.target.selectionStart || e.target.value.length;
    render();
    const nextEl = document.getElementById('superadmin-search');
    if (nextEl) {
      nextEl.focus();
      try {
        nextEl.setSelectionRange(pos, pos);
      } catch {}
    }
    return;
  }

  if (e.target.id === 'cf-tpl-search') {
    state.createTemplateSearch = e.target.value;
    const pos = e.target.selectionStart || e.target.value.length;
    renderDrawer();
    const nextEl = document.getElementById('cf-tpl-search');
    if (nextEl) {
      nextEl.focus();
      try {
        nextEl.setSelectionRange(pos, pos);
      } catch {}
    }
    return;
  }

  if (e.target.id === 'ws-brand' || e.target.id === 'ws-logo-url') {
    syncBrandPreviewFromDom();
  }
});

function syncBrandPreviewFromDom() {
  const headerColor = String(document.getElementById('ws-header-color')?.value || state.workspace?.header_color || '#14383e').trim();
  const headerText = String(document.getElementById('ws-header-text')?.value || state.workspace?.header_text_color || '#ffffff').trim();
  const accent = String(document.getElementById('ws-accent')?.value || state.workspace?.accent_color || '#14383e').trim();
  const accentText = String(document.getElementById('ws-accent-text')?.value || state.workspace?.accent_text_color || '#ffffff').trim();
  const fieldColor = String(document.getElementById('ws-field-color')?.value || state.workspace?.field_color || '#ffffff').trim();
  const surfaceColor = String(document.getElementById('ws-surface')?.value || state.workspace?.surface_color || '#ffffff').trim();
  const bg = String(document.getElementById('ws-bg')?.value || state.workspace?.bg_color || '#eef4f6').trim();
  const fp = document.getElementById('ws-font')?.value || 'minimal';
  const hw = document.getElementById('ws-heading-weight')?.value || '700';
  const ts = document.getElementById('ws-type-scale')?.value || 'standard';
  const iStyle = document.getElementById('ws-input-style')?.value || 'outlined';
  const fRad = document.getElementById('ws-field-radius')?.value || 'soft';
  const fDen = document.getElementById('ws-field-density')?.value || 'standard';
  const bShape = document.getElementById('ws-button-shape')?.value || 'pill';
  const bStyle = document.getElementById('ws-button-style')?.value || 'solid';
  const bWidth = document.getElementById('ws-button-width')?.value || 'full';
  const removeBranding = Boolean(document.getElementById('ws-remove-branding')?.checked);
  const logoUrl = String(document.getElementById('ws-logo-url')?.value || '').trim();
  const brandName = String(document.getElementById('ws-brand')?.value || 'AskForms').trim() || 'AskForms';

  const headFont =
    fp === 'editorial' || fp === 'classic'
      ? 'Georgia, "Times New Roman", serif'
      : fp === 'technical'
        ? '"JetBrains Mono", ui-monospace, monospace'
        : fp === 'geometric'
          ? '"DM Sans", Inter, -apple-system, sans-serif'
          : fp === 'modern'
            ? '"Plus Jakarta Sans", Inter, -apple-system, sans-serif'
            : 'Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  const bodyFont =
    fp === 'classic'
      ? 'Georgia, "Times New Roman", serif'
      : fp === 'geometric'
        ? '"DM Sans", Inter, -apple-system, sans-serif'
        : fp === 'modern'
          ? '"Plus Jakarta Sans", Inter, -apple-system, sans-serif'
          : 'Inter, -apple-system, BlinkMacSystemFont, sans-serif';

  const shell = document.getElementById('brand-preview-shell');
  const head = document.getElementById('brand-preview-head');
  const stage = document.getElementById('brand-preview-stage');
  const card = document.getElementById('brand-preview-card');
  const logo = document.getElementById('brand-preview-logo');
  const heading = document.getElementById('brand-preview-heading');
  const btn = document.getElementById('brand-preview-btn');
  const foot = document.getElementById('brand-preview-footer');

  if (shell) shell.style.fontFamily = bodyFont;
  if (stage) stage.style.background = bg;
  if (card) card.style.background = surfaceColor;
  if (head) {
    head.style.background = headerColor;
    head.style.color = headerText;
    head.querySelectorAll('span').forEach((sp) => {
      sp.style.color = headerText;
    });
  }
  if (logo) {
    logo.style.fontFamily = headFont;
    logo.style.fontWeight = hw;
    logo.style.color = headerText;
    if (logoUrl) {
      logo.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="" style="max-height:24px;max-width:140px;object-fit:contain;display:block;" />`;
    } else {
      logo.textContent = brandName;
    }
  }
  if (heading) {
    heading.style.fontFamily = headFont;
    heading.style.fontWeight = hw;
    heading.style.fontSize = ts === 'compact' ? '15px' : ts === 'comfortable' ? '19px' : '17px';
  }
  const inputHeight = fDen === 'compact' ? '30px' : fDen === 'spacious' ? '40px' : '34px';
  const inputR = iStyle === 'underline' ? '0px' : fRad === 'sharp' ? '4px' : fRad === 'rounded' ? '12px' : '8px';
  const inputBg = iStyle === 'underline' ? 'transparent' : iStyle === 'filled' && fieldColor === '#ffffff' ? '#f1f5f7' : fieldColor;
  document.querySelectorAll('.brand-preview-input').forEach((el) => {
    el.style.height = inputHeight;
    el.style.borderRadius = inputR;
    el.style.background = inputBg;
    if (iStyle === 'underline') {
      el.style.border = '0';
      el.style.borderBottom = '1.5px solid var(--border)';
    } else {
      el.style.border = '1px solid var(--border)';
    }
  });
  if (btn) {
    btn.style.borderRadius = bShape === 'sharp' ? '4px' : bShape === 'rounded' ? '10px' : '999px';
    btn.style.background = bStyle === 'outline' ? 'transparent' : bStyle === 'soft' ? `${accent}1f` : accent;
    btn.style.color = bStyle === 'solid' ? accentText : accent;
    btn.style.border = bStyle === 'outline' ? `1.5px solid ${accent}` : '0';
    btn.style.width = bWidth === 'auto' ? 'fit-content' : '100%';
    btn.style.padding = bWidth === 'auto' ? '0 22px' : '0';
  }
  if (foot) foot.style.display = removeBranding ? 'none' : 'block';
}

document.addEventListener('focusin', (e) => {
  if (e.target.id === 'global-search-input') {
    state.searchOpen = true;
    updateSearchDropdownInPlace();
  }
});

document.addEventListener('submit', async (e) => {
  const formEl = e.target;
  if (formEl && formEl.closest && formEl.closest('#app, #drawer, #modal')) {
    e.preventDefault();
  }

  if (formEl.id === 'drawer-create-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    const mode = state.createMode || 'scratch';
    const clientName = String(fd.get('client_name') || 'Website').trim() || 'Website';
    const emailTo = String(fd.get('email_recipients') || '').trim();
    let formName = String(fd.get('name') || '').trim();
    let layout = String(fd.get('layout') || state.createLayout || 'classic');
    let submitLabel = 'Send enquiry';
    let fields;
    let extraConfig = {};

    try {
      if (mode === 'template') {
        const tplKey = String(fd.get('template') || state.createSelectedTemplate || 'contact');
        const tpl = FORM_TEMPLATES[tplKey] || FORM_TEMPLATES.contact;
        layout = tpl.layout || 'classic';
        submitLabel = tpl.submitLabel || submitLabel;
        fields = cloneObj(tpl.fields);
        if (!formName) formName = tpl.label;
      } else if (mode === 'prompt') {
        const promptText = String(fd.get('prompt') || '').trim();
        let draft = state.createPromptDraft;
        if (!draft && promptText) {
          const gen = await api.generateFormDraft(promptText);
          draft = gen.draft || null;
        }
        if (draft) {
          layout = draft.layout || (draft.multi_step ? 'card' : 'classic');
          submitLabel = draft.submit_label || submitLabel;
          fields = cloneObj(draft.fields);
          if (!formName) formName = draft.name || 'Generated Form';
        }
      } else if (mode === 'import') {
        const cloneId = String(fd.get('cloneFormId') || '').trim();
        const jsonRaw = String(fd.get('importJson') || '').trim();
        if (cloneId) {
          const src = (state.forms || []).find((fm) => fm.id === cloneId);
          if (!src) throw new Error('Source form not found.');
          layout = src.config?.layout || 'classic';
          submitLabel = src.config?.submitLabel || submitLabel;
          fields = cloneObj(src.config?.fields || src.fields || []);
          extraConfig = {
            design: cloneObj(src.config?.design || {}),
            thankYou: cloneObj(src.config?.thankYou || {}),
            conditions: cloneObj(src.config?.conditions || []),
          };
          if (!formName) formName = `${src.name} (Copy)`;
        } else if (jsonRaw) {
          const parsed = JSON.parse(jsonRaw);
          fields = cloneObj(parsed.fields || parsed.config?.fields || []);
          if (!Array.isArray(fields) || fields.length === 0) throw new Error('JSON schema must include a non-empty fields array.');
          layout = parsed.layout || parsed.config?.layout || 'classic';
          submitLabel = parsed.submitLabel || parsed.submit_label || submitLabel;
          if (!formName) formName = parsed.name || 'Imported Form';
        } else {
          throw new Error('Select a form to clone or paste JSON schema.');
        }
      }

      const res = await api.createForm({
        name: formName || 'New Form',
        client_name: clientName,
        email_recipients: emailTo,
        submit_label: submitLabel,
        fields,
        config: {
          ...extraConfig,
          layout,
          ...(fields ? { fields, submitLabel } : {}),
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

  if (formEl.getAttribute('id') === 'drawer-dest-webhook-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const hookIdx = Number(formEl.dataset.hookIdx);
    const hooks = Array.isArray(state.builderConfig?.destinations?.webhooks)
      ? state.builderConfig.destinations.webhooks
      : [];
    const nextHook = {
      id: String(fd.get('hookId') || fd.get('id') || '').trim() || `wh_${Date.now().toString(36)}`,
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

  if (formEl.id === 'drawer-rename-project-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    const fromName = String(fd.get('from') || '').trim();
    const toName = String(fd.get('to') || '').trim();
    if (!toName) {
      showToast('Enter a project name.');
      return;
    }
    if (fromName === toName) {
      closeDrawer();
      return;
    }
    try {
      await api.renameProject(fromName, toName);
      if (state.projectFilter === fromName) state.projectFilter = toName;
      if (state.collapsedProjects.has(fromName)) {
        state.collapsedProjects.delete(fromName);
        state.collapsedProjects.add(toName);
      }
      await refreshBootstrap();
      closeDrawer();
      render();
      showToast(`Project renamed to "${toName}"`);
    } catch (err) {
      showToast(err.message || 'Unable to rename project');
    }
    return;
  }

  if (formEl.id === 'drawer-design-form' && state.drawer?.kind === 'design' && state.selectedForm) {
    e.preventDefault();
    captureDesignDrawerInputs();
    state.builderConfig.design = cloneObj(state.drawer.draftDesign || {});
    closeDrawer();
    try {
      await persistBuilderConfig({}, 'Form design saved');
      refreshBuilderPreview(!isDemoMode());
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'settings-general-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const cfg = state.builderConfig || {};
    const statusState = String(fd.get('statusState') || 'active');
    const maxRaw = String(fd.get('maxSubmissions') || '').trim();
    cfg.submitLabel = String(fd.get('submitLabel') || 'Send enquiry').trim();
    cfg.layout = fd.get('layout') === 'card' ? 'card' : 'classic';
    cfg.showProgressBar = fd.get('showProgressBar') === 'on';
    cfg.reviewBeforeSubmit = fd.get('reviewBeforeSubmit') === 'on';
    cfg.status = {
      state: statusState,
      disableAt: String(fd.get('disableAt') || '').trim(),
      maxSubmissions: maxRaw ? Math.max(1, Number(maxRaw) || 100) : null,
      pausedMessage: String(fd.get('pausedMessage') || 'This form is currently closed and not accepting new responses.').trim(),
    };
    const payload = {
      name: String(fd.get('name') || state.selectedForm.name).trim(),
      client_name: String(fd.get('client_name') || 'Website').trim() || 'Website',
      is_active: statusState === 'paused' ? 0 : 1,
    };
    state.selectedForm.name = payload.name;
    state.builderConfig = cfg;
    try {
      await persistBuilderConfig(payload, 'General settings saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'settings-thankyou-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const cfg = state.builderConfig || {};
    cfg.reviewGateUrl = String(fd.get('reviewGateUrl') || '').trim();
    cfg.thankYou = {
      ...(cfg.thankYou || {}),
      mode: String(fd.get('thankYouMode') || 'message'),
      heading: String(fd.get('thankYouHeading') || 'Submission received').trim(),
      body: String(fd.get('thankYouBody') || '').trim(),
      redirectUrl: String(fd.get('redirectUrl') || '').trim(),
      showFillAgain: fd.get('showFillAgain') === 'on',
    };
    state.builderConfig = cfg;
    try {
      await persistBuilderConfig({}, 'Thank You page saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'settings-security-form' && state.selectedForm) {
    e.preventDefault();
    const fd = new FormData(formEl);
    const cfg = state.builderConfig || {};
    cfg.security = {
      ...(cfg.security || {}),
      allowedOrigins: String(fd.get('allowedOrigins') || '*').trim() || '*',
      rateLimitPerHour: Math.max(1, Number(fd.get('rateLimitPerHour') || 120)),
      turnstileSiteKey: String(fd.get('turnstileSiteKey') || '').trim(),
      honeypot: fd.get('honeypot') === 'on',
    };
    const secretVal = String(fd.get('turnstileSecretKey') || '').trim();
    state.builderConfig = cfg;
    try {
      await persistBuilderConfig(secretVal ? { turnstile_secret_key: secretVal } : {}, 'Security settings saved');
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
      header_color: String(fd.get('header_color') || '#14383e').trim(),
      header_text_color: String(fd.get('header_text_color') || '#ffffff').trim(),
      accent_color: String(fd.get('accent_color') || '#14383e').trim(),
      accent_text_color: String(fd.get('accent_text_color') || '#ffffff').trim(),
      field_color: String(fd.get('field_color') || '#ffffff').trim(),
      surface_color: String(fd.get('surface_color') || '#ffffff').trim(),
      bg_color: String(fd.get('bg_color') || '#eef4f6').trim(),
      font_preset: String(fd.get('font_preset') || 'minimal'),
      heading_weight: String(fd.get('heading_weight') || '700'),
      type_scale: String(fd.get('type_scale') || 'standard'),
      input_style: String(fd.get('input_style') || 'outlined'),
      field_radius: String(fd.get('field_radius') || 'soft'),
      field_density: String(fd.get('field_density') || 'standard'),
      button_shape: String(fd.get('button_shape') || 'pill'),
      button_style: String(fd.get('button_style') || 'solid'),
      button_width: String(fd.get('button_width') || 'full'),
      radius_preset: String(fd.get('button_shape') || 'pill') === 'sharp' ? 'sharp' : String(fd.get('button_shape') || 'pill') === 'rounded' ? 'soft' : 'balanced',
      thanks_heading: String(fd.get('thanks_heading') || 'Submission received').trim(),
      email_footer: String(fd.get('email_footer') || '').trim(),
      thanks_body: String(fd.get('thanks_body') || '').trim(),
      remove_branding: fd.get('remove_branding') === 'on',
      use_custom_portal_logo: fd.get('use_custom_portal_logo') === 'on',
    };
    try {
      await api.updateWorkspace(payload);
      await refreshBootstrap();
      render();
      showToast('Brand Kit saved');
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  if (formEl.id === 'superadmin-plan-form') {
    e.preventDefault();
    const accId = formEl.getAttribute('data-account-id');
    const fd = new FormData(formEl);
    try {
      await api.superAdminUpdatePlan(accId, {
        plan: String(fd.get('plan') || 'free'),
        monthly_limit: Number(fd.get('monthly_limit') || 250),
        remove_branding: fd.get('remove_branding') === 'on',
        resetQuota: fd.get('reset_quota') === 'on',
      });
      state.superAdminData = await api.getSuperAdminOverview();
      const updatedAcc = (state.superAdminData?.accounts || []).find((a) => a.id === accId);
      if (updatedAcc) state.drawer = { kind: 'superadmin-account', account: updatedAcc };
      render();
      showToast('Account plan & quota updated');
    } catch (err) {
      showToast(err.message || 'Unable to update plan');
    }
    return;
  }

  if (formEl.id === 'addons-email-form') {
    e.preventDefault();
    const fd = new FormData(formEl);
    const payload = {
      email_provider: String(fd.get('email_provider') || 'local'),
      mail_from: String(fd.get('mail_from') || '').trim(),
    };
    const resendKey = String(fd.get('resend_api_key') || '').trim();
    if (resendKey) payload.resend_api_key = resendKey;
    try {
      await api.updateWorkspace(payload);
      await refreshBootstrap();
      render();
      showToast('Email provider settings saved');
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
    document.querySelectorAll('.wysiwyg-field.is-over,.wysiwyg-page-break.is-over').forEach((el) => el.classList.remove('is-over'));
    if (card) card.classList.add('is-over');
  }
});

document.addEventListener('drop', (e) => {
  if (!dndState.mode || !state.builderConfig) return;
  const card = e.target.closest('[data-dnd-idx]');
  const canvas = e.target.closest('#dnd-canvas-grid');
  if (!card && !canvas) return;
  e.preventDefault();
  document
    .querySelectorAll('.wysiwyg-field.is-over,.wysiwyg-field.is-dragging,.wysiwyg-page-break.is-over,.wysiwyg-page-break.is-dragging')
    .forEach((el) => el.classList.remove('is-over', 'is-dragging'));

  const fields = state.builderConfig.fields || [];
  if (dndState.mode === 'add' && dndState.addType) {
    const targetIdx = card ? Number(card.dataset.dndIdx) : fields.length;
    addBuilderField(dndState.addType, targetIdx);
  } else if (dndState.mode === 'move' && dndState.fromIdx >= 0) {
    const toIdx = card ? Number(card.dataset.dndIdx) : fields.length - 1;
    if (toIdx >= 0 && dndState.fromIdx !== toIdx) {
      const [moved] = fields.splice(dndState.fromIdx, 1);
      fields.splice(toIdx, 0, moved);
      state.selectedFieldIndex = toIdx;
      state.builderPreviewHtml = '';
      render();
      refreshBuilderPreview(!isDemoMode());
    }
  }
  dndState = { mode: null, fromIdx: -1, addType: null };
});

document.addEventListener('dragend', () => {
  dndState = { mode: null, fromIdx: -1, addType: null };
  document
    .querySelectorAll('.wysiwyg-field.is-over,.wysiwyg-field.is-dragging,.wysiwyg-page-break.is-over,.wysiwyg-page-break.is-dragging')
    .forEach((el) => el.classList.remove('is-over', 'is-dragging'));
});

document.addEventListener('keydown', (e) => {
  const tag = (e.target?.tagName || '').toLowerCase();
  const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'z' && !isTyping && state.view === 'form' && state.formTab === 'builder' && !state.builderPreviewMode && !state.drawer) {
    e.preventDefault();
    if (e.shiftKey) applyRedo();
    else applyUndo();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'b' && state.authenticated) {
    e.preventDefault();
    if (window.innerWidth <= 1024) {
      state.sidebarMobileOpen = !state.sidebarMobileOpen;
    } else {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      try {
        localStorage.setItem('askforms_sidebar_collapsed', state.sidebarCollapsed ? '1' : '0');
      } catch {}
    }
    syncSidebarClasses();
    return;
  }
  if (e.key === 'Escape') {
    if (state.openCardMenuId) {
      state.openCardMenuId = null;
      render();
    }
    if (state.drawer) closeDrawer();
    if (state.searchOpen) {
      state.searchOpen = false;
      updateSearchDropdownInPlace();
    }
  }
});

window.addEventListener('resize', () => {
  if (state.authenticated) syncSidebarClasses();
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
      redirectToLogin();
      return;
    }

    await refreshBootstrap();

    try {
      const chRes = await api.getChannels();
      state.channelsDefs = chRes.definitions || [];
      state.channelsConfig = chRes.config || {};
    } catch {}

    try {
      const hosted = await api.getHostedAccount();
      if (hosted?.isHosted) state.hostedAccount = hosted;
    } catch {}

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
    redirectToLogin(err.message || 'Unable to connect to AskForms API');
  }
}

init();
