import { escapeHtml, formatRelativeTime } from '../api.js?v=16';
import { icons } from '../icons.js?v=7';

export function renderSuperAdminView(data, uiState = {}) {
  if (!data) {
    return `
      <div class="card card-padded" style="text-align:center;padding:40px 20px;color:var(--ink-muted);">
        Loading platform analytics...
      </div>
    `;
  }
  if (data.error) {
    return `
      <div class="card card-padded" style="text-align:center;padding:36px 20px;display:flex;flex-direction:column;align-items:center;gap:12px;">
        <div style="font-size:14px;font-weight:700;color:var(--ink-primary);">Unable to load platform analytics</div>
        <div style="font-size:13px;color:var(--ink-muted);">${escapeHtml(data.error)}</div>
        <button type="button" class="btn btn-primary btn-sm" data-refresh-superadmin="1">Retry</button>
      </div>
    `;
  }

  const k = data.kpis || {};
  const accounts = Array.isArray(data.accounts) ? data.accounts : [];
  const topForms = Array.isArray(data.topForms) ? data.topForms : [];
  const query = String(uiState.search || '').trim().toLowerCase();
  const planFilter = String(uiState.planFilter || 'all');

  const filtered = accounts.filter((a) => {
    if (planFilter === 'paid' && !(a.plan === 'starter' || a.plan === 'unlimited') ) return false;
    if (planFilter === 'paid' && a.isAdminTier) return false;
    if (planFilter === 'admin' && !a.isAdminTier) return false;
    if (planFilter === 'free' && (a.plan !== 'free' || a.isAdminTier)) return false;
    if (planFilter === 'starter' && (a.plan !== 'starter' || a.isAdminTier)) return false;
    if (planFilter === 'unlimited' && (a.plan !== 'unlimited' || a.isAdminTier)) return false;
    if (!query) return true;
    const hay = `${a.email} ${a.org_name} ${(a.domains || []).map((d) => d.hostname).join(' ')}`.toLowerCase();
    return hay.includes(query);
  });

  const planBadge = (a) => {
    if (a.isAdminTier) return `<span class="tag tag-accent">Admin Unlimited</span>`;
    if (a.plan === 'unlimited') return `<span class="tag tag-success">Unlimited</span>`;
    if (a.plan === 'starter') return `<span class="tag" style="background:#e0f2fe;color:#075985;">Starter</span>`;
    return `<span class="tag">Free</span>`;
  };

  return `
    <div style="display:flex;flex-direction:column;gap:20px;">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;">
        <div class="card card-padded" style="padding:18px 20px;">
          <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Estimated MRR (AUD)</div>
          <div class="tabular-nums" style="font-size:26px;font-weight:800;color:var(--ink-primary);letter-spacing:-0.02em;">$${Number(k.estimatedMrrAud || 0).toLocaleString()}</div>
          <div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">ARR: $${Number(k.estimatedArrAud || 0).toLocaleString()} &middot; ${k.paidCount || 0} paid (${k.conversionRatePct || 0}%)</div>
        </div>

        <div class="card card-padded" style="padding:18px 20px;">
          <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Total Accounts</div>
          <div class="tabular-nums" style="font-size:26px;font-weight:800;color:var(--ink-primary);letter-spacing:-0.02em;">${Number(k.totalAccounts || 0).toLocaleString()}</div>
          <div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">+${k.newLast7d || 0} (7d) &middot; +${k.newLast30d || 0} (30d)</div>
        </div>

        <div class="card card-padded" style="padding:18px 20px;">
          <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Forwarded (${escapeHtml(data.usageMonth || 'This Month')})</div>
          <div class="tabular-nums" style="font-size:26px;font-weight:800;color:var(--ink-primary);letter-spacing:-0.02em;">${Number(k.monthlyForwardedTotal || 0).toLocaleString()}</div>
          <div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">All-time: ${Number(k.allTimeForwardedTotal || 0).toLocaleString()} &middot; ${Number(k.allTimeSpamBlocked || 0).toLocaleString()} spam blocked</div>
        </div>

        <div class="card card-padded" style="padding:18px 20px;">
          <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Active Forms &amp; Domains</div>
          <div class="tabular-nums" style="font-size:26px;font-weight:800;color:var(--ink-primary);letter-spacing:-0.02em;">${Number(k.totalActiveForms || 0).toLocaleString()}</div>
          <div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">${k.totalCustomDomains || 0} custom domains &middot; ${k.freeCount || 0} Free / ${k.starterCount || 0} Starter / ${k.unlimitedCount || 0} Unl</div>
        </div>
      </div>

      <section class="card card-padded">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h2 class="section-title" style="margin:0 0 2px;">Customer Accounts &amp; Support</h2>
            <p style="margin:0;font-size:12.5px;color:var(--ink-muted);">Inspect any workspace, adjust plans or quotas, send magic sign-in links, or open a support session.</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <input class="input" id="superadmin-search" type="search" value="${escapeHtml(uiState.search || '')}" placeholder="Search email, workspace, domain..." style="width:230px;height:34px;font-size:13px;" />
            <select class="select" id="superadmin-plan-filter" style="width:150px;height:34px;font-size:13px;">
              <option value="all" ${planFilter === 'all' ? 'selected' : ''}>All Plans (${accounts.length})</option>
              <option value="paid" ${planFilter === 'paid' ? 'selected' : ''}>Paid Only (${k.paidCount || 0})</option>
              <option value="free" ${planFilter === 'free' ? 'selected' : ''}>Free (${k.freeCount || 0})</option>
              <option value="starter" ${planFilter === 'starter' ? 'selected' : ''}>Starter (${k.starterCount || 0})</option>
              <option value="unlimited" ${planFilter === 'unlimited' ? 'selected' : ''}>Unlimited (${k.unlimitedCount || 0})</option>
              <option value="admin" ${planFilter === 'admin' ? 'selected' : ''}>Admin (${k.adminCount || 0})</option>
            </select>
            <button type="button" class="btn btn-secondary btn-sm" data-refresh-superadmin="1">Refresh</button>
          </div>
        </div>

        <div style="overflow-x:auto;">
          <table class="data-table" style="width:100%;border-collapse:collapse;">
            <thead>
              <tr>
                <th style="text-align:left;">Workspace / Email</th>
                <th style="text-align:left;">Plan</th>
                <th style="text-align:right;">Monthly Usage</th>
                <th style="text-align:right;">Forms</th>
                <th style="text-align:left;">Joined</th>
                <th style="text-align:right;">Support</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--ink-muted);font-size:13px;">No matching accounts found.</td></tr>`
                  : filtered
                      .map(
                        (a) => `
                        <tr>
                          <td>
                            <div style="font-weight:700;font-size:13.5px;color:var(--ink-primary);">${escapeHtml(a.org_name || 'Workspace')}</div>
                            <div class="mono" style="font-size:12px;color:var(--ink-muted);">${escapeHtml(a.email)}</div>
                          </td>
                          <td>${planBadge(a)}</td>
                          <td class="tabular-nums" style="text-align:right;font-size:13px;">
                            ${Number(a.monthly_used || 0).toLocaleString()} / ${Number(a.monthly_limit || 0).toLocaleString()}
                          </td>
                          <td class="tabular-nums" style="text-align:right;font-size:13px;">
                            ${a.active_form_count} active
                          </td>
                          <td style="font-size:12.5px;color:var(--ink-muted);">${escapeHtml(formatRelativeTime(a.created_at))}</td>
                          <td style="text-align:right;">
                            <button type="button" class="btn btn-secondary btn-sm" data-open-superadmin-account="${escapeHtml(a.id)}">Manage</button>
                          </td>
                        </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </section>

      ${
        topForms.length > 0
          ? `<section class="card card-padded">
              <h2 class="section-title" style="margin:0 0 12px;">Top Active Forms (By Forwarded Volume)</h2>
              <div style="overflow-x:auto;">
                <table class="data-table" style="width:100%;border-collapse:collapse;">
                  <thead>
                    <tr>
                      <th style="text-align:left;">Form</th>
                      <th style="text-align:left;">Owner</th>
                      <th style="text-align:right;">Forwarded</th>
                      <th style="text-align:right;">Spam Blocked</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${topForms
                      .map(
                        (f) => `
                        <tr>
                          <td>
                            <div style="font-weight:600;font-size:13px;color:var(--ink-primary);">${escapeHtml(f.name)}</div>
                            <div class="mono" style="font-size:11.5px;color:var(--ink-muted);">/f/${escapeHtml(f.slug)}</div>
                          </td>
                          <td class="mono" style="font-size:12px;color:var(--ink-muted);">${escapeHtml(f.account_email)}</td>
                          <td class="tabular-nums" style="text-align:right;font-size:13px;font-weight:700;">${Number(f.forwarded_count || 0).toLocaleString()}</td>
                          <td class="tabular-nums" style="text-align:right;font-size:13px;color:var(--ink-muted);">${Number(f.spam_blocked_count || 0).toLocaleString()}</td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </section>`
          : ''
      }
    </div>
  `;
}

export function renderSuperAdminAccountDrawer(account) {
  if (!account) return '';
  const a = account;
  const doms = Array.isArray(a.domains) ? a.domains : [];
  const forms = Array.isArray(a.forms) ? a.forms : [];

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">${escapeHtml(a.org_name || a.email)}</h2>
        <p class="drawer-subtitle mono">${escapeHtml(a.email)}</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <div class="drawer-body" style="display:flex;flex-direction:column;gap:18px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;">
          <div style="font-size:11px;color:var(--ink-muted);margin-bottom:2px;">Current Tier</div>
          <div style="font-size:13.5px;font-weight:700;color:var(--ink-primary);">${escapeHtml(a.planLabel)}</div>
        </div>
        <div style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;">
          <div style="font-size:11px;color:var(--ink-muted);margin-bottom:2px;">Monthly Forwarded</div>
          <div class="tabular-nums" style="font-size:13.5px;font-weight:700;color:var(--ink-primary);">${Number(a.monthly_used || 0).toLocaleString()} / ${Number(a.monthly_limit || 0).toLocaleString()}</div>
        </div>
      </div>

      <div>
        <div class="field-label">Direct Support Actions</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${
            !a.isAdminTier
              ? `<button type="button" class="btn btn-primary btn-sm" data-sa-impersonate="${escapeHtml(a.id)}" style="justify-content:center;">Open Workspace as User (Support Mode)</button>`
              : ''
          }
          <button type="button" class="btn btn-secondary btn-sm" data-sa-send-link="${escapeHtml(a.id)}" style="justify-content:center;">Send Magic Sign-In Link to User</button>
          <button type="button" class="btn btn-secondary btn-sm" data-sa-revoke-sessions="${escapeHtml(a.id)}" style="justify-content:center;">Force Sign-Out All Active Sessions</button>
        </div>
      </div>

      <form id="superadmin-plan-form" data-account-id="${escapeHtml(a.id)}" style="padding-top:14px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:12px;">
        <div class="field-label" style="margin:0;">Plan &amp; Quota Override</div>
        <div class="form-grid-2">
          <div class="field-group" style="margin:0;">
            <label class="field-label" for="sa-plan">Tier</label>
            <select class="select" id="sa-plan" name="plan">
              <option value="free" ${a.plan === 'free' ? 'selected' : ''}>Free (3 forms / 250 mo)</option>
              <option value="starter" ${a.plan === 'starter' ? 'selected' : ''}>Starter (Unlimited forms / 2,500 mo)</option>
              <option value="unlimited" ${a.plan === 'unlimited' ? 'selected' : ''}>Unlimited (50,000 mo / 5 domains)</option>
            </select>
          </div>
          <div class="field-group" style="margin:0;">
            <label class="field-label" for="sa-limit">Monthly Limit</label>
            <input class="input tabular-nums" id="sa-limit" name="monthly_limit" type="number" min="1" value="${Number(a.monthly_limit || 250)}" />
          </div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
          <input type="checkbox" name="remove_branding" ${a.remove_branding ? 'checked' : ''} />
          <span>Remove AskForms footer branding</span>
        </label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
          <input type="checkbox" name="reset_quota" />
          <span>Reset this month's forwarded counter to 0</span>
        </label>
        <button type="submit" class="btn btn-primary btn-sm">${icons.check} Save Plan Override</button>
      </form>

      <div style="padding-top:14px;border-top:1px solid var(--border-subtle);">
        <div class="field-label">Forms (${forms.length})</div>
        ${
          forms.length === 0
            ? '<div style="font-size:12.5px;color:var(--ink-muted);">No forms created yet.</div>'
            : `<div style="display:flex;flex-direction:column;gap:6px;">
                ${forms
                  .map(
                    (f) => `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle);border-radius:8px;font-size:12.5px;">
                      <span style="font-weight:600;color:var(--ink-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(f.name)}</span>
                      <span class="tabular-nums" style="color:var(--ink-muted);white-space:nowrap;">${f.forwarded_count} fwd</span>
                    </div>`
                  )
                  .join('')}
              </div>`
        }
      </div>

      ${
        doms.length > 0
          ? `<div style="padding-top:14px;border-top:1px solid var(--border-subtle);">
              <div class="field-label">Custom Domains (${doms.length})</div>
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${doms.map((d) => `<div class="mono" style="font-size:12px;color:var(--ink-secondary);">${escapeHtml(d.hostname)}</div>`).join('')}
              </div>
            </div>`
          : ''
      }
    </div>
  `;
}
