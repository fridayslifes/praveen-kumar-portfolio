/* FAQ, reading order and the photo slot — the recruiter-facing content system.

   Pins the FAQ band across the whole pipeline (data → schema → renderer → page → CSS), and the
   existing portrait contract (person.photo feeds the About card, never the hero). */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');

console.log('Starting FAQ and content-system verification...\n');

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

// 1. Real content and template both carry an FAQ list.
const real = loadData('web/js/data.js');
const tpl = loadData('template/web/js/data.js');
assert(Array.isArray(real.faq) && real.faq.length >= 4, 'web/js/data.js must carry at least four FAQ rows');
assert(Array.isArray(tpl.faq) && tpl.faq.length === real.faq.length, 'template data must carry the same number of FAQ rows');
for (const [who, list] of [['site', real.faq], ['template', tpl.faq]]) {
  list.forEach((row, i) => {
    assert(typeof row.q === 'string' && row.q.trim().length > 8, `${who} faq[${i}].q must be a real question`);
    assert(typeof row.a === 'string' && row.a.trim().length > 24, `${who} faq[${i}].a must be a real answer`);
    assert(row.a.length <= 340, `${who} faq[${i}].a must stay one or two short sentences (<= 340 chars)`);
    assert(!/placeholder|lorem|todo/i.test(`${row.q} ${row.a}`), `${who} faq[${i}] still has filler`);
  });
}
for (const key of ['roles', 'based', 'studying', 'résumé', 'references']) {
  assert(real.faq.some((row) => new RegExp(key, 'i').test(row.q + ' ' + row.a)), `real FAQ must answer: ${key}`);
}
console.log('✅ 1. FAQ data is present, short, honest and fed in both the site and the template.');

// 2. Schema + validator accept the FAQ field, and the section copy exists.
const schema = JSON.parse(read('tools/data.schema.json'));
assert(schema.properties.faq && schema.properties.faq.type === 'array', 'schema must describe faq[]');
assert(schema.required.includes('faq'), 'faq must be part of the required content contract');
assert(real.sections.faq && /faq/i.test(real.sections.faq.eyebrow), 'sections.faq must name the band');
execFileSync('node', [path.join(ROOT, 'tools', 'validate-data.mjs'), path.join(ROOT, 'web', 'js', 'data.js')], { stdio: 'pipe' });
execFileSync('node', [path.join(ROOT, 'tools', 'validate-data.mjs'), path.join(ROOT, 'template', 'web', 'js', 'data.js')], { stdio: 'pipe' });
console.log('✅ 2. The schema and validator cover faq[] on both content files.');

// 3. Page, renderer and footer wiring.
const indexHtml = read('template/web/index.html');
assert(/<section class="section faq" id="faq" aria-labelledby="faq-title">/.test(indexHtml), 'index.html must carry the FAQ section');
assert(/id="faq-head"/.test(indexHtml) && /id="faq-list"/.test(indexHtml), 'FAQ needs its heading and list hosts');
assert(indexHtml.indexOf('id="faq"') < indexHtml.indexOf('id="contact"'), 'FAQ must sit before Contact');
assert(/href="#faq"/.test(indexHtml), 'index.html nav/menu must link to the FAQ');
const renderJs = read('template/web/js/render.js');
assert(/function renderFaq\(\)/.test(renderJs) && /renderFaq\(\);/.test(renderJs), 'render.js must define and call renderFaq');
assert(/<details class="faq-item" name="faq"/.test(renderJs), 'FAQ rows must be native <details> disclosures');
assert(/if \(!list\.length\) \{ hideSection\('faq'\); return; \}/.test(renderJs), 'an empty FAQ must hide itself');
assert(/\['#faq', 'FAQ'\]/.test(renderJs), 'the footer must list the FAQ when it is visible');
assert(/faq: '09'/.test(renderJs) && /contact: '10'/.test(renderJs), 'FAQ takes section number 09; contact follows at 10');
assert(/href="#faq" data-section="faq"/.test(indexHtml), 'the desktop FAQ nav link must carry data-section="faq"');
const appJs = read('template/web/js/app.js');
assert(/faq: 'faq'/.test(appJs), 'the nav observer map must map the FAQ section to its link');
assert(/'faq', 'contact'\]/.test(appJs), 'the nav observer order must include FAQ before contact');
console.log('✅ 3. The FAQ is wired into the page, the renderer, the footer and the section numbering.');

// 4. Styling hooks — readable, token-driven and reduced-motion safe.
const sectionsCss = read('template/web/css/sections.css');
for (const hook of ['.faq-layout', '.faq-q', '.faq-item[open] .faq-mark', '.faq-a p']) {
  assert(sectionsCss.includes(hook), `sections.css must style ${hook}`);
}
assert(/\.faq \{ background: var\(--bg-soft\)/.test(sectionsCss), 'FAQ band must use the shared soft surface token');
assert(/@media \(prefers-reduced-motion: reduce\)[\s\S]{0,220}\.faq-item\[open\] \.faq-a \{ animation: none; \}/.test(sectionsCss),
  'FAQ motion must stop under reduced motion');
assert(/\.faq-layout \{ grid-template-columns: minmax\(0, 1fr\); \}/.test(sectionsCss), 'FAQ must collapse to one column on small screens');
console.log('✅ 4. FAQ styles are token-driven, responsive and reduced-motion safe.');

// 5. The photo slot: person.photo feeds the About card only; the hero stays text-first.
for (const key of ['web/js/data.js', 'template/web/js/data.js']) {
  const P = loadData(key);
  assert(Object.prototype.hasOwnProperty.call(P.person, 'photo'), `${key}: person.photo must exist`);
  assert(typeof P.person.photo === 'string', `${key}: person.photo must be a string path`);
}
assert(/\$\('#about-photo'\)/.test(renderJs) && /photo\.innerHTML = p\.photo/.test(renderJs),
  'renderAbout must place person.photo in the About card');
assert(/\.portrait-card img \{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; \}/.test(sectionsCss),
  'About portrait must crop with object-fit: cover');
assert(/const initials = `<span class="portrait-initials"/.test(renderJs) && /onerror="this\.remove\(\)"/.test(renderJs),
  'a missing or broken photo must fall back to the initials instead of a broken image');
assert(/\(badges\|me\)/.test(read('tests/test-template-parity.js')),
  'the parity guard must allow the personal assets/me photo folder');
assert(!/class="portrait"[^>]*><img/.test(indexHtml), 'the hero must not hard-code a portrait image');
assert(fs.existsSync(path.join(ROOT, 'docs', 'content-system.md')), 'docs/content-system.md must document the content and photo system');
console.log('✅ 5. The photo system feeds the About card, and the guide documents where the file goes.');

console.log('\n🎉 ALL FAQ AND CONTENT-SYSTEM TESTS PASSED! 🎉\n');
