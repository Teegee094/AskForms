/**
 * Web-Standard Cryptography & Token Helpers
 * Zero Node-only imports — runs identically on Cloudflare Workers and Node 22+.
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function toHex(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = '';
  for (let i = 0; i < arr.length; i += 1) {
    out += arr[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function fromHex(hex) {
  const clean = String(hex || '').trim();
  if (!clean || clean.length % 2 !== 0) return new Uint8Array(0);
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

export function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < arr.length; i += chunkSize) {
    binary += String.fromCharCode(...arr.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(b64) {
  const bin = atob(String(b64 || ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function toBase64Url(input) {
  const bytes = typeof input === 'string' ? textEncoder.encode(input) : new Uint8Array(input);
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function fromBase64UrlBytes(b64url) {
  const str = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  return base64ToBytes(str + pad);
}

export function fromBase64UrlText(b64url) {
  return textDecoder.decode(fromBase64UrlBytes(b64url));
}

export function timingSafeEqual(a, b) {
  const bytesA = textEncoder.encode(String(a ?? ''));
  const bytesB = textEncoder.encode(String(b ?? ''));
  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (bytesA[i] || 0) ^ (bytesB[i] || 0);
  }
  return diff === 0;
}

export function randomId(prefix = 'id', byteLen = 6) {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return prefix ? `${prefix}_${toHex(bytes)}` : toHex(bytes);
}

export async function hmacSha256Bytes(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(String(secret || '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, textEncoder.encode(String(message || '')));
  return new Uint8Array(sig);
}

export async function hmacSha256Hex(secret, message) {
  return toHex(await hmacSha256Bytes(secret, message));
}

export async function hashSecret(plain, iterations = 100000) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(String(plain || '')),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$${iterations}$${toHex(salt)}$${toHex(new Uint8Array(derived))}`;
}

export async function verifySecret(plain, stored) {
  const raw = String(stored || '').trim();
  if (!raw.startsWith('pbkdf2$')) return false;
  const parts = raw.split('$');
  if (parts.length !== 4) return false;
  const iterations = Math.max(10000, Math.min(300000, Number(parts[1]) || 100000));
  const salt = fromHex(parts[2]);
  const expectedHex = parts[3];
  if (salt.length === 0 || !expectedHex) return false;

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(String(plain || '')),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return timingSafeEqual(toHex(new Uint8Array(derived)), expectedHex);
}

export async function signToken(payloadObj, secret, ttlSec = 3600) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    ...payloadObj,
    iat: nowSec,
    exp: nowSec + Math.max(60, Number(ttlSec) || 3600),
  };
  const payloadB64 = toBase64Url(JSON.stringify(payload));
  const sigBytes = await hmacSha256Bytes(secret, payloadB64);
  const sigB64 = toBase64Url(sigBytes);
  return `${payloadB64}.${sigB64}`;
}

export async function verifyToken(token, secret) {
  const raw = String(token || '').trim();
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = raw.slice(0, dotIdx);
  const sigB64 = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedB64 = toBase64Url(await hmacSha256Bytes(secret, payloadB64));
    if (!timingSafeEqual(sigB64, expectedB64)) return null;
    const payload = JSON.parse(fromBase64UrlText(payloadB64));
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.exp && Number(payload.exp) < nowSec) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookiesHeader(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}
