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
  const health = data.health || {};
  const signupSeries = Array.isArray(data.signupSeries14d) ? data.signupSeries14d : [];
  const alerts = Array.isArray(data.alerts) ? data.alerts : [];
  const accounts = Array.isArray(data.accounts) ? data.accounts : [];
  const topForms = Array.isArray(data.topForms) ? data.topForms : [];
  const query = String(uiState.search || '').trim().toLowerCase();
  const planFilter = String(uiState.planFilter || 'all');
  const sortBy = String(uiState.sortBy || 'newest');

  const formatSydneyDate = (raw) => {
    if (!raw) return '—';
    const str = String(raw);
    const iso = str.includes('T') ? str : str.replace(' ', 'T') + (str.endsWith('Z') ? '' : 'Z');
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return formatRelativeTime(raw);
    try {
      return new Intl.DateTimeFormat('en-AU', {
        timeZone: 'Australia/Sydney',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(ms));
    } catch {
      return formatRelativeTime(raw);
    }
  };

  const getInitials = (name, email) => {
    const src = String(name || email || 'W').trim();
    const parts = src.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return src.slice(0, 2).toUpperCase();
  };

  const filtered = accounts
    .filter((a) => {
      if (planFilter === 'paid' && !(a.plan === 'starter' || a.plan === 'unlimited')) return false;
      if (planFilter === 'paid' && a.isAdminTier) return false;
      if (planFilter === 'admin' && !a.isAdminTier) return false;
      if (planFilter === 'free' && (a.plan !== 'free' || a.isAdminTier)) return false;
      if (planFilter === 'starter' && (a.plan !== 'starter' || a.isAdminTier)) return false;
      if (planFilter === 'unlimited' && (a.plan !== 'unlimited' || a.isAdminTier)) return false;
      if (!query) return true;
      const hay = `${a.email} ${a.org_name} ${(a.domains || []).map((d) => d.hostname).join(' ')}`.toLowerCase();
      return hay.includes(query);
    })
    .slice()
    .sort((a, b) => {
      if (sortBy === 'usage') return Number(b.monthly_used || 0) - Number(a.monthly_used || 0);
      if (sortBy === 'forms') return Number(b.active_form_count || 0) - Number(a.active_form_count || 0);
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });

  const planBadge = (a) => {
    if (a.isAdminTier) return `<span class="tag tag-accent">Admin Unlimited</span>`;
    if (a.plan === 'unlimited') return `<span class="tag tag-success">Unlimited</span>`;
    if (a.plan === 'starter') return `<span class="tag" style="background:#e0f2fe;color:#075985;">Starter</span>`;
    return `<span class="tag">Free</span>`;
  };

  // 14-day signup velocity SVG chart
  const total14dSignups = signupSeries.reduce((sum, pt) => sum + Number(pt.count || 0), 0);
  const maxDaySignups = Math.max(1, ...signupSeries.map((pt) => Number(pt.count || 0)));
  const chartW = 420;
  const chartH = 128;
  const barAreaTop = 20;
  const barAreaH = 82;
  const barSlot = signupSeries.length > 0 ? chartW / signupSeries.length : 30;
  const barW = Math.max(10, Math.floor(barSlot * 0.58));
  const signupBarsSvg = signupSeries
    .map((pt, idx) => {
      const val = Number(pt.count || 0);
      const h = val > 0 ? Math.max(6, Math.round((val / maxDaySignups) * barAreaH)) : 3;
      const x = Math.round(idx * barSlot + (barSlot - barW) / 2);
      const y = barAreaTop + barAreaH - h;
      const fill = val > 0 ? '#1e3a5f' : '#e2e8f0';
      const label = idx === 0 || idx === 6 || idx === signupSeries.length - 1 ? escapeHtml(pt.label || '') : '';
      return `
        <g>
          <title>${escapeHtml(pt.label || pt.date || '')}: ${val} ${val === 1 ? 'signup' : 'signups'}</title>
          <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${fill}"></rect>
          ${val > 0 ? `<text x="${x + barW / 2}" y="${y - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">${val}</text>` : ''}
          ${label ? `<text x="${x + barW / 2}" y="${chartH - 4}" text-anchor="middle" font-size="10" fill="#64748b">${label}</text>` : ''}
        </g>
      `;
    })
    .join('');

  // Tier mix stacked bar
  const totalTierCount = Math.max(1, Number(k.totalAccounts || 0));
  const freePct = Math.round(((k.freeCount || 0) / totalTierCount) * 1000) / 10;
  const starterPct = Math.round(((k.starterCount || 0) / totalTierCount) * 1000) / 10;
  const unlPct = Math.round(((k.unlimitedCount || 0) / totalTierCount) * 1000) / 10;
  const adminPct = Math.round(((k.adminCount || 0) / totalTierCount) * 1000) / 10;
  const starterMrr = (k.starterCount || 0) * 19;
  const unlMrr = (k.unlimitedCount || 0) * 39;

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

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;">
        <section class="card card-padded" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
            <div>
              <h2 class="section-title" style="margin:0 0 2px;">14-Day Signup Velocity</h2>
              <p style="margin:0;font-size:12px;color:var(--ink-muted);">New workspace registrations per day (Sydney)</p>
            </div>
            <div class="tabular-nums" style="font-size:14px;font-weight:800;color:var(--ink-primary);">${total14dSignups} total</div>
          </div>
          <div style="width:100%;overflow:hidden;">
            <svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:auto;display:block;" role="img" aria-label="14-day signup velocity bar chart">
              <line x1="0" y1="${barAreaTop + barAreaH}" x2="${chartW}" y2="${barAreaTop + barAreaH}" stroke="#e2e8f0" stroke-width="1"></line>
              ${signupBarsSvg}
            </svg>
          </div>
        </section>

        <section class="card card-padded" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
            <div>
              <h2 class="section-title" style="margin:0 0 2px;">Plan Mix &amp; Platform Health</h2>
              <p style="margin:0;font-size:12px;color:var(--ink-muted);">Tier distribution, MRR share, and delivery reliability</p>
            </div>
          </div>

          <div>
            <div style="height:10px;border-radius:999px;background:#f1f5f9;overflow:hidden;display:flex;gap:1px;">
              ${freePct > 0 ? `<div style="width:${freePct}%;background:#94a3b8;" title="Free: ${k.freeCount || 0}"></div>` : ''}
              ${starterPct > 0 ? `<div style="width:${starterPct}%;background:#0284c7;" title="Starter: ${k.starterCount || 0}"></div>` : ''}
              ${unlPct > 0 ? `<div style="width:${unlPct}%;background:#10b981;" title="Unlimited: ${k.unlimitedCount || 0}"></div>` : ''}
              ${adminPct > 0 ? `<div style="width:${adminPct}%;background:#1e3a5f;" title="Admin: ${k.adminCount || 0}"></div>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;font-size:12px;color:var(--ink-secondary);">
              <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;border-radius:2px;background:#94a3b8;"></span>Free: <strong class="tabular-nums">${k.freeCount || 0}</strong></span>
              <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;border-radius:2px;background:#0284c7;"></span>Starter: <strong class="tabular-nums">${k.starterCount || 0}</strong> ($${starterMrr.toLocaleString()}/mo)</span>
              <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;border-radius:2px;background:#10b981;"></span>Unlimited: <strong class="tabular-nums">${k.unlimitedCount || 0}</strong> ($${unlMrr.toLocaleString()}/mo)</span>
              <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;border-radius:2px;background:#1e3a5f;"></span>Admin: <strong class="tabular-nums">${k.adminCount || 0}</strong></span>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:10px;">
              <div style="font-size:11px;font-weight:600;color:var(--ink-muted);">Delivery Success</div>
              <div class="tabular-nums" style="font-size:17px;font-weight:800;color:${Number(health.deliverySuccessPct ?? 100) < 95 ? '#b91c1c' : 'var(--ink-primary)'};margin-top:2px;">${Number(health.deliverySuccessPct ?? 100)}%</div>
              <div class="tabular-nums" style="font-size:11px;color:var(--ink-muted);">${Number(health.deliveryOkTotal || 0).toLocaleString()} ok &middot; ${Number(health.deliveryFailTotal || 0).toLocaleString()} fail</div>
            </div>
            <div style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:10px;">
              <div style="font-size:11px;font-weight:600;color:var(--ink-muted);">Spam Filter Rate</div>
              <div class="tabular-nums" style="font-size:17px;font-weight:800;color:var(--ink-primary);margin-top:2px;">${Number(health.spamBlockRatePct || 0)}%</div>
              <div class="tabular-nums" style="font-size:11px;color:var(--ink-muted);">${Number(k.allTimeSpamBlocked || 0).toLocaleString()} blocked</div>
            </div>
            <div style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:10px;">
              <div style="font-size:11px;font-weight:600;color:var(--ink-muted);">Password Adoption</div>
              <div class="tabular-nums" style="font-size:17px;font-weight:800;color:var(--ink-primary);margin-top:2px;">${Number(health.passwordAdoptionPct || 0)}%</div>
              <div style="font-size:11px;color:var(--ink-muted);">Accounts with password set</div>
            </div>
            <div style="padding:10px 12px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:10px;">
              <div style="font-size:11px;font-weight:600;color:var(--ink-muted);">Avg Active Forms</div>
              <div class="tabular-nums" style="font-size:17px;font-weight:800;color:var(--ink-primary);margin-top:2px;">${Number(health.avgFormsPerAccount || 0)}</div>
              <div style="font-size:11px;color:var(--ink-muted);">Per workspace</div>
            </div>
          </div>
        </section>
      </div>

      ${
        alerts.length > 0
          ? `<section class="card card-padded" style="border-left:3px solid #d97706;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
                <div>
                  <h2 class="section-title" style="margin:0 0 2px;">Upsell &amp; Delivery Alerts (${alerts.length})</h2>
                  <p style="margin:0;font-size:12px;color:var(--ink-muted);">Accounts approaching monthly quota or experiencing destination failures.</p>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${alerts
                  .map(
                    (al) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;border:1px solid var(--border-subtle);border-radius:10px;background:var(--bg-canvas);">
                      <div style="display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap;">
                        <span class="tag" style="${al.type === 'delivery' ? 'background:#fee2e2;color:#991b1b;' : 'background:#fef3c7;color:#92400e;'}">${al.type === 'delivery' ? 'Delivery Alert' : 'Upsell Signal'}</span>
                        <span style="font-weight:700;font-size:13px;color:var(--ink-primary);">${escapeHtml(al.org_name || 'Workspace')}</span>
                        <span class="mono" style="font-size:12px;color:var(--ink-muted);">${escapeHtml(al.email)}</span>
                        <span style="font-size:12.5px;color:var(--ink-secondary);">${escapeHtml(al.detail)}</span>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" data-open-superadmin-account="${escapeHtml(al.accountId)}">Manage</button>
                    </div>`
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }

      <section class="card card-padded">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
          <div>
            <h2 class="section-title" style="margin:0 0 2px;">Customer Accounts &amp; Support (${filtered.length})</h2>
            <p style="margin:0;font-size:12.5px;color:var(--ink-muted);">Inspect any workspace, adjust plans or quotas, send sign-in links, or open a support session.</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <input class="input" id="superadmin-search" type="search" value="${escapeHtml(uiState.search || '')}" placeholder="Search email, workspace, domain..." style="width:220px;height:34px;font-size:13px;" />
            <select class="select" id="superadmin-plan-filter" style="width:145px;height:34px;font-size:13px;">
              <option value="all" ${planFilter === 'all' ? 'selected' : ''}>All Plans (${accounts.length})</option>
              <option value="paid" ${planFilter === 'paid' ? 'selected' : ''}>Paid Only (${k.paidCount || 0})</option>
              <option value="free" ${planFilter === 'free' ? 'selected' : ''}>Free (${k.freeCount || 0})</option>
              <option value="starter" ${planFilter === 'starter' ? 'selected' : ''}>Starter (${k.starterCount || 0})</option>
              <option value="unlimited" ${planFilter === 'unlimited' ? 'selected' : ''}>Unlimited (${k.unlimitedCount || 0})</option>
              <option value="admin" ${planFilter === 'admin' ? 'selected' : ''}>Admin (${k.adminCount || 0})</option>
            </select>
            <select class="select" id="superadmin-sort" style="width:145px;height:34px;font-size:13px;">
              <option value="newest" ${sortBy === 'newest' ? 'selected' : ''}>Sort: Newest</option>
              <option value="usage" ${sortBy === 'usage' ? 'selected' : ''}>Sort: Most Usage</option>
              <option value="forms" ${sortBy === 'forms' ? 'selected' : ''}>Sort: Most Forms</option>
            </select>
            <button type="button" class="btn btn-secondary btn-sm" data-refresh-superadmin="1">Refresh</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          ${
            filtered.length === 0
              ? `<div style="text-align:center;padding:28px;color:var(--ink-muted);font-size:13px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:12px;">No matching accounts found.</div>`
              : filtered
                  .map((a) => {
                    const used = Number(a.monthly_used || 0);
                    const limit = Math.max(1, Number(a.monthly_limit || 250));
                    const pct = Math.min(100, Math.round((used / limit) * 100));
                    const barColor = pct >= 85 ? '#d97706' : a.isAdminTier ? '#1e3a5f' : '#10b981';
                    const domList = (a.domains || []).map((d) => d.hostname).filter(Boolean);
                    const failCount = Number(a.delivery_fail_count || 0);
                    return `
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:14px 16px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:12px;">
                        <div style="display:flex;align-items:center;gap:12px;min-width:240px;flex:1.4;">
                          <div style="width:38px;height:38px;border-radius:10px;background:#ffffff;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:var(--ink-primary);flex-shrink:0;">
                            ${escapeHtml(getInitials(a.org_name, a.email))}
                          </div>
                          <div style="min-width:0;display:flex;flex-direction:column;gap:3px;">
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                              <span style="font-weight:700;font-size:14px;color:var(--ink-primary);">${escapeHtml(a.org_name || 'Workspace')}</span>
                              ${planBadge(a)}
                              ${failCount > 0 ? `<span class="tag" style="background:#fee2e2;color:#991b1b;">${failCount} fail</span>` : ''}
                            </div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                              <span class="mono" style="font-size:12px;color:var(--ink-muted);word-break:break-all;">${escapeHtml(a.email)}</span>
                              ${domList.length > 0 ? `<span style="font-size:11.5px;color:var(--ink-secondary);">&middot; ${escapeHtml(domList.join(', '))}</span>` : ''}
                            </div>
                          </div>
                        </div>

                        <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;flex:1;justify-content:flex-end;">
                          <div style="min-width:155px;">
                            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:12px;margin-bottom:5px;">
                              <span style="color:var(--ink-muted);">Monthly Quota</span>
                              <span class="tabular-nums" style="font-weight:700;color:var(--ink-primary);">${used.toLocaleString()} / ${limit.toLocaleString()}</span>
                            </div>
                            <div style="height:5px;border-radius:999px;background:#e2e8f0;overflow:hidden;">
                              <div style="height:100%;width:${pct}%;background:${barColor};border-radius:999px;"></div>
                            </div>
                          </div>

                          <div style="min-width:130px;text-align:right;">
                            <div class="tabular-nums" style="font-size:13px;font-weight:700;color:var(--ink-primary);">${a.active_form_count} active ${a.active_form_count === 1 ? 'form' : 'forms'}</div>
                            <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">Joined ${escapeHtml(formatSydneyDate(a.created_at))}</div>
                          </div>

                          <button type="button" class="btn btn-secondary btn-sm" data-open-superadmin-account="${escapeHtml(a.id)}">Manage</button>
                        </div>
                      </div>`;
                  })
                  .join('')
          }
        </div>
      </section>

      ${
        topForms.length > 0
          ? `<section class="card card-padded">
              <h2 class="section-title" style="margin:0 0 14px;">Top Active Forms (By Forwarded Volume)</h2>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${topForms
                  .map(
                    (f) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:11px 14px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:10px;">
                      <div style="min-width:200px;flex:1;">
                        <div style="font-weight:700;font-size:13.5px;color:var(--ink-primary);">${escapeHtml(f.name)}</div>
                        <div class="mono" style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">/f/${escapeHtml(f.slug)} &middot; ${escapeHtml(f.account_email)}</div>
                      </div>
                      <div style="display:flex;align-items:center;gap:18px;font-size:12.5px;">
                        <div style="text-align:right;">
                          <div class="tabular-nums" style="font-weight:800;color:var(--ink-primary);">${Number(f.forwarded_count || 0).toLocaleString()}</div>
                          <div style="font-size:11px;color:var(--ink-muted);">forwarded</div>
                        </div>
                        <div style="text-align:right;">
                          <div class="tabular-nums" style="font-weight:600;color:var(--ink-secondary);">${Number(f.spam_blocked_count || 0).toLocaleString()}</div>
                          <div style="font-size:11px;color:var(--ink-muted);">spam blocked</div>
                        </div>
                      </div>
                    </div>`
                  )
                  .join('')}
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
