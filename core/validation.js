/**
 * Shared Input Mask & Field Validation Engine
 * Runs identically on client and Cloudflare Worker edge.
 * Zero Node-only imports.
 */

import { evaluateConditions, getFieldScalarValue } from './logic.js';
import { STRUCTURE_TYPES } from './schema.js';

export const MASK_SPEC = {
  '@': /[A-Za-z]/,
  '#': /[0-9]/,
  '*': /[A-Za-z0-9]/,
};

export function applyInputMask(raw, mask) {
  const m = String(mask || '');
  if (!m) return String(raw ?? '');
  const input = String(raw ?? '');
  let out = '';
  let inIdx = 0;

  for (let mIdx = 0; mIdx < m.length && inIdx < input.length; mIdx += 1) {
    const maskChar = m[mIdx];
    const matcher = MASK_SPEC[maskChar];
    if (matcher) {
      while (inIdx < input.length && !matcher.test(input[inIdx])) {
        inIdx += 1;
      }
      if (inIdx < input.length) {
        out += input[inIdx];
        inIdx += 1;
      }
    } else {
      out += maskChar;
      if (input[inIdx] === maskChar) {
        inIdx += 1;
      }
    }
  }
  return out;
}

export function matchesMask(value, mask) {
  const m = String(mask || '');
  const val = String(value ?? '');
  if (!m) return true;
  if (val.length !== m.length) return false;
  for (let i = 0; i < m.length; i += 1) {
    const matcher = MASK_SPEC[m[i]];
    if (matcher) {
      if (!matcher.test(val[i])) return false;
    } else if (val[i] !== m[i]) {
      return false;
    }
  }
  return true;
}

const PRESET_PATTERNS = {
  alphabetic: /^[A-Za-z\s'-]+$/,
  alphanumeric: /^[A-Za-z0-9\s_-]+$/,
  numeric: /^-?\d+(?:\.\d+)?$/,
  currency: /^\$?\s*-?\d{1,3}(?:,?\d{3})*(?:\.\d{1,2})?$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

export function checkValidationPreset(value, validation = {}) {
  const str = String(value ?? '').trim();
  if (!str) return null;
  const preset = validation.preset || 'none';
  if (preset === 'none') return null;

  if (preset === 'url') {
    try {
      const parsed = new URL(str);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return null;
      return 'Enter a valid URL starting with https:// or http://';
    } catch {
      return 'Enter a valid website URL (e.g. https://example.com)';
    }
  }

  if (preset === 'regex') {
    const pat = String(validation.pattern || '').trim();
    if (!pat) return null;
    try {
      const re = new RegExp(pat);
      if (!re.test(str)) return 'Value does not match the required format.';
      return null;
    } catch {
      return null;
    }
  }

  const re = PRESET_PATTERNS[preset];
  if (re && !re.test(str)) {
    const messages = {
      alphabetic: 'Only letters and spaces are allowed.',
      alphanumeric: 'Only letters and numbers are allowed.',
      numeric: 'Enter a valid number.',
      currency: 'Enter a valid currency amount (e.g. 149.00).',
      email: 'Enter a valid email address.',
    };
    return messages[preset] || 'Invalid format.';
  }
  return null;
}

export function extractCompoundValue(field, rawValues = {}) {
  if (field.type === 'fullname') {
    const first = String(rawValues[`${field.name}__first`] ?? rawValues[field.name]?.first ?? '').trim();
    const last = String(rawValues[`${field.name}__last`] ?? rawValues[field.name]?.last ?? '').trim();
    if (first || last) {
      return { first, last, combined: `${first} ${last}`.trim() };
    }
    const flat = String(rawValues[field.name] ?? '').trim();
    const parts = flat.split(/\s+/).filter(Boolean);
    return {
      first: parts[0] || '',
      last: parts.slice(1).join(' '),
      combined: flat,
    };
  }

  if (field.type === 'address') {
    const street = String(rawValues[`${field.name}__street`] ?? rawValues[field.name]?.street ?? '').trim();
    const city = String(rawValues[`${field.name}__city`] ?? rawValues[field.name]?.city ?? '').trim();
    const state = String(rawValues[`${field.name}__state`] ?? rawValues[field.name]?.state ?? '').trim();
    const postcode = String(rawValues[`${field.name}__postcode`] ?? rawValues[field.name]?.postcode ?? '').trim();
    const country = String(rawValues[`${field.name}__country`] ?? rawValues[field.name]?.country ?? '').trim();
    const parts = [street, city, state, postcode, country].filter(Boolean);
    if (parts.length > 0) {
      return { street, city, state, postcode, country, combined: parts.join(', ') };
    }
    const flat = String(rawValues[field.name] ?? '').trim();
    return { street: flat, city: '', state: '', postcode: '', country: '', combined: flat };
  }

  return null;
}

export function validateSubmission(config = {}, rawValues = {}, files = []) {
  const logicResult = evaluateConditions(config, rawValues);
  const errors = [];
  const sanitizedValues = {};
  const fields = Array.isArray(config.fields) ? config.fields : [];

  for (const field of fields) {
    if (STRUCTURE_TYPES.has(field.type)) continue;
    if (logicResult.hiddenFields.has(field.name)) continue;

    const isRequired = logicResult.requiredOverrides.has(field.name)
      ? logicResult.requiredOverrides.get(field.name)
      : Boolean(field.required);

    if (field.type === 'file') {
      const matchingFiles = files.filter((f) => f.field === field.name);
      if (isRequired && matchingFiles.length === 0) {
        errors.push({ field: field.name, message: `${field.label} is required.` });
        continue;
      }
      const maxBytes = (Number(field.fileMaxMb) || 5) * 1024 * 1024;
      for (const file of matchingFiles) {
        if (file.size > maxBytes) {
          errors.push({
            field: field.name,
            message: `${field.label} exceeds maximum size of ${field.fileMaxMb || 5} MB.`,
          });
        }
        if (field.fileAccept) {
          const allowedExts = field.fileAccept
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          if (allowedExts.length > 0) {
            const lowerName = String(file.filename || '').toLowerCase();
            const lowerMime = String(file.contentType || '').toLowerCase();
            const ok = allowedExts.some((rule) => {
              if (rule.endsWith('/*')) return lowerMime.startsWith(rule.slice(0, -1));
              if (rule.startsWith('.')) return lowerName.endsWith(rule);
              return lowerMime === rule;
            });
            if (!ok) {
              errors.push({ field: field.name, message: `${field.label} file type is not permitted.` });
            }
          }
        }
      }
      if (matchingFiles.length > 0) {
        sanitizedValues[field.name] = matchingFiles.map((f) => `${f.filename} (${Math.max(1, Math.round(f.size / 1024))} KB)`).join(', ');
      }
      continue;
    }

    if (field.type === 'fullname') {
      const parsed = extractCompoundValue(field, rawValues);
      if (isRequired && (!parsed.first || !parsed.last)) {
        errors.push({ field: field.name, message: `${field.label} requires both first and last name.` });
      }
      if (parsed.combined) sanitizedValues[field.name] = parsed.combined;
      continue;
    }

    if (field.type === 'address') {
      const parsed = extractCompoundValue(field, rawValues);
      if (isRequired && !parsed.combined) {
        errors.push({ field: field.name, message: `${field.label} is required.` });
      }
      if (parsed.combined) sanitizedValues[field.name] = parsed.combined;
      continue;
    }

    let val = rawValues[field.name];
    if ((field.type === 'radio' || field.type === 'checkbox_group') && field.allowOther) {
      const otherVal = String(rawValues[`${field.name}__other`] ?? '').trim();
      if (Array.isArray(val)) {
        val = val.map((v) => (v === '__other__' && otherVal ? otherVal : v)).filter((v) => v !== '__other__');
      } else if (val === '__other__') {
        val = otherVal;
      }
    }

    if (Array.isArray(val)) {
      const cleanArr = val.map((v) => String(v ?? '').trim()).filter(Boolean);
      if (isRequired && cleanArr.length === 0) {
        errors.push({ field: field.name, message: `${field.label} requires at least one selection.` });
      }
      if (cleanArr.length > 0) sanitizedValues[field.name] = cleanArr;
      continue;
    }

    const strVal = String(val ?? '').trim();

    if (field.type === 'signature') {
      if (isRequired && !strVal) {
        errors.push({ field: field.name, message: `${field.label} signature is required.` });
      }
      if (strVal) {
        sanitizedValues[field.name] = strVal;
      }
      continue;
    }

    if (isRequired && !strVal) {
      errors.push({ field: field.name, message: `${field.label} is required.` });
      continue;
    }

    if (!strVal) continue;

    if (field.type === 'email') {
      const emailErr = checkValidationPreset(strVal, { preset: 'email' });
      if (emailErr) {
        errors.push({ field: field.name, message: `${field.label}: ${emailErr}` });
        continue;
      }
    }

    if (field.type === 'number') {
      const num = Number(strVal);
      if (!Number.isFinite(num)) {
        errors.push({ field: field.name, message: `${field.label} must be a valid number.` });
        continue;
      }
      if (field.validation?.min !== null && field.validation?.min !== undefined && num < Number(field.validation.min)) {
        errors.push({ field: field.name, message: `${field.label} must be at least ${field.validation.min}.` });
        continue;
      }
      if (field.validation?.max !== null && field.validation?.max !== undefined && num > Number(field.validation.max)) {
        errors.push({ field: field.name, message: `${field.label} must be at most ${field.validation.max}.` });
        continue;
      }
    }

    if (field.type === 'rating' || field.type === 'scale') {
      const num = Number(strVal);
      const maxScale = field.type === 'rating' ? 5 : Math.max(3, Math.min(10, Number(field.scaleMax) || 5));
      if (!Number.isInteger(num) || num < 1 || num > maxScale) {
        errors.push({ field: field.name, message: `${field.label} must be a rating between 1 and ${maxScale}.` });
        continue;
      }
    }

    if (field.validation?.minLength !== null && field.validation?.minLength !== undefined && strVal.length < Number(field.validation.minLength)) {
      errors.push({ field: field.name, message: `${field.label} must be at least ${field.validation.minLength} characters.` });
      continue;
    }
    if (field.validation?.maxLength !== null && field.validation?.maxLength !== undefined && strVal.length > Number(field.validation.maxLength)) {
      errors.push({ field: field.name, message: `${field.label} must be at most ${field.validation.maxLength} characters.` });
      continue;
    }

    const presetErr = checkValidationPreset(strVal, field.validation);
    if (presetErr) {
      errors.push({ field: field.name, message: `${field.label}: ${presetErr}` });
      continue;
    }

    if (field.mask && !matchesMask(strVal, field.mask)) {
      errors.push({ field: field.name, message: `${field.label} must match format ${field.mask}.` });
      continue;
    }

    sanitizedValues[field.name] = strVal;
  }

  // Carry over extra non-hidden scalar fields submitted via custom HTML forms not declared in schema
  for (const [key, val] of Object.entries(rawValues)) {
    if (key.startsWith('_') || key === 'cf-turnstile-response' || key.includes('__')) continue;
    if (logicResult.hiddenFields.has(key)) continue;
    if (!Object.prototype.hasOwnProperty.call(sanitizedValues, key)) {
      const scalar = getFieldScalarValue(rawValues, key).trim();
      if (scalar) sanitizedValues[key] = val;
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    sanitizedValues,
    logicResult,
  };
}
