/**
 * Shared Admin Auth, Session Cookies, Email Reset Tokens & Emergency Recovery
 * Zero Node-only imports — runs identically on Cloudflare Workers and Node 22+.
 */

import { parseCookiesHeader, signToken, timingSafeEqual, verifyToken } from './crypto.js';

export const ADMIN_COOKIE_NAME = 'askforms_admin_session';

export function isEmergencyResetActive(env = {}) {
  return Boolean(String(env?.ADMIN_RESET_TOKEN || '').trim());
}

function cookieDomainAttr(baseUrl = '') {
  try {
    const h = new URL(String(baseUrl || '')).hostname.toLowerCase();
    if (h === 'askforms.app' || h.endsWith('.askforms.app')) {
      return '; Domain=.askforms.app';
    }
  } catch {}
  return '';
}

export function buildAdminSessionCookie(token, baseUrl = '', maxAgeSec = 604800) {
  const isHttps = String(baseUrl || '').toLowerCase().startsWith('https://');
  return `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/${cookieDomainAttr(baseUrl)}; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${isHttps ? '; Secure' : ''}`;
}

export function buildClearAdminCookie(baseUrl = '') {
  const isHttps = String(baseUrl || '').toLowerCase().startsWith('https://');
  return `${ADMIN_COOKIE_NAME}=; Path=/${cookieDomainAttr(baseUrl)}; HttpOnly; SameSite=Lax; Max-Age=0${isHttps ? '; Secure' : ''}`;
}

export async function createAdminSessionToken(payload = {}, secret, ttlSec = 604800) {
  return signToken(
    {
      ...payload,
      sv: Number(payload.sv || 1),
      purpose: 'admin_session',
    },
    secret,
    ttlSec
  );
}

export async function readAdminSessionCookie(cookieHeader = '', secret = '') {
  if (!secret || !cookieHeader) return null;
  const cookies = parseCookiesHeader(cookieHeader);
  const raw = cookies[ADMIN_COOKIE_NAME];
  if (!raw) return null;
  const payload = await verifyToken(raw, secret);
  if (!payload || payload.purpose !== 'admin_session') return null;
  return payload;
}

export async function createEmailResetToken({ email, nonce, sv = 1, accountId = '' }, secret) {
  return signToken(
    {
      purpose: 'admin_pw_reset',
      email: String(email || '').trim().toLowerCase(),
      nonce: String(nonce || ''),
      sv: Number(sv || 1),
      accountId: String(accountId || ''),
    },
    secret,
    900
  );
}

export async function verifyEmailResetToken(token, secret, expectedSv, expectedNonce) {
  if (!token || !secret || !expectedNonce) return null;
  const payload = await verifyToken(String(token).trim(), secret);
  if (!payload || payload.purpose !== 'admin_pw_reset') return null;
  if (Number(payload.sv || 1) !== Number(expectedSv || 1)) return null;
  if (!timingSafeEqual(String(payload.nonce || ''), String(expectedNonce || ''))) return null;
  return payload;
}

export function verifyEmergencyResetToken(provided, env = {}) {
  if (!isEmergencyResetActive(env)) return false;
  const candidate = String(provided || '').trim();
  const actual = String(env.ADMIN_RESET_TOKEN || '').trim();
  if (!candidate || !actual) return false;
  return timingSafeEqual(candidate, actual);
}

function readHeaderCaseInsensitive(headersObj, name) {
  if (!headersObj) return '';
  if (typeof headersObj.get === 'function') {
    return String(headersObj.get(name) || '').trim();
  }
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headersObj)) {
    if (k.toLowerCase() === target) return String(v || '').trim();
  }
  return '';
}

export function checkCloudflareAccessHeader(headersObj, env = {}, adminEmail = '') {
  const enabledFlag = String(env?.CF_ACCESS_ENABLED || '').toLowerCase() === 'true';
  const allowedRaw = String(env?.CF_ACCESS_ALLOWED_EMAILS || '').trim();
  if (!enabledFlag && !allowedRaw) return null;

  const cfEmail = readHeaderCaseInsensitive(headersObj, 'cf-access-authenticated-user-email').toLowerCase();
  if (!cfEmail || !cfEmail.includes('@')) return null;

  const allowedList = allowedRaw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (allowedList.length > 0) {
    return allowedList.includes(cfEmail) ? { email: cfEmail } : null;
  }

  const normalizedAdmin = String(adminEmail || '').trim().toLowerCase();
  if (normalizedAdmin && cfEmail !== normalizedAdmin) {
    return null;
  }
  return { email: cfEmail };
}
