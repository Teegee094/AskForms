/**
 * Deterministic Conditional Logic Engine
 * Shared by edge validation (core/validation.js) and public form renderer (core/renderer.js).
 * Zero Node-only imports.
 */

export function getFieldScalarValue(values = {}, fieldName = '') {
  if (!fieldName) return '';
  if (Object.prototype.hasOwnProperty.call(values, fieldName)) {
    const val = values[fieldName];
    if (Array.isArray(val)) return val.map((v) => String(v ?? '')).join(', ');
    if (val && typeof val === 'object') {
      return Object.values(val)
        .map((v) => String(v ?? '').trim())
        .filter(Boolean)
        .join(' ');
    }
    return String(val ?? '');
  }

  // Support compound subkeys: e.g. name__first / name__last or address__postcode
  const subKeys = Object.keys(values)
    .filter((k) => k.startsWith(`${fieldName}__`))
    .map((k) => String(values[k] ?? '').trim())
    .filter(Boolean);
  return subKeys.join(' ');
}

export function evaluateSingleCondition(cond, values = {}) {
  if (!cond || cond.enabled === false || !cond.ifField) return false;
  const raw = getFieldScalarValue(values, cond.ifField);
  const actual = raw.trim();
  const actualLower = actual.toLowerCase();
  const expected = String(cond.value ?? '').trim();
  const expectedLower = expected.toLowerCase();

  switch (cond.operator) {
    case 'equals':
      return actualLower === expectedLower;
    case 'not_equals':
      return actualLower !== expectedLower;
    case 'contains':
      return expectedLower !== '' && actualLower.includes(expectedLower);
    case 'not_contains':
      return expectedLower === '' || !actualLower.includes(expectedLower);
    case 'empty':
      return actual.length === 0;
    case 'not_empty':
      return actual.length > 0;
    case 'gt': {
      const a = Number(actual);
      const b = Number(expected);
      return Number.isFinite(a) && Number.isFinite(b) && a > b;
    }
    case 'lt': {
      const a = Number(actual);
      const b = Number(expected);
      return Number.isFinite(a) && Number.isFinite(b) && a < b;
    }
    default:
      return false;
  }
}

export function evaluateConditions(config = {}, values = {}) {
  const fields = Array.isArray(config.fields) ? config.fields : [];
  const conditions = Array.isArray(config.conditions) ? config.conditions : [];

  const hiddenFields = new Set();
  for (const f of fields) {
    if (f.hidden) hiddenFields.add(f.name);
  }

  // Fields targeted by at least one enabled "show" rule start hidden until matched
  const showTargets = new Set();
  const showMatched = new Set();
  const hideMatched = new Set();
  const requiredOverrides = new Map();
  let skipToPage = null;
  let overrideRedirect = null;
  let overrideThankYou = null;
  const routedEmails = [];
  const routedWebhooks = [];

  for (const cond of conditions) {
    if (!cond || cond.enabled === false) continue;
    if (cond.action === 'show' && cond.target) {
      showTargets.add(cond.target);
    }
  }

  for (const cond of conditions) {
    if (!cond || cond.enabled === false) continue;
    const matched = evaluateSingleCondition(cond, values);

    if (cond.action === 'show' && cond.target) {
      if (matched) showMatched.add(cond.target);
      continue;
    }

    if (!matched) continue;

    switch (cond.action) {
      case 'hide':
        if (cond.target) hideMatched.add(cond.target);
        break;
      case 'require':
        if (cond.target) requiredOverrides.set(cond.target, true);
        break;
      case 'unrequire':
        if (cond.target) requiredOverrides.set(cond.target, false);
        break;
      case 'skip_page':
        if (cond.target !== '' && skipToPage === null) {
          const parsed = cond.target === 'submit' ? 'submit' : Number(cond.target);
          if (parsed === 'submit' || (Number.isFinite(parsed) && parsed >= 1)) {
            skipToPage = parsed;
          }
        }
        break;
      case 'redirect':
        if (cond.target && !overrideRedirect) overrideRedirect = cond.target;
        break;
      case 'thank_you':
        if (cond.target && !overrideThankYou) overrideThankYou = cond.target;
        break;
      case 'route_email':
        if (cond.target && cond.target.includes('@')) routedEmails.push(cond.target);
        break;
      case 'route_webhook':
        if (cond.target && /^https?:\/\//i.test(cond.target)) routedWebhooks.push(cond.target);
        break;
      default:
        break;
    }
  }

  for (const target of showTargets) {
    if (showMatched.has(target)) hiddenFields.delete(target);
    else hiddenFields.add(target);
  }
  for (const target of hideMatched) {
    hiddenFields.add(target);
  }

  return {
    hiddenFields,
    requiredOverrides,
    skipToPage,
    overrideRedirect,
    overrideThankYou,
    routedEmails,
    routedWebhooks,
  };
}
