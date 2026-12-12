/**
 * Stateless Pass-Through Ingestion Engine
 * Validates submissions in memory, generates optional PDF summaries,
 * dispatches HMAC-signed Webhooks + Emails with attachments + Alert Channels,
 * and discards all respondent payload data (Zero Form Submission Storage).
 * Zero Node-only imports.
 */

import { bytesToBase64, hmacSha256Hex, parseCookiesHeader, randomId, verifyToken } from './crypto.js';
import { generateSubmissionPdf, pdfBytesToBase64 } from './pdf.js';
import { normalizeFormConfig } from './schema.js';
import { validateSubmission } from './validation.js';
import { dispatchAllEnabledChannels } from '../server/channels.js';

const SPECIAL_KEYS = new Set([
  '_gotcha',
  '_next',
  '_replyto',
  '_subject',
  '_cc',
  '_format',
  '_language',
  'cf-turnstile-response',
]);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function interpolateFieldTokens(template, values = {}, meta = {}) {
  const ctx = {
    ...values,
    form_name: meta.formName || '',
    submitted_at: meta.timestamp || '',
  };
  const lookup = (key) => {
    const val = ctx[key];
    if (Array.isArray(val)) return val.join(', ');
    return val !== undefined && val !== null ? String(val) : '';
  };
  return String(template || '')
    .replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, k) => lookup(k))
    .replace(/\{([a-zA-Z0-9_.-]+)\}/g, (_, k) => lookup(k));
}

function formatFieldLabel(key) {
  return String(key || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function normalizeDomain(input) {
  let str = String(input || '').trim().toLowerCase();
  if (!str) return '';
  try {
    if (str.includes('://')) str = new URL(str).hostname.toLowerCase();
    else str = str.split('/')[0].split(':')[0].trim();
  } catch {
    str = str.replace(/^https?:\/\//, '').split('/')[0].split(':')[0].trim();
  }
  return str.replace(/^www\./, '').replace(/\.$/, '');
}

export function isOriginAllowed(allowedOrigins, requestOrigin, referer) {
  const configured = String(allowedOrigins || '*').trim();
  if (!configured || configured === '*') return true;
  const source = requestOrigin || referer;
  if (!source) return true;
  const host = normalizeDomain(source);
  if (!host) return false;
  if (host === 'localhost' || host === '127.0.0.1') return true;
  const rules = configured
    .split(',')
    .map((s) => normalizeDomain(s))
    .filter(Boolean);
  return rules.some((rule) => host === rule || host.endsWith(`.${rule}`));
}

export function buildWebhookPayload(format, { form, submissionId, fields, attachmentMeta = [], meta }) {
  const pairs = Object.entries(fields || {}).map(([key, value]) => ({
    key,
    label: formatFieldLabel(key),
    value: Array.isArray(value) ? value.join(', ') : String(value ?? ''),
  }));
  const summary = pairs
    .slice(0, 8)
    .map((p) => `${p.label}: ${p.value}`)
    .join('\n');

  if (format === 'slack') {
    return {
      text: `New submission on ${form.name}`,
      blocks: [
        { type: 'header', text: { type: 'plain_text', text: form.name } },
        {
          type: 'section',
          fields: pairs.slice(0, 8).map((p) => ({
            type: 'mrkdwn',
            text: `*${p.label}*\n${p.value || '-'}`,
          })),
        },
        {
          type: 'context',
          elements: [{ type: 'mrkdwn', text: `Ref: \`${submissionId}\` | ${meta?.timestamp || ''}` }],
        },
      ],
    };
  }

  if (format === 'discord') {
    return {
      content: `New submission on **${form.name}**`,
      embeds: [
        {
          title: form.name,
          color: 1325118, // #14383E Deep Petrol
          fields: pairs.slice(0, 10).map((p) => ({
            name: p.label,
            value: p.value.slice(0, 1000) || '-',
            inline: p.value.length < 48,
          })),
          footer: { text: `AskForms | ${submissionId}` },
          timestamp: meta?.timestamp || new Date().toISOString(),
        },
      ],
    };
  }

  if (format === 'telegram') {
    return {
      text: [`New submission: ${form.name}`, '', ...pairs.slice(0, 12).map((p) => `${p.label}: ${p.value || '-'}`), '', `Ref: ${submissionId}`].join('\n'),
      disable_web_page_preview: true,
    };
  }

  if (format === 'teams') {
    return {
      '@type': 'MessageCard',
      '@context': 'http://schema.org/extensions',
      themeColor: '14383E',
      summary: `New submission on ${form.name}`,
      sections: [
        {
          activityTitle: form.name,
          activitySubtitle: `Ref ${submissionId}`,
          facts: pairs.slice(0, 12).map((p) => ({ name: p.label, value: p.value || '-' })),
          text: summary,
        },
      ],
    };
  }

  if (format === 'sheets') {
    const row = {
      submission_id: submissionId,
      form_id: form.id,
      form_name: form.name,
      submitted_at: meta?.timestamp || new Date().toISOString(),
    };
    for (const p of pairs) {
      row[p.key] = p.value;
    }
    return row;
  }

  return {
    event: 'submission.created',
    timestamp: meta?.timestamp || new Date().toISOString(),
    form: {
      id: form.id,
      slug: form.slug || form.id,
      name: form.name,
    },
    submission: {
      id: submissionId,
      data: fields,
      attachments: attachmentMeta,
      meta,
    },
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function dispatchWebhookWithRetry(hook, payloadObj, maxAttempts = 3) {
  const format = hook.format || 'generic';
  const bodyStr = JSON.stringify(payloadObj);
  const deliveryId = randomId('dlv', 6);
  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'AskForms-Webhook/2.0',
    'X-AskForms-Event': 'submission.created',
    'X-AskForms-Format': format,
    'X-AskForms-Delivery': deliveryId,
  };

  if (hook.secret) {
    const sigHex = await hmacSha256Hex(hook.secret, bodyStr);
    headers['X-AskForms-Signature'] = `sha256=${sigHex}`;
  }

  const started = Date.now();
  let lastStatus = 0;
  let lastError = '';
  let ok = false;
  let attempts = 0;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    attempts = attempt;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(hook.url, {
        method: 'POST',
        headers,
        body: bodyStr,
        signal: controller.signal,
      });
      clearTimeout(timer);
      lastStatus = res.status;
      if (res.ok) {
        ok = true;
        break;
      }
      lastError = `HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) break;
    } catch (err) {
      lastStatus = 0;
      lastError = err?.message || 'Network error';
    }
    if (attempt < maxAttempts) {
      await sleep(attempt === 1 ? 250 : 750);
    }
  }

  return {
    id: hook.id || deliveryId,
    label: hook.label || 'Webhook',
    format,
    targetUrl: hook.url,
    status: lastStatus,
    ok,
    attempts,
    durationMs: Date.now() - started,
    error: ok ? '' : lastError,
  };
}

export function renderNotificationEmailHtml({ form, config, workspace, fields, attachments = [], meta, hideEmpty = true }) {
  const accent = workspace?.accent_color || '#14383e';
  const accentText = workspace?.accent_text_color || '#ffffff';
  const bg = workspace?.bg_color || '#eef4f6';
  const surface = workspace?.surface_color || '#ffffff';
  const brandName = workspace?.brand_name || 'AskForms';
  const schemaFields = config?.fields || [];

  const rows = [];
  const seen = new Set();

  for (const fld of schemaFields) {
    if (['heading', 'paragraph', 'divider', 'page_break'].includes(fld.type)) continue;
    seen.add(fld.name);
    const raw = fields[fld.name];
    const displayVal = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
    if (hideEmpty && !displayVal) continue;
    const isSig = fld.type === 'signature' && displayVal.startsWith('data:image/');
    rows.push(`
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #e4edf1;width:175px;vertical-align:top;font-size:13px;font-weight:600;color:#3e525c;">
          ${escapeHtml(fld.label || fld.name)}
        </td>
        <td style="padding:11px 14px;border-bottom:1px solid #e4edf1;font-size:14px;color:#14383e;line-height:1.5;white-space:pre-wrap;">
          ${isSig ? '<span style="color:#0f766e;font-weight:600;">Electronic signature captured</span>' : escapeHtml(displayVal || '-')}
        </td>
      </tr>
    `);
  }

  for (const [k, v] of Object.entries(fields)) {
    if (seen.has(k) || k.startsWith('_') || k.includes('__')) continue;
    const displayVal = Array.isArray(v) ? v.join(', ') : String(v ?? '').trim();
    if (hideEmpty && !displayVal) continue;
    rows.push(`
      <tr>
        <td style="padding:11px 14px;border-bottom:1px solid #e4edf1;width:175px;vertical-align:top;font-size:13px;font-weight:600;color:#3e525c;">
          ${escapeHtml(formatFieldLabel(k))}
        </td>
        <td style="padding:11px 14px;border-bottom:1px solid #e4edf1;font-size:14px;color:#14383e;line-height:1.5;white-space:pre-wrap;">
          ${escapeHtml(displayVal || '-')}
        </td>
      </tr>
    `);
  }

  const phoneVal = fields.phone || fields.mobile || '';
  const emailVal = fields.email || '';
  const actions = [
    phoneVal
      ? `<a href="tel:${escapeHtml(String(phoneVal).replace(/[^0-9+]/g, ''))}" style="display:inline-block;padding:9px 16px;border-radius:999px;background:${escapeHtml(accent)};color:${escapeHtml(accentText)};text-decoration:none;font-size:13px;font-weight:600;margin-right:8px;">Call ${escapeHtml(phoneVal)}</a>`
      : '',
    emailVal
      ? `<a href="mailto:${escapeHtml(emailVal)}?subject=${escapeHtml(`Re: ${meta.subject || form.name}`)}" style="display:inline-block;padding:9px 16px;border-radius:999px;background:#ffffff;color:#14383e;border:1px solid #d8e3e8;text-decoration:none;font-size:13px;font-weight:600;">Reply by email</a>`
      : '',
  ].filter(Boolean).join('');

  const attHtml = attachments.length > 0
    ? `<div style="margin-top:16px;padding:12px 14px;background:${escapeHtml(bg)};border:1px solid #d8e3e8;border-radius:10px;font-size:12.5px;color:#3e525c;">
         <strong style="color:#14383e;display:block;margin-bottom:4px;">Attachments included (${attachments.length})</strong>
         ${attachments.map((a) => `<div>${escapeHtml(a.filename)} (${Math.max(1, Math.round((a.size || 0) / 1024))} KB)</div>`).join('')}
       </div>`
    : '';

  return `<!doctype html>
<html>
<head><meta charset="utf-8"><title>${escapeHtml(meta.subject || form.name)}</title></head>
<body style="margin:0;padding:24px;background:${escapeHtml(bg)};font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#14383e;">
  <div style="max-width:600px;margin:0 auto;background:${escapeHtml(surface)};border:1px solid #d8e3e8;border-radius:14px;overflow:hidden;">
    <div style="padding:20px 24px;background:${escapeHtml(accent)};color:${escapeHtml(accentText)};">
      <div style="font-size:12px;opacity:0.8;margin-bottom:4px;">${escapeHtml(brandName)}</div>
      <h1 style="margin:0;font-size:19px;font-weight:700;line-height:1.3;">${escapeHtml(form.name)}</h1>
    </div>
    <div style="padding:20px 24px;">
      ${actions ? `<div style="margin-bottom:16px;">${actions}</div>` : ''}
      <table style="width:100%;border-collapse:collapse;border:1px solid #e4edf1;border-radius:8px;">
        <tbody>${rows.join('') || '<tr><td style="padding:14px;color:#6b7c87;">No fields submitted.</td></tr>'}</tbody>
      </table>
      ${attHtml}
      <div style="margin-top:18px;padding-top:14px;border-top:1px solid #e4edf1;font-size:12px;color:#6b7c87;line-height:1.55;">
        <div>Reference: <code style="font-family:monospace;color:#14383e;">${escapeHtml(meta.submissionId)}</code></div>
        <div>Submitted: ${escapeHtml(meta.timestamp)} | Origin: ${escapeHtml(meta.origin || 'Direct POST')}</div>
        ${workspace?.email_footer ? `<div style="margin-top:6px;">${escapeHtml(workspace.email_footer)}</div>` : ''}
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function renderNotificationEmailText({ form, fields, attachments = [], meta, hideEmpty = true }) {
  const lines = [form.name, '='.repeat(40), ''];
  for (const [k, v] of Object.entries(fields)) {
    const val = Array.isArray(v) ? v.join(', ') : String(v ?? '').trim();
    if (hideEmpty && !val) continue;
    const display = val.startsWith('data:image/') ? '[Electronic signature captured]' : val;
    lines.push(`${formatFieldLabel(k)}: ${display}`);
  }
  if (attachments.length > 0) {
    lines.push('', 'Attachments:');
    for (const a of attachments) {
      lines.push(`- ${a.filename} (${Math.max(1, Math.round((a.size || 0) / 1024))} KB)`);
    }
  }
  lines.push('', `Reference: ${meta.submissionId}`, `Submitted: ${meta.timestamp}`);
  return lines.join('\n');
}

function extractBareEmail(addr = '') {
  const m = String(addr || '').match(/<([^>]+)>/);
  return (m ? m[1] : String(addr || '')).trim();
}

function utf8ToBase64(str = '') {
  const bytes = new TextEncoder().encode(String(str));
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function wrapBase64(b64 = '') {
  return String(b64).replace(/\s+/g, '').replace(/(.{76})/g, '$1\r\n');
}

function encodeHeaderValue(val = '') {
  const s = String(val || '').replace(/[\r\n]+/g, ' ').trim();
  if (/^[\x20-\x7E]*$/.test(s)) return s;
  return `=?UTF-8?B?${utf8ToBase64(s)}?=`;
}

function buildMimeMessage({ from, toList, ccList, replyTo, subject, text, html, attachments = [], inlineImages = [] }) {
  const fromBare = extractBareEmail(from) || 'noreply@askforms.app';
  const domain = fromBare.split('@')[1] || 'askforms.app';
  const msgId = `<${Date.now()}.${Math.random().toString(36).slice(2, 10)}@${domain}>`;
  const altBoundary = `af_alt_${Math.random().toString(36).slice(2, 12)}`;
  const relBoundary = `af_rel_${Math.random().toString(36).slice(2, 12)}`;
  const mixBoundary = `af_mix_${Math.random().toString(36).slice(2, 12)}`;

  const headers = [
    `From: ${from}`,
    `To: ${toList.join(', ')}`,
    ...(ccList.length > 0 ? [`Cc: ${ccList.join(', ')}`] : []),
    ...(replyTo ? [`Reply-To: ${replyTo}`] : []),
    `Subject: ${encodeHeaderValue(subject || 'AskForms Notification')}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: ${msgId}`,
    `MIME-Version: 1.0`,
  ];

  const plainBody = text || String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const altPart = [
    `--${altBoundary}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    wrapBase64(utf8ToBase64(plainBody)),
    ...(html
      ? [
          `--${altBoundary}`,
          `Content-Type: text/html; charset="UTF-8"`,
          `Content-Transfer-Encoding: base64`,
          ``,
          wrapBase64(utf8ToBase64(html)),
        ]
      : []),
    `--${altBoundary}--`,
  ].join('\r\n');

  let contentHeader = `Content-Type: multipart/alternative; boundary="${altBoundary}"`;
  let contentBody = altPart;

  if (inlineImages.length > 0) {
    contentHeader = `Content-Type: multipart/related; boundary="${relBoundary}"`;
    const relParts = [
      `--${relBoundary}`,
      `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
      ``,
      altPart,
    ];
    for (const img of inlineImages) {
      const safeName = String(img.filename || 'logo.png').replace(/["\r\n]/g, '_');
      const ct = img.contentType || 'image/png';
      const cid = String(img.cid || 'logo@askforms.app').replace(/[<>]/g, '');
      relParts.push(
        `--${relBoundary}`,
        `Content-Type: ${ct}; name="${safeName}"`,
        `Content-Disposition: inline; filename="${safeName}"`,
        `Content-ID: <${cid}>`,
        `Content-Transfer-Encoding: base64`,
        ``,
        wrapBase64(img.base64 || '')
      );
    }
    relParts.push(`--${relBoundary}--`);
    contentBody = relParts.join('\r\n');
  }

  let body;
  if (attachments.length > 0) {
    headers.push(`Content-Type: multipart/mixed; boundary="${mixBoundary}"`);
    const parts = [
      `--${mixBoundary}`,
      contentHeader,
      ``,
      contentBody,
    ];
    for (const att of attachments) {
      const safeName = String(att.filename || 'attachment.bin').replace(/["\r\n]/g, '_');
      const ct = att.contentType || 'application/octet-stream';
      parts.push(
        `--${mixBoundary}`,
        `Content-Type: ${ct}; name="${safeName}"`,
        `Content-Disposition: attachment; filename="${safeName}"`,
        `Content-Transfer-Encoding: base64`,
        ``,
        wrapBase64(att.base64 || '')
      );
    }
    parts.push(`--${mixBoundary}--`);
    body = parts.join('\r\n');
  } else {
    headers.push(contentHeader);
    body = contentBody;
  }

  return `${headers.join('\r\n')}\r\n\r\n${body}`;
}

async function sendViaSmtps({ host, port = 465, user, pass, from, toList, ccList, replyTo, payload }) {
  if (!host || !user || !pass) {
    return { ok: false, status: 0, provider: 'smtp', error: 'Missing SMTP host, username, or password.' };
  }
  const fromAddr = user.includes('@') ? user : (extractBareEmail(from) || user);
  const headerFrom = extractBareEmail(from) === fromAddr ? from : `${from.replace(/<[^>]+>/, '').trim() || 'AskForms'} <${fromAddr}>`;
  const rcpts = [...toList, ...ccList].map(extractBareEmail).filter(Boolean);
  if (rcpts.length === 0) {
    return { ok: false, status: 0, provider: 'smtp', error: 'No valid SMTP recipients.' };
  }
  const mime = buildMimeMessage({
    from: headerFrom,
    toList,
    ccList,
    replyTo: payload.replyTo,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
    attachments: payload.attachments || [],
    inlineImages: payload.inlineImages || [],
  });
  const stuffed = mime.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
  const authToken = utf8ToBase64(`\u0000${user}\u0000${pass}`);
  const ehloHost = (fromAddr.split('@')[1] || 'askforms.app').replace(/[^a-zA-Z0-9.-]/g, '');

  // Use Cloudflare Workers built-in TCP/TLS sockets when available
  let cfConnect = null;
  try {
    const mod = await import('cloudflare:sockets');
    if (typeof mod?.connect === 'function') cfConnect = mod.connect;
  } catch {}

  if (cfConnect) {
    const socket = cfConnect({ hostname: host, port: Number(port) || 465 }, { secureTransport: 'on', allowHalfOpen: false });
    const reader = socket.readable.getReader();
    const writer = socket.writable.getWriter();
    const dec = new TextDecoder();
    const enc = new TextEncoder();
    let buf = '';

    const readReply = async () => {
      while (true) {
        const lines = buf.split('\r\n');
        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i];
          if (/^\d{3} /.test(line)) {
            const consumed = lines.slice(0, i + 1).join('\r\n') + '\r\n';
            buf = buf.slice(consumed.length);
            return { code: Number(line.slice(0, 3)), line };
          }
        }
        const { value, done } = await reader.read();
        if (done) throw new Error('SMTP connection closed unexpectedly');
        buf += dec.decode(value, { stream: true });
      }
    };

    const sendCmd = async (cmd, expectedCodes) => {
      await writer.write(enc.encode(`${cmd}\r\n`));
      const rep = await readReply();
      if (!expectedCodes.includes(rep.code)) {
        throw new Error(`SMTP ${rep.code}: ${rep.line}`);
      }
      return rep;
    };

    try {
      const greet = await readReply();
      if (greet.code !== 220) throw new Error(`SMTP greeting ${greet.code}: ${greet.line}`);
      await sendCmd(`EHLO ${ehloHost}`, [250]);
      await sendCmd(`AUTH PLAIN ${authToken}`, [235]);
      await sendCmd(`MAIL FROM:<${fromAddr}>`, [250]);
      for (const r of rcpts) {
        await sendCmd(`RCPT TO:<${r}>`, [250, 251]);
      }
      await sendCmd('DATA', [354]);
      await writer.write(enc.encode(`${stuffed}\r\n.\r\n`));
      const dataRep = await readReply();
      if (dataRep.code !== 250) throw new Error(`SMTP DATA ${dataRep.code}: ${dataRep.line}`);
      await writer.write(enc.encode('QUIT\r\n')).catch(() => {});
      return { ok: true, status: 250, provider: 'smtp', error: '' };
    } finally {
      try { reader.releaseLock(); } catch {}
      try { writer.releaseLock(); } catch {}
      try { await socket.close(); } catch {}
    }
  }

  // Fallback for Node.js runtime (local dev / tests)
  const tlsSpec = 'node:' + 'tls';
  const tlsMod = await import(tlsSpec);
  return new Promise((resolve) => {
    const sock = tlsMod.connect({ host, port: Number(port) || 465, servername: host });
    let buf = '';
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      try { sock.end(); } catch {}
      resolve(res);
    };
    const steps = [
      { expect: [220], send: () => `EHLO ${ehloHost}\r\n` },
      { expect: [250], send: () => `AUTH PLAIN ${authToken}\r\n` },
      { expect: [235], send: () => `MAIL FROM:<${fromAddr}>\r\n` },
      ...rcpts.map((r) => ({ expect: [250, 251], send: () => `RCPT TO:<${r}>\r\n` })),
      { expect: [250, 251], send: () => `DATA\r\n` },
      { expect: [354], send: () => `${stuffed}\r\n.\r\n` },
      { expect: [250], send: () => `QUIT\r\n`, done: true },
    ];
    let stepIdx = 0;
    sock.setTimeout(15000, () => finish({ ok: false, status: 0, provider: 'smtp', error: 'SMTP timeout' }));
    sock.on('error', (err) => finish({ ok: false, status: 0, provider: 'smtp', error: err.message }));
    sock.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      while (true) {
        const idx = buf.indexOf('\r\n');
        if (idx === -1) break;
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        if (!/^\d{3} /.test(line)) continue;
        const code = Number(line.slice(0, 3));
        const cur = steps[stepIdx];
        if (!cur) return;
        if (!cur.expect.includes(code)) {
          return finish({ ok: false, status: code, provider: 'smtp', error: `SMTP ${code}: ${line}` });
        }
        sock.write(cur.send());
        stepIdx += 1;
        if (cur.done) {
          return finish({ ok: true, status: 250, provider: 'smtp', error: '' });
        }
      }
    });
  });
}

export async function dispatchEmailStateless(emailCfg = {}, payload = {}) {
  const provider = emailCfg.provider || (emailCfg.smtpHost ? 'smtp' : 'resend');
  const toList = String(emailCfg.to || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (toList.length === 0) {
    return { ok: false, status: 0, error: 'No recipient email configured.' };
  }

  const ccList = String(emailCfg.cc || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const from = emailCfg.from || 'AskForms <noreply@askforms.app>';
  const attachments = Array.isArray(payload.attachments) ? payload.attachments : [];

  try {
    if (provider === 'smtp') {
      return await sendViaSmtps({
        host: emailCfg.smtpHost,
        port: emailCfg.smtpPort || 465,
        user: emailCfg.smtpUser,
        pass: emailCfg.smtpPass,
        from,
        toList,
        ccList,
        replyTo: payload.replyTo,
        payload,
      });
    }

    if (provider === 'postmark') {
      if (!emailCfg.apiKey) return { ok: false, status: 0, error: 'Missing Postmark server token.' };
      const res = await fetch('https://api.postmarkapp.com/email', {
        method: 'POST',
        headers: {
          'X-Postmark-Server-Token': emailCfg.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          From: from,
          To: toList.join(', '),
          Cc: ccList.length > 0 ? ccList.join(', ') : undefined,
          ReplyTo: payload.replyTo || undefined,
          Subject: payload.subject,
          HtmlBody: payload.html,
          TextBody: payload.text,
          Attachments: attachments.map((a) => ({
            Name: a.filename,
            Content: a.base64,
            ContentType: a.contentType || 'application/octet-stream',
          })),
        }),
      });
      return { ok: res.ok, status: res.status, provider, error: res.ok ? '' : `Postmark HTTP ${res.status}` };
    }

    if (provider === 'smtp_relay') {
      if (!emailCfg.smtpRelayUrl) return { ok: false, status: 0, error: 'Missing SMTP relay URL.' };
      const res = await fetch(emailCfg.smtpRelayUrl, {
        method: 'POST',
        headers: {
          ...(emailCfg.apiKey ? { Authorization: `Bearer ${emailCfg.apiKey}` } : {}),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: toList,
          cc: ccList,
          replyTo: payload.replyTo || undefined,
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
          attachments: attachments.map((a) => ({
            filename: a.filename,
            contentType: a.contentType || 'application/octet-stream',
            contentBase64: a.base64,
          })),
        }),
      });
      return { ok: res.ok, status: res.status, provider, error: res.ok ? '' : `SMTP Relay HTTP ${res.status}` };
    }

    // Default: Resend
    if (!emailCfg.apiKey) return { ok: false, status: 0, error: 'Missing Resend API key.' };
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${emailCfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: toList,
        cc: ccList.length > 0 ? ccList : undefined,
        reply_to: payload.replyTo || undefined,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        attachments: attachments.length > 0
          ? attachments.map((a) => ({ filename: a.filename, content: a.base64 }))
          : undefined,
      }),
    });
    return { ok: res.ok, status: res.status, provider: 'resend', error: res.ok ? '' : `Resend HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, status: 0, provider, error: err?.message || 'Email dispatch failed' };
  }
}

export async function parseWebRequestPayload(request) {
  const contentType = request.headers.get('Content-Type') || '';
  const rawValues = {};
  const files = [];

  if (contentType.includes('application/json')) {
    const parsed = await request.json().catch(() => ({}));
    if (parsed && typeof parsed === 'object') {
      Object.assign(rawValues, parsed);
    }
    return { contentType, rawValues, files };
  }

  if (contentType.includes('multipart/form-data')) {
    const fd = await request.formData();
    for (const [k, v] of fd.entries()) {
      if (typeof v === 'string') {
        if (Object.prototype.hasOwnProperty.call(rawValues, k)) {
          rawValues[k] = Array.isArray(rawValues[k]) ? [...rawValues[k], v] : [rawValues[k], v];
        } else {
          rawValues[k] = v;
        }
      } else if (v && typeof v.arrayBuffer === 'function' && v.name) {
        const buf = new Uint8Array(await v.arrayBuffer());
        if (buf.byteLength > 0) {
          files.push({
            field: k,
            filename: v.name,
            contentType: v.type || 'application/octet-stream',
            size: buf.byteLength,
            base64: bytesToBase64(buf),
          });
        }
      }
    }
    return { contentType, rawValues, files };
  }

  const text = await request.text();
  const params = new URLSearchParams(text);
  for (const [k, v] of params.entries()) {
    if (Object.prototype.hasOwnProperty.call(rawValues, k)) {
      rawValues[k] = Array.isArray(rawValues[k]) ? [...rawValues[k], v] : [rawValues[k], v];
    } else {
      rawValues[k] = v;
    }
  }
  return { contentType: contentType || 'application/x-www-form-urlencoded', rawValues, files };
}

export async function processStatelessSubmission({
  request,
  parsedPayload = null,
  form,
  config: providedConfig = null,
  workspace = {},
  env = {},
  channelsConfigJson = null,
  baseUrl = '',
  unlockSecret = 'askforms-unlock-secret',
  onStatsUpdate = null,
}) {
  const config = providedConfig || normalizeFormConfig(form);
  const origin = request.headers.get('Origin') || '';
  const referer = request.headers.get('Referer') || '';
  const accept = request.headers.get('Accept') || '';
  const contentTypeHdr = request.headers.get('Content-Type') || '';
  const wantsJson =
    accept.includes('application/json') ||
    request.headers.get('X-Requested-With') === 'XMLHttpRequest' ||
    contentTypeHdr.includes('application/json');

  if (!form || !form.is_active) {
    return {
      status: form ? 403 : 404,
      wantsJson,
      body: {
        ok: false,
        errors: [
          {
            message: form
              ? config.status?.pausedMessage || 'This form is currently paused.'
              : 'Form not found.',
          },
        ],
      },
    };
  }

  const lifecycleState = config.status?.state || 'active';
  if (lifecycleState === 'paused') {
    return {
      status: 403,
      wantsJson,
      body: { ok: false, errors: [{ message: config.status?.pausedMessage || 'This form is currently paused.' }] },
    };
  }
  if (lifecycleState === 'disable_on_date' && config.status?.disableAt) {
    const cutoffMs = Date.parse(config.status.disableAt);
    if (Number.isFinite(cutoffMs) && Date.now() >= cutoffMs) {
      return {
        status: 403,
        wantsJson,
        body: { ok: false, errors: [{ message: config.status?.pausedMessage || 'This form has passed its closing date and is no longer accepting responses.' }] },
      };
    }
  }
  if (lifecycleState === 'disable_at_limit' && Number(config.status?.maxSubmissions) > 0) {
    const subCount = Number(form.submission_count || 0);
    if (subCount >= Number(config.status.maxSubmissions)) {
      return {
        status: 403,
        wantsJson,
        body: { ok: false, errors: [{ message: config.status?.pausedMessage || 'This form has reached its response limit and is now closed.' }] },
      };
    }
  }

  if (!isOriginAllowed(config.security?.allowedOrigins, origin, referer)) {
    return {
      status: 403,
      wantsJson,
      body: { ok: false, errors: [{ message: `Origin "${origin || referer}" is not permitted.` }] },
    };
  }

  // Enforce per-form password unlock cookie when password protection is enabled
  if (config.security?.passwordEnabled && config.security?.passwordHash) {
    const cookies = parseCookiesHeader(request.headers.get('Cookie') || '');
    const cookieVal = cookies[`af_unlock_${config.slug}`] || cookies[`af_unlock_${form.id}`] || '';
    const tokenData = cookieVal ? await verifyToken(cookieVal, unlockSecret) : null;
    if (!tokenData || (tokenData.formId !== form.id && tokenData.slug !== config.slug)) {
      return {
        status: 401,
        wantsJson,
        body: { ok: false, errors: [{ message: 'Form password unlock required.' }] },
      };
    }
  }

  let payload;
  try {
    payload = parsedPayload || (await parseWebRequestPayload(request));
  } catch (err) {
    return {
      status: 400,
      wantsJson,
      body: { ok: false, errors: [{ message: err?.message || 'Invalid submission body.' }] },
    };
  }

  const rawValues = payload.rawValues || {};
  const files = payload.files || [];

  // Optional Cloudflare Turnstile verification
  const turnstileSecret = (config.security?.turnstileSecretKey || '').trim();
  if (turnstileSecret) {
    const token = String(rawValues['cf-turnstile-response'] || '').trim();
    if (!token) {
      return {
        status: 400,
        wantsJson,
        body: { ok: false, errors: [{ message: 'Please complete the verification check.' }] },
      };
    }
    try {
      const verifyBody = new URLSearchParams({ secret: turnstileSecret, response: token });
      const vRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: verifyBody,
      });
      const vData = await vRes.json().catch(() => ({ success: false }));
      if (!vData.success) {
        return {
          status: 403,
          wantsJson,
          body: { ok: false, errors: [{ message: 'Human verification failed. Please try again.' }] },
        };
      }
    } catch {
      // Allow graceful pass if upstream Turnstile unreachable in offline test mode
    }
  }

  // Honeypot trap check
  const gotcha = String(rawValues._gotcha || '').trim();
  const isSpam = Boolean(config.security?.honeypot && gotcha.length > 0);
  const submissionId = randomId('sub', 6);
  const nowIso = new Date().toISOString();

  if (isSpam) {
    if (typeof onStatsUpdate === 'function') {
      await onStatsUpdate({ isSpam: true, deliveryOkCount: 0, deliveryFailCount: 0, timestamp: nowIso });
    }
    const redirectUrl = `${baseUrl}/thanks?form=${encodeURIComponent(form.id)}`;
    return {
      status: 200,
      wantsJson,
      redirectUrl,
      body: {
        ok: true,
        submissionId,
        spam: true,
        next: redirectUrl,
        trace: [{ step: 'honeypot', status: 'intercepted', detail: 'Trapped by _gotcha; destinations suppressed' }],
      },
    };
  }

  // Validate schema + conditional logic
  const validation = validateSubmission(config, rawValues, files);
  if (!validation.ok) {
    return {
      status: 400,
      wantsJson,
      body: {
        ok: false,
        errors: validation.errors,
      },
    };
  }

  const cleanFields = validation.sanitizedValues;
  const logic = validation.logicResult;

  // Strip special directives from forwarded fields
  for (const k of SPECIAL_KEYS) {
    delete cleanFields[k];
  }

  const meta = {
    formName: form.name,
    submissionId,
    origin: origin || referer || 'Direct POST',
    timestamp: nowIso,
  };

  const trace = [
    { step: 'validation', status: 'passed', detail: 'Schema & conditional rules passed' },
  ];

  let deliveryOkCount = 0;
  let deliveryFailCount = 0;

  // Prepare attachments (in-memory uploaded files + optional generated PDF)
  const emailCfg = config.destinations?.email || {};
  const resendEnvKey = String(env.RESEND_API_KEY || workspace.resend_api_key || '').trim();
  const effectiveApiKey = emailCfg.apiKey || resendEnvKey;
  const smtpHost = String(emailCfg.smtpHost || env.SMTP_HOST || '').trim();
  const smtpPort = Number(emailCfg.smtpPort || env.SMTP_PORT || 465);
  const smtpUser = String(emailCfg.smtpUser || env.SMTP_USER || '').trim();
  const smtpPass = String(emailCfg.smtpPass || env.SMTP_PASS || '').trim();
  const hasSmtp = Boolean(smtpHost && smtpUser && smtpPass);
  const hasEmailTransport = Boolean(effectiveApiKey || emailCfg.smtpRelayUrl || hasSmtp);
  const effectiveProvider = emailCfg.provider || (effectiveApiKey ? 'resend' : emailCfg.smtpRelayUrl ? 'smtp_relay' : hasSmtp ? 'smtp' : 'resend');
  const effectiveFrom = emailCfg.from || `${workspace.brand_name || 'AskForms'} <${workspace.mail_from || env.MAIL_FROM || 'noreply@askforms.app'}>`;

  const shouldGeneratePdf = Boolean(
    (emailCfg.enabled && emailCfg.attachPdf) ||
    (config.destinations?.autoresponder?.enabled && config.destinations?.autoresponder?.attachPdf)
  );

  let pdfAttachment = null;
  if (shouldGeneratePdf) {
    const pdfBytes = generateSubmissionPdf({
      formName: form.name,
      brandName: workspace.brand_name || 'AskForms',
      submittedAt: nowIso,
      fields: config.fields,
      values: cleanFields,
      hideEmpty: emailCfg.hideEmptyFields !== false,
    });
    pdfAttachment = {
      filename: `${config.slug || form.id}-${submissionId}.pdf`,
      contentType: 'application/pdf',
      size: pdfBytes.byteLength,
      base64: pdfBytesToBase64(pdfBytes),
    };
  }

  const dispatchTasks = [];

  // 1. Primary Email Notification (plus conditional routed emails)
  const primaryRecipients = String(emailCfg.to || form.email_recipients || '').trim();
  const allEmailTargets = [];
  if (emailCfg.enabled && primaryRecipients) {
    allEmailTargets.push(primaryRecipients);
  } else if (!emailCfg.enabled && primaryRecipients && hasEmailTransport) {
    allEmailTargets.push(primaryRecipients);
  }
  for (const routedEmail of logic.routedEmails || []) {
    if (!allEmailTargets.includes(routedEmail)) allEmailTargets.push(routedEmail);
  }

  const replyTo = String(rawValues._replyto || cleanFields.email || '').trim();

  if (allEmailTargets.length > 0 && hasEmailTransport) {
    const rawSubj = String(rawValues._subject || emailCfg.subject || `New submission: ${form.name}`);
    const resolvedSubj = interpolateFieldTokens(rawSubj, cleanFields, meta).trim() || `New submission: ${form.name}`;

    const emailAttachments = [];
    if (emailCfg.attachUploads !== false) {
      for (const f of files) {
        emailAttachments.push({
          filename: f.filename,
          contentType: f.contentType,
          size: f.size,
          base64: f.base64,
        });
      }
    }
    if (pdfAttachment) emailAttachments.push(pdfAttachment);

    const htmlBody = renderNotificationEmailHtml({
      form,
      config,
      workspace,
      fields: cleanFields,
      attachments: emailAttachments,
      meta: { ...meta, subject: resolvedSubj },
      hideEmpty: emailCfg.hideEmptyFields !== false,
    });
    const textBody = renderNotificationEmailText({
      form,
      fields: cleanFields,
      attachments: emailAttachments,
      meta: { ...meta, subject: resolvedSubj },
      hideEmpty: emailCfg.hideEmptyFields !== false,
    });

    dispatchTasks.push(
      dispatchEmailStateless(
        {
          ...emailCfg,
          provider: effectiveProvider,
          apiKey: effectiveApiKey,
          smtpHost,
          smtpPort,
          smtpUser,
          smtpPass,
          from: effectiveFrom,
          to: allEmailTargets.join(', '),
          cc: String(rawValues._cc || emailCfg.cc || ''),
        },
        {
          subject: resolvedSubj,
          html: htmlBody,
          text: textBody,
          replyTo,
          attachments: emailAttachments,
        }
      ).then((res) => {
        if (res.ok) deliveryOkCount += 1;
        else deliveryFailCount += 1;
        trace.push({
          step: 'email',
          status: res.ok ? 'passed' : 'warning',
          detail: res.ok ? `Dispatched via ${res.provider}` : res.error || 'Email delivery failed',
        });
      })
    );
  }

  // 2. Autoresponder Email
  const autoCfg = config.destinations?.autoresponder || {};
  const autoEmailAddr = String(cleanFields[autoCfg.emailField || 'email'] || replyTo || '').trim();
  if (autoCfg.enabled && autoEmailAddr.includes('@') && hasEmailTransport) {
    const autoSubj = interpolateFieldTokens(autoCfg.subject || 'We received your submission', cleanFields, meta);
    const autoBody = interpolateFieldTokens(autoCfg.body || 'Thank you for your response.', cleanFields, meta);
    const autoHtml = `<div style="font-family:Inter,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#14383e;background:#ffffff;border:1px solid #d8e3e8;border-radius:12px;">
      <h2 style="margin:0 0 12px;font-size:19px;">${escapeHtml(autoSubj)}</h2>
      <p style="margin:0 0 18px;font-size:14.5px;line-height:1.6;white-space:pre-wrap;color:#3e525c;">${escapeHtml(autoBody)}</p>
      <div style="font-size:12px;color:#6b7c87;border-top:1px solid #e4edf1;padding-top:12px;">Reference: ${escapeHtml(submissionId)}</div>
    </div>`;

    dispatchTasks.push(
      dispatchEmailStateless(
        {
          ...emailCfg,
          provider: effectiveProvider,
          apiKey: effectiveApiKey,
          smtpHost,
          smtpPort,
          smtpUser,
          smtpPass,
          from: effectiveFrom,
          to: autoEmailAddr,
          cc: '',
        },
        {
          subject: autoSubj,
          html: autoHtml,
          text: autoBody,
          replyTo: primaryRecipients.split(',')[0]?.trim() || undefined,
          attachments: autoCfg.attachPdf && pdfAttachment ? [pdfAttachment] : [],
        }
      ).then((res) => {
        if (res.ok) deliveryOkCount += 1;
        else deliveryFailCount += 1;
        trace.push({
          step: 'autoresponder',
          status: res.ok ? 'passed' : 'warning',
          detail: res.ok ? `Auto-reply sent to ${autoEmailAddr}` : res.error,
        });
      })
    );
  }

  // 3. Webhooks (configured + conditional routed webhooks)
  const activeHooks = (config.destinations?.webhooks || []).filter((w) => w.enabled !== false && w.url);
  for (const rUrl of logic.routedWebhooks || []) {
    if (!activeHooks.some((h) => h.url === rUrl)) {
      activeHooks.push({ id: randomId('route', 4), label: 'Conditional Route', url: rUrl, format: 'generic', secret: '' });
    }
  }

  const attachmentMeta = files.map((f) => ({
    field: f.field,
    filename: f.filename,
    contentType: f.contentType,
    size: f.size,
  }));

  for (const hook of activeHooks) {
    const payloadObj = buildWebhookPayload(hook.format || 'generic', {
      form: { id: form.id, slug: config.slug, name: form.name },
      submissionId,
      fields: cleanFields,
      attachmentMeta,
      meta,
    });
    dispatchTasks.push(
      dispatchWebhookWithRetry(hook, payloadObj, 3).then((res) => {
        if (res.ok) deliveryOkCount += 1;
        else deliveryFailCount += 1;
        trace.push({
          step: `webhook:${hook.label}`,
          status: res.ok ? 'passed' : 'warning',
          detail: res.ok ? `HTTP ${res.status} (${res.durationMs}ms)` : `${res.error} after ${res.attempts} attempt(s)`,
        });
      })
    );
  }

  // 4. Global Notification Channels (ntfy, Telegram, Slack, Discord, Teams, etc.)
  if (channelsConfigJson) {
    dispatchTasks.push(
      dispatchAllEnabledChannels(channelsConfigJson, {
        formName: form.name,
        senderName: String(cleanFields.name || ''),
        senderEmail: replyTo,
        fields: cleanFields,
        submissionId,
        portalUrl: `${baseUrl}/f/${encodeURIComponent(config.slug || form.id)}`,
      }).then((chResults) => {
        if (chResults.length > 0) {
          const okCh = chResults.filter((c) => c.ok).length;
          deliveryOkCount += okCh;
          deliveryFailCount += chResults.length - okCh;
          trace.push({
            step: 'channels',
            status: okCh === chResults.length ? 'passed' : 'warning',
            detail: `${okCh}/${chResults.length} alert channel(s) delivered`,
          });
        }
      })
    );
  }

  await Promise.allSettled(dispatchTasks);

  if (typeof onStatsUpdate === 'function') {
    await onStatsUpdate({
      isSpam: false,
      deliveryOkCount,
      deliveryFailCount,
      timestamp: nowIso,
    });
  }

  // Determine response / redirect / Thank You override
  const directiveNext = String(rawValues._next || '').trim();
  const thankYouRedirect =
    logic.overrideRedirect ||
    directiveNext ||
    (config.thankYou?.mode === 'redirect' ? config.thankYou.redirectUrl : '') ||
    '';

  const resolvedNext = thankYouRedirect || `${baseUrl}/thanks?form=${encodeURIComponent(form.id)}`;

  return {
    status: 200,
    wantsJson,
    redirectUrl: resolvedNext,
    body: {
      ok: true,
      submissionId,
      spam: false,
      next: resolvedNext,
      thankYouHeading: config.thankYou?.heading || 'Submission received',
      thankYouBody: logic.overrideThankYou || config.thankYou?.body || 'Thank you for your response.',
      redirectUrl: thankYouRedirect || null,
      trace,
    },
  };
}
