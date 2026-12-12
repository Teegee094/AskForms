function renderLegalShell({ title, updated, bodyHtml }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} | AskForms</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
  <link rel="alternate icon" href="/favicon.ico?v=3" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f4f7f8;
      color: #14383e;
      line-height: 1.65;
    }
    .top {
      background: #ffffff;
      border-bottom: 1px solid rgba(20, 56, 62, 0.1);
      padding: 14px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: #14383e;
      font-weight: 800;
      font-size: 16px;
      letter-spacing: -0.02em;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 18px;
      font-size: 13.5px;
      font-weight: 600;
    }
    .nav-links a {
      color: #4f686c;
      text-decoration: none;
    }
    .nav-links a:hover { color: #14383e; }
    .wrap {
      max-width: 780px;
      margin: 36px auto 64px;
      padding: 0 20px;
    }
    .doc {
      background: #ffffff;
      border: 1px solid rgba(20, 56, 62, 0.1);
      border-radius: 16px;
      padding: 36px 40px;
      box-shadow: 0 10px 30px -16px rgba(14, 42, 47, 0.14);
    }
    h1 {
      margin: 0 0 6px;
      font-size: 28px;
      letter-spacing: -0.025em;
      color: #0d262b;
    }
    .meta {
      font-size: 13px;
      color: #5c7478;
      margin-bottom: 24px;
    }
    h2 {
      margin: 26px 0 8px;
      font-size: 17px;
      color: #0d262b;
      letter-spacing: -0.015em;
    }
    p, li {
      font-size: 14.5px;
      color: #2f4b50;
    }
    ul {
      padding-left: 20px;
      margin: 8px 0 14px;
    }
    li { margin-bottom: 6px; }
    .callout {
      background: #eef6f6;
      border: 1px solid rgba(20, 56, 62, 0.14);
      border-radius: 12px;
      padding: 14px 16px;
      margin: 16px 0;
      font-size: 14px;
      color: #14383e;
    }
    a { color: #0f766e; }
    @media (max-width: 640px) {
      .doc { padding: 24px 20px; }
      h1 { font-size: 23px; }
    }
  </style>
</head>
<body>
  <header class="top">
    <a class="brand" href="/">
      <img src="/favicon.svg?v=3" alt="" width="24" height="24" />
      <span>AskForms</span>
    </a>
    <nav class="nav-links">
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a>
      <a href="https://workspace.askforms.app/">Workspace</a>
    </nav>
  </header>
  <main class="wrap">
    <article class="doc">
      <h1>${title}</h1>
      <div class="meta">Operated by TeaGee Labs (Australia) &middot; Last updated: ${updated}</div>
      ${bodyHtml}
    </article>
  </main>
</body>
</html>`;
}

export function renderPrivacyPage() {
  return renderLegalShell({
    title: 'Privacy Policy',
    updated: 'December 2026',
    bodyHtml: `
      <div class="callout">
        <strong>Zero Form Submission Storage:</strong> AskForms is engineered as a stateless pass-through edge router. Form responses submitted by your website visitors are validated at Cloudflare's edge, forwarded directly to your configured destinations (email, PDF attachments, webhooks, Google Sheets, or alert channels), and immediately discarded. We do not store respondent submission payloads in our database.
      </div>

      <h2>1. Who We Are</h2>
      <p>AskForms is operated by TeaGee Labs, based in New South Wales, Australia. If you have any privacy questions or requests, contact us at <a href="mailto:info@askforms.app">info@askforms.app</a>.</p>

      <h2>2. Information We Collect</h2>
      <ul>
        <li><strong>Account &amp; Workspace Data:</strong> When you sign up, we store your email address, workspace/organisation name, hashed password (if set), brand styling settings, and form configuration schemas (field labels, validation rules, and destination endpoints).</li>
        <li><strong>Billing Information:</strong> Paid subscriptions are processed securely by Stripe. We store only your Stripe customer/subscription IDs, plan tier, and status. We never see or store your full credit card details.</li>
        <li><strong>Aggregate Operational Counters:</strong> We store non-personal counters per form (total forwarded count, spam blocked count, delivery success/failure counts, and last forwarded timestamp) to enforce monthly quotas and display delivery health in your workspace analytics.</li>
        <li><strong>What We Do NOT Store:</strong> We never persist the contents of end-user form submissions, uploaded files, or respondent signatures on AskForms servers.</li>
      </ul>

      <h2>3. How We Use Information</h2>
      <ul>
        <li>To authenticate your workspace via signed HTTP-only session cookies and magic sign-in links.</li>
        <li>To validate, spam-filter, and forward form submissions in real time to the destinations you configure.</li>
        <li>To manage billing, custom domains, and customer support requests.</li>
      </ul>

      <h2>4. Third-Party Subprocessors</h2>
      <ul>
        <li><strong>Cloudflare:</strong> Edge compute (Workers / Pages) and workspace metadata storage (D1).</li>
        <li><strong>Stripe:</strong> Payment processing, invoicing, and subscription management.</li>
        <li><strong>Email Relay (Migadu / Resend / Customer SMTP):</strong> Transactional sign-in emails and real-time forwarding of form submissions.</li>
      </ul>

      <h2>5. Security &amp; Retention</h2>
      <p>All traffic is encrypted in transit via TLS. Passwords and secrets are hashed or encrypted using Web Crypto standards, and outbound webhooks support HMAC-SHA256 signing. Account metadata is retained while your account is active and deleted upon written request to <a href="mailto:info@askforms.app">info@askforms.app</a>.</p>

      <h2>6. Your Rights</h2>
      <p>Under the Australian Privacy Principles (APPs) and applicable international privacy laws (including GDPR), you may request access to, correction of, or deletion of your account data at any time by emailing <a href="mailto:info@askforms.app">info@askforms.app</a>.</p>
    `,
  });
}

export function renderTermsPage() {
  return renderLegalShell({
    title: 'Terms of Service',
    updated: 'December 2026',
    bodyHtml: `
      <h2>1. Agreement to Terms</h2>
      <p>By creating an account or using AskForms (operated by TeaGee Labs, Australia), you agree to these Terms of Service. If you are using AskForms on behalf of a business, you represent that you have authority to bind that business to these terms.</p>

      <h2>2. Service Description &amp; Pass-Through Architecture</h2>
      <p>AskForms provides form building, hosting, embedding, and stateless edge forwarding of form submissions to destinations you configure. Because AskForms does not store respondent submission payloads, you are responsible for maintaining valid, working delivery destinations (such as email addresses or webhooks) and retaining any records required by your business.</p>

      <h2>3. Accounts &amp; Fair Use</h2>
      <ul>
        <li>Free accounts are limited to one free workspace per email domain and subject to published form and monthly submission limits.</li>
        <li>You are responsible for safeguarding your login credentials, API keys, and webhook secrets.</li>
        <li>You must not use AskForms for phishing, credential harvesting, spam, malware distribution, unlawful data collection, or any activity that violates applicable laws. We reserve the right to suspend accounts that breach acceptable use.</li>
      </ul>

      <h2>4. Subscriptions, Billing &amp; Cancellation</h2>
      <ul>
        <li>Paid plans (Starter and Unlimited) are billed monthly or annually in AUD via Stripe.</li>
        <li>Subscriptions renew automatically unless cancelled prior to the next billing date via the self-service Billing Portal in your workspace.</li>
        <li>You may upgrade, downgrade, or cancel at any time. Cancellations take effect at the end of the current paid billing period.</li>
      </ul>

      <h2>5. Intellectual Property &amp; Your Content</h2>
      <p>You retain full ownership of your brand assets, logos, and form content. AskForms retains all rights to the AskForms software, branding, and platform infrastructure.</p>

      <h2>6. Availability &amp; Limitation of Liability</h2>
      <p>We strive for high uptime on Cloudflare's global edge network, but AskForms is provided on an "as is" and "as available" basis. To the maximum extent permitted by Australian Consumer Law, TeaGee Labs' total liability for any claim arising out of your use of AskForms is limited to the subscription fees paid by you in the preceding 3 months.</p>

      <h2>7. Governing Law &amp; Contact</h2>
      <p>These terms are governed by the laws of New South Wales, Australia. Questions can be sent to <a href="mailto:info@askforms.app">info@askforms.app</a>.</p>
    `,
  });
}
