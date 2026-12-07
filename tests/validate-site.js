// Static checks over every page: balanced markup, JSON-LD, meta lengths, internal links, sitemap, no leaked secrets
const H = require('./helpers.js'); const { ok, ROOT, fs, path } = H;
const files = [];
(function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  if (['node_modules', '.git', 'android', 'tests', 'docs'].includes(e.name)) return;
  const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.html')) files.push(p);
}); })(ROOT);
ok(files.length > 30, files.length + ' HTML pages found');
const exists = (p) => fs.existsSync(p) || fs.existsSync(p + 'index.html');
let bad = [];
files.forEach((f) => {
  const rel = path.relative(ROOT, f); const s = fs.readFileSync(f, 'utf8');
  ['div', 'section', 'main', 'article', 'aside', 'form', 'script', 'style', 'ul', 'ol', 'table', 'nav', 'header', 'footer'].forEach((t) => {
    if ((s.match(new RegExp('<' + t + '[ >]', 'g')) || []).length !== (s.match(new RegExp('</' + t + '>', 'g')) || []).length) bad.push(rel + ': unbalanced <' + t + '>');
  });
  (s.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).forEach((b) => { try { JSON.parse(b.replace(/<script[^>]*>|<\/script>/g, '')); } catch (e) { bad.push(rel + ': invalid JSON-LD'); } });
  if (!/admin\.html$|terms\.html$/.test(rel)) {
    const t = (s.match(/<title>([\s\S]*?)<\/title>/) || [])[1]; const d = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1];
    if (!t || t.replace(/&#?\w+;/g, 'x').length > 90) bad.push(rel + ': title missing or > 90 chars'); if (!d || d.replace(/&#?\w+;/g, 'x').length > 175) bad.push(rel + ': meta description missing or > 175 chars');
    if ((s.match(/<h1[ >]/g) || []).length > 1) bad.push(rel + ': more than one <h1>');
  }
  const ids = s.match(/ id="([^"]+)"/g) || []; const seen = new Set(); ids.forEach((i) => { if (seen.has(i)) bad.push(rel + ': duplicate' + i); seen.add(i); });
  (s.match(/(?:href|src)="(\/[^"#?]*)"/g) || []).forEach((m) => {
    const u = m.replace(/^(?:href|src)="/, '').replace(/"$/, ''); if (u === '/' || u.includes('${') || u.includes("' +")) return;
    if (!exists(path.join(ROOT, u))) bad.push(rel + ': broken link ' + u);
  });
});
ok(bad.length === 0, 'markup, JSON-LD, titles, links and ids are clean' + (bad.length ? '\n   ' + bad.slice(0, 15).join('\n   ') : ''));
const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'); const missing = [];
(sm.match(/<loc>[^<]+<\/loc>/g) || []).forEach((l) => { const u = l.replace(/<\/?loc>/g, '').replace('https://fixit.justservices.pro/', ''); if (u && !exists(path.join(ROOT, u))) missing.push(u); });
ok(missing.length === 0, 'every sitemap URL exists' + (missing.length ? ': ' + missing.join(', ') : ''));
const vj = fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8');
ok(!/secret=/i.test(vj), 'no secret in vercel.json URLs'); ok(/Content-Security-Policy-Report-Only/.test(vj) && /Strict-Transport-Security/.test(vj), 'security headers configured');
const adm = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8'); ok(!/ADMIN_PASSCODE\s*=\s*['"]/.test(adm), 'no passcode hard-coded in admin.html');
H.done();
