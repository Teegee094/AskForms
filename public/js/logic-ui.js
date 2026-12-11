import { escapeHtml } from '../api.js?v=10';
import { icons } from '../icons.js?v=7';

export const LOGIC_OPERATORS = [
  { id: 'equals', label: 'Equals', noValue: false },
  { id: 'not_equals', label: 'Does not equal', noValue: false },
  { id: 'contains', label: 'Contains', noValue: false },
  { id: 'not_contains', label: 'Does not contain', noValue: false },
  { id: 'empty', label: 'Is empty', noValue: true },
  { id: 'not_empty', label: 'Is filled', noValue: true },
  { id: 'gt', label: 'Greater than', noValue: false },
  { id: 'lt', label: 'Less than', noValue: false },
];

export const LOGIC_ACTIONS = [
  { id: 'show', label: 'Show Field', targetKind: 'field' },
  { id: 'hide', label: 'Hide Field', targetKind: 'field' },
  { id: 'require', label: 'Require Field', targetKind: 'field' },
  { id: 'unrequire', label: 'Make Optional', targetKind: 'field' },
  { id: 'skip_page', label: 'Skip to Page', targetKind: 'page' },
  { id: 'redirect', label: 'Override Redirect URL', targetKind: 'url' },
  { id: 'thank_you', label: 'Override Thank You Message', targetKind: 'text' },
  { id: 'route_email', label: 'Route Copy to Email', targetKind: 'email' },
  { id: 'route_webhook', label: 'Fire Additional Webhook', targetKind: 'url' },
];

const OPERATOR_MAP = new Map(LOGIC_OPERATORS.map((o) => [o.id, o]));
const ACTION_MAP = new Map(LOGIC_ACTIONS.map((a) => [a.id, a]));

export function getFormPageCount(fields = []) {
  return 1 + fields.filter((f) => f && f.type === 'page_break').length;
}

function getInputFields(fields = []) {
  return fields.filter((f) => f && !['heading', 'paragraph', 'divider', 'page_break'].includes(f.type));
}

function getTargetableFields(fields = [], action = 'show') {
  if (action === 'require' || action === 'unrequire') {
    return getInputFields(fields);
  }
  return fields.filter((f) => f && f.type !== 'page_break');
}

function formatTargetSummary(rule, fieldLabelMap) {
  if (!rule.target) return 'Select target';
  if (rule.action === 'skip_page') {
    return rule.target === 'submit' ? 'Submit screen' : `Page ${rule.target}`;
  }
  if (['show', 'hide', 'require', 'unrequire'].includes(rule.action)) {
    return fieldLabelMap.get(rule.target) || rule.target;
  }
  return rule.target;
}

export function renderLogicTab(f, state) {
  const cfg = state.builderConfig || f.config || {};
  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
  const conditions = Array.isArray(cfg.conditions) ? cfg.conditions : [];
  const fieldLabelMap = new Map(fields.map((fld) => [fld.name, fld.label || fld.name]));
  const activeCount = conditions.filter((c) => c && c.enabled !== false).length;

  const listHtml =
    conditions.length === 0
      ? `<div class="card card-padded empty-state">
           <div class="empty-state-title">No conditional logic rules configured</div>
           <p style="margin:0 auto 18px;max-width:460px;font-size:13.5px;">
             Show or hide fields dynamically, mark answers required conditionally, jump across multi-step pages, or route submissions to another destination.
           </p>
           <button type="button" class="btn btn-primary btn-sm" data-open-logic-drawer="new">${icons.plus} Add First Rule</button>
         </div>`
      : `<div style="display:flex;flex-direction:column;gap:10px;">
           ${conditions
             .map((rule, idx) => {
               const ifLabel = fieldLabelMap.get(rule.ifField) || rule.ifField || 'Select field';
               const opMeta = OPERATOR_MAP.get(rule.operator) || LOGIC_OPERATORS[0];
               const actMeta = ACTION_MAP.get(rule.action) || LOGIC_ACTIONS[0];
               const targetText = formatTargetSummary(rule, fieldLabelMap);
               const valueFragment = opMeta.noValue
                 ? ''
                 : ` <code style="font-size:12px;padding:2px 6px;background:var(--bg-subtle);border-radius:6px;">"${escapeHtml(rule.value || '')}"</code>`;

               return `
                 <div class="logic-row" data-edit-logic="${idx}">
                   <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">
                     <span class="tag">IF</span>
                     <span class="cell-primary">${escapeHtml(ifLabel)}</span>
                     <span style="font-size:13px;color:var(--ink-secondary);">${escapeHtml(opMeta.label.toLowerCase())}</span>${valueFragment}
                     <span class="tag tag-accent">THEN</span>
                     <span style="font-size:13px;color:var(--ink-secondary);">${escapeHtml(actMeta.label)}</span>
                     <span class="cell-primary">${escapeHtml(targetText)}</span>
                     ${rule.enabled === false ? '<span class="tag">Paused</span>' : ''}
                   </div>
                   <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                     <button type="button" class="btn btn-secondary btn-sm" data-edit-logic="${idx}">Edit</button>
                     <button type="button" class="btn btn-danger btn-sm" data-delete-logic="${idx}" aria-label="Delete rule">${icons.trash}</button>
                   </div>
                 </div>
               `;
             })
             .join('')}
         </div>`;

  return `
    <div class="toolbar-row">
      <div class="toolbar-group">
        <span class="tag tag-accent tabular-nums">${activeCount} active ${activeCount === 1 ? 'rule' : 'rules'}</span>
        <span style="font-size:13px;color:var(--ink-muted);">Rules evaluate live in the browser and are enforced server-side on submit.</span>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn-primary btn-sm" data-open-logic-drawer="new">${icons.plus} Add Rule</button>
      </div>
    </div>
    ${listHtml}
  `;
}

export function renderConditionDrawer(rule = {}, ruleIdx = -1, fields = [], pageCount = 1) {
  const isNew = ruleIdx < 0;
  const triggerCandidates = getInputFields(fields);
  const effectiveIfField =
    rule.ifField && triggerCandidates.some((f) => f.name === rule.ifField)
      ? rule.ifField
      : triggerCandidates[0]?.name || '';
  const selectedField = triggerCandidates.find((f) => f.name === effectiveIfField);
  const operator = OPERATOR_MAP.has(rule.operator) ? rule.operator : 'equals';
  const opMeta = OPERATOR_MAP.get(operator) || LOGIC_OPERATORS[0];
  const action = ACTION_MAP.has(rule.action) ? rule.action : 'show';
  const actMeta = ACTION_MAP.get(action) || LOGIC_ACTIONS[0];
  const enabled = rule.enabled !== false;

  const fieldOptions = Array.isArray(selectedField?.options) ? selectedField.options.filter(Boolean) : [];
  const currentValue = String(rule.value ?? (fieldOptions[0] || ''));

  let valueControlHtml = '';
  if (!opMeta.noValue) {
    if (fieldOptions.length > 0 && (operator === 'equals' || operator === 'not_equals')) {
      const hasPresetMatch = fieldOptions.includes(currentValue);
      valueControlHtml = `
        <div class="field-group">
          <label class="field-label" for="logic-value">Value</label>
          <select class="select" id="logic-value" name="value">
            ${fieldOptions
              .map((opt) => `<option value="${escapeHtml(opt)}" ${opt === currentValue ? 'selected' : ''}>${escapeHtml(opt)}</option>`)
              .join('')}
            ${!hasPresetMatch && currentValue ? `<option value="${escapeHtml(currentValue)}" selected>${escapeHtml(currentValue)}</option>` : ''}
          </select>
        </div>
      `;
    } else {
      valueControlHtml = `
        <div class="field-group">
          <label class="field-label" for="logic-value">Value</label>
          <input class="input" id="logic-value" name="value" value="${escapeHtml(currentValue)}" placeholder="${fieldOptions[0] ? `e.g. ${escapeHtml(fieldOptions[0])}` : 'Enter match value...'}" />
          ${
            fieldOptions.length > 0
              ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
                   ${fieldOptions
                     .slice(0, 5)
                     .map((opt) => `<button type="button" class="dnd-chip" data-logic-pick-val="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`)
                     .join('')}
                 </div>`
              : ''
          }
        </div>
      `;
    }
  }

  let targetControlHtml = '';
  if (actMeta.targetKind === 'field') {
    const candidates = getTargetableFields(fields, action).filter((f) => f.name !== effectiveIfField);
    const list = candidates.length > 0 ? candidates : getTargetableFields(fields, action);
    const activeTarget = rule.target && list.some((f) => f.name === rule.target) ? rule.target : list[0]?.name || '';
    targetControlHtml = `
      <div class="field-group">
        <label class="field-label" for="logic-target">Target Field</label>
        <select class="select" id="logic-target" name="target" required>
          ${list.length ? list.map((fld) => `<option value="${escapeHtml(fld.name)}" ${fld.name === activeTarget ? 'selected' : ''}>${escapeHtml(fld.label || fld.name)} ({${escapeHtml(fld.name)}})</option>`).join('') : '<option value="">No fields available</option>'}
        </select>
      </div>
    `;
  } else if (actMeta.targetKind === 'page') {
    const pages = [];
    for (let p = 2; p <= Math.max(2, pageCount); p += 1) {
      pages.push({ value: String(p), label: `Jump to Page ${p}` });
    }
    pages.push({ value: 'submit', label: 'Jump straight to Submit' });
    const activeTarget = rule.target && pages.some((p) => p.value === String(rule.target)) ? String(rule.target) : pages[0].value;
    targetControlHtml = `
      <div class="field-group">
        <label class="field-label" for="logic-target">Destination Page</label>
        <select class="select" id="logic-target" name="target" required>
          ${pages.map((p) => `<option value="${escapeHtml(p.value)}" ${p.value === activeTarget ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
        </select>
      </div>
    `;
  } else if (actMeta.targetKind === 'email') {
    targetControlHtml = `
      <div class="field-group">
        <label class="field-label" for="logic-target">Route Notification Email To</label>
        <input class="input" id="logic-target" name="target" type="email" value="${escapeHtml(rule.target || '')}" placeholder="triage@company.com.au" required />
      </div>
    `;
  } else if (actMeta.targetKind === 'url') {
    const isRedirect = action === 'redirect';
    targetControlHtml = `
      <div class="field-group">
        <label class="field-label" for="logic-target">${isRedirect ? 'Redirect URL' : 'Webhook Endpoint URL'}</label>
        <input class="input mono" id="logic-target" name="target" type="url" value="${escapeHtml(rule.target || '')}" placeholder="${isRedirect ? 'https://yoursite.com/priority-booking' : 'https://hooks.yoursite.com/route'}" required />
      </div>
    `;
  } else {
    targetControlHtml = `
      <div class="field-group">
        <label class="field-label" for="logic-target">Custom Thank You Message</label>
        <textarea class="textarea" id="logic-target" name="target" rows="3" placeholder="Thanks for your priority enquiry. A specialist will call within 2 hours." required>${escapeHtml(rule.target || '')}</textarea>
      </div>
    `;
  }

  return `
    <div class="drawer-header">
      <div>
        <h2 class="drawer-title">${isNew ? 'Add Conditional Rule' : 'Edit Conditional Rule'}</h2>
        <p class="drawer-subtitle">Configure trigger conditions and automatic actions.</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-action="close-drawer" aria-label="Close">${icons.close}</button>
    </div>
    <form id="drawer-logic-form" data-rule-idx="${ruleIdx}" style="display:flex;flex-direction:column;flex:1;min-height:0;">
      <div class="drawer-body">
        <div class="field-group">
          <label class="field-label" for="logic-if-field">If Field</label>
          <select class="select" id="logic-if-field" name="ifField" data-logic-refresh="1">
            ${triggerCandidates.length ? triggerCandidates.map((fld) => `<option value="${escapeHtml(fld.name)}" ${fld.name === effectiveIfField ? 'selected' : ''}>${escapeHtml(fld.label || fld.name)} ({${escapeHtml(fld.name)}})</option>`).join('') : '<option value="">No input fields on form</option>'}
          </select>
        </div>

        <div class="field-group">
          <label class="field-label" for="logic-operator">Condition</label>
          <select class="select" id="logic-operator" name="operator" data-logic-refresh="1">
            ${LOGIC_OPERATORS.map((op) => `<option value="${op.id}" ${op.id === operator ? 'selected' : ''}>${escapeHtml(op.label)}</option>`).join('')}
          </select>
        </div>

        ${valueControlHtml}

        <div style="border-top:1px solid var(--border-subtle);margin:18px 0;padding-top:18px;">
          <div class="field-group">
            <label class="field-label" for="logic-action">Then Action</label>
            <select class="select" id="logic-action" name="action" data-logic-refresh="1">
              ${LOGIC_ACTIONS.map((act) => `<option value="${act.id}" ${act.id === action ? 'selected' : ''}>${escapeHtml(act.label)}</option>`).join('')}
            </select>
          </div>

          ${targetControlHtml}
        </div>

        <div class="toggle-row" style="border-bottom:0;">
          <div>
            <div class="cell-primary">Rule enabled</div>
            <div class="cell-secondary">Pause without deleting the rule configuration.</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" name="enabled" ${enabled ? 'checked' : ''} />
            <span class="toggle-track"></span>
          </label>
        </div>
      </div>
      <div class="drawer-footer">
        ${isNew ? '' : `<button type="button" class="btn btn-danger btn-sm" style="margin-right:auto;" data-delete-logic="${ruleIdx}" data-close-after="1">Delete Rule</button>`}
        <button type="button" class="btn btn-secondary btn-sm" data-action="close-drawer">Cancel</button>
        <button type="submit" class="btn btn-primary btn-sm" ${triggerCandidates.length ? '' : 'disabled'}>Save Rule</button>
      </div>
    </form>
  `;
}
