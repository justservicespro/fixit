const { checkPasscode, issueToken, verifyToken } = require('../lib/adminAuth');

/**
 * POST /api/admin-login  { passcode }      -> { ok, token, expiresAt }
 * GET  /api/admin-login  (x-admin-token)   -> { ok } if the token is still valid
 *
 * The passcode is checked server-side against ADMIN_PASSCODE on Vercel, so
 * it never has to appear in admin.html.
 */
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const ok = verifyToken(req.headers['x-admin-token']);
    return res.status(ok ? 200 : 401).json({ ok });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!process.env.ADMIN_PASSCODE) {
    return res.status(503).json({ ok: false, error: 'ADMIN_PASSCODE is not set on Vercel.' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const passcode = body && body.passcode;

  if (!checkPasscode(passcode)) {
    // Small fixed delay slows down guessing without needing a datastore.
    await new Promise(function (r) { setTimeout(r, 800); });
    return res.status(401).json({ ok: false, error: 'Incorrect passcode.' });
  }

  const { token, expiresAt } = issueToken();
  return res.status(200).json({ ok: true, token, expiresAt });
};
