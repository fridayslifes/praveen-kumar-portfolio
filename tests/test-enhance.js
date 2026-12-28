/* Site-wide enhancement contract: designed empty states, 3D tilt motion, and flexible
   per-project case-study blocks. Pins the systems, not a mock-up. */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('Starting enhancement verification...\n');

const ROOT = path.resolve(__dirname, '..');
const __fs = require('node:fs');
if (/\/\* GENERATED/.test(__fs.readFileSync(require('node:path').join(ROOT, 'web/js/data.js'), 'utf8'))) {
  console.log('Skipping on skeleton (placeholder data).\n');
  process.exit(0);
}

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const loadData = (rel) => {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(read(rel), sandbox);
  return sandbox.window.PORTFOLIO;
};

// 1. Real data has no published projects yet — the empty states are the live design.
const P = loadData('web/js/data.js');
assert(Array.isArray(P.featured) && Array.isArray(P.projects), 'featured and projects must stay arrays');
assert(P.featured.length === 0 && P.projects.length === 0, 'the real site publishes no projects yet');
assert(typeof P.workNote === 'string' && P.workNote.trim().length > 40, 'workNote must carry the honest empty copy');

const renderJs = read('template/web/js/render.js');
assert(/if \(!D\.workNote\) \{ hideSection\('work'\); return; \}/.test(renderJs), 'empty work must still hide when workNote is removed');
assert(/if \(!D\.workNote\) \{ hideSection\('projects'\); return; \}/.test(renderJs), 'empty archive must still hide when workNote is removed');
assert(/\$\('#projects-filters'\)\.hidden = true;/.test(renderJs) && /\$\('#rail'\)\.hidden = true;/.test(renderJs),
  'empty archive must still hide the filter pills and rail');
assert(/class="work-empty reveal"/.test(renderJs) && /class="work-deck" data-tilt/.test(renderJs),
  'empty Work band must render the 3D case-file state');
assert(/work-empty-plan/.test(renderJs) && /The problem/.test(renderJs) && /What I built/.test(renderJs) && /What changed/.test(renderJs),
  'empty Work state must state the three questions each future case file answers');
assert(/id="archive-empty"/.test(read('template/web/index.html')), 'index.html needs the archive empty-state host');
assert(/archive-empty-lede/.test(renderJs) && /class="archive-step" data-tilt/.test(renderJs),
  'empty Archive band must render its own three-step spine, distinct from Work');
console.log('✅ 1. Work and Archive have two distinct, honest, designed empty states.');

// 2. Styling: readable, token-driven, responsive, and motion-safe.
const sectionsCss = read('template/web/css/sections.css');
for (const hook of ['.work-empty {', '.work-deck {', '.work-deck-card {', '.archive-steps {', '.archive-step {', '@keyframes deckFloat']) {
  assert(sectionsCss.includes(hook), `sections.css must define ${hook}`);
}
assert(/@media \(max-width: 960px\)[\s\S]{0,220}\.work-empty \{ grid-template-columns: minmax\(0, 1fr\)/.test(sectionsCss),
  'work empty state must stack on smaller screens');
assert(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]{0,180}\.work-deck \{ animation: deckFloat/.test(sectionsCss),
  'empty-state float must only run when motion is allowed');
assert(!/\.reveal\s*\{[^}]*filter:\s*blur/s.test(read('template/web/css/base.css') + read('template/web/css/motion.css')),
  'reveal animations must not blur text');
console.log('✅ 2. New states use shared tokens, stack on mobile and stay still under reduced motion.');

// 3. 3D tilt is progressive and shared by both pages.
const appJs = read('template/web/js/app.js');
const baseCss = read('template/web/css/base.css');
assert(/const initTilt = \(\) => \{/.test(appJs) && /initTilt\(\);/.test(appJs), 'app.js must initialise the card tilt');
assert(/prefers-reduced-motion/.test(appJs) && /pointer: fine/.test(appJs), 'tilt must require a fine pointer and skip reduced motion');
assert(/data-tilt/.test(baseCss) && /rotate: x var\(--rx, 0deg\) y var\(--ry, 0deg\)/.test(baseCss),
  'base.css must apply the card rotation variables');
assert(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]{0,120}\[data-tilt\] \{ rotate: none !important; \}/.test(baseCss),
  'tilt must be disabled under reduced motion');
assert(/\.tiles,[\s\S]{0,160}perspective: 1200px;/.test(baseCss), 'card containers must own the 3D perspective');
console.log('✅ 3. Site-wide 3D tilt is pointer-led, fine-pointer only and reduced-motion safe.');

// 4. Flexible case-study blocks: per-project chapters without breaking the classic layout.
const csHtml = read('template/web/case-study.html');
const csJs = read('template/web/js/case-study.js');
const csCss = read('template/web/css/case-study.css');
assert(/<section class="cs-blocks" id="cs-blocks" aria-label="Project story" hidden>/.test(csHtml),
  'case-study.html needs the hidden blocks host');
assert(/function renderBlocks\(cs, section\)/.test(csJs), 'case-study.js must define renderBlocks');
for (const type of ["'text'", "'split'", "'media'", "'quote'", "'steps'", "'stats'", "'specs'", "'callout'", "'gallery'"]) {
  assert(csJs.includes(`type === ${type}`), `renderBlocks must support ${type} blocks`);
}
assert(/const customBlocks = Array\.isArray\(cs\.blocks\) && cs\.blocks\.length > 0;/.test(csJs),
  'blocks must activate only when the project provides a non-empty list');
assert(/const legacySections = \['design', 'interface', 'impact', 'specs'\];/.test(csJs),
  'projects with blocks must retire the fixed legacy chapters');
assert(/blocksSection\.hidden = true;/.test(csJs), 'classic projects must keep blocks hidden');
assert(/if \(a\.dataset\.nav && legacySections\.includes\(a\.dataset\.nav\)\)/.test(csJs),
  'local nav must drop links to retired chapters');
for (const hook of ['.cs-blocks-list {', '.cs-block-split {', '.cs-block-steps {', '.cs-block-callout .cs-callout {']) {
  assert(csCss.includes(hook), `case-study.css must style ${hook}`);
}
assert(/## 5\. Project pages built from different blocks/.test(read('docs/content-system.md')),
  'docs/content-system.md must document the blocks model');
console.log('✅ 4. Every project can choose its own blocks, and classic chapters stay untouched.');

console.log('\n🎉 ALL ENHANCEMENT TESTS PASSED! 🎉\n');
