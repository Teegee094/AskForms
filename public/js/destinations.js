import { escapeHtml } from '../api.js?v=16';
import { icons } from '../icons.js?v=7';
import { GOOGLE_SHEETS_APPS_SCRIPT } from './catalog.js?v=2';

const WEBHOOK_PRESETS = [
  {
    key: 'generic',
    label: 'Custom / HMAC Webhook',
    sub: 'JSON + X-AskForms-Signature',
    desc: 'Forward submissions to any HTTPS endpoint with HMAC-SHA256 signing and automatic retries.',
    format: 'generic',
    placeholder: 'https://api.yoursite.com/webhooks/askforms',
    icon: icons.webhook,
  },
  {
    key: 'sheets',
    label: 'Google Sheets',
    sub: 'Apps Script Web App',
    desc: 'Append every form response directly as a new spreadsheet row via a zero-cost Apps Script webhook.',
    format: 'sheets',
    placeholder: 'https://script.google.com/macros/s/.../exec',
    icon: icons.table,
  },
  {
    key: 'automation',
    label: 'Make / Zapier / n8n',
    sub: 'Automation Catch Hook',
    desc: 'Trigger Make scenarios, Zapier Zaps, or n8n workflows instantaneously with clean field JSON.',
    format: 'generic',
    defaultLabel: 'Make / Zapier / n8n',
    placeholder: 'https://hook.us1.make.com/...',
    icon: icons.logic,
  },
  {
    key: 'slack',
    label: 'Slack',
    sub: 'Incoming Block Webhook',
    desc: 'Post formatted enquiry summaries straight into your team Slack channel.',
    format: 'slack',
    placeholder: 'Paste your Slack incoming webhook URL',
    icon: icons.chat,
  },
  {
    key: 'discord',
    label: 'Discord',
    sub: 'Channel Embed Webhook',
    desc: 'Deliver rich embed cards to any Discord server channel with field breakdowns.',
    format: 'discord',
    placeholder: 'Paste your Discord channel webhook URL',
    icon: icons.chat,
  },
  {
    key: 'teams',
    label: 'Microsoft Teams',
    sub: 'MessageCard Connector',
    desc: 'Send structured MessageCard alerts into a Microsoft Teams channel.',
    format: 'teams',
    placeholder: 'Paste your Microsoft Teams connector URL',
    icon: icons.chat,
  },
  {
    key: 'telegram',
    label: 'Telegram',
    sub: 'Bot Message Webhook',
    desc: 'Route concise form alert messages to a Telegram bot webhook endpoint.',
    format: 'telegram',
    placeholder: 'Paste your Telegram bot webhook URL',
    icon: icons.send,
  },
];

function renderInlineTestBtn(testKey, testStatuses = {}, disabled = false) {
  const st = testStatuses[testKey];
  if (st?.state === 'running') {
    return `<button type="button" class="btn btn-sm btn-secondary" disabled>Testing...</button>`;
  }
  if (st?.state === 'ok') {
    const title = st.summary || 'Test succeeded';
    return `<button type="button" class="btn btn-sm btn-test-ok" data-test-dest="${escapeHtml(testKey)}" title="${escapeHtml(title)}">&#10003; OK</button>`;
  }
  if (st?.state === 'fail') {
    const title = st.error || 'Delivery test failed';
    return `<button type="button" class="btn btn-sm btn-test-fail" data-test-dest="${escapeHtml(testKey)}" title="${escapeHtml(title)}">Failed</button>`;
  }
  return `<button type="button" class="btn btn-sm btn-ghost" data-test-dest="${escapeHtml(testKey)}" ${disabled ? 'disabled' : ''}>Test</button>`;
}

export function renderDestinationsTab(f, state) {
  const cfg = state.builderConfig || f.config || {};
  const dest = cfg.destinations || {};
  const email = dest.email || {};
  const auto = dest.autoresponder || {};
  const webhooks = Array.isArray(dest.webhooks) ? dest.webhooks : [];
  const testStatuses = state.testStatuses || {};

  // Match configured webhooks to preset tiles without hiding extras
  const matchedIndices = new Set();
  const presetAssignments = WEBHOOK_PRESETS.map((preset) => {
    const idx = webhooks.findIndex((w, i) => {
      if (matchedIndices.has(i)) return false;
      const fmt = String(w.format || 'generic').toLowerCase();
      const lbl = String(w.label || '').toLowerCase();
      if (preset.key === 'automation') {
        return fmt === 'generic' && /make|zapier|n8n|automation/.test(lbl);
      }
      if (preset.key === 'generic') {
        return fmt === 'generic' && !/make|zapier|n8n|automation/.test(lbl);
      }
      return fmt === preset.key;
    });
    if (idx >= 0) matchedIndices.add(idx);
    return { preset, hook: idx >= 0 ? webhooks[idx] : null, hookIndex: idx };
  });

  const extraHooks = webhooks
    .map((hook, idx) => ({ hook, idx }))
    .filter(({ idx }) => !matchedIndices.has(idx));

  const emailActive = Boolean(email.enabled && email.to);
  const autoActive = Boolean(auto.enabled);
  const providerLabel = email.provider === 'postmark' ? 'Postmark' : email.provider === 'smtp_relay' ? 'SMTP Relay' : 'Resend';

  const channelsMap = state.channelsConfig || {};
  const enabledGlobalCount = Object.values(channelsMap).filter((c) => c && c.enabled).length;

  const tilesHtml = [
    `<article class="tile-card">
      <div class="tile-head">
        <div class="tile-head-left">
          <div class="tile-icon-well">${icons.mail}</div>
          <div class="tile-title-wrap">
            <div class="tile-title">Email Notification</div>
            <div class="tile-sub">${escapeHtml(providerLabel)} | ${email.attachPdf !== false ? 'PDF summary attached' : 'Summary only'}</div>
          </div>
        </div>
        <span class="tag ${emailActive ? 'tag-success' : ''}">${emailActive ? 'Active' : 'Off'}</span>
      </div>
      <p class="tile-desc">${email.to ? `To: ${escapeHtml(email.to)}` : 'Forward each submission by email with a generated PDF summary and uploaded files.'}</p>
      <div class="tile-footer">
        <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="email">Configure</button>
        ${renderInlineTestBtn('email', testStatuses, !email.to)}
      </div>
    </article>`,

    `<article class="tile-card">
      <div class="tile-head">
        <div class="tile-head-left">
          <div class="tile-icon-well">${icons.send}</div>
          <div class="tile-title-wrap">
            <div class="tile-title">Autoresponder</div>
            <div class="tile-sub">Field: {${escapeHtml(auto.emailField || 'email')}}</div>
          </div>
        </div>
        <span class="tag ${autoActive ? 'tag-success' : ''}">${autoActive ? 'Active' : 'Off'}</span>
      </div>
      <p class="tile-desc">${autoActive ? `Subject: ${escapeHtml(auto.subject || 'We received your enquiry')}` : 'Send an automatic confirmation reply to visitors immediately after submit.'}</p>
      <div class="tile-footer">
        <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="autoresponder">Configure</button>
        <span class="tag">Instant reply</span>
      </div>
    </article>`,

    ...presetAssignments.map(({ preset, hook, hookIndex }) => {
      const configured = Boolean(hook && hook.url);
      const active = Boolean(configured && hook.enabled !== false);
      const testKey = hook ? `webhook:${hook.id}` : '';
      return `
        <article class="tile-card">
          <div class="tile-head">
            <div class="tile-head-left">
              <div class="tile-icon-well">${preset.icon}</div>
              <div class="tile-title-wrap">
                <div class="tile-title">${escapeHtml(preset.label)}</div>
                <div class="tile-sub">${escapeHtml(configured ? (hook.label || preset.sub) : preset.sub)}</div>
              </div>
            </div>
            <span class="tag ${active ? 'tag-success' : ''}">${active ? 'Active' : configured ? 'Paused' : 'Off'}</span>
          </div>
          <p class="tile-desc">${configured ? escapeHtml(hook.url) : escapeHtml(preset.desc)}</p>
          <div class="tile-footer">
            <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="${configured ? `webhook:${hookIndex}` : `preset:${preset.key}`}">${configured ? 'Configure' : 'Connect'}</button>
            ${configured ? renderInlineTestBtn(testKey, testStatuses, false) : ''}
          </div>
        </article>
      `;
    }),

    ...extraHooks.map(({ hook, idx }) => {
      const active = hook.enabled !== false;
      const testKey = `webhook:${hook.id}`;
      return `
        <article class="tile-card">
          <div class="tile-head">
            <div class="tile-head-left">
              <div class="tile-icon-well">${icons.webhook}</div>
              <div class="tile-title-wrap">
                <div class="tile-title">${escapeHtml(hook.label || 'Custom Webhook')}</div>
                <div class="tile-sub">${escapeHtml((hook.format || 'generic').toUpperCase())} webhook</div>
              </div>
            </div>
            <span class="tag ${active ? 'tag-success' : ''}">${active ? 'Active' : 'Paused'}</span>
          </div>
          <p class="tile-desc">${escapeHtml(hook.url)}</p>
          <div class="tile-footer">
            <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="webhook:${idx}">Configure</button>
            ${renderInlineTestBtn(testKey, testStatuses, false)}
          </div>
        </article>
      `;
    }),

    `<article class="tile-card">
      <div class="tile-head">
        <div class="tile-head-left">
          <div class="tile-icon-well">${icons.bell}</div>
          <div class="tile-title-wrap">
            <div class="tile-title">Global Alert Channels</div>
            <div class="tile-sub">Workspace-wide notifications</div>
          </div>
        </div>
        <span class="tag ${enabledGlobalCount > 0 ? 'tag-success' : ''}">${enabledGlobalCount} enabled</span>
      </div>
      <p class="tile-desc">Configure workspace alerts across Slack, Discord, Gotify, Ntfy, WhatsApp, and Push endpoints.</p>
      <div class="tile-footer">
        <button type="button" class="btn btn-secondary btn-sm" data-nav="channels">Open Channels</button>
      </div>
    </article>`,
  ];

  return `
    <div class="toolbar-row">
      <div class="toolbar-group">
        <span class="tag tag-accent">Zero Storage</span>
        <span style="font-size:13px;color:var(--ink-muted);">Validated payloads dispatch live to enabled targets, then are immediately discarded.</span>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn-primary btn-sm" data-open-dest-drawer="preset:generic">${icons.plus} Add Webhook</button>
      </div>
    </div>
    <div class="tile-grid">${tilesHtml.join('')}</div>
  `;
}

export function renderDestinationDrawer(drawerCtx = {}, formConfig = {}, workspace = {}) {
  const fields = Array.isArray(formConfig.fields) ? formConfig.fields : [];
  const inputFields = fields.filter((fld) => !['heading', 'paragraph', 'divider', 'page_break'].includes(fld.type));
  const dest = formConfig.destinations || {};

  if (drawerCtx.kind === 'email') {
    const email = drawerCtx.draft || dest.email || {};
    const provider = ['resend', 'postmark', 'smtp_relay'].includes(email.provider) ? email.provider : 'resend';
    const tokenChips = ['name', 'email', ...inputFields.map((fld) => fld.name).filter((n) => n !== 'name' && n !== 'email')].slice(0, 6);

    return `
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">Email Notification</h2>
          <p class="drawer-subtitle">Pass-through email delivery with PDF and upload attachments.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
      </div>
      <form id="drawer-dest-email-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
        <div class="drawer-body">
          <div class="toggle-row" style="padding-top:0;">
            <div>
              <div class="cell-primary">Enable email notifications</div>
              <div class="cell-secondary">Dispatch submission summaries on every valid submit.</div>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" name="enabled" ${email.enabled ? 'checked' : ''} />
              <span class="toggle-track"></span>
            </label>
          </div>

          <div class="form-grid-2" style="margin-top:16px;">
            <div class="field-group">
              <label class="field-label" for="dest-email-provider">Email Provider</label>
              <select class="select" id="dest-email-provider" name="provider" data-dest-refresh="email">
                <option value="resend" ${provider === 'resend' ? 'selected' : ''}>Resend API</option>
                <option value="postmark" ${provider === 'postmark' ? 'selected' : ''}>Postmark API</option>
                <option value="smtp_relay" ${provider === 'smtp_relay' ? 'selected' : ''}>HTTP / SMTP Relay</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label" for="dest-email-from">From Address</label>
              <input class="input" id="dest-email-from" name="from" value="${escapeHtml(email.from || '')}" placeholder="${escapeHtml(workspace.mail_from || 'forms@yourdomain.com')}" />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="dest-email-to">Recipient Emails (To)</label>
              <input class="input" id="dest-email-to" name="to" value="${escapeHtml(email.to || '')}" placeholder="team@company.com, ops@company.com" />
            </div>
            <div class="field-group">
              <label class="field-label" for="dest-email-cc">CC Recipients</label>
              <input class="input" id="dest-email-cc" name="cc" value="${escapeHtml(email.cc || '')}" placeholder="Optional comma-separated" />
            </div>
          </div>
          ${(() => {
            const pt = drawerCtx.planTier || null;
            if (!pt || !pt.isHosted) return '';
            const msg = pt.isAdminTier
              ? 'Admin Unlimited: Route this form to any client email domain (unlimited domains).'
              : pt.isFree
                ? 'Free plan: Recipient emails must match your account domain. Upgrade to Unlimited to route forms to up to 5 domains.'
                : pt.isStarter
                  ? 'Starter plan: Supports 1 recipient email domain across your forms. Upgrade to Unlimited for up to 5 client domains.'
                  : 'Unlimited plan: Supports up to 5 distinct recipient email domains across your forms.';
            const showUpgrade = pt.isFree || pt.isStarter;
            return `<div style="margin:-6px 0 14px;padding:9px 12px;border-radius:9px;background:var(--bg-canvas);border:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--ink-muted);">
              <span>${escapeHtml(msg)}</span>
              ${showUpgrade ? `<button type="button" class="btn btn-secondary btn-sm" data-open-upgrade="unlimited" style="height:26px;font-size:11.5px;padding:0 10px;">Upgrade</button>` : ''}
            </div>`;
          })()}

          ${
            provider === 'smtp_relay'
              ? `<div class="field-group">
                   <label class="field-label" for="dest-email-relay">SMTP / HTTP Relay Endpoint URL</label>
                   <input class="input mono" id="dest-email-relay" name="smtpRelayUrl" type="url" value="${escapeHtml(email.smtpRelayUrl || '')}" placeholder="https://relay.yourdomain.com/send" />
                 </div>`
              : `<input type="hidden" name="smtpRelayUrl" value="${escapeHtml(email.smtpRelayUrl || '')}" />`
          }

          <div class="field-group">
            <label class="field-label" for="dest-email-key">
              Provider API Key ${email.hasApiKey ? '<span class="tag tag-success" style="margin-left:6px;">Key saved</span>' : ''}
            </label>
            <input class="input mono" id="dest-email-key" name="apiKey" type="password" value="${escapeHtml(email.apiKey || '')}" placeholder="${email.hasApiKey ? 'Leave blank to keep existing API key' : 'Uses workspace Resend key if left empty'}" />
            ${
              email.hasApiKey
                ? `<label style="display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:12.5px;color:var(--ink-secondary);cursor:pointer;">
                     <input type="checkbox" name="clearApiKey" /> Clear form-specific API key override
                   </label>`
                : ''
            }
          </div>

          <div class="field-group">
            <label class="field-label" for="dest-email-subject">Email Subject</label>
            <input class="input" id="dest-email-subject" name="subject" value="${escapeHtml(email.subject || 'New submission: {form_name}')}" />
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;">
              <span style="font-size:12px;color:var(--ink-muted);">Insert token:</span>
              <button type="button" class="dnd-chip" data-insert-subject-token="{form_name}">{form_name}</button>
              ${tokenChips.map((tok) => `<button type="button" class="dnd-chip" data-insert-subject-token="{${escapeHtml(tok)}}">{${escapeHtml(tok)}}</button>`).join('')}
            </div>
          </div>

          <div class="toggle-row">
            <div><div class="cell-primary">Attach submission PDF</div><div class="cell-secondary">Generated in memory with zero disk storage.</div></div>
            <label class="toggle-switch"><input type="checkbox" name="attachPdf" ${email.attachPdf !== false ? 'checked' : ''} /><span class="toggle-track"></span></label>
          </div>
          <div class="toggle-row">
            <div><div class="cell-primary">Forward file uploads as attachments</div><div class="cell-secondary">Streamed directly in memory from the edge.</div></div>
            <label class="toggle-switch"><input type="checkbox" name="attachUploads" ${email.attachUploads !== false ? 'checked' : ''} /><span class="toggle-track"></span></label>
          </div>
          <div class="toggle-row" style="border-bottom:0;">
            <div><div class="cell-primary">Hide empty fields in summary</div></div>
            <label class="toggle-switch"><input type="checkbox" name="hideEmptyFields" ${email.hideEmptyFields !== false ? 'checked' : ''} /><span class="toggle-track"></span></label>
          </div>
        </div>
        <div class="drawer-footer">
          <button type="button" class="btn btn-secondary btn-sm" style="margin-right:auto;" data-test-dest="email">Send Test Email</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Save Email Settings</button>
        </div>
      </form>
    `;
  }

  if (drawerCtx.kind === 'autoresponder') {
    const auto = drawerCtx.draft || dest.autoresponder || {};
    const emailFieldChoices = inputFields.filter((fld) => fld.type === 'email' || fld.name.includes('email') || fld.type === 'text');
    const selectedEmailField = auto.emailField || 'email';

    return `
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">Autoresponder</h2>
          <p class="drawer-subtitle">Immediate confirmation email sent to the form visitor.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
      </div>
      <form id="drawer-dest-auto-form" style="display:flex;flex-direction:column;flex:1;min-height:0;">
        <div class="drawer-body">
          <div class="toggle-row" style="padding-top:0;">
            <div>
              <div class="cell-primary">Send confirmation reply</div>
              <div class="cell-secondary">Email visitors when their submission is verified.</div>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" name="enabled" ${auto.enabled ? 'checked' : ''} />
              <span class="toggle-track"></span>
            </label>
          </div>

          <div class="field-group" style="margin-top:16px;">
            <label class="field-label" for="dest-auto-field">Visitor Email Field</label>
            <select class="select" id="dest-auto-field" name="emailField">
              ${
                emailFieldChoices.length
                  ? emailFieldChoices
                      .map((fld) => `<option value="${escapeHtml(fld.name)}" ${fld.name === selectedEmailField ? 'selected' : ''}>${escapeHtml(fld.label || fld.name)} ({${escapeHtml(fld.name)}})</option>`)
                      .join('')
                  : '<option value="email">email</option>'
              }
            </select>
          </div>

          <div class="field-group">
            <label class="field-label" for="dest-auto-subject">Reply Subject</label>
            <input class="input" id="dest-auto-subject" name="subject" value="${escapeHtml(auto.subject || 'We received your enquiry')}" />
          </div>

          <div class="field-group">
            <label class="field-label" for="dest-auto-body">Message Body</label>
            <textarea class="textarea" id="dest-auto-body" name="body" rows="5">${escapeHtml(auto.body || 'Thank you for getting in touch. We have received your response.')}</textarea>
            <div class="field-hint">Supports tokens such as {name} and {form_name}.</div>
          </div>

          <div class="toggle-row" style="border-bottom:0;">
            <div>
              <div class="cell-primary">Attach summary PDF for visitor</div>
              <div class="cell-secondary">Include a copy of their answers in the confirmation email.</div>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" name="attachPdf" ${auto.attachPdf ? 'checked' : ''} />
              <span class="toggle-track"></span>
            </label>
          </div>
        </div>
        <div class="drawer-footer">
          <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Save Autoresponder</button>
        </div>
      </form>
    `;
  }

  // Webhook / Sheets / Make / Slack / Discord / Teams / Telegram drawer
  const hooks = Array.isArray(dest.webhooks) ? dest.webhooks : [];
  const hookIdx = Number.isInteger(drawerCtx.hookIndex) ? drawerCtx.hookIndex : -1;
  const existingHook = hookIdx >= 0 ? hooks[hookIdx] : null;
  const presetMeta = WEBHOOK_PRESETS.find((p) => p.key === drawerCtx.preset) || WEBHOOK_PRESETS[0];
  const hook = drawerCtx.draft || existingHook || {
    id: '',
    label: presetMeta.defaultLabel || presetMeta.label,
    url: '',
    format: presetMeta.format,
    secret: '',
    enabled: true,
  };
  const activeFormat = hook.format || 'generic';
  const showHmacHelp = activeFormat === 'generic' || activeFormat === 'sheets';

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">${existingHook ? `Configure ${escapeHtml(existingHook.label || 'Destination')}` : `Connect ${escapeHtml(presetMeta.label)}`}</h2>
        <p class="drawer-subtitle">${escapeHtml(presetMeta.sub)}</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-dest-webhook-form" data-hook-idx="${hookIdx}" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <input type="hidden" name="hookId" value="${escapeHtml(hook.id || '')}" />
      <div class="drawer-body">
        <div class="toggle-row" style="padding-top:0;">
          <div>
            <div class="cell-primary">Destination active</div>
            <div class="cell-secondary">Dispatch payloads automatically with up to 3 retry attempts.</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" name="enabled" ${hook.enabled !== false ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>

        <div class="form-grid-2" style="margin-top:16px;">
          <div class="field-group">
            <label class="field-label" for="dest-wh-label">Destination Name</label>
            <input class="input" id="dest-wh-label" name="label" value="${escapeHtml(hook.label || '')}" required />
          </div>
          <div class="field-group">
            <label class="field-label" for="dest-wh-format">Payload Format</label>
            <select class="select" id="dest-wh-format" name="format" data-dest-refresh="webhook">
              <option value="generic" ${activeFormat === 'generic' ? 'selected' : ''}>Standard JSON + HMAC</option>
              <option value="sheets" ${activeFormat === 'sheets' ? 'selected' : ''}>Google Sheets Row JSON</option>
              <option value="slack" ${activeFormat === 'slack' ? 'selected' : ''}>Slack Block Kit</option>
              <option value="discord" ${activeFormat === 'discord' ? 'selected' : ''}>Discord Embed</option>
              <option value="teams" ${activeFormat === 'teams' ? 'selected' : ''}>Microsoft Teams</option>
              <option value="telegram" ${activeFormat === 'telegram' ? 'selected' : ''}>Telegram Bot</option>
            </select>
          </div>
        </div>

        <div class="field-group">
          <label class="field-label" for="dest-wh-url">Endpoint URL</label>
          <input class="input mono" id="dest-wh-url" name="url" type="url" value="${escapeHtml(hook.url || '')}" placeholder="${escapeHtml(presetMeta.placeholder)}" required />
        </div>

        <div class="field-group">
          <label class="field-label" for="dest-wh-secret">HMAC-SHA256 Signing Secret (Optional)</label>
          <input class="input mono" id="dest-wh-secret" name="secret" value="${escapeHtml(hook.secret || '')}" placeholder="whsec_..." />
          <div class="field-hint">Signed via <code>X-AskForms-Signature: sha256=&lt;hex&gt;</code> header.</div>
        </div>

        ${
          activeFormat === 'sheets'
            ? `<div style="margin-top:18px;padding:14px;border:1px solid var(--border);border-radius:12px;background:var(--bg-canvas);">
                 <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
                   <span class="cell-primary" style="font-size:13px;">Google Sheets Apps Script</span>
                   <button type="button" class="btn btn-secondary btn-sm" data-copy-sheets-script="1">${icons.copy} Copy Script</button>
                 </div>
                 <p style="margin:0 0 10px;font-size:12.5px;color:var(--ink-secondary);">
                   In Google Sheets open Extensions &gt; Apps Script, paste this script, click Deploy &gt; New deployment &gt; Web app (Anyone access), and paste the URL above.
                 </p>
                 <pre class="code-block" style="font-size:11.5px;max-height:170px;">${escapeHtml(GOOGLE_SHEETS_APPS_SCRIPT)}</pre>
               </div>`
            : showHmacHelp
            ? `<div style="margin-top:14px;padding:12px 14px;border:1px solid var(--border-subtle);border-radius:10px;background:var(--bg-canvas);font-size:12.5px;color:var(--ink-secondary);">
                 Compatible with Make Webhooks, Zapier Webhooks, n8n Webhook nodes, and custom APIs. Dispatches JSON <code>{"event":"submission.created","form":{...},"submission":{"id","data","meta"}}</code>.
               </div>`
            : ''
        }
      </div>
      <div class="drawer-footer">
        ${existingHook ? `<button type="button" class="btn btn-danger btn-sm" style="margin-right:auto;" data-delete-webhook="${hookIdx}">Delete</button>` : ''}
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm">Save Destination</button>
      </div>
    </form>
  `;
}

export function renderEmailsSection(form, state) {
  const cfg = state.builderConfig || form.config || {};
  const dest = cfg.destinations || {};
  const email = dest.email || {};
  const auto = dest.autoresponder || {};

  return `
    <div style="display:flex;flex-direction:column;gap:20px;">
      <div class="tile-grid">
        <article class="tile-card ${email.enabled ? 'is-active' : ''}">
          <div class="tile-head">
            <div class="tile-head-left">
              <div class="tile-icon-well">${icons.mail}</div>
              <div class="tile-title-wrap">
                <h3 class="tile-title">Notification Emails</h3>
                <div class="tile-sub">${escapeHtml(email.provider === 'postmark' ? 'Postmark API' : email.provider === 'smtp_relay' ? 'SMTP Relay' : 'Resend API')}</div>
              </div>
            </div>
            <span class="tag ${email.enabled ? 'tag-success' : ''}">${email.enabled ? 'Active' : 'Off'}</span>
          </div>
          <p class="tile-desc">${email.enabled && email.to ? `Sends to ${escapeHtml(email.to)}${email.attachPdf !== false ? ' with PDF summary' : ''}.` : 'Send formatted email summaries with PDF & uploaded attachments on submit.'}</p>
          <div class="tile-footer">
            <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="email">${email.enabled ? 'Edit Email' : 'Configure'}</button>
            ${email.enabled ? renderInlineTestBtn(state.testStatuses?.email, 'data-test-dest="email"') : ''}
          </div>
        </article>

        <article class="tile-card ${auto.enabled ? 'is-active' : ''}">
          <div class="tile-head">
            <div class="tile-head-left">
              <div class="tile-icon-well">${icons.send}</div>
              <div class="tile-title-wrap">
                <h3 class="tile-title">Visitor Autoresponder</h3>
                <div class="tile-sub">Field {${escapeHtml(auto.emailField || 'email')}}</div>
              </div>
            </div>
            <span class="tag ${auto.enabled ? 'tag-success' : ''}">${auto.enabled ? 'Active' : 'Off'}</span>
          </div>
          <p class="tile-desc">${auto.enabled ? `Subject: ${escapeHtml(auto.subject || 'We received your enquiry')}.` : 'Send an immediate confirmation email back to the person who submitted.'}</p>
          <div class="tile-footer">
            <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="autoresponder">${auto.enabled ? 'Edit Autoresponder' : 'Configure'}</button>
          </div>
        </article>
      </div>
    </div>
  `;
}

export function renderIntegrationsSection(form, state) {
  const cfg = state.builderConfig || form.config || {};
  const hooks = Array.isArray(cfg.destinations?.webhooks) ? cfg.destinations.webhooks : [];

  const cardsHtml = hooks
    .map(
      (wh, idx) => `
      <article class="tile-card ${wh.enabled !== false ? 'is-active' : ''}">
        <div class="tile-head">
          <div class="tile-head-left">
            <div class="tile-icon-well">${wh.format === 'sheets' ? icons.table : icons.webhook}</div>
            <div class="tile-title-wrap">
              <h3 class="tile-title">${escapeHtml(wh.label || 'Webhook')}</h3>
              <div class="tile-sub mono">${escapeHtml(wh.format || 'generic')}</div>
            </div>
          </div>
          <span class="tag ${wh.enabled !== false ? 'tag-success' : ''}">${wh.enabled !== false ? 'Active' : 'Off'}</span>
        </div>
        <p class="tile-desc mono" style="font-size:12px;">${escapeHtml(wh.url || 'No URL configured')}</p>
        <div class="tile-footer">
          <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="webhook:${idx}">Edit</button>
          ${renderInlineTestBtn(state.testStatuses?.[`webhook:${wh.id}`], `data-test-dest="webhook:${escapeHtml(wh.id)}"`)}
        </div>
      </article>`
    )
    .join('');

  return `
    <div style="display:flex;flex-direction:column;gap:20px;">
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
          <h3 class="section-title" style="margin:0;">Active Connections</h3>
          <span class="tag">${hooks.length} connected</span>
        </div>
        ${
          hooks.length
            ? `<div class="tile-grid">${cardsHtml}</div>`
            : `<div class="card card-padded" style="text-align:center;color:var(--ink-muted);font-size:13.5px;">No webhook or app integrations added yet. Choose an integration below to connect Make, Zapier, n8n, Google Sheets, Slack, Discord, or Teams.</div>`
        }
      </div>

      <div>
        <h3 class="section-title">Connect Integration</h3>
        <div class="tile-grid">
          ${WEBHOOK_PRESETS.map(
            (p) => `
            <article class="tile-card">
              <div class="tile-head">
                <div class="tile-head-left">
                  <div class="tile-icon-well">${p.key === 'sheets' ? icons.table : p.key === 'webhook' ? icons.webhook : icons.chat}</div>
                  <div class="tile-title-wrap">
                    <h3 class="tile-title">${escapeHtml(p.label)}</h3>
                    <div class="tile-sub">${escapeHtml(p.format.toUpperCase())}</div>
                  </div>
                </div>
              </div>
              <p class="tile-desc">${escapeHtml(p.sub)}</p>
              <div class="tile-footer">
                <button type="button" class="btn btn-secondary btn-sm" data-open-dest-drawer="preset:${escapeHtml(p.key)}">Connect</button>
              </div>
            </article>`
          ).join('')}
        </div>
      </div>
    </div>
  `;
}

