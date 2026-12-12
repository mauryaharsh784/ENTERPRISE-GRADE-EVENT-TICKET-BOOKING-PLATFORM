import crypto from 'node:crypto';

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function createHmacSignature(payload, secret) {
  return crypto.createHmac('sha256', String(secret)).update(String(payload)).digest('hex');
}

export function timingSafeCompareHex(expectedHex, actualHex) {
  if (!expectedHex || !actualHex || typeof expectedHex !== 'string' || typeof actualHex !== 'string') {
    return false;
  }
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(actualHex, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
