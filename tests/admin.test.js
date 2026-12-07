// Admin endpoints: passcode handling, leads API (auth, csv, status updates), health
const H = require('./helpers.js'); const { ok } = H;
const auth = require('../lib/adminAuth.js'); const db = require('../lib/db.js');
const mkRes = () => { const r = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; }, send(t) { this.body = t; return this; }, end() { return this; } }; return r; };
const req = (o) => Object.assign({ method: 'GET', headers: {}, query: {}, body: {} }, o);
(async () => {
  delete process.env.ADMIN_PASSCODE; ok(!auth.isAdminAuthorized(req({ headers: { 'x-admin-passcode': 'anything' } })), 'no ADMIN_PASSCODE set -> locked (fails closed)');
  process.env.ADMIN_PASSCODE = 'short'; ok(!auth.isAdminAuthorized(req({ headers: { 'x-admin-passcode': 'short' } })), 'passcode under 10 characters refused');
  process.env.ADMIN_PASSCODE = 'a-long-private-passcode';
  ok(auth.isAdminAuthorized(req({ headers: { 'x-admin-passcode': 'a-long-private-passcode' } })), 'correct passcode accepted');
  ok(!auth.isAdminAuthorized(req({ headers: { 'x-admin-passcode': 'a-long-private-passcodX' } })), 'wrong passcode refused');
  const check = require('../api/admin-check.js');
  let r = mkRes(); await check(req({ method: 'POST', headers: { 'x-admin-passcode': 'a-long-private-passcode' } }), r); ok(r.code === 200, '/api/admin-check accepts the right passcode');
  r = mkRes(); await check(req({ method: 'GET' }), r); ok(r.code === 405, '/api/admin-check is POST-only');
  const leads = require('../api/leads.js');
  r = mkRes(); await leads(req({}), r); ok(r.code === 401, '/api/leads without a passcode -> 401');
  const good = { 'x-admin-passcode': 'a-long-private-passcode' };
  db.isConfigured = () => false; r = mkRes(); await leads(req({ headers: good }), r); ok(r.code === 503, '/api/leads with no database -> 503 (clear message)');
  db.isConfigured = () => true; db.ensureSchema = async () => true;
  const rows = [{ id: 1, created_at: new Date('2026-10-05T10:00:00Z'), form_type: 'booking', status: 'new', name: '=cmd|x', phone: '0803', email: 'a@b.com', service: 'AC', location: 'Jabi', message: 'Hello, "quoted"\nline2', source: '', page: '/', email_status: 'sent', notes: '' }];
  db.listLeads = async () => rows; let upd = null; db.updateLead = async (id, v) => { upd = [id, v]; return true; };
  r = mkRes(); await leads(req({ headers: good, query: { format: 'csv' } }), r);
  ok(r.code === 200 && /^id,created_at,form_type/.test(r.body) && /'=cmd\|x/.test(r.body) && /"Hello, ""quoted""\nline2"/.test(r.body), 'leads CSV: header, formula guard, quote escaping');
  r = mkRes(); await leads(req({ method: 'POST', headers: good, body: { id: 1, status: 'won' } }), r); ok(r.code === 200 && upd[0] === 1 && upd[1].status === 'won', 'lead status update');
  const hp = require('../api/health.js'); db.ping = async () => 'ok'; r = mkRes(); await hp(req({}), r); ok(r.code === 200 && r.body.db === 'ok' && !JSON.stringify(r.body).includes('DATABASE'), '/api/health ok and leaks nothing');
  db.ping = async () => { throw new Error('x'); }; r = mkRes(); await hp(req({}), r); ok(r.code === 503 && r.body.db === 'error', '/api/health reports a database error');
  const csp = require('../api/csp-report.js'); r = mkRes(); await csp(req({ method: 'POST', body: { 'csp-report': {} } }), r); ok(r.code === 204, 'csp-report answers 204');
  H.done();
})();
