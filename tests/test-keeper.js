/* ============================================================================
   Keeper of the Sky — step 1: the scene scaffold and the swimming tube
   ============================================================================
   The hero's living scene is WebGL work no behavioral suite can see, so this
   pins the step's contract the way stage3d is pinned: source-level pins plus a
   real import smoke. Steps 2–5 (head, cel shading, clouds, arrival) re-pin
   this suite as they land.
   ============================================================================ */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. The scene is wired into both pages; the 2D interim engine is gone.
for (const tree of ['web', 'template/web']) {
  const html = read(`${tree}/index.html`);
  assert(/<section class="hero is-keeper"[^>]*id="top"/.test(html), `${tree}: the hero must carry the is-keeper scene`);
  assert(/<canvas id="keeper-canvas">/.test(html), `${tree}: the scene needs its canvas`);
  assert(/<script type="module" src="js\/keeper-scene\.js\?v=\d+"><\/script>/.test(html), `${tree}: keeper-scene.js must load as a module`);
  assert(!/keeper\.js/.test(html), `${tree}: the 2D interim engine must be gone from the page`);
  const appJs = read(`${tree}/js/app.js`);
  assert(/stageCanvas && stage && !document\.querySelector\('\.keeper-scene'\)/.test(appJs),
    `${tree}: the legacy stage must stand down when the keeper scene is present`);
  const css = read(`${tree}/css/base.css`);
  assert(/#keeper-canvas[^}]*pointer-events: none/s.test(css), `${tree}: the canvas must stay pointer-transparent`);
  assert(/--keeper-sky-a/.test(css) && /\.keeper-scene[^}]*--keeper-sky-a/s.test(css),
    `${tree}: the scene sky must paint from the theme tokens`);
}
const a = read('web/js/keeper-scene.js');
const b = read('template/web/js/keeper-scene.js');
assert.strictEqual(a, b, 'keeper-scene.js must not drift between the trees');
console.log('✅ 1. Both pages host the three.js scene; the interim 2D engine is gone.');

// 2. Vendored libraries only — no CDN, no build step.
assert(/new URL\('\.\.\/vendor\/three\/three\.module\.js', import\.meta\.url\)/.test(a),
  'three.js must load from the vendored path via import.meta.url');
assert(!/from\s+['"]https?:/.test(a) && !/(?:import|src=|href=)\s*[("'=]+\s*['"]https?:/.test(a),
  'keeper-scene.js must not reference any CDN');
for (const tree of ['web/vendor/gsap', 'template/web/vendor/gsap']) {
  assert(fs.existsSync(path.join(ROOT, tree, 'gsap-core.js')), `${tree}/gsap-core.js must be vendored for the timing steps`);
}
assert(!/^\s*import\s/m.test(read('template/web/vendor/gsap/gsap-core.js'))
  && !/require\(/.test(read('template/web/vendor/gsap/gsap-core.js')),
  'gsap-core.js must be self-contained');
console.log('✅ 2. three.js and GSAP are vendored; nothing loads from a CDN.');

// 3. The guardrails: pixel-ratio cap, off-screen pause, reduced-motion still pose.
assert(/Math\.min\(window\.devicePixelRatio \|\| 1, 1\.5\)/.test(a), 'pixel ratio must be capped at 1.5');
assert(/IntersectionObserver/.test(a), 'the render loop must pause off-screen');
assert(/prefers-reduced-motion/.test(a) && /T_STILL/.test(a), 'reduced motion must hold one still composed pose');
assert(/visibilitychange/.test(a), 'the loop must stop when the tab is hidden');
assert(/WebGLRenderer/.test(a) && /canvas\.style\.display = 'none'/.test(a), 'no WebGL must fall back to the composed token sky');
console.log('✅ 3. Pixel cap, off-screen pause, reduced motion and the no-WebGL fallback are pinned.');

// 4. The swim: traveling wave growing toward the tail, dip before rise, no mechanical loop.
assert(/t \* 0\.42 - s \* 7\.2/.test(a), 'the wave must travel head to tail with a phase lag');
assert(/Math\.pow\(s, 1\.35\)/.test(a), 'the wave amplitude must grow toward the tail');
assert(/0\.22 \* Math\.sin\(2 \* th/.test(a), 'each rise must be preceded by its small dip');
assert(/t \* 0\.23 - s \* 2\.1/.test(a), 'a second incommensurate sway must keep the motion organic');
assert(/smoothstep\(0\.55, 1, s\)/.test(a), 'the body must taper toward the tail');
console.log('✅ 4. The swim signature — wave, dip, taper and the incommensurate sway — is pinned.');

// 5. Composition: one loop around the real HTML heading; tighter coil on phones.
assert(/hero-title/.test(a) && /buildSpine/.test(a), 'the curve must loop around #hero-title');
assert(/w <= 734 \? 0\.78 : 1/.test(a), 'phones must get the tighter coil');
const html = read('template/web/index.html');
assert(/<h1 class="hero-title" id="hero-title">/.test(html), 'the name must stay a real HTML heading');
console.log('✅ 5. The composition loops around the real heading; mobile coils tighter.');

// 6. The palette is token-driven in both themes.
const tokens = JSON.parse(read('design/tokens.json'));
for (const name of ['--keeper-sky-a', '--keeper-sky-b', '--keeper-body', '--keeper-body-shade', '--keeper-accent', '--keeper-eye']) {
  assert(tokens.root.tokens.some((e) => e.name === name), `root tokens must carry ${name}`);
  assert(tokens.dark.tokens.some((e) => e.name === name), `dark tokens must carry ${name}`);
}
assert(/readPalette/.test(a) && /--keeper-body/.test(a), 'the scene must read the theme tokens live');
console.log('✅ 6. Pearl Dawn and Moon Ink both flow through the token pipeline.');

// 7. The dragon identity — so it reads dragon, never snake.
assert(/headParts\.antlers/.test(a) && /headParts\.mane/.test(a) && /headParts\.whiskers/.test(a),
  'the head must carry antlers, mane and whiskers');
assert(/fins/.test(a) && /tailFan/.test(a) && /limbs/.test(a),
  'the body must carry a dorsal ridge, small legs and a tail fan');
assert(/headParts\.lids/.test(a) && /nextBlink/.test(a), 'the eyes must blink irregularly');
assert(/pointermove/.test(a), 'the eyes and head must follow the cursor within limits');
assert(/ellipticalTube/.test(a) && /jawGeo/.test(a), 'the face must be one smooth canine form — no primitive seams');
assert(/MeshToonMaterial/.test(a) && /gradientMap/.test(a), 'the shading must be cel-flat in three tones');
assert(/outlineMat/.test(a) && /BackSide/.test(a), 'the body needs its thin clean outline');
assert(/paintBelly/.test(a) && /vertexColors/.test(a), 'the contrasting underbelly must paint through vertex colours');
assert(/Fox-like ears/.test(a), 'the head needs its fox-like ears');
assert(/pulsePos/.test(a), 'a slow pulse of life must travel down the spine');
assert(/headParts\.pupils/.test(a), 'the pupils must track the guest');
assert(/doubleBlink/.test(a) && /glance/.test(a), 'idle glances and double-blinks keep it alive');
assert(/makePuffTexture/.test(a) && /z: 0\.38/.test(a), 'cloud layers must sit at depths the body weaves through');
assert(/camera\.position\.x \+=/.test(a), 'the camera must parallax gently with the guest');

// 7b. The sakuga layer — the One Piece fight grammar.
assert(/windup/.test(a) && /flurry/.test(a) && /impact/.test(a) && /settle/.test(a),
  'the burst must follow the sakuga beats: anticipation, flurry, impact frame, settle');
assert(/ghostMats/.test(a) && /updateGhosts/.test(a), 'smear ghosts must trail the body');
assert(/speedLines|updateSpeedLines/.test(a), 'speed lines must sit on their own layer');
assert(/spawnBolt/.test(a), 'aura bolts must pulse on their own timing cycle');
assert(/shockRing/.test(a) && /triggerImpact/.test(a) && /flash/.test(a),
  'the impact frame needs its shock ring and flash');
assert(/tW \+= dt \* MO\.speed/.test(a), 'the flurry must speed the wave clock itself');

// 7c. The direction — the camera is directed like a sequence, with GSAP.
assert(/GSAP_URL/.test(a) && /gsap\.to/.test(a) && /gsap\.delayedCall/.test(a),
  'the camera must be directed with GSAP — the vendored animation library');
assert(/cutTo/.test(a) && /camState/.test(a) && /roll/.test(a),
  'hard cuts between directed angles must drive the flurry');
assert(/low-angle pass/.test(a) && /tracking shot/.test(a) && /head close/.test(a),
  'the flurry must cut through the low-angle, tracking and head-close shots');
assert(/shake/.test(a), 'the camera must shake with the flurry');
assert(fs.existsSync(path.join(ROOT, 'docs/shot-direction.md')),
  "the director's shot list must exist");
console.log('✅ 7c. The direction — shot list, hard cuts, GSAP choreography — is pinned.');
console.log('✅ 7b. The sakuga layer — flurries, smears, speed lines, bolts, impact frames — is pinned.');
console.log('✅ 7. Antlers, mane, whiskers, ridge, legs, tail fan, blink and cursor are pinned.');

// 8. The aura — glow, halo, dust, and the page-wide sky echoes.
assert(/makeGlowTexture/.test(a) && /AdditiveBlending/.test(a), 'the body must carry a soft additive glow');
assert(/nameHalo/.test(a) && /headHalo/.test(a), 'halos must breathe behind the name and the head');
assert(/DUST/.test(a) && /THREE\.Points/.test(a), 'dust motes must drift through the sky');
const cssAll = read('template/web/css/base.css') + read('template/web/css/sections.css');
assert(/\.keeper-scene::before/.test(cssAll) && /\.keeper-scene::after/.test(cssAll),
  'the hero needs its light shaft and vignette');
assert(/\.contact::before/.test(cssAll) && /\.skills/.test(cssAll) && /\.stats/.test(cssAll),
  'the sky motif must echo down the page (stats wash, skills stars, contact seam)');
console.log('✅ 8. The aura and the page-wide sky echoes are pinned.');

// 7. Import smoke: the module parses and links as ESM and exports its boot.
//    (node treats .js as CommonJS here, so the module is imported through a
//    temp .mjs copy INSIDE the js tree — so the vendored three.js URL resolves
//    for real. The DOM guard keeps the module inert without a page.)
const tmp = path.join(ROOT, 'template/web/js/.keeper-scene-smoke.mjs');
fs.copyFileSync(path.join(ROOT, 'template/web/js/keeper-scene.js'), tmp);
(async () => {
  const mod = await import(pathToFileURL(tmp).href);
  assert.strictEqual(typeof mod.bootKeeperScene, 'function', 'keeper-scene.js must export bootKeeperScene');
  // Drive the no-WebGL path for real: three.js loads (vendored), the renderer
  // cannot start against a dead canvas, and the boot must fall back cleanly.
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
  globalThis.MutationObserver = class { observe() {} };
  globalThis.IntersectionObserver = class { constructor(f) { this.f = f; } observe() {} };
  globalThis.window = { addEventListener: () => {}, devicePixelRatio: 1 };
  const result = await mod.bootKeeperScene(fakeCanvas);
  assert.strictEqual(result, null, 'without WebGL the boot must fall back to the composed sky');
  assert.strictEqual(fakeCanvas.style.display, 'none', 'without WebGL the canvas must hide itself');
  fs.unlinkSync(tmp);
  console.log('✅ 9. The module imports cleanly, three.js resolves, and the no-WebGL fallback is verified live.');

  console.log('\n🎉 ALL KEEPER STEP-2 TESTS PASSED! 🎉\n');
})().catch((e) => {
  try { fs.unlinkSync(tmp); } catch {}
  console.error(e);
  process.exit(1);
});
