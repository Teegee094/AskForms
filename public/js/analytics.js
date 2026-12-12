import { escapeHtml, formatRelativeTime } from '../api.js?v=16';
import { icons } from '../icons.js?v=8';

export function renderClientAnalyticsView(forms = [], stats = {}, planTier = {}, demo = false) {
  const list = Array.isArray(forms) ? forms : [];
  const activeForms = list.filter((f) => !f.is_archived);
  const archivedForms = list.filter((f) => f.is_archived);

  let totalForwarded = 0;
  let totalSpam = 0;
  let totalOk = 0;
  let totalFail = 0;

  for (const f of list) {
    totalForwarded += Number(f.forwarded_count || 0);
    totalSpam += Number(f.spam_count || 0);
    totalOk += Number(f.delivery_ok_count || 0);
    totalFail += Number(f.delivery_fail_count || 0);
  }

  const totalDeliveries = totalOk + totalFail;
  const deliveryRate = totalDeliveries > 0 ? Math.round((totalOk / totalDeliveries) * 1000) / 10 : Number(stats.deliveryRate ?? 100);
  const totalTraffic = totalForwarded + totalSpam;
  const spamRatePct = totalTraffic > 0 ? Math.round((totalSpam / totalTraffic) * 1000) / 10 : 0;

  const monthlyUsed = Number(planTier.used || 0);
  const monthlyLimit = Math.max(1, Number(planTier.limit || 250));
  const quotaPct = Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100));
  const quotaBarColor = quotaPct >= 85 ? '#d97706' : '#14383e';

  const sortedByVol = list
    .slice()
    .sort((a, b) => Number(b.forwarded_count || 0) - Number(a.forwarded_count || 0));
  const topChartForms = sortedByVol.slice(0, 6);
  const maxFormVol = Math.max(1, ...topChartForms.map((f) => Number(f.forwarded_count || 0)));

  const formatLocalDate = (raw) => {
    if (!raw) return 'No submissions yet';
    return formatRelativeTime(raw);
  };

  return `
    <div style="display:flex;flex-direction:column;gap:20px;">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;">
        <div class="card card-padded" style="padding:16px 18px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <span style="font-size:12px;font-weight:600;color:var(--ink-muted);">Monthly Quota</span>
            <span class="tag">${escapeHtml(demo ? 'Demo' : planTier.planLabel || 'Free')}</span>
          </div>
          <div class="tabular-nums" style="font-size:24px;font-weight:800;color:var(--ink-primary);letter-spacing:-0.02em;">
            ${monthlyUsed.toLocaleString()} <span style="font-size:13.5px;font-weight:600;color:var(--ink-muted);">/ ${monthlyLimit.toLocaleString()}</span>
          </div>
          <div style="height:5px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin-top:10px;">
            <div style="height:100%;width:${quotaPct}%;background:${quotaBarColor};border-radius:999px;"></div>
          </div>
        </div>

        <div class="card card-padded" style="padding:16px 18px;">
          <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Total Forwarded</div>
          <div class="tabular-nums" style="font-size:24px;font-weight:800;color:var(--ink-primary);letter-spacing:-0.02em;">${totalForwarded.toLocaleString()}</div>
          <div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">${activeForms.length} active &middot; ${archivedForms.length} archived</div>
        </div>

        <div class="card card-padded" style="padding:16px 18px;">
          <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Delivery Health</div>
          <div class="tabular-nums" style="font-size:24px;font-weight:800;color:${deliveryRate < 95 ? '#b91c1c' : 'var(--ink-primary)'};letter-spacing:-0.02em;">${deliveryRate}%</div>
          <div class="tabular-nums" style="margin-top:6px;font-size:12px;color:var(--ink-muted);">${totalOk.toLocaleString()} delivered &middot; ${totalFail.toLocaleString()} failed</div>
        </div>

        <div class="card card-padded" style="padding:16px 18px;">
          <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:6px;">Spam Blocked</div>
          <div class="tabular-nums" style="font-size:24px;font-weight:800;color:var(--ink-primary);letter-spacing:-0.02em;">${totalSpam.toLocaleString()}</div>
          <div style="margin-top:6px;font-size:12px;color:var(--ink-muted);">${spamRatePct}% of total edge traffic</div>
        </div>
      </div>

      ${
        topChartForms.length > 0
          ? `<section class="card card-padded">
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:14px;">
                <div>
                  <h2 class="section-title" style="margin:0 0 2px;">Submissions by Form</h2>
                  <p style="margin:0;font-size:12.5px;color:var(--ink-muted);">Forwarded volume across your forms (all-time).</p>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${topChartForms
                  .map((f) => {
                    const fwd = Number(f.forwarded_count || 0);
                    const pct = fwd > 0 ? Math.max(4, Math.round((fwd / maxFormVol) * 100)) : 0;
                    return `
                      <div style="display:grid;grid-template-columns:minmax(140px,220px) 1fr 56px;align-items:center;gap:12px;">
                        <div style="font-size:13px;font-weight:600;color:var(--ink-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</div>
                        <div style="height:10px;border-radius:999px;background:#eef3f5;overflow:hidden;">
                          <div style="height:100%;width:${pct}%;background:#14383e;border-radius:999px;"></div>
                        </div>
                        <div class="tabular-nums" style="text-align:right;font-size:13px;font-weight:700;color:var(--ink-primary);">${fwd.toLocaleString()}</div>
                      </div>`;
                  })
                  .join('')}
              </div>
            </section>`
          : ''
      }

      <section class="card card-padded">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
          <div>
            <h2 class="section-title" style="margin:0 0 2px;">Per-Form Delivery &amp; Activity</h2>
            <p style="margin:0;font-size:12.5px;color:var(--ink-muted);">Monitor delivery success, spam filtering, and recent activity per form.</p>
          </div>
          ${
            list.length === 0
              ? `<button type="button" class="btn btn-primary btn-sm" data-action="open-new-form">${icons.plus} New Form</button>`
              : ''
          }
        </div>

        <div style="display:flex;flex-direction:column;gap:7px;">
          ${
            list.length === 0
              ? `<div style="text-align:center;padding:28px 16px;color:var(--ink-muted);font-size:13px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:10px;">Create and publish a form to start seeing delivery analytics here.</div>`
              : sortedByVol
                  .map((f) => {
                    const fwd = Number(f.forwarded_count || 0);
                    const spam = Number(f.spam_count || 0);
                    const ok = Number(f.delivery_ok_count || 0);
                    const fail = Number(f.delivery_fail_count || 0);
                    const fTotal = ok + fail;
                    const fRate = fTotal > 0 ? Math.round((ok / fTotal) * 100) : 100;
                    const statusBadge = f.is_archived
                      ? `<span class="tag">Archived</span>`
                      : f.is_active === 0 || f.is_active === false
                        ? `<span class="tag" style="background:#fef3c7;color:#92400e;">Paused</span>`
                        : `<span class="tag tag-success">Active</span>`;
                    return `
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:10px 14px;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:10px;">
                        <div style="min-width:210px;flex:1.4;">
                          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                            <span style="font-weight:700;font-size:13.5px;color:var(--ink-primary);">${escapeHtml(f.name)}</span>
                            ${statusBadge}
                            ${fail > 0 ? `<span class="tag" style="background:#fee2e2;color:#991b1b;">${fail} failed</span>` : ''}
                          </div>
                          <div class="mono" style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;">/f/${escapeHtml(f.slug || f.id)}</div>
                        </div>

                        <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;flex:1;justify-content:flex-end;">
                          <div style="text-align:right;min-width:70px;">
                            <div class="tabular-nums" style="font-size:13px;font-weight:800;color:var(--ink-primary);">${fwd.toLocaleString()}</div>
                            <div style="font-size:11px;color:var(--ink-muted);">forwarded</div>
                          </div>
                          <div style="text-align:right;min-width:72px;">
                            <div class="tabular-nums" style="font-size:13px;font-weight:700;color:${fRate < 95 ? '#b91c1c' : 'var(--ink-primary)'};">${fRate}%</div>
                            <div style="font-size:11px;color:var(--ink-muted);">delivery</div>
                          </div>
                          <div style="text-align:right;min-width:60px;">
                            <div class="tabular-nums" style="font-size:13px;font-weight:600;color:var(--ink-secondary);">${spam.toLocaleString()}</div>
                            <div style="font-size:11px;color:var(--ink-muted);">spam</div>
                          </div>
                          <div style="text-align:right;min-width:110px;">
                            <div style="font-size:12px;color:var(--ink-secondary);">${escapeHtml(formatLocalDate(f.last_forwarded_at))}</div>
                            <div style="font-size:11px;color:var(--ink-muted);">last submission</div>
                          </div>
                          <button type="button" class="btn btn-secondary btn-sm" data-open-form="${escapeHtml(f.id)}">Open</button>
                        </div>
                      </div>`;
                  })
                  .join('')
          }
        </div>
      </section>

      <div style="font-size:12px;color:var(--ink-muted);padding:0 4px;">
        Zero-storage architecture: AskForms tracks aggregate delivery counts only and never stores respondent form answers.
      </div>
    </div>
  `;
}
