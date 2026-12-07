// lib/db.js against a real Postgres engine (PGlite, WASM): schema, insert, rate limit, list/filter, update, csv
const H = require('./helpers.js'); const { ok } = H;
const Module = require('module');
let PGlite;
try { ({ PGlite } = require('@electric-sql/pglite')); } catch (e) { console.log('SKIP: @electric-sql/pglite not installed'); process.exit(0); }
(async () => {
  const pg = new PGlite();
  // Minimal stand-in for Neon's tagged-template client: sql`... ${a} ...` -> parameterised query
  const sql = async (strings, ...vals) => { let t = strings[0]; vals.forEach((_, i) => { t += '$' + (i + 1) + strings[i + 1]; }); const r = await pg.query(t, vals); return r.rows; };
  const realLoad = Module._load;
  Module._load = function (req) { if (req === '@neondatabase/serverless') return { neon: () => sql }; return realLoad.apply(this, arguments); };
  process.env.DATABASE_URL = 'postgresql://x:y@localhost/db';
  const db = require('../lib/db.js');
  ok(db.isConfigured(), 'configured when DATABASE_URL is set');
  await db.ensureSchema(); await db.ensureSchema(); ok(true, 'schema created (and safe to run twice)');
  const req = { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8', referer: 'https://fixit.justservices.pro/book-a-service.html?source=svc_generator', 'user-agent': 'UA' } };
  const ip = db.hashIp(req); ok(ip.length === 32 && !ip.includes('1.2.3.4'), 'visitor IP is hashed');
  const id1 = await db.saveLead({ formType: 'booking', ipHash: ip, req, fields: { 'Full Name': 'Tola A', 'Phone Number': '0803', 'Email Address': 't@x.com', 'Service Needed': 'AC Repair', 'Location in Abuja': 'Jabi', 'Describe the Problem': 'Not cooling', _honey: '' } });
  ok(id1 > 0, 'booking lead inserted');
  const id2 = await db.saveLead({ formType: 'technician', ipHash: 'other', req, fields: { 'Full Name': 'Bayo K', 'Phone Number': '0805', 'Areas of Expertise': 'Locksmith', 'Premium Skills': 'Industrial Electrician' } });
  const rows = await db.listLeads({});
  ok(rows.length === 2 && rows[0].id === id2, 'listed newest first');
  const b = rows.find((r) => r.id === id1);
  ok(b.name === 'Tola A' && b.service === 'AC Repair' && b.location === 'Jabi' && b.source === 'svc_generator' && b.page === '/book-a-service.html' && b.email_status === 'pending', 'columns extracted (incl. referer page + source)');
  ok(b.payload['Full Name'] === 'Tola A' && b.payload._honey === undefined, 'JSONB payload stored without internal fields');
  ok((await db.listLeads({ formType: 'technician' })).length === 1 && (await db.listLeads({ status: 'won' })).length === 0, 'filters by form type and status');
  await db.setEmailStatus(id1, 'sent'); ok((await db.listLeads({})).find((r) => r.id === id1).email_status === 'sent', 'email status updated');
  ok(await db.updateLead(id1, { status: 'contacted', notes: 'Called back' }), 'status update accepted');
  ok(!(await db.updateLead(id1, { status: 'bogus' })), 'invalid status refused');
  const r1 = (await db.listLeads({ status: 'contacted' }))[0]; ok(r1 && r1.notes === 'Called back', 'notes saved');
  ok(!(await db.tooManyRecent(ip, 8, 10)), 'under the limit');
  for (let i = 0; i < 8; i++) await db.saveLead({ formType: 'booking', ipHash: ip, req, fields: { 'Full Name': 'Spam ' + i, 'Phone Number': '1' } });
  ok(await db.tooManyRecent(ip, 8, 10), 'rate limit trips after repeated submissions');
  ok(!(await db.tooManyRecent('someone-else', 8, 10)), 'rate limit is per visitor');
  ok((await db.ping()) === 'ok', 'ping');
  ok(db.toCsv(await db.listLeads({})).split('\r\n').length === 11, 'CSV export of all rows');
  H.done();
})().catch((e) => { console.error('FAIL (exception)', e); process.exit(1); });
