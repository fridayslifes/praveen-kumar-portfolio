/* ============================================================================
   Vendored Lit + <stat-band> Contract Tests
   ============================================================================
   Phase 3 vendors Lit (three.js precedent: third-party code lives in
   web/vendor/ with bare specifiers rewritten to relative paths, because the
   site ships no build step and no import maps). The stats band is the one
   exemplar component: it renders into light DOM and synchronously, and
   render.js keeps a plain innerHTML fallback for when the element never
   defines. This suite pins the contract statically — Lit needs a real DOM,
   so like stage3d.js these files are checked by shape, not behavior.
   ============================================================================ */

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const VENDOR = ['index.js', 'lit-html.js', 'lit-element.js', 'reactive-element.js', 'css-tag.js', 'is-server.js'];

// 1. The vendored trees are byte-identical.
for (const f of VENDOR) {
  const a = read(`web/vendor/lit/${f}`);
  const b = read(`template/web/vendor/lit/${f}`);
  assert.strictEqual(a, b, `vendor/lit/${f} must not drift between the trees`);
}
console.log(`✅ 1. vendor/lit is byte-identical in both trees (${VENDOR.length} files).`);

// 2. No bare imports survive: a plain browser resolves this graph with no import map.
for (const f of VENDOR) {
  const src = read(`web/vendor/lit/${f}`);
  for (const m of src.matchAll(/(?:import|export)[^;'"]*from\s*["']([^"']+)["']/g)) {
    assert(m[1].startsWith('.'), `vendor/lit/${f}: bare import "${m[1]}" must be rewritten to a relative path`);
  }
  for (const m of src.matchAll(/(?:^|[^\w.])import\s*["']([^"']+)["']/g)) {
    assert(m[1].startsWith('.'), `vendor/lit/${f}: bare side-effect import "${m[1]}" must be rewritten`);
  }
}
console.log('✅ 2. Every vendored import is relative — no import map needed.');

// 3. The exemplar component: defined, light DOM, vendored entry point.
for (const tree of ['web', 'template/web']) {
  const src = read(`${tree}/js/components/stat-band.js`);
  assert(/customElements\.define\('stat-band'/.test(src), `${tree}: stat-band.js must define the element`);
  assert(/createRenderRoot\(\)\s*\{\s*return this;/.test(src), `${tree}: stat-band must render into light DOM or sections.css strands`);
  assert(/from '\.\.\/\.\.\/vendor\/lit\/index\.js'/.test(src), `${tree}: stat-band must import the vendored Lit entry`);
}
const a = read('web/js/components/stat-band.js');
const b = read('template/web/js/components/stat-band.js');
assert.strictEqual(a, b, 'stat-band.js must not drift between the trees');
console.log('✅ 3. <stat-band> is defined from vendored Lit in both trees, light DOM only.');

// 4. render.js keeps the fallback and renders synchronously on the Lit path.
for (const tree of ['web', 'template/web']) {
  const src = read(`${tree}/js/render.js`);
  assert(/customElements\.get\('stat-band'\)/.test(src), `${tree}: renderStats must probe for the element`);
  assert(/host\.performUpdate\?\.\(\)/.test(src), `${tree}: the Lit path must force a synchronous update for the count-up`);
  assert(/class="stat reveal"/.test(src) && /class="count" data-to=/.test(src),
    `${tree}: the fallback must keep the row markup app.js and the motion styles rely on`);
}
console.log('✅ 4. render.js falls back to the plain markup and forces synchronous Lit updates.');

// 5. The page wires it: host element, module script before app.js, both trees.
for (const tree of ['web', 'template/web']) {
  const html = read(`${tree}/index.html`);
  assert(/<stat-band[^>]*id="stats"[^>]*>/.test(html), `${tree}: index.html must host <stat-band id="stats">`);
  assert(/<script type="module" src="js\/components\/stat-band\.js\?v=\d+">/.test(html), `${tree}: index.html must load stat-band.js as a module`);
  const at = html.indexOf('js/components/stat-band.js');
  const app = html.indexOf('js/app.js');
  assert(at > -1 && app > -1 && at < app, `${tree}: stat-band.js must be defined before app.js renders`);
}
console.log('✅ 5. Both pages host the element and load the module before app.js.');

// 6. The count-up contract survives: app.js still finds .count[data-to] spans.
assert(/\$\$\('\.count\[data-to\]'\)/.test(read('web/js/app.js')), "app.js's count-up query must stay .count[data-to]");
console.log('✅ 6. app.js count-up still walks .count[data-to].');

console.log('\n🎉 ALL LIT VENDOR + STAT-BAND CONTRACT TESTS PASSED! 🎉\n');
