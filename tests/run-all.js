// Runs every *.test.js (and validate-site.js) in its own process and reports a summary.
const { spawnSync } = require('child_process');
const fs = require('fs'); const path = require('path');
const files = ['validate-site.js'].concat(fs.readdirSync(__dirname).filter((f) => f.endsWith('.test.js')).sort());
let failed = 0;
files.forEach((f) => {
  process.stdout.write('\n=== ' + f + ' ===\n');
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' });
  if (r.status !== 0) { failed++; process.stdout.write('>>> FAILED: ' + f + '\n'); }
});
console.log('\n' + (failed ? failed + ' test file(s) FAILED' : 'ALL TEST FILES PASSED'));
process.exit(failed ? 1 : 0);
