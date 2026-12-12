/**
 * Server-Rendered Self-Hosted Onboarding, Login & Recovery Pages
 * Routes: /admin/setup, /admin/login, /admin/forgot, /admin/reset
 * Zero Node-only imports. Strict /anti-ai-ui-ux compliance.
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BRAND_MARK_SVG = `<svg width="24" height="24" viewBox="0 0 240 240" fill="none" aria-hidden="true">
  <rect x="20" y="34" width="200" height="28" rx="14" fill="#14383E"/>
  <rect x="20" y="78" width="200" height="28" rx="14" fill="#14383E"/>
  <path d="M34 122H206A14 14 0 0 1 206 150H194L174 134A22 22 0 0 0 140 150H34A14 14 0 0 1 34 122Z" fill="#14383E"/>
  <rect x="20" y="166" width="122" height="28" rx="14" fill="#14383E"/>
  <path d="M162 146L200 178L162 210" stroke="#0D9488" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

function sanitizeBrand(name) {
  const clean = String(name || '').trim();
  return !clean || clean.toLowerCase() === 'centella' ? 'AskForms' : clean;
}

function wrapAdminShell({ title, bodyHtml, brandName = 'AskForms' }) {
  const safeBrand = sanitizeBrand(brandName);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} | ${escapeHtml(safeBrand)}</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <link rel="alternate icon" href="/favicon.ico?v=3" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --canvas: #eef4f6;
      --surface: #ffffff;
      --petrol: #14383e;
      --petrol-hover: #1d4f56;
      --teal: #0d9488;
      --teal-ink: #0f766e;
      --ink: #14383e;
      --ink-sub: #3e525c;
      --ink-muted: #5f737d;
      --border: #d8e3e8;
      --danger: #b91c1c;
      --danger-soft: #fef2f2;
      --danger-border: #fecaca;
      --ok: #166534;
      --ok-soft: #ecfdf5;
    }
    body {
      margin: 0;
      min-height: 100dvh;
      background: var(--canvas);
      color: var(--ink);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 14.5px;
      line-height: 1.5;
      display: grid;
      place-items: center;
      padding: 28px 18px;
      -webkit-font-smoothing: antialiased;
    }
    a { color: var(--teal-ink); text-decoration: none; font-weight: 600; }
    a:hover { text-decoration: underline; }
    .card {
      width: 100%;
      max-width: 480px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 32px;
      box-shadow: 0 12px 32px -12px rgba(20, 56, 62, 0.12);
    }
    .card-wide { max-width: 560px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; margin-bottom: 20px; text-decoration: none; color: var(--ink); }
    .brand-name { font-size: 19px; font-weight: 800; letter-spacing: -0.03em; }
    h1 { margin: 0 0 8px; font-size: 22px; font-weight: 700; letter-spacing: -0.025em; }
    .lead { margin: 0 0 22px; color: var(--ink-muted); font-size: 13.5px; }
    .field { margin-bottom: 15px; }
    .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    @media (max-width: 540px) { .field-row { grid-template-columns: 1fr; } }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 5px; color: var(--ink); }
    input, select {
      width: 100%;
      min-height: 41px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--ink);
      font: inherit;
      font-size: 14px;
      outline: none;
      transition: border-color 0.14s ease, box-shadow 0.14s ease;
    }
    input:focus, select:focus {
      border-color: var(--teal);
      box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.14);
    }
    .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 13px; }
    .hint { font-size: 12px; color: var(--ink-muted); margin-top: 4px; }
    .btn {
      width: 100%;
      min-height: 42px;
      padding: 0 20px;
      border: 0;
      border-radius: 9999px;
      background: var(--petrol);
      color: #ffffff;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      text-decoration: none;
    }
    .btn:hover { background: var(--petrol-hover); text-decoration: none; }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .alert {
      padding: 11px 14px;
      border-radius: 12px;
      font-size: 13px;
      margin-bottom: 16px;
      border: 1px solid var(--border);
      background: #f8fbfc;
      color: var(--ink-sub);
    }
    .alert-danger { background: var(--danger-soft); border-color: var(--danger-border); color: var(--danger); }
    .alert-ok { background: var(--ok-soft); border-color: #a7f3d0; color: var(--ok); }
    .section-sep { border-top: 1px solid var(--border); margin: 18px 0; padding-top: 16px; }
    .links-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 16px; font-size: 13px; color: var(--ink-muted); }
    .hidden { display: none; }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;
}

export function renderAdminSetupPage({ workspace = {}, locked = false }) {
  const brandName = sanitizeBrand(workspace.brand_name);

  if (locked) {
    return wrapAdminShell({
      title: 'Setup Locked',
      brandName,
      bodyHtml: `<main class="card">
        <a class="brand" href="/">${BRAND_MARK_SVG}<span class="brand-name">${escapeHtml(brandName)}</span></a>
        <h1>Setup is permanently locked</h1>
        <p class="lead">An administrator account already exists for this instance, so first-run setup has disabled itself automatically.</p>
        <a class="btn" href="/admin/login">Sign in to Admin</a>
        <div class="links-row">
          <a href="/admin/forgot">Forgot Password?</a>
          <a href="/docs/password-reset">Password Recovery Docs</a>
        </div>
      </main>`,
    });
  }

  return wrapAdminShell({
    title: 'First-Run Setup',
    brandName,
    bodyHtml: `<main class="card card-wide">
      <a class="brand" href="/">${BRAND_MARK_SVG}<span class="brand-name">${escapeHtml(brandName)}</span></a>
      <h1>Set up your admin workspace</h1>
      <p class="lead">Create your administrator login and optional delivery defaults. Once submitted, this setup wizard locks permanently.</p>
      <div id="setup-err" class="alert alert-danger hidden"></div>
      <form id="setup-form">
        <div class="field-row">
          <div class="field">
            <label for="s-email">Admin Email</label>
            <input id="s-email" name="email" type="email" required autofocus placeholder="you@company.com.au" autocomplete="email" />
          </div>
          <div class="field">
            <label for="s-brand">Workspace Brand Name</label>
            <input id="s-brand" name="brand_name" type="text" value="${escapeHtml(brandName)}" placeholder="Your Company Forms" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="s-pw">Admin Password</label>
            <input id="s-pw" name="password" type="password" required minlength="8" placeholder="Minimum 8 characters" autocomplete="new-password" />
          </div>
          <div class="field">
            <label for="s-pw2">Confirm Password</label>
            <input id="s-pw2" name="confirmPassword" type="password" required minlength="8" placeholder="Re-enter password" autocomplete="new-password" />
          </div>
        </div>

        <div class="section-sep">
          <div class="field">
            <label for="s-provider">Default Email Provider (Optional)</label>
            <select id="s-provider" name="email_provider">
              <option value="none">Skip for now (configure per form later)</option>
              <option value="resend">Resend API (also enables self-service email resets)</option>
              <option value="postmark">Postmark API</option>
              <option value="smtp_relay">HTTP / SMTP Relay</option>
            </select>
          </div>
          <div id="email-extra" class="hidden">
            <div class="field-row">
              <div class="field">
                <label for="s-from">From Address</label>
                <input id="s-from" name="mail_from" type="email" placeholder="forms@yourdomain.com.au" />
              </div>
              <div class="field">
                <label for="s-apikey">Provider API Key</label>
                <input id="s-apikey" name="email_api_key" type="password" class="mono" placeholder="re_..." autocomplete="off" />
              </div>
            </div>
            <div id="relay-wrap" class="field hidden">
              <label for="s-relay">SMTP / HTTP Relay URL</label>
              <input id="s-relay" name="smtp_relay_url" type="url" class="mono" placeholder="https://relay.yourdomain.com/send" />
            </div>
          </div>
          <div class="field" style="margin-bottom:4px;">
            <label for="s-webhook">Default Webhook URL (Optional)</label>
            <input id="s-webhook" name="default_webhook_url" type="url" class="mono" placeholder="https://hook.make.com/... or custom endpoint" />
            <div class="hint">Zero-retention mode active: submissions dispatch to configured destinations and are discarded immediately.</div>
          </div>
        </div>

        <button id="setup-btn" type="submit" class="btn" style="margin-top:12px;">Complete Setup &amp; Open Studio</button>
      </form>
      <script>
        (function () {
          var prov = document.getElementById('s-provider');
          var extra = document.getElementById('email-extra');
          var relay = document.getElementById('relay-wrap');
          var errBox = document.getElementById('setup-err');
          var btn = document.getElementById('setup-btn');
          prov.addEventListener('change', function () {
            extra.classList.toggle('hidden', prov.value === 'none');
            relay.classList.toggle('hidden', prov.value !== 'smtp_relay');
          });
          document.getElementById('setup-form').addEventListener('submit', async function (e) {
            e.preventDefault();
            errBox.classList.add('hidden');
            var fd = new FormData(e.target);
            if (fd.get('password') !== fd.get('confirmPassword')) {
              errBox.textContent = 'Passwords do not match.';
              errBox.classList.remove('hidden');
              return;
            }
            btn.disabled = true;
            btn.textContent = 'Creating workspace...';
            try {
              var res = await fetch('/api/admin/setup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  email: fd.get('email'),
                  password: fd.get('password'),
                  brand_name: fd.get('brand_name'),
                  email_provider: fd.get('email_provider'),
                  mail_from: fd.get('mail_from'),
                  email_api_key: fd.get('email_api_key'),
                  smtp_relay_url: fd.get('smtp_relay_url'),
                  default_webhook_url: fd.get('default_webhook_url')
                })
              });
              var data = await res.json().catch(function () { return {}; });
              if (!res.ok) throw new Error(data.error || 'Setup failed.');
              window.location.href = data.redirect || '/admin';
            } catch (err) {
              errBox.textContent = err.message;
              errBox.classList.remove('hidden');
              btn.disabled = false;
              btn.textContent = 'Complete Setup & Open Studio';
            }
          });
        })();
      </script>
    </main>`,
  });
}

export function renderAdminLoginPage({ workspace = {}, errorMsg = '', infoMsg = '', hostedMode = false }) {
  const brandName = sanitizeBrand(workspace.brand_name);
  return wrapAdminShell({
    title: 'Sign In',
    brandName,
    bodyHtml: `<main class="card">
      <a class="brand" href="/">${BRAND_MARK_SVG}<span class="brand-name">${escapeHtml(brandName)}</span></a>
      <h1>Sign in to your workspace</h1>
      <p class="lead">Sign in with your email and password, or request a one-click sign-in link.</p>
      ${infoMsg ? `<div class="alert alert-ok">${escapeHtml(infoMsg)}</div>` : ''}
      ${errorMsg ? `<div class="alert alert-danger">${escapeHtml(errorMsg)}</div>` : ''}
      <div id="login-err" class="alert alert-danger hidden"></div>
      <div id="login-ok" class="alert alert-ok hidden"></div>
      <form id="admin-login-form">
        <div class="field">
          <label for="l-email">Email Address</label>
          <input id="l-email" name="email" type="email" required autofocus autocomplete="email" placeholder="you@company.com" />
        </div>
        <div class="field">
          <label for="l-pw">Password</label>
          <input id="l-pw" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password" />
        </div>
        <button id="login-btn" type="submit" class="btn" style="margin-top:6px;">Sign In</button>
      </form>
      <div style="display:flex;align-items:center;gap:12px;margin:16px 0;color:var(--muted);font-size:12.5px;">
        <span style="flex:1;height:1px;background:var(--border);"></span>
        <span>or</span>
        <span style="flex:1;height:1px;background:var(--border);"></span>
      </div>
      <button id="magic-btn" type="button" class="btn btn-secondary" style="width:100%;">Email me a sign-in link</button>
      <div class="links-row">
        <a href="/admin/forgot">Forgot Password?</a>
        <a href="https://askforms.app/#pricing">Create Account</a>
      </div>
      <script>
        document.getElementById('admin-login-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          var errBox = document.getElementById('login-err');
          var okBox = document.getElementById('login-ok');
          var btn = document.getElementById('login-btn');
          errBox.classList.add('hidden');
          okBox.classList.add('hidden');
          btn.disabled = true;
          btn.textContent = 'Signing in...';
          var fd = new FormData(e.target);
          var idVal = String(fd.get('email') || '').trim();
          try {
            var res = await fetch('/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: idVal,
                password: fd.get('password')
              })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok) throw new Error(data.error || 'Invalid credentials.');
            window.location.href = window.location.hostname === 'workspace.askforms.app' ? '/' : '/app';
          } catch (err) {
            errBox.textContent = err.message;
            errBox.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Sign In';
          }
        });

        document.getElementById('magic-btn').addEventListener('click', async function () {
          var emailInput = document.getElementById('l-email');
          var errBox = document.getElementById('login-err');
          var okBox = document.getElementById('login-ok');
          var btn = document.getElementById('magic-btn');
          errBox.classList.add('hidden');
          okBox.classList.add('hidden');
          var emailVal = String(emailInput.value || '').trim();
          if (!emailVal || emailVal.indexOf('@') === -1) {
            errBox.textContent = 'Enter your email address above first, then click Email me a sign-in link.';
            errBox.classList.remove('hidden');
            emailInput.focus();
            return;
          }
          btn.disabled = true;
          btn.textContent = 'Sending link...';
          try {
            var res = await fetch('/api/hosted/magic-link', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: emailVal, loginOnly: true })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok) throw new Error(data.error || 'Unable to send sign-in link.');
            okBox.textContent = data.message || ('We sent a 15-minute sign-in link to ' + emailVal + '. Check your inbox.');
            okBox.classList.remove('hidden');
          } catch (err) {
            errBox.textContent = err.message;
            errBox.classList.remove('hidden');
          } finally {
            btn.disabled = false;
            btn.textContent = 'Email me a sign-in link';
          }
        });
      </script>
    </main>`,
  });
}

export function renderAdminForgotPage({ workspace = {}, emergencyResetActive = false }) {
  const brandName = sanitizeBrand(workspace.brand_name);
  return wrapAdminShell({
    title: 'Forgot Password',
    brandName,
    bodyHtml: `<main class="card">
      <a class="brand" href="/">${BRAND_MARK_SVG}<span class="brand-name">${escapeHtml(brandName)}</span></a>
      <h1>Reset your admin password</h1>
      <p class="lead">Enter your admin email address to receive a single-use 15-minute reset link using your configured outbound mail provider.</p>
      <div id="fp-msg" class="alert hidden"></div>
      <form id="forgot-form">
        <div class="field">
          <label for="f-email">Admin Email Address</label>
          <input id="f-email" name="email" type="email" required autofocus placeholder="you@company.com.au" autocomplete="email" />
        </div>
        <button id="fp-btn" type="submit" class="btn">Send 15-Minute Reset Link</button>
      </form>
      <div class="alert" style="margin-top:18px;margin-bottom:0;">
        <strong>No outbound email configured?</strong> Use the emergency <code class="mono">ADMIN_RESET_TOKEN</code> secret in Cloudflare Workers &amp; Pages. <a href="/docs/password-reset">Read the 60-second recovery guide</a>.
      </div>
      <div class="links-row">
        <a href="/admin/login">Back to Sign In</a>
        ${emergencyResetActive ? '<a href="/admin/reset">Use ADMIN_RESET_TOKEN</a>' : '<a href="/docs/password-reset">Emergency recovery docs</a>'}
      </div>
      <script>
        document.getElementById('forgot-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          var box = document.getElementById('fp-msg');
          var btn = document.getElementById('fp-btn');
          btn.disabled = true;
          btn.textContent = 'Sending...';
          var fd = new FormData(e.target);
          try {
            var res = await fetch('/api/admin/forgot-password', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: fd.get('email') })
            });
            var data = await res.json().catch(function () { return {}; });
            box.className = 'alert alert-ok';
            box.textContent = data.message || 'Check your inbox for a 15-minute reset link.';
          } catch (err) {
            box.className = 'alert alert-danger';
            box.textContent = err.message || 'Unable to process request.';
          } finally {
            box.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Send 15-Minute Reset Link';
          }
        });
      </script>
    </main>`,
  });
}

export function renderAdminResetPage({ workspace = {}, mode = 'invalid', token = '', errorMsg = '' }) {
  const brandName = sanitizeBrand(workspace.brand_name);

  if (mode === 'invalid') {
    return wrapAdminShell({
      title: 'Reset Link Invalid',
      brandName,
      bodyHtml: `<main class="card">
        <a class="brand" href="/">${BRAND_MARK_SVG}<span class="brand-name">${escapeHtml(brandName)}</span></a>
        <h1>Reset link expired or used</h1>
        <p class="lead">${escapeHtml(errorMsg || 'This single-use reset link is invalid or has expired after 15 minutes.')}</p>
        <a class="btn" href="/admin/forgot">Request a New Reset Link</a>
        <div class="links-row">
          <a href="/admin/login">Back to Sign In</a>
          <a href="/docs/password-reset">Emergency Reset Docs</a>
        </div>
      </main>`,
    });
  }

  const isEmergency = mode === 'emergency';

  return wrapAdminShell({
    title: isEmergency ? 'Emergency Password Reset' : 'Choose New Password',
    brandName,
    bodyHtml: `<main class="card">
      <a class="brand" href="/">${BRAND_MARK_SVG}<span class="brand-name">${escapeHtml(brandName)}</span></a>
      <h1>${isEmergency ? 'Emergency Password Reset' : 'Set a new admin password'}</h1>
      <p class="lead">${
        isEmergency
          ? 'Verify your temporary ADMIN_RESET_TOKEN secret to replace your admin password and invalidate active sessions.'
          : 'Choose a strong password for your workspace. Saving invalidates all active admin sessions.'
      }</p>
      ${
        isEmergency
          ? `<div class="alert alert-danger"><strong>Important security step:</strong> After resetting your password, open Cloudflare Dashboard &gt; Workers &amp; Pages &gt; Settings &gt; Variables and Secrets and delete <code class="mono">ADMIN_RESET_TOKEN</code>.</div>`
          : ''
      }
      <div id="rs-err" class="alert alert-danger hidden"></div>
      <div id="rs-ok" class="alert alert-ok hidden"></div>
      <form id="reset-form">
        ${
          isEmergency
            ? `<div class="field">
                 <label for="r-tok">ADMIN_RESET_TOKEN Secret</label>
                 <input id="r-tok" name="resetToken" type="password" class="mono" required autofocus placeholder="Paste the temporary secret value" autocomplete="off" />
               </div>`
            : `<input type="hidden" name="token" value="${escapeHtml(token)}" />`
        }
        <div class="field">
          <label for="r-pw">New Password</label>
          <input id="r-pw" name="newPassword" type="password" required minlength="8" placeholder="Minimum 8 characters" autocomplete="new-password" />
        </div>
        <div class="field">
          <label for="r-pw2">Confirm New Password</label>
          <input id="r-pw2" name="confirmPassword" type="password" required minlength="8" placeholder="Re-enter new password" autocomplete="new-password" />
        </div>
        <button id="rs-btn" type="submit" class="btn">Update Admin Password</button>
      </form>
      <div class="links-row">
        <a href="/admin/login">Back to Sign In</a>
        <a href="/docs/password-reset">Recovery Guide</a>
      </div>
      <script>
        document.getElementById('reset-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          var errBox = document.getElementById('rs-err');
          var okBox = document.getElementById('rs-ok');
          var btn = document.getElementById('rs-btn');
          errBox.classList.add('hidden');
          var fd = new FormData(e.target);
          if (fd.get('newPassword') !== fd.get('confirmPassword')) {
            errBox.textContent = 'Passwords do not match.';
            errBox.classList.remove('hidden');
            return;
          }
          btn.disabled = true;
          btn.textContent = 'Updating...';
          try {
            var res = await fetch('/api/admin/reset', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                token: fd.get('token') || '',
                resetToken: fd.get('resetToken') || '',
                newPassword: fd.get('newPassword')
              })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok) throw new Error(data.error || 'Password reset failed.');
            okBox.innerHTML = (data.warning ? '<strong>Password updated.</strong> ' + data.warning : 'Password updated. Redirecting to sign in...');
            okBox.classList.remove('hidden');
            setTimeout(function () { window.location.href = '/admin/login?reset=1'; }, 1200);
          } catch (err) {
            errBox.textContent = err.message;
            errBox.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Update Admin Password';
          }
        });
      </script>
    </main>`,
  });
}

export function renderOnboardingPage({ workspace = {}, account = {} } = {}) {
  const brandName = sanitizeBrand(workspace.brand_name);
  const email = String(account.email || '');
  const orgName = String(account.org_name || '').trim();
  return wrapAdminShell({
    title: 'Finish Setting Up Your Workspace',
    brandName,
    bodyHtml: `<main class="card">
      <a class="brand" href="/">${BRAND_MARK_SVG}<span class="brand-name">${escapeHtml(brandName)}</span></a>
      <h1>Finish setting up your workspace</h1>
      <p class="lead">You are signed in as <strong>${escapeHtml(email)}</strong>. Set a password now so you can sign back in anytime without waiting for an email link.</p>
      <div id="ob-err" class="alert alert-danger hidden"></div>
      <form id="onboarding-form">
        <div class="field">
          <label for="ob-org">Workspace or Company Name</label>
          <input id="ob-org" name="orgName" type="text" required value="${escapeHtml(orgName)}" placeholder="Acme Studio" autocomplete="organization" />
        </div>
        <div class="field">
          <label for="ob-pw">Create Password</label>
          <input id="ob-pw" name="password" type="password" required minlength="8" autocomplete="new-password" placeholder="At least 8 characters" />
        </div>
        <div class="field">
          <label for="ob-pw2">Confirm Password</label>
          <input id="ob-pw2" name="confirmPassword" type="password" required minlength="8" autocomplete="new-password" placeholder="Re-enter password" />
        </div>
        <button id="ob-btn" type="submit" class="btn" style="margin-top:6px;">Save &amp; Open Workspace</button>
      </form>
      <div class="links-row" style="justify-content:center;margin-top:16px;">
        <button id="ob-skip" type="button" style="background:none;border:0;color:var(--muted);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-decoration:underline;">Skip for now (use magic links)</button>
      </div>
      <script>
        document.getElementById('onboarding-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          var errBox = document.getElementById('ob-err');
          var btn = document.getElementById('ob-btn');
          errBox.classList.add('hidden');
          var fd = new FormData(e.target);
          var pw = String(fd.get('password') || '');
          var pw2 = String(fd.get('confirmPassword') || '');
          if (pw.length < 8) {
            errBox.textContent = 'Password must be at least 8 characters.';
            errBox.classList.remove('hidden');
            return;
          }
          if (pw !== pw2) {
            errBox.textContent = 'Passwords do not match.';
            errBox.classList.remove('hidden');
            return;
          }
          btn.disabled = true;
          btn.textContent = 'Saving...';
          try {
            var res = await fetch('/api/account/onboarding', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orgName: String(fd.get('orgName') || '').trim(),
                password: pw
              })
            });
            var data = await res.json().catch(function () { return {}; });
            if (!res.ok) throw new Error(data.error || 'Could not save workspace setup.');
            window.location.href = data.redirectTo || '/app';
          } catch (err) {
            errBox.textContent = err.message;
            errBox.classList.remove('hidden');
            btn.disabled = false;
            btn.textContent = 'Save & Open Workspace';
          }
        });

        document.getElementById('ob-skip').addEventListener('click', async function () {
          var skipBtn = document.getElementById('ob-skip');
          skipBtn.disabled = true;
          skipBtn.textContent = 'Opening workspace...';
          try {
            await fetch('/api/account/onboarding', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ skip: true })
            });
          } catch (_) {}
          window.location.href = '/app';
        });
      </script>
    </main>`,
  });
}

