/* Syntax gate. stage3d.js, stage3d-boot.js and particles.js are executed by no behavioral suite --
   they need a browser -- so a typo in any of them used to reach the page unnoticed. This checks
   every script the repo owns (both trees, tools, tests) with node --check, retrying as an ES module
   when the CommonJS parse rejects ESM syntax, so the result does not depend on the Node version's
   module detection. vendor/ is exempt: it is third-party code, already checked upstream. */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert');

const ROOT = path.resolve(__dirname, '..');

const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'vendor' || e.name === 'node_modules') continue;
      walk(full);
      continue;
    }
    if (/\.(?:js|mjs)$/.test(e.name)) files.push(full);
  }
};
for (const dir of ['web/js', 'template/web/js', 'tools', 'tests']) {
  const full = path.join(ROOT, dir);
  if (fs.existsSync(full)) walk(full);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'syntax-gate-'));
const tmpModule = path.join(tmpDir, 'as-module.mjs');
const bad = [];
for (const file of files.sort()) {
  const direct = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (direct.status === 0) continue;
  fs.copyFileSync(file, tmpModule);
  const asModule = spawnSync(process.execPath, ['--check', tmpModule], { encoding: 'utf8' });
  if (asModule.status !== 0) {
    const detail = `${direct.stderr}${asModule.stderr}`.trim().split('\n').slice(0, 4).join('\n');
    bad.push(`${path.relative(ROOT, file)}\n${detail}`);
  }
}
fs.rmSync(tmpDir, { recursive: true, force: true });

assert(!bad.length, `syntax errors:\n\n${bad.join('\n\n')}`);
console.log(`node --check clean for ${files.length} scripts (web/js, template/web/js, tools, tests).`);
