import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { hmacSha256Hex } from '../core/crypto.js';
import { provisionPrivateRepoCopy, verifyStripeWebhookSignature } from '../core/delivery.js';
import { evaluateHostedPolicy, validateCustomHostname } from '../core/hosted.js';

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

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

function rawHttpGet({ port, pathName, hostHeader }) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: pathName,
        method: 'GET',
        headers: hostHeader ? { Host: hostHeader } : {},
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

function startServerProcess({ port, dataDir, extraEnv = {} }) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const proc = spawn('node', ['server/index.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      PUBLIC_URL: baseUrl,
      DATA_DIR: dataDir,
      SEED_DEMO: 'false',
      ADMIN_PASSWORD: '',
      ADMIN_RESET_TOKEN: '',
      ASKFORMS_MODE: '',
      STRIPE_WEBHOOK_SECRET: '',
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  proc.stderr.on('data', (c) => {
    stderr += c.toString();
  });
  return { proc, baseUrl, getStderr: () => stderr };
}

async function stopServerProcess(proc) {
  if (!proc || proc.killed) return;
  proc.kill('SIGTERM');
  await new Promise((r) => proc.once('exit', r));
}

async function runUnitAndDeliveryTests() {
  // Hosted helpers & custom domain validation
  assert.equal(validateCustomHostname('https://Forms.BurraCare.com/path'), 'forms.burracare.com');
  assert.equal(validateCustomHostname('localhost'), '');
  assert.equal(validateCustomHostname('127.0.0.1'), '');
  assert.equal(validateCustomHostname('forms.local'), '');

  const selfHostedPolicy = evaluateHostedPolicy({ formAccountId: '', workspace: { remove_branding: true } });
  assert.equal(selfHostedPolicy.isHosted, false);
  assert.equal(selfHostedPolicy.removeBranding, true);
  assert.equal(selfHostedPolicy.quotaExceeded, false);

  const hostedDefault = evaluateHostedPolicy({
    formAccountId: 'acc_1',
    subscription: { status: 'active', remove_branding: 0, monthly_limit: 2500, submissions_count: 10, usage_month: new Date().toISOString().slice(0, 7) },
  });
  assert.equal(hostedDefault.isHosted, true);
  assert.equal(hostedDefault.removeBranding, false);
  assert.equal(hostedDefault.quotaExceeded, false);

  // Stripe signature helper
  const ts = Math.floor(Date.now() / 1000);
  const sampleRaw = '{"id":"evt_test"}';
  const whSecret = 'whsec_unit_123';
  const validHex = await hmacSha256Hex(whSecret, `${ts}.${sampleRaw}`);
  assert.equal(await verifyStripeWebhookSignature(sampleRaw, `t=${ts},v1=${validHex}`, whSecret), true);
  assert.equal(await verifyStripeWebhookSignature(sampleRaw, `t=${ts},v1=deadbeef`, whSecret), false);

  // Mock GitHub REST API delivery flow
  const calls = [];
  const blobsCreated = [];
  let updatedRefSha = '';
  const mockGh = await startMockHttpServer(async (req, res, rawBody) => {
    calls.push(`${req.method} ${req.url}`);
    const body = rawBody ? JSON.parse(rawBody) : {};
    if (req.method === 'POST' && req.url === '/user/repos') {
      assert.equal(body.private, true);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          full_name: `buyer/${body.name}`,
          html_url: `https://github.com/buyer/${body.name}`,
          clone_url: `https://github.com/buyer/${body.name}.git`,
          default_branch: 'main',
        })
      );
      return;
    }
    if (req.method === 'GET' && req.url === '/repos/buyer/askforms-burracare/git/ref/heads/main') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ object: { sha: 'commit_init_000' } }));
      return;
    }
    if (req.method === 'GET' && req.url === '/repos/Teegee094/askforms-template/git/trees/HEAD?recursive=1') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          tree: [
            { path: 'README.md', mode: '100644', type: 'blob', sha: 'blob_readme' },
            { path: 'wrangler.jsonc', mode: '100644', type: 'blob', sha: 'blob_wrangler' },
            { path: 'functions', mode: '040000', type: 'tree', sha: 'tree_dir' },
          ],
        })
      );
      return;
    }
    if (req.method === 'GET' && req.url.startsWith('/repos/Teegee094/askforms-template/git/blobs/')) {
      const sha = req.url.split('/').pop();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ content: Buffer.from(`content:${sha}`).toString('base64'), encoding: 'base64' }));
      return;
    }
    if (req.method === 'POST' && req.url === '/repos/buyer/askforms-burracare/git/blobs') {
      const sha = `dst_blob_${blobsCreated.length + 1}`;
      blobsCreated.push({ sha, ...body });
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ sha }));
      return;
    }
    if (req.method === 'POST' && req.url === '/repos/buyer/askforms-burracare/git/trees') {
      assert.equal(body.tree.length, 2);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ sha: 'tree_new_123' }));
      return;
    }
    if (req.method === 'POST' && req.url === '/repos/buyer/askforms-burracare/git/commits') {
      assert.equal(body.tree, 'tree_new_123');
      assert.deepEqual(body.parents, ['commit_init_000']);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ sha: 'commit_final_999' }));
      return;
    }
    if (req.method === 'PATCH' && req.url === '/repos/buyer/askforms-burracare/git/refs/heads/main') {
      assert.equal(body.force, true);
      updatedRefSha = body.sha;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ object: { sha: updatedRefSha } }));
      return;
    }
    res.writeHead(404);
    res.end('{}');
  });

  try {
    const repoResult = await provisionPrivateRepoCopy({
      buyerToken: 'gho_buyer_tok',
      repoName: 'askforms-burracare',
      templateOwner: 'Teegee094',
      templateRepo: 'askforms-template',
      templateToken: 'ghp_src_tok',
      apiBase: mockGh.url,
    });
    assert.equal(repoResult.ok, true);
    assert.equal(repoResult.fullName, 'buyer/askforms-burracare');
    assert.equal(repoResult.filesCopied, 2);
    assert.equal(updatedRefSha, 'commit_final_999');
    assert.ok(repoResult.deployUrl.includes('https://deploy.workers.cloudflare.com/?url='));
    console.log('[PASS] Unit & Delivery: Hosted policy, domain validation, Stripe HMAC & GitHub private-repo copy');
  } finally {
    mockGh.server.close();
  }
}

async function runPhase2And3Tests() {
  const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'askforms-p23-'));
  let capturedEmail = null;
  const mockRelay = await startMockHttpServer(async (req, res, rawBody) => {
    if (req.url === '/relay') {
      capturedEmail = JSON.parse(rawBody);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"id":"relay_reset_1"}');
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const port1 = await getFreePort();
  const s1 = startServerProcess({ port: port1, dataDir: tempDataDir });

  try {
    await waitForHttpReady(`${s1.baseUrl}/api/auth/status`);

    // 1. Fresh instance: /admin & /admin/login redirect to /admin/setup; /admin/reset returns 404 without token/secret
    const adminRedir = await fetch(`${s1.baseUrl}/admin`, { redirect: 'manual' });
    assert.equal(adminRedir.status, 302);
    assert.ok((adminRedir.headers.get('location') || '').endsWith('/admin/setup'));

    const loginRedir = await fetch(`${s1.baseUrl}/admin/login`, { redirect: 'manual' });
    assert.equal(loginRedir.status, 302);
    assert.ok((loginRedir.headers.get('location') || '').endsWith('/admin/setup'));

    const resetUnsetGet = await fetch(`${s1.baseUrl}/admin/reset`);
    assert.equal(resetUnsetGet.status, 404, '/admin/reset must return 404 when ADMIN_RESET_TOKEN is unset');

    const resetUnsetPost = await fetch(`${s1.baseUrl}/api/admin/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resetToken: 'anything', newPassword: 'LongPassword123!' }),
    });
    assert.equal(resetUnsetPost.status, 404);

    // 2. Phase 3 marketing & docs verification + anti-AI audit
    for (const pagePath of ['/', '/self-hosted-guide', '/setup', '/docs/password-reset']) {
      const r = await fetch(`${s1.baseUrl}${pagePath}`);
      assert.equal(r.status, 200, `${pagePath} must return 200`);
      const html = await r.text();
      assert.ok(!html.includes('—'), `${pagePath} must not contain em dashes`);
      assert.ok(!/Sparkles|reimagined|supercharged|unleash|effortlessly/i.test(html), `${pagePath} contains banned AI copy`);
      if (pagePath === '/') {
        assert.ok(html.includes('Jotform'));
        assert.ok(html.includes('Typeform'));
        assert.ok(html.includes('Fillout'));
        assert.ok(html.includes('Tally'));
        assert.ok(html.includes('Starter'));
        assert.ok(html.includes('Unlimited'));
      }
      if (pagePath === '/docs/password-reset') {
        assert.ok(html.includes('ADMIN_RESET_TOKEN'));
        assert.ok(html.includes('Cloudflare Access'));
        assert.ok(html.includes('404'));
      }
      if (pagePath === '/self-hosted-guide') {
        assert.ok(html.includes('Deploy to Cloudflare Workers'));
        assert.ok(html.includes('wrangler.jsonc'));
      }
    }
    console.log('[PASS] Phase 3: Landing, Self-Hosted Guide & Password Reset Docs pages + anti-AI check');

    // 3. Complete /admin/setup wizard -> locks permanently
    const setupPage = await fetch(`${s1.baseUrl}/admin/setup`);
    assert.equal(setupPage.status, 200);
    const setupPost = await fetch(`${s1.baseUrl}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@burracare.com',
        password: 'InitialPassword123!',
        brand_name: 'BurraCare Forms',
        email_provider: 'smtp_relay',
        mail_from: 'forms@burracare.com',
        smtp_relay_url: `${mockRelay.url}/relay`,
      }),
    });
    assert.equal(setupPost.status, 200);
    const setupCookie = (setupPost.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(setupCookie.includes('askforms_admin_session='));

    assert.equal((await fetch(`${s1.baseUrl}/admin/setup`)).status, 403, '/admin/setup must return 403 once completed');
    assert.equal(
      (
        await fetch(`${s1.baseUrl}/api/admin/setup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'attacker@bad.test', password: 'AttackPassword123!' }),
        })
      ).status,
      403
    );

    assert.equal((await fetch(`${s1.baseUrl}/api/bootstrap`, { headers: { Cookie: setupCookie } })).status, 200);

    // 4. Self-service 15-min single-use email reset + invalidation of old session
    const forgotRes = await fetch(`${s1.baseUrl}/api/admin/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@burracare.com' }),
    });
    assert.equal(forgotRes.status, 200);
    assert.ok(capturedEmail && capturedEmail.text, 'Expected reset link email to be dispatched');
    const tokMatch = capturedEmail.text.match(/token=([^\s&"']+)/);
    assert.ok(tokMatch, 'Expected reset token URL parameter in email body');
    const resetToken = decodeURIComponent(tokMatch[1]);

    const emailResetGet = await fetch(`${s1.baseUrl}/admin/reset?token=${encodeURIComponent(resetToken)}`);
    assert.equal(emailResetGet.status, 200);

    const emailResetPost = await fetch(`${s1.baseUrl}/api/admin/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: resetToken, newPassword: 'RotatedPassword456!' }),
    });
    assert.equal(emailResetPost.status, 200);

    // Replay rejected (400) & prior cookie invalidated (401)
    assert.equal((await fetch(`${s1.baseUrl}/admin/reset?token=${encodeURIComponent(resetToken)}`)).status, 400);
    assert.equal(
      (
        await fetch(`${s1.baseUrl}/api/admin/reset`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: resetToken, newPassword: 'ReplayPassword789!' }),
        })
      ).status,
      400
    );
    assert.equal(
      (await fetch(`${s1.baseUrl}/api/bootstrap`, { headers: { Cookie: setupCookie } })).status,
      401,
      'Prior session cookie must be invalidated after password reset'
    );

    const reLoginRes = await fetch(`${s1.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner@burracare.com', password: 'RotatedPassword456!' }),
    });
    assert.equal(reLoginRes.status, 200);
    const rotatedCookie = (reLoginRes.headers.get('set-cookie') || '').split(';')[0];

    await stopServerProcess(s1.proc);

    // 5. Boot with ADMIN_RESET_TOKEN -> 200 on /admin/reset + warning status + reset & invalidate rotatedCookie
    const port2 = await getFreePort();
    const s2 = startServerProcess({
      port: port2,
      dataDir: tempDataDir,
      extraEnv: { ADMIN_RESET_TOKEN: 'emerg-secret-9941' },
    });
    try {
      await waitForHttpReady(`${s2.baseUrl}/api/auth/status`);
      const st = await (await fetch(`${s2.baseUrl}/api/auth/status`)).json();
      assert.equal(st.emergencyResetActive, true);
      assert.equal(st.setupCompleted, true);

      const emergPage = await fetch(`${s2.baseUrl}/admin/reset`);
      assert.equal(emergPage.status, 200);
      assert.ok((await emergPage.text()).includes('Emergency Password Reset'));

      const badEmerg = await fetch(`${s2.baseUrl}/api/admin/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToken: 'wrong-secret', newPassword: 'NewEmergencyPass99!' }),
      });
      assert.equal(badEmerg.status, 401);

      const okEmerg = await fetch(`${s2.baseUrl}/api/admin/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToken: 'emerg-secret-9941', newPassword: 'NewEmergencyPass99!' }),
      });
      assert.equal(okEmerg.status, 200);
      const emergJson = await okEmerg.json();
      assert.ok(String(emergJson.warning || '').includes('ADMIN_RESET_TOKEN'));

      assert.equal(
        (await fetch(`${s2.baseUrl}/api/bootstrap`, { headers: { Cookie: rotatedCookie } })).status,
        401,
        'Previous cookie must be invalidated by emergency reset'
      );

      const emergLogin = await fetch(`${s2.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'owner@burracare.com', password: 'NewEmergencyPass99!' }),
      });
      assert.equal(emergLogin.status, 200);
      console.log('[PASS] Phase 2: /admin/setup lock, single-use email reset, ADMIN_RESET_TOKEN 404/200 & session revocation');
    } finally {
      await stopServerProcess(s2.proc);
    }
  } finally {
    await stopServerProcess(s1.proc);
    mockRelay.server.close();
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  }
}

async function runPhase4HostedTests() {
  const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'askforms-p4-'));
  const whSecret = 'whsec_stripe_phase4_secret';
  const mockSink = await startMockHttpServer(async (req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
  });

  const port = await getFreePort();
  const srv = startServerProcess({
    port,
    dataDir: tempDataDir,
    extraEnv: {
      ASKFORMS_MODE: 'hosted',
      STRIPE_WEBHOOK_SECRET: whSecret,
    },
  });

  try {
    await waitForHttpReady(`${srv.baseUrl}/api/auth/status`);

    // 1. Inspect SQLite schema strictly: 4 tables only (accounts, subscriptions, domains, forms) and ZERO submission tables
    const dbCheck = new DatabaseSync(path.join(tempDataDir, 'formflow.db'));
    const tableNames = dbCheck
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((r) => r.name);
    dbCheck.close();

    for (const reqTable of ['accounts', 'subscriptions', 'domains', 'forms']) {
      assert.ok(tableNames.includes(reqTable), `Expected table ${reqTable} to exist`);
    }
    for (const bannedTable of ['submissions', 'mail_logs', 'webhook_logs']) {
      assert.ok(!tableNames.includes(bannedTable), `Zero-retention table violation: found ${bannedTable}`);
    }

    // 2. Hosted Tenant #1 & #2 signup + isolation check
    const signup1 = await fetch(`${srv.baseUrl}/api/hosted/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alpha@hosted.test',
        password: 'AlphaPassword123!',
        orgName: 'Alpha Plumbing',
        removeBranding: false,
        monthlyLimit: 2,
        stripeCustomerId: 'cus_alpha',
        stripeSubscriptionId: 'sub_alpha',
      }),
    });
    assert.equal(signup1.status, 201);
    const tenant1Cookie = (signup1.headers.get('set-cookie') || '').split(';')[0];

    const signup2 = await fetch(`${srv.baseUrl}/api/hosted/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'beta@hosted.test',
        password: 'BetaPassword123!',
        orgName: 'Beta Electrical',
      }),
    });
    assert.equal(signup2.status, 201);
    const tenant2Cookie = (signup2.headers.get('set-cookie') || '').split(';')[0];

    // Create Tenant #1 form
    const createFormRes = await fetch(`${srv.baseUrl}/api/forms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: tenant1Cookie },
      body: JSON.stringify({
        name: 'Alpha Quote Request',
        slug: 'alpha-quote',
        config: {
          layout: 'classic',
          fields: [
            { name: 'name', type: 'text', label: 'Name', required: true },
            { name: 'notes', type: 'textarea', label: 'Notes', required: false },
          ],
          destinations: {
            webhooks: [{ id: 'wh_1', label: 'Hook', url: `${mockSink.url}/hook`, enabled: true }],
          },
        },
      }),
    });
    assert.equal(createFormRes.status, 201);
    const { form: t1Form } = await createFormRes.json();

    // Verify Tenant #2 cannot see or read Tenant #1 form
    const t2FormsRes = await fetch(`${srv.baseUrl}/api/forms`, { headers: { Cookie: tenant2Cookie } });
    assert.equal((await t2FormsRes.json()).forms.length, 0);
    const t2ReadT1 = await fetch(`${srv.baseUrl}/api/forms/${t1Form.id}`, { headers: { Cookie: tenant2Cookie } });
    assert.equal(t2ReadT1.status, 404);

    // 3. Hosted subtle badge active by default (remove_branding: 0)
    const htmlWithBadge = await (await fetch(`${srv.baseUrl}/f/${t1Form.slug}`)).text();
    assert.ok(htmlWithBadge.includes('Powered by') || htmlWithBadge.includes('AskForms'), 'Expected default hosted badge when remove_branding is false');

    // 4. Stripe Webhook HMAC verification -> enable remove_branding add-on
    const badWh = await fetch(`${srv.baseUrl}/api/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': 't=100,v1=bad' },
      body: JSON.stringify({ type: 'customer.subscription.updated' }),
    });
    assert.equal(badWh.status, 400);

    const stripeEvent = JSON.stringify({
      id: 'evt_rb_1',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_alpha',
          customer: 'cus_alpha',
          status: 'active',
          metadata: { remove_branding: 'true' },
        },
      },
    });
    const ts = Math.floor(Date.now() / 1000);
    const sigHex = await hmacSha256Hex(whSecret, `${ts}.${stripeEvent}`);
    const okWh = await fetch(`${srv.baseUrl}/api/webhooks/stripe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${ts},v1=${sigHex}` },
      body: stripeEvent,
    });
    assert.equal(okWh.status, 200);

    const htmlNoBadge = await (await fetch(`${srv.baseUrl}/f/${t1Form.slug}`)).text();
    assert.ok(!htmlNoBadge.includes('Powered by'), 'Expected badge hidden after Stripe remove_branding=true webhook');

    // 5. Monthly quota enforcement (limit = 2)
    for (let i = 1; i <= 2; i += 1) {
      const subRes = await fetch(`${srv.baseUrl}/f/${t1Form.slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: `Client ${i}`, notes: 'Hello' }),
      });
      assert.equal(subRes.status, 200, `Submission #${i} should succeed within quota`);
    }

    const overQuotaRes = await fetch(`${srv.baseUrl}/f/${t1Form.slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name: 'Client 3', notes: 'Over quota' }),
    });
    assert.equal(overQuotaRes.status, 429, '3rd submission must fail with 429 monthly limit reached');

    const accRes = await (await fetch(`${srv.baseUrl}/api/hosted/account`, { headers: { Cookie: tenant1Cookie } })).json();
    assert.equal(accRes.policy.used, 2);
    assert.equal(accRes.policy.limit, 2);
    assert.equal(accRes.policy.quotaExceeded, true);

    // 6. Custom domain Host header lookup
    const addDomRes = await fetch(`${srv.baseUrl}/api/hosted/domains`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: tenant1Cookie },
      body: JSON.stringify({ hostname: 'forms.alpha-custom.test' }),
    });
    assert.equal(addDomRes.status, 201);

    const hostRouted = await rawHttpGet({
      port,
      pathName: `/f/${t1Form.slug}`,
      hostHeader: 'forms.alpha-custom.test',
    });
    assert.equal(hostRouted.status, 200);
    assert.ok(hostRouted.body.includes('Alpha Quote Request'));

    console.log('[PASS] Phase 4: 4-table zero-retention DB, tenant isolation, Stripe HMAC branding toggle, quota 429 & custom domain routing');
  } finally {
    await stopServerProcess(srv.proc);
    mockSink.server.close();
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  }
}

await runUnitAndDeliveryTests();
await runPhase2And3Tests();
await runPhase4HostedTests();
console.log('ALL PHASES 2, 3 & 4 TESTS PASSED');
