import { db } from './db.js';
import { normalizeFormConfig } from '../core/schema.js';

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

export function seedIfEmpty(baseUrl = 'http://localhost:3840') {
  const existing = db.prepare('SELECT COUNT(*) AS c FROM forms').get().c;
  if (existing > 0) return;

  const initialForms = [
    {
      id: 'client-intake',
      slug: 'client-intake',
      name: 'Client Service Intake',
      client_name: 'Burra Care',
      created_at: hoursAgo(240),
      forwarded_count: 14,
      spam_count: 2,
      delivery_ok_count: 14,
      delivery_fail_count: 0,
      last_forwarded_at: hoursAgo(3),
      config: normalizeFormConfig({
        id: 'client-intake',
        slug: 'client-intake',
        name: 'Client Service Intake',
        config: {
          layout: 'classic',
          slug: 'client-intake',
          description: 'New participant referral and service intake.',
          submitLabel: 'Submit Intake',
          showProgressBar: true,
          fields: [
            { id: 'f_head1', name: 'heading_contact', type: 'heading', label: 'Participant Details', shrink: 'full' },
            { id: 'f_name', name: 'name', type: 'fullname', label: 'Participant Name', required: true, shrink: 'full' },
            { id: 'f_email', name: 'email', type: 'email', label: 'Email Address', placeholder: 'care@example.com.au', required: true, shrink: 'half' },
            { id: 'f_phone', name: 'phone', type: 'phone', label: 'Mobile Number', mask: '#### ### ###', placeholder: '0412 345 678', required: true, shrink: 'half' },
            { id: 'f_addr', name: 'address', type: 'address', label: 'Home Address', required: false, shrink: 'full' },
            { id: 'f_pb1', name: 'step_2', type: 'page_break', label: 'Service Needs' },
            { id: 'f_funding', name: 'funding_type', type: 'radio', label: 'Funding Type', options: ['NDIS Plan Managed', 'NDIS Self Managed', 'Private Fee'], allowOther: true, required: true, shrink: 'full' },
            { id: 'f_ndis', name: 'ndis_number', type: 'text', label: 'NDIS Number', mask: '#########', placeholder: '9-digit NDIS number', required: false, shrink: 'half' },
            { id: 'f_start', name: 'preferred_date', type: 'date', label: 'Preferred Start Date', required: false, shrink: 'half' },
            { id: 'f_notes', name: 'notes', type: 'textarea', label: 'Support Goals & Notes', placeholder: 'Share support preferences or goals...', required: true, shrink: 'full' },
            { id: 'f_sig', name: 'consent_signature', type: 'signature', label: 'Participant or Guardian Signature', required: true, shrink: 'full' },
          ],
          conditions: [
            { id: 'c_show_ndis', enabled: true, ifField: 'funding_type', operator: 'contains', value: 'NDIS', action: 'show', target: 'ndis_number' },
            { id: 'c_req_ndis', enabled: true, ifField: 'funding_type', operator: 'contains', value: 'NDIS', action: 'require', target: 'ndis_number' },
          ],
          thankYou: {
            mode: 'message',
            heading: 'Intake received',
            body: 'Thank you. Your referral has been forwarded securely to our intake coordinator.',
            redirectUrl: '',
            showFillAgain: true,
          },
          destinations: {
            email: { enabled: false, provider: 'resend', to: 'intake@example.com.au', subject: 'New Intake: {name}', attachPdf: true, attachUploads: true, hideEmptyFields: true },
            autoresponder: { enabled: false, emailField: 'email', subject: 'Intake received', body: 'Thanks {name}, our team has received your intake form.', attachPdf: false },
            webhooks: [
              { id: 'wh_local_sink_01', label: 'Local Webhook Sink', url: `${baseUrl}/api/webhook-sink`, format: 'generic', secret: 'af_sec_demo_9a4c7e12', enabled: true },
            ],
          },
        },
      }),
    },
    {
      id: 'quick-quote-card',
      slug: 'quick-quote-card',
      name: 'Fast Trade Quote (Card Mode)',
      client_name: 'Harbour Trades',
      created_at: hoursAgo(180),
      forwarded_count: 9,
      spam_count: 1,
      delivery_ok_count: 9,
      delivery_fail_count: 0,
      last_forwarded_at: hoursAgo(8),
      config: normalizeFormConfig({
        id: 'quick-quote-card',
        slug: 'quick-quote-card',
        name: 'Fast Trade Quote (Card Mode)',
        config: {
          layout: 'card',
          slug: 'quick-quote-card',
          description: 'Interactive one-question-at-a-time quote estimator.',
          submitLabel: 'Request Quote',
          showProgressBar: true,
          fields: [
            { id: 'q_service', name: 'service', type: 'dropdown', label: 'What do you need help with?', options: ['Emergency Repair', 'New Installation', 'Routine Maintenance'], required: true, shrink: 'full' },
            { id: 'q_postcode', name: 'postcode', type: 'text', label: 'Suburb Postcode', mask: '####', placeholder: '2010', required: true, shrink: 'full' },
            { id: 'q_name', name: 'name', type: 'text', label: 'Your Name', placeholder: 'Alex Mercer', required: true, shrink: 'full' },
            { id: 'q_email', name: 'email', type: 'email', label: 'Email Address', placeholder: 'alex@example.com.au', required: true, shrink: 'full' },
          ],
          conditions: [],
          thankYou: {
            mode: 'message',
            heading: 'Quote request sent',
            body: 'Thanks! We have forwarded your job request and will be in touch shortly.',
            redirectUrl: '',
            showFillAgain: true,
          },
          destinations: {
            email: { enabled: false, provider: 'resend', to: 'quotes@example.com.au', subject: 'Quote: {service} ({postcode})', attachPdf: true, attachUploads: true, hideEmptyFields: true },
            autoresponder: { enabled: false, emailField: 'email', subject: 'Quote request received', body: 'Thanks {name}, we will respond soon.', attachPdf: false },
            webhooks: [],
          },
        },
      }),
    },
  ];

  const stmt = db.prepare(`
    INSERT INTO forms (
      id, slug, name, client_name, theme_preset, email_recipients, allowed_origins, redirect_url,
      enable_honeypot, send_autoresponse, autoresponse_subject, autoresponse_body,
      rate_limit_per_hour, is_active, fields_json, config_json, submit_label, multi_step,
      forwarded_count, spam_count, delivery_ok_count, delivery_fail_count, last_forwarded_at, created_at
    ) VALUES (?, ?, ?, ?, 'teagee', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const f of initialForms) {
    const c = f.config;
    stmt.run(
      f.id,
      f.slug,
      f.name,
      f.client_name,
      c.destinations.email.to || '',
      c.security.allowedOrigins || '*',
      c.thankYou.redirectUrl || '',
      c.security.honeypot ? 1 : 0,
      c.destinations.autoresponder.enabled ? 1 : 0,
      c.destinations.autoresponder.subject || '',
      c.destinations.autoresponder.body || '',
      c.security.rateLimitPerHour || 120,
      JSON.stringify(c.fields),
      JSON.stringify(c),
      c.submitLabel,
      c.layout === 'card' || c.fields.some((fld) => fld.type === 'page_break') ? 1 : 0,
      f.forwarded_count,
      f.spam_count,
      f.delivery_ok_count,
      f.delivery_fail_count,
      f.last_forwarded_at,
      f.created_at
    );
  }
}
