/* The Data Sky — the hero's abstract 3D scene contract.

   The hero scene is WebGL work no behavioral suite can see, so this suite pins the contract the
   way the old stage3d suite did: a source-level contract plus a real import smoke (the vendored
   three.js module resolves, and the no-WebGL path falls back cleanly to the token sky). It also
   pins that the Pearl Dawn / Moon Ink tokens reach both pages and both themes. */

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert');

console.log('Starting Data Sky hero scene verification...\n');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const cssBlock = (css, selector) => {
  const start = css.indexOf(selector);
  if (start === -1) return '';
  const openIdx = css.indexOf('{', start);
  if (openIdx === -1) return '';
  let depth = 0;
  let i = openIdx;
  let inStr = null;
  let inComment = false;
  while (i < css.length) {
    const ch = css[i];
    if (inComment) {
      if (ch === '*' && css[i + 1] === '/') { inComment = false; i += 2; continue; }
      i++; continue;
    }
    if (inStr) {
      if (ch === '\\') { i += 2; continue; }
      if (ch === inStr) inStr = null;
      i++; continue;
    }
    if (ch === '/' && css[i + 1] === '*') { inComment = true; i += 2; continue; }
    if (ch === '"' || ch === "'") { inStr = ch; i++; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return css.slice(start, i + 1); }
    i++;
  }
  return '';
};

// 1. The scene is wired into both trees; the old dragon engine is gone.
for (const tree of ['web', 'template/web']) {
  const html = read(`${tree}/index.html`);
  assert(/<section class="hero is-data"[^>]*id="top"/.test(html), `${tree}: the hero must carry the is-data scene`);
  assert(/<div class="data-sky"[^>]*>\s*<canvas id="data-sky-canvas">/.test(html), `${tree}: the scene needs its canvas inside .data-sky`);
  assert(/<script type="module" src="js\/data-sky\.js\?v=\d+"><\/script>/.test(html), `${tree}: data-sky.js must load as a module`);
  assert(!/keeper/i.test(html), `${tree}: the old keeper/dragon scene must be gone from the page`);
  assert(!fs.existsSync(path.join(ROOT, tree, 'js', 'keeper-scene.js')), `${tree}: keeper-scene.js must not exist`);
  assert(!fs.existsSync(path.join(ROOT, tree, 'js', 'keeper.js')), `${tree}: keeper.js must not exist`);
  const appJs = read(`${tree}/js/app.js`);
  assert(/stageCanvas && stage && !document\.querySelector\('\.data-sky'\)/.test(appJs),
    `${tree}: the legacy stage must stand down when the data scene is present`);
  const css = read(`${tree}/css/base.css`);
  assert(/pointer-events:\s*none/.test(cssBlock(css, '#data-sky-canvas {')),
    `${tree}: the canvas must stay pointer-transparent`);
  assert(/--hero-sky-a/.test(cssBlock(css, '.data-sky {')),
    `${tree}: the scene sky must paint from the hero tokens`);
  assert(/min-height:/.test(cssBlock(css, '.hero.is-data {\n')),
    `${tree}: the hero must take its full-bleed height`);
  assert(/grid-template-columns:\s*minmax\(0, 1fr\)/.test(cssBlock(css, '.hero.is-data .hero-inner {')),
    `${tree}: the hero grid must constrain its column so the title cannot clip on phones`);
}
const a = read('web/js/data-sky.js');
const b = read('template/web/js/data-sky.js');
assert.strictEqual(a, b, 'data-sky.js must not drift between the trees');
assert(/id="sky-shot"/.test(read('template/web/index.html')), 'the hero carries the shot slate');
console.log('✅ 1. Both pages host the Data Sky scene; the dragon engine is gone.');

// 2. Vendored libraries only — no CDN, no build step.
assert(/new URL\('\.\.\/vendor\/three\/three\.module\.js', import\.meta\.url\)/.test(a),
  'three.js must load from the vendored path via import.meta.url');
assert(/new URL\('\.\.\/vendor\/gsap\/gsap-core\.js', import\.meta\.url\)/.test(a),
  'GSAP must load from the vendored path via import.meta.url');
assert(!/from\s+['"]https?:/.test(a) && !/(?:import|src=|href=)\s*[("'=]+\s*['"]https?:/.test(a),
  'data-sky.js must not reference any CDN');
for (const tree of ['web/vendor/gsap', 'template/web/vendor/gsap']) {
  assert(fs.existsSync(path.join(ROOT, tree, 'gsap-core.js')), `${tree}/gsap-core.js must be vendored`);
}
assert(!/^\s*import\s/m.test(read('template/web/vendor/gsap/gsap-core.js'))
  && !/require\(/.test(read('template/web/vendor/gsap/gsap-core.js')),
  'gsap-core.js must be self-contained');
console.log('✅ 2. three.js and GSAP are vendored; nothing loads from a CDN.');

// 3. Guardrails: pixel-ratio cap, off-screen pause, reduced-motion still pose, no-WebGL fallback.
assert(/Math\.min\(window\.devicePixelRatio \|\| 1, 1\.5\)/.test(a), 'pixel ratio must be capped at 1.5');
assert(/IntersectionObserver/.test(a), 'the render loop must pause off-screen');
assert(/prefers-reduced-motion/.test(a) && /T_STILL/.test(a), 'reduced motion must hold one still composed pose');
const reducedAt = a.indexOf('if (REDUCED) {');
const gsapAt = a.indexOf('let gsap = null;');
assert(reducedAt > -1 && gsapAt > reducedAt, 'reduced motion must be handled before GSAP loads');
const reducedBlock = a.slice(reducedAt, gsapAt);
assert(/renderStill\(\);/.test(reducedBlock) && /return \{ reduced: true \};/.test(reducedBlock),
  'reduced motion must render one still frame and stop');
assert(/visibilitychange/.test(a), 'the loop must stop when the tab is hidden');
assert(/WebGLRenderer/.test(a) && /canvas\.style\.display = 'none'/.test(a), 'no WebGL must fall back to the composed token sky');
console.log('✅ 3. Pixel cap, off-screen pause, reduced motion and the no-WebGL fallback are pinned.');

// 4. Data identity (not a character): flow field, constellation graph, lit faceted core.
assert(/const FLOW_VERT = \/\* glsl \*\//.test(a) && /gl_PointSize/.test(a), 'the data field must be a shader-driven point cloud');
assert(/new THREE\.Points/.test(a) && /AdditiveBlending/.test(a), 'the data points must render with a soft additive glow');
assert(/new THREE\.LineSegments/.test(a) && /new THREE\.LineBasicMaterial/.test(a), 'the constellation needs its connecting wires');
assert(/IcosahedronGeometry/.test(a) && /MeshStandardMaterial/.test(a), 'the core must be a faceted lit solid');
assert(/DirectionalLight/.test(a) && /warm key light/.test(a) && /cool fill light/.test(a) && /soft rim light/.test(a),
  'the core must be lit by key, fill and rim lights');
assert(/mulberry/.test(a), 'the constellation must be seeded so it never jumps');
assert(/makePuffTexture/.test(a) && /Sprite/.test(a), 'cloud layers must give the sky depth');
console.log('✅ 4. The abstract data scene — flow field, graph, lit core, depth — is pinned.');

// 5. Calm camera sequence driven by GSAP: establishing, push-in, track, return.
assert(/GSAP_URL/.test(a) && /gsap\.to\(/.test(a) && /gsap\.delayedCall\(/.test(a),
  'the camera shots must be tweened with vendored GSAP');
assert(/id: 'establishing'/.test(a) && /id: 'push-in'/.test(a) && /id: 'track'/.test(a) && /id: 'return'/.test(a),
  'the camera sequence must hold its four calm shots');
assert(/Establishing — wide frame/.test(a) && /Slow push-in/.test(a) && /Lateral track/.test(a) && /Return/.test(a),
  'each shot must carry its camera and lighting name');
assert(/setSlate\(/.test(a) && /sky-shot/.test(a), 'the shot slate must follow the active shot');
assert(!/flurry|impact|speedLines|ghostMats|shake/.test(a), 'the scene must stay calm — no flurry, flash or shake layers');
assert(/pointermove/.test(a) && /camera\.rotateZ/.test(a), 'the camera must parallax gently with the pointer');
console.log('✅ 5. The calm four-shot camera sequence and its slate are pinned.');

// 6. Pearl Dawn and Moon Ink flow through the token pipeline, and the values are unchanged.
const tokens = JSON.parse(read('design/tokens.json'));
const HERO = ['--hero-sky-a', '--hero-sky-b', '--hero-core', '--hero-accent', '--hero-spark', '--hero-cloud', '--hero-cloud-glow'];
const tokenOf = (section, name) => section.tokens.find((e) => e.name === name)?.value;
for (const name of HERO) {
  assert(tokenOf(tokens.root, name), `root tokens must carry ${name}`);
  assert(tokenOf(tokens.dark, name), `dark tokens must carry ${name}`);
}
assert(tokenOf(tokens.root, '--hero-sky-a') === '#f6e7dc' && tokenOf(tokens.dark, '--hero-sky-a') === '#0b1024',
  'Pearl Dawn and Moon Ink sky values must stay the approved pair');
assert(tokenOf(tokens.root, '--hero-accent') === '#c6a15b' && tokenOf(tokens.dark, '--hero-accent') === '#c9d4f0',
  'antique gold by day, moon silver by night');
assert(!/--keeper-/.test(read('design/tokens.json') + read('template/web/css/base.css') + read('template/web/css/sections.css')),
  'no keeper-era token may remain');
assert(/readPalette/.test(a) && /--hero-core/.test(a), 'the scene must read the theme tokens live');
for (const [part, re] of [
  ['core', /bindColor\(coreMat\.color, \(p\) => p\.core\)/],
  ['wires', /bindColor\(edges\.material\.color, \(p\) => p\.accent\)/],
  ['clouds', /clouds\.forEach\(\(c, i\) => bindColor\(c\.spr\.material\.color/],
  ['sparks', /bindColor\(sparks\.material\.color, \(p\) => p\.spark\)/],
]) {
  assert(re.test(a), `the palette repaint must bind ${part}`);
}
assert(/new MutationObserver\(\(\) => \{\s*applyPalette\(\);/.test(a)
  && /attributeFilter: \['data-theme'\]/.test(a),
  'a data-theme switch must repaint the scene from the live tokens');
console.log('✅ 6. Pearl Dawn and Moon Ink flow through the token pipeline.');

// 7. The sky motif reaches both pages: index sections, hero frame, case-study hero.
const baseCss = read('template/web/css/base.css');
const sectionsCss = read('template/web/css/sections.css');
const caseCss = read('template/web/css/case-study.css');
assert(/\.data-sky::before/.test(baseCss) && /\.data-sky::after/.test(baseCss),
  'the hero needs its volumetric light shaft and vignette');
assert(/\.contact::before/.test(sectionsCss) && /\.skills/.test(sectionsCss) && /\.stats/.test(sectionsCss),
  'the sky motif must echo down index (stats wash, skills stars, contact seam)');
assert(/\.cs-page \.cs-hero\s*\{[^}]*--hero-sky-a/s.test(caseCss) && /--hero-cloud-glow/.test(caseCss),
  'the case-study hero must share the Pearl Dawn / Moon Ink sky');
assert(/\.cs-page \.cs-hero::after/.test(caseCss), 'the case-study hero carries the accent seam');
assert(!/html\[data-theme="light"\]\s+\.cs-page\s+\.cs-hero\s*\{/.test(caseCss),
  'light mode must keep the shared Pearl Dawn sky on the case-study hero (no flat --bg override)');
console.log('✅ 7. The sky motif reaches both pages.');

// 8. Import smoke: the module parses and links as ESM, resolves vendored three.js, and falls back.
const tmp = path.join(ROOT, 'template/web/js/.data-sky-smoke.mjs');
fs.copyFileSync(path.join(ROOT, 'template/web/js/data-sky.js'), tmp);
(async () => {
  const mod = await import(pathToFileURL(tmp).href);
  assert.strictEqual(typeof mod.bootDataSky, 'function', 'data-sky.js must export bootDataSky');
  const fakeCanvas = {
    style: {},
    closest: () => ({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }) }),
    getContext: () => null,
    addEventListener: () => {},
  };
  globalThis.document = {
    getElementById: () => null,
    documentElement: { getAttribute: () => null },
    createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }),
  };
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
  globalThis.IntersectionObserver = class { constructor(f) { this.f = f; } observe() {} };
  globalThis.window = { addEventListener: () => {}, devicePixelRatio: 1 };
  const result = await mod.bootDataSky(fakeCanvas);
  assert.strictEqual(result, null, 'without WebGL the boot must fall back to the composed token sky');
  assert.strictEqual(fakeCanvas.style.display, 'none', 'without WebGL the canvas must hide itself');
  fs.unlinkSync(tmp);
  console.log('✅ 8. The module imports cleanly, three.js resolves, and the no-WebGL fallback is verified live.');
  console.log('\n🎉 ALL DATA SKY TESTS PASSED! 🎉\n');
})().catch((e) => {
  try { fs.unlinkSync(tmp); } catch {}
  console.error(e);
  process.exit(1);
});
