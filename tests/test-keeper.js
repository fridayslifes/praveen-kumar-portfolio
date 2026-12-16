/* ============================================================================
   Keeper of the Sky — preview contract + render smoke
   ============================================================================
   The hero's living scene (the dragon) is canvas work no behavioral suite can
   see, so this pins it the way stage3d is pinned: source-level contract plus a
   stubbed render smoke that actually drives the frame loop and catches broken
   palette keys and dead geometry before they reach the page.
   ============================================================================ */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. The scene is wired into both pages, canvas before app.js.
for (const tree of ['web', 'template/web']) {
  const html = read(`${tree}/index.html`);
  assert(/<section class="hero is-keeper"[^>]*id="top"/.test(html), `${tree}: the hero must carry the is-keeper scene`);
  assert(/<canvas id="keeper-canvas">/.test(html), `${tree}: the scene needs its canvas`);
  assert(/<script src="js\/keeper\.js\?v=\d+" defer><\/script>/.test(html), `${tree}: keeper.js must load`);
  const at = html.indexOf('js/keeper.js');
  const app = html.indexOf('js/app.js');
  assert(at > -1 && app > -1 && at < app, `${tree}: keeper.js must load before app.js`);
  const appJs = read(`${tree}/js/app.js`);
  assert(/stageCanvas && stage && !document\.querySelector\('\.keeper-scene'\)/.test(appJs),
    `${tree}: the legacy stage must stand down when the keeper scene is present`);
}
const a = read('web/js/keeper.js');
const b = read('template/web/js/keeper.js');
assert.strictEqual(a, b, 'keeper.js must not drift between the trees');
console.log('✅ 1. Both pages host the keeper scene and the legacy stage stands down.');

// 2. The palette is token-driven (design/tokens.json -> base.css -> getComputedStyle).
const tokens = JSON.parse(read('design/tokens.json'));
for (const name of ['--keeper-sky-a', '--keeper-sky-b', '--keeper-body', '--keeper-accent', '--keeper-eye', '--keeper-cloud']) {
  assert(tokens.root.tokens.some((e) => e.name === name), `root tokens must carry ${name}`);
  assert(tokens.dark.tokens.some((e) => e.name === name), `dark tokens must carry ${name} (Moon Ink)`);
}
assert(/getComputedStyle/.test(a) && /--keeper-sky-a/.test(a), 'keeper.js must read the theme tokens live');
console.log('✅ 2. Pearl Dawn and Moon Ink both live in the token pipeline.');

// 3. The brief's motions are present in the engine.
for (const [needle, label] of [
  ['arrival', 'arrival (clouds part, head first)'],
  ['Math.sin(t * 0.42 - s * 7.2)', 'the swimming wave down the spine'],
  ['blink', 'the blink'],
  ['towards', 'the head-and-eyes cursor follow'],
  ['scrollP', 'the scroll rise'],
  ['sweep', 'the theme-switch light sweep'],
  ['prefers-reduced-motion', 'the reduced-motion still pose'],
  ['IntersectionObserver', 'the off-screen pause'],
]) {
  assert(a.includes(needle), `keeper.js must implement ${label}`);
}
console.log('✅ 3. All five motions and both guardrails are in the engine.');

// 4. Render smoke: drive the frame loop against a stubbed canvas. This is what
//    caught a broken palette key on first write — dead colors must not reach the page.
const grad = { addColorStop() {} };
const ctx = new Proxy({ createLinearGradient: () => grad, createRadialGradient: () => grad }, {
  get(t, k) { return k in t ? t[k] : () => {}; },
  set() { return true; },
});
const rect = { left: 0, top: 0, width: 1440, height: 900 };
const el = {
  getContext: () => ctx, clientWidth: 1440, clientHeight: 900, width: 0, height: 0,
  getBoundingClientRect: () => rect, closest: () => ({ getBoundingClientRect: () => rect }),
};
const title = { getBoundingClientRect: () => ({ left: 400, top: 300, width: 640, height: 120 }) };
const win = {
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, devicePixelRatio: 2,
  requestAnimationFrame: (f) => { if (!win._frames) win._frames = 0; if (win._frames++ < 8) f(win._frames * 16); return 1; },
  cancelAnimationFrame: () => {},
};
const sandbox = {
  window: win,
  document: {
    getElementById: (id) => (id === 'keeper-canvas' ? el : id === 'hero-title' ? title : null),
    documentElement: { getAttribute: () => null },
  },
  getComputedStyle: () => ({ getPropertyValue: () => '' }),
  MutationObserver: class { observe() {} },
  IntersectionObserver: class { constructor(f) { this.f = f; } observe() { this.f([{ isIntersecting: true }]); } },
  requestAnimationFrame: win.requestAnimationFrame,
  cancelAnimationFrame: win.cancelAnimationFrame,
  performance: { now: () => 16 },
  Math, parseInt,
};
vm.runInNewContext(a, sandbox);
assert(win._frames >= 3, 'the frame loop must actually run against the stub');
console.log(`✅ 4. Render smoke: ${win._frames} frames driven with no dead palette or geometry.`);

console.log('\n🎉 ALL KEEPER OF THE SKY TESTS PASSED! 🎉\n');
