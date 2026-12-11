import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { hmacSha256Hex } from '../core/crypto.js';
import { dispatchWebhookWithRetry } from '../core/ingest.js';
import { evaluateConditions } from '../core/logic.js';
import { generateSubmissionPdf } from '../core/pdf.js';
import { generateQrSvg } from '../core/qr.js';
import { renderPasswordGatePage, renderPublicFormPage } from '../core/renderer.js';
import {
  FIELD_TYPES,
  mergeFormConfigUpdate,
  normalizeFormConfig,
  sanitizeConfigForAdmin,
} from '../core/schema.js';
import { applyInputMask, checkValidationPreset, matchesMask, validateSubmission } from '../core/validation.js';

function startMockHttpServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      const chunks = [];
      for await (const ch of req) chunks.push(ch);
      const rawBody = Buffer.concat(chunks).toString('utf8');
      await handler(req, res, rawBody);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function waitForHttpReady(url, timeoutMs = 8000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function runUnitTests() {
  // 1. Schema: All 21 FIELD_TYPES, Shrink widths, compound types, sanitization
  assert.equal(FIELD_TYPES.length, 21, 'Expected 21 canonical P0/Jotform-parity field types');
  const allFieldsCfg = normalizeFormConfig({
    id: 'all-19',
    name: 'All 19 Fields',
    config: {
      layout: 'classic',
      fields: FIELD_TYPES.map((t, i) => ({
        name: `f_${t.type}_${i}`,
        type: t.type,
        label: t.label,
        shrink: i % 3 === 0 ? 'full' : i % 3 === 1 ? 'half' : 'third',
        options: t.hasOptions ? ['One', 'Two'] : [],
      })),
    },
  });
  assert.equal(allFieldsCfg.fields.length, 21);
  assert.equal(allFieldsCfg.fields[0].shrink, 'full');
  assert.equal(allFieldsCfg.fields[1].shrink, 'half');
  assert.equal(allFieldsCfg.fields[2].shrink, 'third');
  assert.ok(allFieldsCfg.fields.some((f) => f.type === 'fullname'));
  assert.ok(allFieldsCfg.fields.some((f) => f.type === 'address'));
  assert.ok(allFieldsCfg.fields.some((f) => f.type === 'rating'));
  assert.ok(allFieldsCfg.fields.some((f) => f.type === 'scale'));

  const withSecrets = await mergeFormConfigUpdate(allFieldsCfg, {
    new_form_password: 'top-secret-password',
    turnstile_secret_key: '0xTurnstileSecret',
    config: {
      destinations: {
        email: { enabled: true, provider: 'resend', apiKey: 're_secret_123', to: 'ops@example.com' },
      },
    },
  });
  const sanitized = sanitizeConfigForAdmin(withSecrets);
  assert.equal(sanitized.security.passwordHash, undefined, 'passwordHash must never be exposed to admin client');
  assert.equal(sanitized.security.passwordEnabled, true);
  assert.equal(sanitized.security.hasTurnstileSecret, true);
  assert.equal(sanitized.security.turnstileSecretKey, undefined);
  assert.equal(sanitized.destinations.email.apiKey, '');
  assert.equal(sanitized.destinations.email.hasApiKey, true);
  console.log('[PASS] Unit 1: 19 field schema normalization, Shrink widths & secret sanitization');

  // 2. Validation presets, bounds & input masks
  assert.equal(checkValidationPreset('Taylor', { preset: 'alphabetic' }), null);
  assert.ok(checkValidationPreset('Taylor99', { preset: 'alphabetic' }));
  assert.equal(checkValidationPreset('ABC123', { preset: 'alphanumeric' }), null);
  assert.equal(checkValidationPreset('42', { preset: 'numeric' }), null);
  assert.equal(checkValidationPreset('$1,240.50', { preset: 'currency' }), null);
  assert.equal(checkValidationPreset('alex@example.com.au', { preset: 'email' }), null);
  assert.equal(checkValidationPreset('https://askforms.app', { preset: 'url' }), null);
  assert.equal(checkValidationPreset('INV-2048', { preset: 'regex', pattern: '^INV-[0-9]{4}$' }), null);
  assert.ok(checkValidationPreset('BAD-12', { preset: 'regex', pattern: '^INV-[0-9]{4}$' }));

  const boundsCfg = normalizeFormConfig({
    id: 'bounds-test',
    name: 'Bounds',
    config: {
      fields: [
        { name: 'qty', type: 'number', label: 'Quantity', validation: { preset: 'numeric', min: 10, max: 100 } },
        { name: 'code', type: 'text', label: 'Code', validation: { minLength: 3, maxLength: 5 } },
      ],
    },
  });
  assert.equal(validateSubmission(boundsCfg, { qty: '5', code: 'abcd' }).ok, false);
  assert.equal(validateSubmission(boundsCfg, { qty: '150', code: 'abcd' }).ok, false);
  assert.equal(validateSubmission(boundsCfg, { qty: '42', code: 'ab' }).ok, false);
  assert.equal(validateSubmission(boundsCfg, { qty: '42', code: 'abcdef' }).ok, false);
  assert.equal(validateSubmission(boundsCfg, { qty: '42', code: 'abcd' }).ok, true);

  assert.equal(applyInputMask('ab1234', '@@-####'), 'ab-1234');
  assert.equal(matchesMask('0412 345 678', '#### ### ###'), true);
  assert.equal(matchesMask('0412 345', '#### ### ###'), false);
  assert.equal(matchesMask('AB-1234', '@@-####'), true);
  assert.equal(matchesMask('12-ABCD', '@@-####'), false);
  console.log('[PASS] Unit 2: Validation presets, min/max bounds & @/#/* input masks');

  // 3. Conditional logic & hidden field validation bypass
  const logicCfg = normalizeFormConfig({
    id: 'logic-test',
    name: 'Logic Test',
    config: {
      fields: [
        { name: 'type', type: 'dropdown', label: 'Type', options: ['Support', 'Sales', 'VIP'], required: true },
        { name: 'secret_notes', type: 'text', label: 'Secret Notes', required: true },
        { name: 'company', type: 'text', label: 'Company', required: false },
        { name: 'opt_field', type: 'text', label: 'Optional To Required', required: false },
        { name: 'req_to_opt', type: 'text', label: 'Required To Optional', required: true },
        { name: 'pb2', type: 'page_break', label: 'Page 2' },
        { name: 'budget', type: 'number', label: 'Budget', required: false },
      ],
      conditions: [
        { ifField: 'type', operator: 'equals', value: 'VIP', action: 'show', target: 'secret_notes' },
        { ifField: 'type', operator: 'equals', value: 'Support', action: 'hide', target: 'company' },
        { ifField: 'type', operator: 'equals', value: 'Support', action: 'require', target: 'opt_field' },
        { ifField: 'type', operator: 'equals', value: 'Support', action: 'unrequire', target: 'req_to_opt' },
        { ifField: 'type', operator: 'equals', value: 'Support', action: 'skip_page', target: '2' },
        { ifField: 'type', operator: 'equals', value: 'VIP', action: 'redirect', target: 'https://vip.example.com' },
        { ifField: 'type', operator: 'equals', value: 'Sales', action: 'thank_you', target: 'Custom Sales Thanks' },
        { ifField: 'budget', operator: 'gt', value: '10000', action: 'route_email', target: 'enterprise@example.com' },
        { ifField: 'budget', operator: 'gt', value: '10000', action: 'route_webhook', target: 'https://hooks.example.com/big' },
      ],
    },
  });

  const evSupport = evaluateConditions(logicCfg, { type: 'Support', budget: '25000' });
  assert.ok(evSupport.hiddenFields.has('secret_notes'), '"show" target must be hidden when unmatched');
  assert.ok(evSupport.hiddenFields.has('company'), '"hide" target must be hidden when matched');
  assert.equal(evSupport.requiredOverrides.get('opt_field'), true);
  assert.equal(evSupport.requiredOverrides.get('req_to_opt'), false);
  assert.equal(evSupport.skipToPage, 2);
  assert.deepEqual(evSupport.routedEmails, ['enterprise@example.com']);
  assert.deepEqual(evSupport.routedWebhooks, ['https://hooks.example.com/big']);

  const evVip = evaluateConditions(logicCfg, { type: 'VIP' });
  assert.equal(evVip.hiddenFields.has('secret_notes'), false);
  assert.equal(evVip.overrideRedirect, 'https://vip.example.com');

  const evSales = evaluateConditions(logicCfg, { type: 'Sales' });
  assert.equal(evSales.overrideThankYou, 'Custom Sales Thanks');

  // Verify hidden required field `secret_notes` skips validation and strips injected value
  const valMissingOpt = validateSubmission(logicCfg, { type: 'Support', company: 'Injected Hidden Value', secret_notes: 'Hidden Note' }, []);
  assert.equal(valMissingOpt.ok, false, 'cond require on opt_field should fail when empty');
  assert.ok(valMissingOpt.errors.some((e) => e.field === 'opt_field'));

  const valOk = validateSubmission(logicCfg, { type: 'Support', opt_field: 'Ticket-9', company: 'Injected', secret_notes: 'Injected' }, []);
  assert.equal(valOk.ok, true);
  assert.equal(valOk.sanitizedValues.company, undefined, 'Hidden field value must be stripped');
  assert.equal(valOk.sanitizedValues.secret_notes, undefined, 'Hidden show-target value must be stripped');
  console.log('[PASS] Unit 3: Conditional logic all 9 actions & hidden-field stripping/bypass');

  // 4. Renderer: Classic, Card, Page Break, URL Prefill, removeBranding, Password Gate
  const ws = { brand_name: 'Acme Studio', accent_color: '#14383e', bg_color: '#eef4f6' };
  const classicHtml = renderPublicFormPage({
    form: { id: 'f1', name: 'Classic Multi', slug: 'classic-multi' },
    config: logicCfg,
    workspace: ws,
    baseUrl: 'http://localhost:3851',
    unlocked: true,
    prefill: { name: 'Taylor Gimson', company: 'Burra Care' },
    removeBranding: false,
  });
  assert.ok(classicHtml.includes('<div class="af-powered">Powered by'), 'Expected footer badge when removeBranding=false');
  assert.ok(classicHtml.includes('Burra Care'), 'Expected URL prefill injected');
  assert.ok(classicHtml.includes('data-step-index="1"') && classicHtml.includes('data-step-index="2"'), 'Expected multi-page markup');
  assert.ok(classicHtml.includes('split(/\\s+/)'), 'Expected rendered client prefill whitespace regex');
  assert.ok(classicHtml.includes('[^\\s@]+@[^\\s@]+\\.[^\\s@]+'), 'Expected rendered client email regex');

  const cardCfg = normalizeFormConfig({ ...logicCfg, config: { ...logicCfg, layout: 'card' } });
  const cardHtml = renderPublicFormPage({
    form: { id: 'f2', name: 'Card Flow', slug: 'card-flow' },
    config: cardCfg,
    workspace: ws,
    baseUrl: 'http://localhost:3851',
    unlocked: true,
    removeBranding: true,
  });
  assert.ok(cardHtml.includes('af-card-step-num'), 'Expected Card layout container');
  assert.equal(cardHtml.includes('<div class="af-powered">'), false, 'Expected footer badge omitted when removeBranding=true');

  const pwHtml = renderPasswordGatePage({
    form: { id: 'f1', name: 'Private Form' },
    slug: 'private-form',
    baseUrl: 'http://localhost:3851',
    workspace: ws,
  });
  assert.ok(pwHtml.includes('/f/private-form/unlock') && pwHtml.includes('type="password"'));
  console.log('[PASS] Unit 4: Public renderer (Classic/Card/Pages/Prefill/Branding/PasswordGate)');

  // 5. PDF 1.4 Generator
  const pdfBytes = generateSubmissionPdf({
    formName: 'Intake Form',
    brandName: 'Acme Studio',
    submittedAt: '2026-12-11T10:00:00Z',
    fields: [
      { name: 'name', label: 'Full Name', type: 'fullname' },
      { name: 'email', label: 'Email', type: 'email' },
    ],
    values: { name: 'Taylor Gimson', email: 'taylor@teagee.com' },
  });
  const pdfStr = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(pdfStr.startsWith('%PDF-1.4'), 'PDF must start with %PDF-1.4');
  assert.ok(pdfStr.trim().endsWith('%%EOF'), 'PDF must end with %%EOF');
  assert.ok(pdfStr.includes('Taylor Gimson') && pdfStr.includes('Full Name'));
  console.log('[PASS] Unit 5: Pure-JS multi-page PDF 1.4 structure');

  // 6. Pure-JS QR Code SVG
  const qr1 = generateQrSvg('https://askforms.app/f/client-intake');
  const qr2 = generateQrSvg('https://askforms.app/f/client-intake');
  assert.ok(qr1.includes('<svg') && (qr1.includes('<path') || qr1.includes('<rect')));
  assert.equal(qr1, qr2, 'QR generation must be deterministic');
  console.log('[PASS] Unit 6: Pure-JS deterministic QR Code SVG');

  // 7. HMAC-SHA256 Signing + Retry-on-500 Webhook Delivery
  let attempts = 0;
  let capturedSig = '';
  let capturedRaw = '';
  const whMock = await startMockHttpServer(async (req, res, rawBody) => {
    attempts += 1;
    if (attempts < 3) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Temporary error');
      return;
    }
    capturedSig = String(req.headers['x-askforms-signature'] || '');
    capturedRaw = rawBody;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
  });

  try {
    const whSecret = 'whsec_test_9911';
    const payload = { event: 'submission.created', submission: { id: 'sub_1', data: { name: 'Taylor' } } };
    const result = await dispatchWebhookWithRetry({ url: whMock.url, secret: whSecret, format: 'generic' }, payload, 3);
    assert.equal(result.ok, true);
    assert.equal(attempts, 3, 'Expected 2 retries on 500 followed by success on attempt 3');
    const expectedSig = `sha256=${await hmacSha256Hex(whSecret, capturedRaw)}`;
    assert.equal(capturedSig, expectedSig, 'Webhook HMAC signature mismatch');
    console.log('[PASS] Unit 7: Web Crypto HMAC-SHA256 signing & 3-attempt retry on 500');
  } finally {
    whMock.server.close();
  }
}

async function runLiveE2E() {
  const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'askforms-e2e-'));
  const port = 3851;
  const baseUrl = `http://127.0.0.1:${port}`;
  const adminPassword = 'phase1-test-password';

  let webhookReceived = null;
  let emailRelayReceived = null;

  const mockSink = await startMockHttpServer(async (req, res, rawBody) => {
    if (req.url === '/hook') {
      webhookReceived = {
        headers: req.headers,
        rawBody,
        json: JSON.parse(rawBody),
      };
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
      return;
    }
    if (req.url === '/relay') {
      emailRelayReceived = {
        headers: req.headers,
        json: JSON.parse(rawBody),
      };
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"id":"relay_1"}');
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const srvProc = spawn('node', ['server/index.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      PUBLIC_URL: baseUrl,
      DATA_DIR: tempDataDir,
      ADMIN_PASSWORD: adminPassword,
      SEED_DEMO: 'true',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let srvStderr = '';
  srvProc.stderr.on('data', (chunk) => {
    srvStderr += chunk.toString();
  });

  try {
    await waitForHttpReady(`${baseUrl}/api/auth/status`);

    // 1. Login via admin API
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: adminPassword }),
    });
    assert.equal(loginRes.status, 200);
    const adminCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(adminCookie.includes('askforms_admin_session='), `Expected session cookie, got ${srvStderr}`);

    // 2. Create password-protected form with conditional logic, webhook HMAC & SMTP relay email
    const whSecret = 'whsec_e2e_4242';
    const formSlug = 'e2e-stateless-intake';
    const createRes = await fetch(`${baseUrl}/api/forms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        name: 'E2E Stateless Intake',
        slug: formSlug,
        client_name: 'E2E Client',
        new_form_password: 'open-sesame',
        config: {
          layout: 'classic',
          fields: [
            { name: 'name', type: 'fullname', label: 'Full Name', required: true },
            { name: 'email', type: 'email', label: 'Email', required: true },
            { name: 'mode', type: 'dropdown', label: 'Mode', options: ['Standard', 'Urgent'], required: true },
            { name: 'urgent_reason', type: 'text', label: 'Urgent Reason', required: true },
            { name: 'doc', type: 'file', label: 'Supporting File', required: true },
            { name: 'sig', type: 'signature', label: 'Signature', required: true },
          ],
          conditions: [
            { ifField: 'mode', operator: 'equals', value: 'Urgent', action: 'show', target: 'urgent_reason' },
          ],
          destinations: {
            email: {
              enabled: true,
              provider: 'smtp_relay',
              smtpRelayUrl: `${mockSink.url}/relay`,
              apiKey: 'relay_tok_abc',
              from: 'forms@e2e.test',
              to: 'intake@e2e.test',
              subject: 'Intake from {name}',
              attachPdf: true,
              attachUploads: true,
            },
            webhooks: [
              {
                id: 'wh_e2e',
                label: 'E2E Sink',
                url: `${mockSink.url}/hook`,
                format: 'generic',
                secret: whSecret,
                enabled: true,
              },
            ],
          },
        },
      }),
    });
    assert.equal(createRes.status, 201);
    const { form: createdForm } = await createRes.json();
    assert.equal(createdForm.slug, formSlug);

    // 3. Password gate behavior
    const lockedRes = await fetch(`${baseUrl}/f/${formSlug}`);
    assert.equal(lockedRes.status, 200);
    const lockedHtml = await lockedRes.text();
    assert.ok(lockedHtml.includes('type="password"') && lockedHtml.includes('/unlock'), 'Expected password gate');
    assert.equal(lockedHtml.includes('urgent_reason'), false, 'Form fields must not render behind lock');

    const badUnlockRes = await fetch(`${baseUrl}/f/${formSlug}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ password: 'wrong-password' }),
    });
    assert.equal(badUnlockRes.status, 401);

    const goodUnlockRes = await fetch(`${baseUrl}/f/${formSlug}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ password: 'open-sesame' }),
    });
    assert.equal(goodUnlockRes.status, 200);
    const unlockCookie = (goodUnlockRes.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(unlockCookie.startsWith(`af_unlock_${formSlug}=`));

    // 4. Unlocked GET with URL prefill
    const prefillRes = await fetch(`${baseUrl}/f/${formSlug}?name=Taylor+Gimson&email=taylor%40example.com`, {
      headers: { Cookie: unlockCookie },
    });
    assert.equal(prefillRes.status, 200);
    const unlockedHtml = await prefillRes.text();
    assert.ok(unlockedHtml.includes('taylor@example.com'), 'Expected prefilled email');
    assert.ok(unlockedHtml.includes('value="Taylor"') && unlockedHtml.includes('value="Gimson"'), 'Expected scalar ?name= prefill to split into First and Last name inputs');

    // 5. Submit multipart/form-data (with Urgent hidden bypass check + file + signature)
    const fd = new FormData();
    fd.append('name__first', 'Taylor');
    fd.append('name__last', 'Gimson');
    fd.append('email', 'taylor@example.com');
    fd.append('mode', 'Standard');
    fd.append('urgent_reason', 'SHOULD_BE_STRIPPED');
    fd.append('sig', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=');
    fd.append('doc', new Blob(['hello world'], { type: 'text/plain' }), 'sample.txt');

    const submitRes = await fetch(`${baseUrl}/f/${formSlug}`, {
      method: 'POST',
      headers: { Accept: 'application/json', Cookie: unlockCookie },
      body: fd,
    });
    assert.equal(submitRes.status, 200, 'Stateless submission must succeed with unlocked cookie');
    const submitJson = await submitRes.json();
    assert.equal(submitJson.ok, true);

    // Verify Webhook HMAC + Hidden Field Stripping
    assert.ok(webhookReceived, 'Mock webhook receiver did not receive payload');
    const expectedHmac = `sha256=${await hmacSha256Hex(whSecret, webhookReceived.rawBody)}`;
    assert.equal(webhookReceived.headers['x-askforms-signature'], expectedHmac);
    assert.equal(webhookReceived.json.submission.data.name, 'Taylor Gimson');
    assert.equal(webhookReceived.json.submission.data.urgent_reason, undefined, 'Hidden field must be stripped from payload');

    // Verify Email Relay received PDF + uploaded sample.txt
    assert.ok(emailRelayReceived, 'Mock email relay did not receive email');
    assert.equal(emailRelayReceived.headers.authorization, 'Bearer relay_tok_abc');
    assert.equal(emailRelayReceived.json.subject, 'Intake from Taylor Gimson');
    const atts = emailRelayReceived.json.attachments || [];
    const pdfAtt = atts.find((a) => a.filename.endsWith('.pdf'));
    const txtAtt = atts.find((a) => a.filename === 'sample.txt');
    assert.ok(pdfAtt, 'Expected generated PDF summary attachment');
    assert.ok(Buffer.from(pdfAtt.contentBase64, 'base64').toString('latin1').startsWith('%PDF-1.4'));
    assert.ok(txtAtt, 'Expected forwarded upload sample.txt');
    assert.equal(Buffer.from(txtAtt.contentBase64, 'base64').toString('utf8'), 'hello world');

    // 6. Verify Zero-Retention DB invariants & Zero disk uploads
    const inspectDb = new DatabaseSync(path.join(tempDataDir, 'formflow.db'));
    const tables = inspectDb.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name);
    assert.equal(tables.includes('submissions'), false, 'submissions table must not exist');
    assert.equal(tables.includes('mail_logs'), false, 'mail_logs table must not exist');
    assert.equal(tables.includes('webhook_logs'), false, 'webhook_logs table must not exist');

    const formRow = inspectDb.prepare('SELECT forwarded_count, delivery_ok_count FROM forms WHERE id = ?').get(createdForm.id);
    assert.equal(formRow.forwarded_count, 1);
    assert.ok(formRow.delivery_ok_count >= 1);
    assert.equal(fs.existsSync(path.join(tempDataDir, 'uploads')), false, 'uploads dir must never be created');
    inspectDb.close();

    // 7. Verify QR SVG & Legacy 410 Gone routes
    const qrApiRes = await fetch(`${baseUrl}/api/forms/${createdForm.id}/qr.svg`, { headers: { Cookie: adminCookie } });
    assert.equal(qrApiRes.status, 200);
    assert.ok((qrApiRes.headers.get('content-type') || '').includes('image/svg+xml'));
    assert.ok((await qrApiRes.text()).includes('<svg'));

    const qrPreviewRes = await fetch(`${baseUrl}/qr-preview.svg?slug=${formSlug}`);
    assert.equal(qrPreviewRes.status, 200);
    assert.ok((await qrPreviewRes.text()).includes('<svg'));

    for (const gonePath of ['/manage', '/api/mail-logs', '/api/webhook-logs', `/api/forms/${createdForm.id}/submissions`]) {
      const r = await fetch(`${baseUrl}${gonePath}`, { headers: { Cookie: adminCookie } });
      assert.equal(r.status, 410, `${gonePath} should return 410 Gone`);
    }

    console.log('[PASS] E2E: Password gate, prefill, multipart+PDF+HMAC pass-through, QR SVG, 410 Gone & Zero Storage DB check');
  } finally {
    srvProc.kill('SIGTERM');
    await new Promise((r) => srvProc.once('exit', r));
    mockSink.server.close();
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  }
}

await runUnitTests();
await runLiveE2E();
console.log('ALL PHASE 1 TESTS PASSED');
