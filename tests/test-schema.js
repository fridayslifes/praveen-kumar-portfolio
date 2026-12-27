/* ============================================================================
   Content Contract Tests (tools/data.schema.json + tools/validate-data.mjs)
   ============================================================================
   Every renderer reads window.PORTFOLIO from the generated data.js files, so
   a key that goes missing there breaks pages far away from the edit. Phase 4
   pins the contract: a permissive JSON Schema (load-bearing keys and item
   types only) and a dependency-free validator both trees must pass. This
   suite checks the committed files pass — and that the validator actually
   rejects bad shapes, so the gate cannot rot green.
   ============================================================================ */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert');

const ROOT = path.resolve(__dirname, '..');
const TOOL = path.join(ROOT, 'tools', 'validate-data.mjs');
const SCHEMA = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'data.schema.json'), 'utf8'));

const run = (args) => spawnSync(process.execPath, [TOOL, ...args], { cwd: ROOT, encoding: 'utf8' });

// 1. The committed files pass the contract.
const pass = run([]);
assert.strictEqual(pass.status, 0, `validator must accept the generated files: ${pass.stderr}`);
assert(/ok {2}web\/js\/data\.js/.test(pass.stdout) && /ok {2}template\/web\/js\/data\.js/.test(pass.stdout),
  'both data.js files must be checked');
console.log('✅ 1. Both generated data.js files satisfy the contract.');

// 2. The schema names the load-bearing keys and is honest about its philosophy.
assert.strictEqual(SCHEMA.$schema, 'http://json-schema.org/draft-07/schema#');
for (const key of ['hero', 'stats', 'projects', 'featured', 'experience', 'skills', 'testimonials', 'socials', 'person', 'meta']) {
  assert(SCHEMA.required.includes(key), `schema must require the top-level ${key} key`);
}
assert(SCHEMA.properties.hero.required.includes('stage3d'),
  'the hero contract must carry the stage3d scene knobs');
console.log('✅ 2. The schema requires the keys the renderers cannot work without.');

// 3. The validator rejects a missing required key, with the path named.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'contract-'));
const vm = require('node:vm');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'web/js/data.js'), 'utf8'), sandbox);
const writeBroken = (name, mutate) => {
  const data = JSON.parse(JSON.stringify(sandbox.window.PORTFOLIO));
  mutate(data);
  const file = path.join(tmp, name);
  fs.writeFileSync(file, `window.PORTFOLIO = ${JSON.stringify(data, null, 2)};\n`);
  return file;
};

const r1 = run([writeBroken('missing-key.js', (d) => { delete d.workNote; })]);
assert.strictEqual(r1.status, 1, 'a missing required key must fail the check');
assert(/PORTFOLIO\.workNote: missing required key/.test(r1.stderr), 'the error must name the missing path');
console.log('✅ 3. A missing required key fails with its path named.');

// 4. The validator rejects a wrong item type, with the path named.
const r2 = run([writeBroken('bad-item.js', (d) => {
  // The real archive may be empty on purpose; the contract check supplies its own rows.
  d.projects = [{ title: 'One', category: 'Alpha' }, { title: 'Two', category: 'Beta' }];
  d.projects[1].category = 42;
})]);
assert.strictEqual(r2.status, 1, 'a wrong item type must fail the check');
assert(/projects\[1\]\.category: expected string, got number/.test(r2.stderr),
  'the error must name the item path and both types');
console.log('✅ 4. A wrong item type fails with its path named.');

// 5. The validator reports non-evaluating files instead of crashing.
const broken3 = path.join(tmp, 'garbage.js');
fs.writeFileSync(broken3, 'window.PORTFOLIO = {');
const r3 = run([broken3]);
assert.strictEqual(r3.status, 1, 'an unparseable file must fail the check');
assert(/does not evaluate|not assigned/.test(r3.stderr), 'the error must explain what happened');
console.log('✅ 5. Garbage input fails cleanly.');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('\n🎉 ALL CONTENT CONTRACT TESTS PASSED SUCCESSFULLY! 🎉\n');
