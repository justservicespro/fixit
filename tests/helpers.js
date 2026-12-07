const path = require('path'); const fs = require('fs');
const ROOT = path.join(__dirname, '..');
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++; };
const done = () => { console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0); };
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const tick = (ms = 40) => new Promise((r) => setTimeout(r, ms));
module.exports = { ROOT, ok, done, read, tick, path, fs };
