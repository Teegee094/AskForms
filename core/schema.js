/**
 * Canonical AskForms P0 Form JSON Schema & Normalization
 * Covers 19 field types (Contact, Inputs, Structure), Classic & Card layouts,
 * Conditional Logic, Validation/Input Masks, Security, and Stateless Destinations.
 * Zero Node-only imports.
 */

import { hashSecret } from './crypto.js';

export const FIELD_TYPES = [
  // Contact
  { type: 'fullname', label: 'Full Name', group: 'contact', isInput: true, compound: true },
  { type: 'email', label: 'Email', group: 'contact', isInput: true },
  { type: 'phone', label: 'Phone', group: 'contact', isInput: true },
  { type: 'address', label: 'Address', group: 'contact', isInput: true, compound: true },

  // Core Inputs
  { type: 'text', label: 'Short Text', group: 'input', isInput: true },
  { type: 'textarea', label: 'Long Text', group: 'input', isInput: true },
  { type: 'number', label: 'Number', group: 'input', isInput: true },
  { type: 'dropdown', label: 'Dropdown', group: 'input', isInput: true, hasOptions: true },
  { type: 'radio', label: 'Single Choice', group: 'input', isInput: true, hasOptions: true },
  { type: 'checkbox_group', label: 'Multiple Choice', group: 'input', isInput: true, hasOptions: true },
  { type: 'checkbox', label: 'Single Checkbox', group: 'input', isInput: true },
  { type: 'date', label: 'Date Picker', group: 'input', isInput: true },
  { type: 'time', label: 'Time Picker', group: 'input', isInput: true },
  { type: 'file', label: 'File Upload', group: 'input', isInput: true },
  { type: 'signature', label: 'Signature Pad', group: 'input', isInput: true },

  // Survey
  { type: 'rating', label: 'Star Rating', group: 'survey', isInput: true },
  { type: 'scale', label: 'Scale Rating', group: 'survey', isInput: true },

  // Structure
  { type: 'heading', label: 'Heading', group: 'structure', isInput: false },
  { type: 'paragraph', label: 'Paragraph', group: 'structure', isInput: false },
  { type: 'divider', label: 'Divider', group: 'structure', isInput: false },
  { type: 'page_break', label: 'Page Break', group: 'structure', isInput: false },
];

export const VALID_FIELD_TYPE_SET = new Set(FIELD_TYPES.map((f) => f.type));

export const VALIDATION_PRESETS = [
  { id: 'none', label: 'None' },
  { id: 'alphabetic', label: 'Alphabetic (letters only)' },
  { id: 'alphanumeric', label: 'Alphanumeric' },
  { id: 'numeric', label: 'Numeric' },
  { id: 'currency', label: 'Currency' },
  { id: 'email', label: 'Email address' },
  { id: 'url', label: 'Website URL' },
  { id: 'regex', label: 'Custom Regex' },
];

export const STRUCTURE_TYPES = new Set(['heading', 'paragraph', 'divider', 'page_break']);

export function slugifySlug(input, fallback = 'form') {
  const cleaned = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function sanitizeFieldName(input, fallback = 'field') {
  const cleaned = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

export function normalizeField(raw = {}, idx = 0) {
  const rawType = String(raw.type || 'text').trim().toLowerCase();
  let type = rawType;
  let preset = raw.validation?.preset || 'none';

  if (rawType === 'select') type = 'dropdown';
  else if (rawType === 'tel') type = 'phone';
  else if (rawType === 'checklist') type = 'checkbox_group';
  else if (rawType === 'url') {
    type = 'text';
    if (preset === 'none') preset = 'url';
  }
  if (!VALID_FIELD_TYPE_SET.has(type)) {
    type = 'text';
  }

  let shrink = raw.shrink || (raw.half ? 'half' : 'full');
  if (!['full', 'half', 'third'].includes(shrink)) shrink = 'full';

  const defaultLabelMap = {
    fullname: 'Full name',
    email: 'Email address',
    phone: 'Phone number',
    address: 'Address',
    text: 'Short text',
    textarea: 'Details',
    number: 'Number',
    dropdown: 'Select an option',
    radio: 'Choose one',
    checkbox_group: 'Select all that apply',
    checkbox: 'I agree to proceed',
    date: 'Preferred date',
    time: 'Preferred time',
    file: 'Upload attachment',
    signature: 'Signature',
    rating: 'Overall rating',
    scale: 'How likely are you to recommend us?',
    heading: 'Section heading',
    paragraph: 'Supporting instructions or context for respondents.',
    divider: 'Divider',
    page_break: 'Next page',
  };

  const label = String(raw.label ?? defaultLabelMap[type] ?? `Field ${idx + 1}`).trim();
  const baseName = sanitizeFieldName(raw.name || label, `${type}_${idx + 1}`);
  const hasOptions = type === 'dropdown' || type === 'radio' || type === 'checkbox_group';
  const options = hasOptions
    ? (Array.isArray(raw.options)
        ? raw.options
        : String(raw.options || 'Option 1, Option 2, Option 3').split(',')
      )
        .map((o) => String(o).trim())
        .filter(Boolean)
    : [];

  return {
    id: String(raw.id || `fld_${idx + 1}_${baseName.slice(0, 12)}`),
    name: baseName,
    type,
    label,
    sublabel: String(raw.sublabel || ''),
    placeholder: String(raw.placeholder || ''),
    defaultValue: String(raw.defaultValue || ''),
    hoverText: String(raw.hoverText ?? '').trim(),
    required: STRUCTURE_TYPES.has(type) ? false : Boolean(raw.required),
    readOnly: Boolean(raw.readOnly),
    hidden: Boolean(raw.hidden),
    shrink,
    options,
    allowOther: Boolean(raw.allowOther),
    spreadColumns: [1, 2, 3].includes(Number(raw.spreadColumns)) ? Number(raw.spreadColumns) : 1,
    scaleMax: Math.max(3, Math.min(10, Number(raw.scaleMax) || 5)),
    scaleMinLabel: String(raw.scaleMinLabel ?? 'Not at all').trim(),
    scaleMaxLabel: String(raw.scaleMaxLabel ?? 'Extremely').trim(),
    validation: {
      preset,
      pattern: String(raw.validation?.pattern || ''),
      minLength: raw.validation?.minLength !== undefined && raw.validation?.minLength !== '' && raw.validation?.minLength !== null ? Number(raw.validation.minLength) : null,
      maxLength: raw.validation?.maxLength !== undefined && raw.validation?.maxLength !== '' && raw.validation?.maxLength !== null ? Number(raw.validation.maxLength) : null,
      min: raw.validation?.min !== undefined && raw.validation?.min !== '' && raw.validation?.min !== null ? Number(raw.validation.min) : null,
      max: raw.validation?.max !== undefined && raw.validation?.max !== '' && raw.validation?.max !== null ? Number(raw.validation.max) : null,
    },
    mask: String(raw.mask || ''),
    fileAccept: String(raw.fileAccept || ''),
    fileMaxMb: Math.max(1, Math.min(25, Number(raw.fileMaxMb) || 5)),
    content: String(raw.content || (type === 'paragraph' ? label : '')),
  };
}

export function migrateLegacyFields(fields = []) {
  if (!Array.isArray(fields) || fields.length === 0) return [];
  const usedNames = new Set();
  return fields.map((f, idx) => {
    const norm = normalizeField(f, idx);
    let candidate = norm.name;
    let suffix = 2;
    while (usedNames.has(candidate)) {
      candidate = `${norm.name}_${suffix}`;
      suffix += 1;
    }
    usedNames.add(candidate);
    norm.name = candidate;
    return norm;
  });
}

export const DEFAULT_FIELDS = migrateLegacyFields([
  { name: 'name', label: 'Full name', type: 'fullname', required: true, shrink: 'full' },
  { name: 'email', label: 'Email address', type: 'email', placeholder: 'alex@company.com.au', required: true, shrink: 'half' },
  { name: 'phone', label: 'Phone number', type: 'phone', placeholder: '0400 000 000', required: false, shrink: 'half' },
  { name: 'topic', label: 'Enquiry type', type: 'dropdown', options: ['General Enquiry', 'Request a Quote', 'Book a Consultation', 'Support'], required: true, shrink: 'full' },
  { name: 'message', label: 'How can we help?', type: 'textarea', placeholder: 'Tell us a little about what you need...', required: true, shrink: 'full' },
]);

export function normalizeCondition(raw = {}, idx = 0) {
  const validOps = new Set(['equals', 'not_equals', 'contains', 'not_contains', 'empty', 'not_empty', 'gt', 'lt']);
  const validActions = new Set(['show', 'hide', 'require', 'unrequire', 'skip_page', 'redirect', 'thank_you', 'route_email', 'route_webhook']);
  const op = validOps.has(raw.operator) ? raw.operator : raw.match === 'contains' ? 'contains' : 'equals';
  const action = validActions.has(raw.action)
    ? raw.action
    : /^https?:\/\//i.test(String(raw.target || ''))
    ? 'route_webhook'
    : String(raw.target || '').includes('@')
    ? 'route_email'
    : 'show';

  return {
    id: String(raw.id || `cond_${idx + 1}`),
    enabled: raw.enabled !== false,
    ifField: String(raw.ifField || raw.field || '').trim(),
    operator: op,
    value: String(raw.value ?? ''),
    action,
    target: String(raw.target ?? '').trim(),
  };
}

export function normalizeFormConfig(formRow = {}, legacyWebhooks = []) {
  let rawCfg = {};
  if (formRow.config && typeof formRow.config === 'object') {
    rawCfg = formRow.config;
  } else if (typeof formRow.config_json === 'string' && formRow.config_json.trim()) {
    try {
      const parsed = JSON.parse(formRow.config_json);
      if (parsed && typeof parsed === 'object') rawCfg = parsed;
    } catch {}
  }

  let legacyFields = [];
  if (Array.isArray(formRow.fields) && formRow.fields.length > 0) {
    legacyFields = formRow.fields;
  } else if (typeof formRow.fields_json === 'string' && formRow.fields_json.trim()) {
    try {
      const parsed = JSON.parse(formRow.fields_json);
      if (Array.isArray(parsed)) legacyFields = parsed;
    } catch {}
  }

  const rawFields = Array.isArray(rawCfg.fields) && rawCfg.fields.length > 0
    ? rawCfg.fields
    : legacyFields.length > 0
    ? legacyFields
    : DEFAULT_FIELDS;

  // Preserve legacy multi_step if explicit page_break not yet inserted
  let fields = migrateLegacyFields(rawFields);
  if (formRow.multi_step && !rawCfg.layout && !fields.some((f) => f.type === 'page_break') && fields.length > 2) {
    const splitAt = Math.ceil(fields.length / 2);
    fields = [
      ...fields.slice(0, splitAt),
      normalizeField({ type: 'page_break', label: 'Step 2' }, splitAt),
      ...fields.slice(splitAt),
    ];
  }

  const layout = rawCfg.layout === 'card' ? 'card' : 'classic';
  const slug = slugifySlug(rawCfg.slug || formRow.slug || formRow.id || 'form');

  const rawConditions = Array.isArray(rawCfg.conditions)
    ? rawCfg.conditions
    : Array.isArray(formRow.routing_rules)
    ? formRow.routing_rules
    : [];

  const legacyEmailTo = String(formRow.email_recipients || '').trim();
  const rawEmail = rawCfg.destinations?.email || {};
  const emailProvider = ['resend', 'postmark', 'smtp_relay'].includes(rawEmail.provider) ? rawEmail.provider : 'resend';

  const rawAuto = rawCfg.destinations?.autoresponder || {};
  const rawWebhooks = Array.isArray(rawCfg.destinations?.webhooks)
    ? rawCfg.destinations.webhooks
    : Array.isArray(legacyWebhooks)
    ? legacyWebhooks.map((w, idx) => ({
        id: w.id || `wh_${idx + 1}`,
        label: w.label || 'Webhook',
        url: w.target_url || w.url || '',
        format: w.format || 'generic',
        secret: w.secret_key || w.secret || '',
        enabled: w.is_active !== 0 && w.enabled !== false,
      }))
    : [];

  const redirectUrl = String(rawCfg.thankYou?.redirectUrl ?? formRow.redirect_url ?? '').trim();
  const rowActive = formRow.is_active !== 0 && formRow.is_active !== false;
  const rawStatus = rawCfg.status && typeof rawCfg.status === 'object' ? rawCfg.status : {};
  const validStatusStates = new Set(['active', 'paused', 'disable_on_date', 'disable_at_limit']);
  const statusState = validStatusStates.has(rawStatus.state)
    ? rawStatus.state
    : rowActive
    ? 'active'
    : 'paused';
  const rawDesign = rawCfg.design && typeof rawCfg.design === 'object' ? rawCfg.design : {};

  return {
    layout,
    slug,
    description: String(rawCfg.description || ''),
    submitLabel: String(rawCfg.submitLabel || formRow.submit_label || 'Send enquiry').trim() || 'Send enquiry',
    reviewGateUrl: String(rawCfg.reviewGateUrl ?? formRow.review_gate_url ?? '').trim(),
    showProgressBar: rawCfg.showProgressBar !== false,
    reviewBeforeSubmit: Boolean(rawCfg.reviewBeforeSubmit),
    status: {
      state: statusState,
      disableAt: String(rawStatus.disableAt || '').trim(),
      maxSubmissions: rawStatus.maxSubmissions ? Math.max(1, Number(rawStatus.maxSubmissions) || 100) : null,
      pausedMessage: String(rawStatus.pausedMessage || 'This form is currently closed and not accepting new responses.').trim(),
    },
    design: {
      headerColor: String(rawDesign.headerColor || '').trim(),
      headerTextColor: String(rawDesign.headerTextColor || '').trim(),
      bgColor: String(rawDesign.bgColor || '').trim(),
      surfaceColor: String(rawDesign.surfaceColor || '').trim(),
      fieldColor: String(rawDesign.fieldColor || '').trim(),
      accentColor: String(rawDesign.accentColor || '').trim(),
      accentTextColor: String(rawDesign.accentTextColor || '').trim(),
      brandPalette: Array.isArray(rawDesign.brandPalette)
        ? rawDesign.brandPalette.map((c) => String(c || '').trim()).filter((c) => /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 8)
        : [],
      fontPreset: String(rawDesign.fontPreset || '').trim(),
      headingWeight: ['600', '700', '800'].includes(String(rawDesign.headingWeight || '')) ? String(rawDesign.headingWeight) : '',
      typeScale: ['compact', 'standard', 'comfortable'].includes(rawDesign.typeScale) ? rawDesign.typeScale : '',
      radiusPreset: String(rawDesign.radiusPreset || '').trim(),
      inputStyle: ['outlined', 'filled', 'underline'].includes(rawDesign.inputStyle) ? rawDesign.inputStyle : '',
      fieldRadius: ['sharp', 'soft', 'rounded'].includes(rawDesign.fieldRadius) ? rawDesign.fieldRadius : '',
      fieldDensity: ['compact', 'standard', 'spacious'].includes(rawDesign.fieldDensity) ? rawDesign.fieldDensity : '',
      buttonShape: ['sharp', 'rounded', 'pill'].includes(rawDesign.buttonShape) ? rawDesign.buttonShape : '',
      buttonStyle: ['solid', 'outline', 'soft'].includes(rawDesign.buttonStyle) ? rawDesign.buttonStyle : '',
      buttonWidth: ['full', 'auto'].includes(rawDesign.buttonWidth) ? rawDesign.buttonWidth : '',
      labelAlign: rawDesign.labelAlign === 'left' ? 'left' : 'top',
      formWidth: ['compact', 'standard', 'wide'].includes(rawDesign.formWidth) ? rawDesign.formWidth : 'standard',
      logoUrl: String(rawDesign.logoUrl || '').trim(),
      customCss: String(rawDesign.customCss || '').slice(0, 6000),
      websiteScan:
        rawDesign.websiteScan && typeof rawDesign.websiteScan === 'object'
          ? {
              url: String(rawDesign.websiteScan.url || '').trim().slice(0, 300),
              brand_name: String(rawDesign.websiteScan.brand_name || '').trim().slice(0, 120),
              logo_url: String(rawDesign.websiteScan.logo_url || '').trim().slice(0, 1200),
              logo_candidates: Array.isArray(rawDesign.websiteScan.logo_candidates)
                ? rawDesign.websiteScan.logo_candidates
                    .slice(0, 6)
                    .map((c) => ({
                      url: String(c?.url || '').trim().slice(0, 1200),
                      source: String(c?.source || '').trim().slice(0, 60),
                    }))
                    .filter((c) => c.url)
                : [],
              palette: Array.isArray(rawDesign.websiteScan.palette)
                ? rawDesign.websiteScan.palette
                    .map((c) => String(c || '').trim())
                    .filter((c) => /^#[0-9a-fA-F]{6}$/.test(c))
                    .slice(0, 8)
                : [],
              header_color: String(rawDesign.websiteScan.header_color || '').trim(),
              header_text_color: String(rawDesign.websiteScan.header_text_color || '').trim(),
              accent_color: String(rawDesign.websiteScan.accent_color || '').trim(),
              accent_text_color: String(rawDesign.websiteScan.accent_text_color || '').trim(),
              field_color: String(rawDesign.websiteScan.field_color || '').trim(),
              surface_color: String(rawDesign.websiteScan.surface_color || '').trim(),
              bg_color: String(rawDesign.websiteScan.bg_color || '').trim(),
              font_preset: String(rawDesign.websiteScan.font_preset || '').trim(),
              radius_preset: String(rawDesign.websiteScan.radius_preset || '').trim(),
              button_shape: String(rawDesign.websiteScan.button_shape || '').trim(),
              field_radius: String(rawDesign.websiteScan.field_radius || '').trim(),
            }
          : null,
    },
    fields,
    conditions: rawConditions.map(normalizeCondition).filter((c) => c.ifField || c.target),
    thankYou: {
      mode: rawCfg.thankYou?.mode === 'redirect' || (!rawCfg.thankYou?.mode && redirectUrl) ? 'redirect' : 'message',
      heading: String(rawCfg.thankYou?.heading || 'Submission received'),
      body: String(rawCfg.thankYou?.body || 'Thank you for your response. Your details have been forwarded directly to our team.'),
      redirectUrl,
      showFillAgain: rawCfg.thankYou?.showFillAgain !== false,
    },
    security: {
      passwordEnabled: Boolean(rawCfg.security?.passwordEnabled && rawCfg.security?.passwordHash),
      passwordHash: String(rawCfg.security?.passwordHash || ''),
      honeypot: rawCfg.security?.honeypot !== undefined ? Boolean(rawCfg.security.honeypot) : formRow.enable_honeypot !== 0,
      turnstileSiteKey: String(rawCfg.security?.turnstileSiteKey ?? formRow.turnstile_site_key ?? '').trim(),
      turnstileSecretKey: String(rawCfg.security?.turnstileSecretKey ?? formRow.turnstile_secret_key ?? '').trim(),
      allowedOrigins: String(rawCfg.security?.allowedOrigins ?? formRow.allowed_origins ?? '*').trim() || '*',
      rateLimitPerHour: Math.max(1, Number(rawCfg.security?.rateLimitPerHour ?? formRow.rate_limit_per_hour) || 120),
    },
    destinations: {
      email: {
        enabled: rawEmail.enabled !== undefined ? Boolean(rawEmail.enabled) : Boolean(legacyEmailTo),
        provider: emailProvider,
        apiKey: String(rawEmail.apiKey || ''),
        smtpRelayUrl: String(rawEmail.smtpRelayUrl || ''),
        from: String(rawEmail.from || ''),
        to: String(rawEmail.to ?? legacyEmailTo),
        cc: String(rawEmail.cc || ''),
        subject: String(rawEmail.subject || 'New submission: {form_name}'),
        attachPdf: rawEmail.attachPdf !== false,
        attachUploads: rawEmail.attachUploads !== false,
        hideEmptyFields: rawEmail.hideEmptyFields !== false,
      },
      autoresponder: {
        enabled: rawAuto.enabled !== undefined ? Boolean(rawAuto.enabled) : Boolean(formRow.send_autoresponse),
        emailField: String(rawAuto.emailField || 'email'),
        subject: String(rawAuto.subject || formRow.autoresponse_subject || 'We received your enquiry'),
        body: String(rawAuto.body || formRow.autoresponse_body || 'Thank you for getting in touch. We have received your response.'),
        attachPdf: Boolean(rawAuto.attachPdf),
      },
      webhooks: rawWebhooks
        .map((w, idx) => ({
          id: String(w.id || `wh_${idx + 1}`),
          label: String(w.label || 'Webhook').trim() || 'Webhook',
          url: String(w.url || w.target_url || '').trim(),
          format: String(w.format || 'generic').toLowerCase(),
          secret: String(w.secret || w.secret_key || '').trim(),
          enabled: w.enabled !== false,
        }))
        .filter((w) => w.url),
    },
  };
}

/**
 * Safe config sent to the Admin Dashboard API (never exposes passwordHash or Turnstile secret).
 */
export function sanitizeConfigForAdmin(config) {
  return {
    ...config,
    security: {
      passwordEnabled: Boolean(config.security?.passwordEnabled && config.security?.passwordHash),
      honeypot: Boolean(config.security?.honeypot),
      turnstileSiteKey: config.security?.turnstileSiteKey || '',
      hasTurnstileSecret: Boolean(config.security?.turnstileSecretKey),
      allowedOrigins: config.security?.allowedOrigins || '*',
      rateLimitPerHour: config.security?.rateLimitPerHour || 120,
    },
    destinations: {
      ...config.destinations,
      email: {
        ...config.destinations.email,
        apiKey: '',
        hasApiKey: Boolean(config.destinations.email?.apiKey),
      },
    },
  };
}

/**
 * Minimal safe config embedded in public HTML /embed & /f/:slug pages (zero secrets or destinations).
 */
export function buildPublicFormConfig(config) {
  return {
    layout: config.layout,
    slug: config.slug,
    description: config.description,
    submitLabel: config.submitLabel,
    reviewGateUrl: config.reviewGateUrl,
    showProgressBar: config.showProgressBar,
    reviewBeforeSubmit: Boolean(config.reviewBeforeSubmit),
    status: config.status || { state: 'active', disableAt: '', maxSubmissions: null, pausedMessage: '' },
    design: config.design || {},
    fields: config.fields,
    conditions: (config.conditions || []).filter(
      (c) => c.enabled && ['show', 'hide', 'require', 'unrequire', 'skip_page', 'redirect', 'thank_you'].includes(c.action)
    ),
    thankYou: config.thankYou,
    security: {
      passwordEnabled: Boolean(config.security?.passwordEnabled && config.security?.passwordHash),
      honeypot: Boolean(config.security?.honeypot),
      turnstileSiteKey: config.security?.turnstileSiteKey || '',
    },
  };
}

/**
 * Merge incoming partial or full form updates cleanly while preserving stored secrets
 * (passwordHash, email API key, Turnstile secret) unless explicitly replaced or cleared.
 */
export async function mergeFormConfigUpdate(existingConfig, body = {}, fallbackName = 'Form') {
  const base = existingConfig || normalizeFormConfig({ name: fallbackName });
  const incoming = body.config && typeof body.config === 'object' ? body.config : {};

  const mergedRaw = {
    ...base,
    ...incoming,
    slug: body.slug !== undefined ? slugifySlug(body.slug, base.slug) : incoming.slug ? slugifySlug(incoming.slug, base.slug) : base.slug,
    submitLabel: body.submit_label !== undefined ? String(body.submit_label).trim() || 'Send enquiry' : incoming.submitLabel || base.submitLabel,
    reviewGateUrl: body.review_gate_url !== undefined ? String(body.review_gate_url).trim() : incoming.reviewGateUrl ?? base.reviewGateUrl,
    status: {
      ...(base.status || {}),
      ...(incoming.status || {}),
      ...(body.is_active !== undefined && !incoming.status?.state
        ? { state: body.is_active ? 'active' : 'paused' }
        : {}),
    },
    design: {
      ...(base.design || {}),
      ...(incoming.design || {}),
    },
    fields: Array.isArray(incoming.fields)
      ? incoming.fields
      : Array.isArray(body.fields)
      ? body.fields
      : base.fields,
    conditions: Array.isArray(incoming.conditions)
      ? incoming.conditions
      : Array.isArray(body.routing_rules)
      ? body.routing_rules
      : base.conditions,
    thankYou: {
      ...base.thankYou,
      ...(incoming.thankYou || {}),
      ...(body.redirect_url !== undefined
        ? {
            redirectUrl: String(body.redirect_url || '').trim(),
            mode: String(body.redirect_url || '').trim() ? 'redirect' : 'message',
          }
        : {}),
    },
    security: {
      ...base.security,
      ...(incoming.security || {}),
      ...(body.enable_honeypot !== undefined ? { honeypot: Boolean(body.enable_honeypot) } : {}),
      ...(body.allowed_origins !== undefined ? { allowedOrigins: String(body.allowed_origins || '*').trim() || '*' } : {}),
      ...(body.rate_limit_per_hour !== undefined ? { rateLimitPerHour: Math.max(1, Number(body.rate_limit_per_hour) || 120) } : {}),
      ...(body.turnstile_site_key !== undefined ? { turnstileSiteKey: String(body.turnstile_site_key || '').trim() } : {}),
      ...(body.turnstile_secret_key !== undefined ? { turnstileSecretKey: String(body.turnstile_secret_key || '').trim() } : {}),
    },
    destinations: {
      ...base.destinations,
      ...(incoming.destinations || {}),
      email: {
        ...base.destinations?.email,
        ...(incoming.destinations?.email || {}),
        ...(body.email_recipients !== undefined
          ? {
              to: String(body.email_recipients || '').trim(),
              enabled: incoming.destinations?.email?.enabled ?? Boolean(String(body.email_recipients || '').trim()),
            }
          : {}),
      },
      autoresponder: {
        ...base.destinations?.autoresponder,
        ...(incoming.destinations?.autoresponder || {}),
        ...(body.send_autoresponse !== undefined ? { enabled: Boolean(body.send_autoresponse) } : {}),
        ...(body.autoresponse_subject !== undefined ? { subject: String(body.autoresponse_subject || '').trim() } : {}),
        ...(body.autoresponse_body !== undefined ? { body: String(body.autoresponse_body || '').trim() } : {}),
      },
      webhooks: Array.isArray(incoming.destinations?.webhooks) ? incoming.destinations.webhooks : base.destinations?.webhooks || [],
    },
  };

  if (body.multi_step && !incoming.layout && !(mergedRaw.fields || []).some((f) => f.type === 'page_break')) {
    mergedRaw.layout = 'classic';
  }

  // Preserve or update password hash safely
  const newFormPw = String(body.new_form_password ?? incoming.security?.newPassword ?? '').trim();
  if (newFormPw) {
    mergedRaw.security.passwordHash = await hashSecret(newFormPw);
    mergedRaw.security.passwordEnabled = true;
  } else if (incoming.security?.passwordEnabled === false || body.clear_form_password) {
    mergedRaw.security.passwordHash = '';
    mergedRaw.security.passwordEnabled = false;
  } else {
    mergedRaw.security.passwordHash = base.security?.passwordHash || '';
    mergedRaw.security.passwordEnabled = Boolean(mergedRaw.security.passwordHash && (incoming.security?.passwordEnabled ?? base.security?.passwordEnabled));
  }

  // Preserve email API key & Turnstile secret unless explicitly replaced or cleared
  if (body.clear_email_api_key || incoming.destinations?.email?.clearApiKey) {
    mergedRaw.destinations.email.apiKey = '';
  } else if (!String(mergedRaw.destinations.email.apiKey || '').trim()) {
    mergedRaw.destinations.email.apiKey = base.destinations?.email?.apiKey || '';
  }

  if (!String(mergedRaw.security.turnstileSecretKey || '').trim() && !body.clear_turnstile_secret) {
    mergedRaw.security.turnstileSecretKey = base.security?.turnstileSecretKey || '';
  }

  return normalizeFormConfig({
    id: base.slug,
    is_active: mergedRaw.status?.state === 'paused' ? 0 : 1,
    name: body.name || fallbackName,
    config: mergedRaw,
  });
}

