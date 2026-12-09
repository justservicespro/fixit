/**
 * Admin auth for the dashboard API endpoints.
 *
 * The passcode lives ONLY in the ADMIN_PASSCODE environment variable on
 * Vercel — never in admin.html or anywhere else in this (public) repo.
 *
 * Flow:
 *   1. admin.html POSTs the typed passcode to /api/admin-login.
 *   2. If it matches, the server returns a short-lived signed token
 *      (HMAC-SHA256 keyed with ADMIN_PASSCODE, 12-hour expiry).
 *   3. admin.html keeps that token in sessionStorage and sends it as the
 *      `x-admin-token` header on every admin API call.
 *
 * Changing ADMIN_PASSCODE on Vercel instantly invalidates every issued token.
 */
const crypto = require('crypto');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ba.length !== bb.length) {
    crypto.timingSafeEqual(ba, ba); // keep timing roughly constant
    return false;
  }
  return crypto.timingSafeEqual(ba, bb);
}

function sign(payload, key) {
  return crypto.createHmac('sha256', key).update(payload).digest('base64url');
}

function checkPasscode(provided) {
  const expected = process.env.ADMIN_PASSCODE;
  if (!expected) return false; // fail closed if not configured
  return safeEqual(provided, expected);
}

function issueToken() {
  const key = process.env.ADMIN_PASSCODE;
  const exp = Date.now() + TOKEN_TTL_MS;
  const payload = 'fixit-admin.' + exp;
  return { token: payload + '.' + sign(payload, key), expiresAt: exp };
}

function verifyToken(token) {
  const key = process.env.ADMIN_PASSCODE;
  if (!key || !token || typeof token !== 'string') return false;
  const idx = token.lastIndexOf('.');
  if (idx < 0) return false;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const exp = Number(payload.split('.')[1]);
  if (!exp || exp < Date.now()) return false;
  return safeEqual(sig, sign(payload, key));
}

function isAdminAuthorized(req) {
  const token = req.headers['x-admin-token'];
  if (token) return verifyToken(token);
  // Legacy header (passcode sent directly) still accepted for scripts.
  const provided = req.headers['x-admin-passcode'];
  return provided ? checkPasscode(provided) : false;
}

module.exports = { isAdminAuthorized, checkPasscode, issueToken, verifyToken };
