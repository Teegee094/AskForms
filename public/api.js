const IS_DEMO_MODE =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('demo') === '1';

export function isDemoMode() {
  return IS_DEMO_MODE;
}

const DEMO_STORAGE_KEY = 'askforms_demo_studio_v4';

const DEMO_CHANNEL_DEFS = [
  { id: 'email_resend', name: 'Email (Resend)', cost: 'Free (3,000/mo)', description: 'Formatted emails with Reply-To and PDF summary.', fields: [{ key: 'to', label: 'Recipient Email', placeholder: 'owner@yourdomain.com.au', type: 'email' }, { key: 'apiKey', label: 'Resend API Key', placeholder: 're_xxxxxxxxx', type: 'password' }] },
  { id: 'ntfy', name: 'ntfy Push', cost: 'Free Open Source', description: 'Instant iOS & Android push alerts via ntfy.sh.', fields: [{ key: 'topic', label: 'ntfy Topic Name', placeholder: 'askforms-alerts', type: 'text' }] },
  { id: 'telegram', name: 'Telegram', cost: 'Free', description: 'Push alerts directly to your Telegram chat.', fields: [{ key: 'botToken', label: 'Bot Token', placeholder: '123456:ABC-DEF...', type: 'password' }, { key: 'chatId', label: 'Chat ID', placeholder: '-1001234567890', type: 'text' }] },
  { id: 'discord', name: 'Discord', cost: 'Free', description: 'Rich embed notification cards posted into Discord.', fields: [{ key: 'webhookUrl', label: 'Webhook URL', placeholder: 'https://discord.com/api/webhooks/...', type: 'url' }] },
  { id: 'slack', name: 'Slack', cost: 'Free', description: 'Clean enquiry summary cards sent straight into Slack.', fields: [{ key: 'webhookUrl', label: 'Incoming Webhook URL', placeholder: 'https://hooks.slack.com/services/...', type: 'url' }] },
  { id: 'teams', name: 'Microsoft Teams', cost: 'Free', description: 'Cards posted directly into Microsoft Teams channels.', fields: [{ key: 'webhookUrl', label: 'Teams Webhook URL', placeholder: 'https://outlook.office.com/webhook/...', type: 'url' }] },
];

function createDefaultDemoStore() {
  const starterConfig = {
    layout: 'classic',
    slug: 'client-intake',
    description: 'Participant referral and intake form.',
    submitLabel: 'Submit Intake',
    showProgressBar: true,
    fields: [
      { id: 'f_1', name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full', options: [], validation: { preset: 'none' } },
      { id: 'f_2', name: 'email', type: 'email', label: 'Email address', placeholder: 'alex@company.com.au', required: true, shrink: 'half', options: [], validation: { preset: 'email' } },
      { id: 'f_3', name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', placeholder: '0412 345 678', required: true, shrink: 'half', options: [], validation: { preset: 'none' } },
      { id: 'f_4', name: 'funding_type', type: 'radio', label: 'Funding Type', options: ['NDIS Plan Managed', 'NDIS Self Managed', 'Private Fee'], allowOther: true, required: true, shrink: 'full', validation: { preset: 'none' } },
      { id: 'f_5', name: 'ndis_number', type: 'text', label: 'NDIS Number', mask: '#########', placeholder: '9 digits', required: false, shrink: 'full', options: [], validation: { preset: 'numeric' } },
      { id: 'f_6', name: 'consent_signature', type: 'signature', label: 'Signature', required: true, shrink: 'full', options: [], validation: { preset: 'none' } },
    ],
    conditions: [
      { id: 'c_1', enabled: true, ifField: 'funding_type', operator: 'contains', value: 'NDIS', action: 'show', target: 'ndis_number' },
      { id: 'c_2', enabled: true, ifField: 'funding_type', operator: 'contains', value: 'NDIS', action: 'require', target: 'ndis_number' },
    ],
    thankYou: { mode: 'message', heading: 'Submission received', body: 'Thank you. Your submission was forwarded directly to our team.', redirectUrl: '', showFillAgain: true },
    security: { passwordEnabled: false, honeypot: true, turnstileSiteKey: '', allowedOrigins: '*', rateLimitPerHour: 120 },
    destinations: {
      email: { enabled: false, provider: 'resend', to: 'intake@example.com.au', subject: 'New Intake: {name}', attachPdf: true, attachUploads: true, hideEmptyFields: true },
      autoresponder: { enabled: false, emailField: 'email', subject: 'We received your submission', body: 'Thanks {name}, we will reply shortly.', attachPdf: false },
      webhooks: [],
    },
  };

  return {
    workspace: {
      brand_name: 'AskForms',
      website_url: 'https://askforms.app',
      support_email: '',
      license_holder: 'Preview Studio',
      logo_url: '',
      accent_color: '#14383e',
      accent_text_color: '#ffffff',
      bg_color: '#eef4f6',
      surface_color: '#ffffff',
      font_preset: 'minimal',
      radius_preset: 'balanced',
      thanks_heading: 'Submission received',
      thanks_body: 'Thank you for your response. Your details were forwarded securely.',
      email_footer: '',
      remove_branding: true,
      email_provider: 'local',
      mail_from: 'forms@yourdomain.com.au',
      auth_enabled: false,
      license: { isLicensed: true, licensedDomain: 'preview.askforms.app', holder: 'Preview Studio', message: 'Browser-only demo studio (zero data stored)' },
    },
    forms: [
      {
        id: 'client-intake',
        slug: 'client-intake',
        name: 'Client Service Intake',
        client_name: 'Burra Care',
        is_active: 1,
        is_archived: 0,
        forwarded_count: 14,
        spam_count: 2,
        delivery_ok_count: 14,
        delivery_fail_count: 0,
        last_forwarded_at: new Date(Date.now() - 3600000).toISOString(),
        fields: starterConfig.fields,
        config: starterConfig,
      },
    ],
    channelsConfig: {},
  };
}

function loadDemoStore() {
  try {
    const raw = sessionStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const store = createDefaultDemoStore();
  saveDemoStore(store);
  return store;
}

function saveDemoStore(store) {
  try {
    sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

function demoStats(store) {
  const activeForms = store.forms.filter((f) => f.is_active && !f.is_archived).length;
  const archivedForms = store.forms.filter((f) => f.is_archived).length;
  const forwardedTotal = store.forms.reduce((sum, f) => sum + Number(f.forwarded_count || 0), 0);
  const spamBlocked = store.forms.reduce((sum, f) => sum + Number(f.spam_count || 0), 0);
  return {
    activeForms,
    archivedForms,
    totalForms: store.forms.length,
    validSubmissions: forwardedTotal,
    forwardedTotal,
    spamBlocked,
    deliveryRate: 100,
  };
}

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.errors?.[0]?.message || `HTTP ${res.status}`);
  return data;
}

export const api = {
  authStatus: async () => {
    if (IS_DEMO_MODE) return { authEnabled: false, authenticated: true, demoMode: true, emergencyResetActive: false, workspace: loadDemoStore().workspace };
    return request('/api/auth/status');
  },
  login: (password, domain = '', email = '') => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ password, domain, email }) }),
  logout: () => (IS_DEMO_MODE ? Promise.resolve({ ok: true }) : request('/api/auth/logout', { method: 'POST' })),
  bootstrap: async () => {
    if (IS_DEMO_MODE) {
      const store = loadDemoStore();
      return { baseUrl: window.location.origin, stats: demoStats(store), forms: store.forms, workspace: store.workspace };
    }
    return request('/api/bootstrap');
  },
  updateWorkspace: async (payload) => {
    if (IS_DEMO_MODE) {
      const store = loadDemoStore();
      store.workspace = { ...store.workspace, ...payload };
      saveDemoStore(store);
      return { workspace: store.workspace };
    }
    return request('/api/workspace', { method: 'PATCH', body: JSON.stringify(payload) });
  },
  activateLicense: (license_key) => request('/api/license/activate', { method: 'POST', body: JSON.stringify({ license_key }) }),
  removeLicense: () => request('/api/license/remove', { method: 'POST' }),
  clearDemoData: () => (IS_DEMO_MODE ? Promise.resolve({ ok: true }) : request('/api/workspace/clear-demo', { method: 'POST' })),
  listForms: async () => {
    if (IS_DEMO_MODE) return { forms: loadDemoStore().forms };
    return request('/api/forms');
  },
  getForm: async (id) => {
    if (IS_DEMO_MODE) {
      const store = loadDemoStore();
      const f = store.forms.find((item) => item.id === id) || store.forms[0];
      return { form: f, webhooks: f?.config?.destinations?.webhooks || [] };
    }
    return request(`/api/forms/${encodeURIComponent(id)}`);
  },
  createForm: async (payload) => {
    if (IS_DEMO_MODE) {
      const store = loadDemoStore();
      const name = String(payload.name || 'New Form').trim();
      const slug = (payload.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '-' + Math.random().toString(36).slice(2, 5);
      const baseFields = payload.fields || payload.config?.fields || [
        { id: 'f_1', name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full', options: [], validation: { preset: 'none' } },
        { id: 'f_2', name: 'email', type: 'email', label: 'Email address', placeholder: 'alex@example.com.au', required: true, shrink: 'half', options: [], validation: { preset: 'email' } },
        { id: 'f_3', name: 'message', type: 'textarea', label: 'Details', placeholder: 'Tell us more...', required: true, shrink: 'full', options: [], validation: { preset: 'none' } },
      ];
      const created = {
        id: slug,
        slug,
        name,
        client_name: payload.client_name || 'Website',
        is_active: 1,
        is_archived: 0,
        forwarded_count: 0,
        spam_count: 0,
        delivery_ok_count: 0,
        delivery_fail_count: 0,
        fields: baseFields,
        config: {
          layout: payload.config?.layout || 'classic',
          slug,
          description: '',
          submitLabel: payload.submit_label || 'Send enquiry',
          showProgressBar: true,
          fields: baseFields,
          conditions: [],
          thankYou: { mode: 'message', heading: 'Submission received', body: 'Thank you for your response.', redirectUrl: '', showFillAgain: true },
          security: { passwordEnabled: false, honeypot: true, turnstileSiteKey: '', allowedOrigins: '*', rateLimitPerHour: 120 },
          destinations: {
            email: { enabled: false, provider: 'resend', to: payload.email_recipients || '', subject: 'New submission: {form_name}', attachPdf: true, attachUploads: true, hideEmptyFields: true },
            autoresponder: { enabled: false, emailField: 'email', subject: 'We received your submission', body: 'Thanks {name}, we have received your response.', attachPdf: false },
            webhooks: [],
          },
        },
      };
      store.forms.unshift(created);
      saveDemoStore(store);
      return { form: created };
    }
    return request('/api/forms', { method: 'POST', body: JSON.stringify(payload) });
  },
  updateForm: async (id, payload) => {
    if (IS_DEMO_MODE) {
      const store = loadDemoStore();
      store.forms = store.forms.map((f) => {
        if (f.id !== id) return f;
        const nextConfig = {
          ...(f.config || {}),
          ...(payload.config || {}),
        };
        if (payload.slug !== undefined) nextConfig.slug = payload.slug;
        if (payload.new_form_password) {
          nextConfig.security = { ...(nextConfig.security || {}), passwordEnabled: true };
        } else if (payload.clear_form_password) {
          nextConfig.security = { ...(nextConfig.security || {}), passwordEnabled: false };
        }
        const { new_form_password, clear_form_password, clear_email_api_key, ...restPayload } = payload;
        return {
          ...f,
          ...restPayload,
          slug: nextConfig.slug || restPayload.slug || f.slug,
          fields: nextConfig.fields || restPayload.fields || f.fields,
          config: nextConfig,
        };
      });
      saveDemoStore(store);
      return { form: store.forms.find((f) => f.id === id) };
    }
    return request(`/api/forms/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },
  deleteForm: async (id) => {
    if (IS_DEMO_MODE) {
      const store = loadDemoStore();
      store.forms = store.forms.filter((f) => f.id !== id);
      saveDemoStore(store);
      return { deleted: true };
    }
    return request(`/api/forms/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  previewFormHtml: async (id, payload) => {
    if (IS_DEMO_MODE) return null;
    return request(`/api/forms/${encodeURIComponent(id)}/preview-html`, { method: 'POST', body: JSON.stringify(payload) });
  },
  testWebhook: async (id, hook) => {
    if (IS_DEMO_MODE) return { ok: true, status: 200, durationMs: 28 };
    return request(`/api/forms/${encodeURIComponent(id)}/test-webhook`, { method: 'POST', body: JSON.stringify({ hook }) });
  },
  testEmail: async (id, emailCfg) => {
    if (IS_DEMO_MODE) return { ok: Boolean(emailCfg?.to), status: emailCfg?.to ? 200 : 400, provider: emailCfg?.provider || 'resend', error: emailCfg?.to ? '' : 'Enter a recipient email first.' };
    return request(`/api/forms/${encodeURIComponent(id)}/test-email`, { method: 'POST', body: JSON.stringify({ emailCfg }) });
  },
  getChannels: async () => {
    if (IS_DEMO_MODE) return { definitions: DEMO_CHANNEL_DEFS, config: loadDemoStore().channelsConfig || {} };
    return request('/api/channels');
  },
  saveChannels: async (config) => {
    if (IS_DEMO_MODE) {
      const store = loadDemoStore();
      store.channelsConfig = config;
      saveDemoStore(store);
      return { saved: true, config };
    }
    return request('/api/channels', { method: 'PUT', body: JSON.stringify({ config }) });
  },
  testChannel: async (channelId, cfg) => {
    if (IS_DEMO_MODE) return { ok: true, demo: true };
    return request('/api/channels/test', { method: 'POST', body: JSON.stringify({ channelId, cfg }) });
  },
  getHostedAccount: async () => (IS_DEMO_MODE ? { isHosted: false } : request('/api/hosted/account')),
  addHostedDomain: (hostname) => request('/api/hosted/domains', { method: 'POST', body: JSON.stringify({ hostname }) }),
  deleteHostedDomain: (id) => request(`/api/hosted/domains/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  toggleBrandingAddon: (remove_branding) => request('/api/hosted/branding-addon', { method: 'POST', body: JSON.stringify({ remove_branding }) }),
  listPartnerClients: () => request('/api/partner/clients'),
  createPartnerClient: (domain, holder) => request('/api/partner/clients', { method: 'POST', body: JSON.stringify({ domain, holder }) }),
  impersonateClient: (domain, holder) => request('/api/partner/impersonate', { method: 'POST', body: JSON.stringify({ domain, holder }) }),
  exitImpersonation: () => request('/api/partner/exit-impersonation', { method: 'POST' }),
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseDate(iso) {
  if (!iso) return null;
  const normalized = typeof iso === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(iso) ? `${iso.replace(' ', 'T')}Z` : iso;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatRelativeTime(iso) {
  if (!iso) return 'Never';
  const date = parseDate(iso);
  if (!date) return iso;
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export async function copyText(text, showToast) {
  try {
    await navigator.clipboard.writeText(text);
    if (showToast) showToast('Copied to clipboard');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    if (showToast) showToast('Copied to clipboard');
  }
}
