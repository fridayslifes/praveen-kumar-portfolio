/* The hidden owner switch is only useful if every documented gesture works, so each one gets a
   behavioral check here: ?dev and ?dev=1 reveal, ?dev=0 hides and clears, Shift+D toggles, and
   five clicks on the footer copyright reveal through delegation (the footer is re-rendered after
   this module runs, so element-level binding would be dead code -- that is exactly the bug this
   suite exists to prevent). Also guards the wiring: both pages load the module, both footers carry
   .footer-copy, and app.js no longer owns any of it. */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

console.log('Starting dev-switch verification...\n');

const moduleCode = read('web/js/dev-switch.js');

// 1. Wiring: the module exists in both trees (it is a design file), both pages load it, and the
//    copyright element it delegates to is present on both pages.
const indexHtml = read('web/index.html');
const csHtml = read('web/case-study.html');
const renderJs = read('web/js/render.js');
const appJs = read('web/js/app.js');
assert(/js\/dev-switch\.js\?v=\d+/.test(indexHtml), 'index.html must load js/dev-switch.js (versioned)');
assert(/js\/dev-switch\.js\?v=\d+/.test(csHtml), 'case-study.html must load js/dev-switch.js (versioned)');
assert(fs.existsSync(path.join(ROOT, 'template/web/js/dev-switch.js')), 'template/web/js/dev-switch.js must exist (design file)');
assert.strictEqual(
  read('template/web/js/dev-switch.js'), moduleCode,
  'web/js/dev-switch.js and template/web/js/dev-switch.js must be byte-identical'
);
assert(renderJs.includes('class="footer-copy"'), 'render.js renderFooter must tag the copyright line .footer-copy');
assert(/<p class="footer-copy">Copyright/.test(csHtml), 'case-study.html must tag its copyright line .footer-copy');
assert(!appJs.includes('initDevSwitch') && !appJs.includes('.footer-copy'), 'app.js must no longer own the owner switch (it lives in dev-switch.js)');
console.log('1. Wiring: module loaded on both pages, footers tagged, app.js clean.');

// 2. Behavioral harness. setTimeout never fires (the tap-reset timer would clear the 5-click
//    counter mid-test), which is also how a browser behaves within one rapid tap sequence.
function makeEnv({ search = '', pathname = '/', stored = null, withSwitch = true } = {}) {
  const docListeners = {};
  const attrs = new Map();
  const store = new Map();
  if (stored !== null) store.set('portfolio:dev', stored);
  const sw = withSwitch ? {
    hidden: true,
    href: '#',
    textContent: 'Demo',
    title: '',
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
  } : null;
  const doc = {
    documentElement: {
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k) ?? null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
    },
    querySelector(sel) { return sel === '#dev-view-switch' ? sw : null; },
    addEventListener(evt, fn) { (docListeners[evt] || (docListeners[evt] = [])).push(fn); },
  };
  const ctx = {
    document: doc,
    window: { location: { pathname, search } },
    URLSearchParams,
    localStorage: {
      getItem(k) { return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { store.set(k, String(v)); },
      removeItem(k) { store.delete(k); },
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
  };
  vm.createContext(ctx);
  vm.runInContext(moduleCode, ctx);
  return {
    sw,
    attrs,
    store,
    key(shiftKey, key, target = {}) {
      (docListeners.keydown || []).forEach((fn) => fn({ shiftKey, key, target, preventDefault() {} }));
    },
    click(target) {
      (docListeners.click || []).forEach((fn) => fn({ target }));
    },
    footerTarget() {
      // The delegated handler asks the event target for its .footer-copy ancestor; the footer can
      // be any element instance, including one rendered after the module ran.
      return { closest: (sel) => (sel === '.footer-copy' ? { id: 'copyright' } : null) };
    },
  };
}

// 2a. ?dev (bare) and ?dev=1 both reveal and persist.
for (const q of ['?dev', '?dev=1']) {
  const env = makeEnv({ search: q });
  assert.strictEqual(env.attrs.get('data-dev'), '1', `${q} must reveal (data-dev=1)`);
  assert.strictEqual(env.sw.hidden, false, `${q} must unhide the switch`);
  assert.strictEqual(env.store.get('portfolio:dev'), '1', `${q} must persist the reveal`);
}
console.log('2a. ?dev and ?dev=1 reveal and persist.');

// 2b. ?dev=0 clears a stored reveal and keeps the switch hidden.
{
  const env = makeEnv({ search: '?dev=0', stored: '1' });
  assert.strictEqual(env.store.has('portfolio:dev'), false, '?dev=0 must clear the stored reveal');
  assert.strictEqual(env.sw.hidden, true, '?dev=0 must keep the switch hidden');
  assert.strictEqual(env.attrs.has('data-dev'), false, '?dev=0 must not set data-dev');
}
console.log('2b. ?dev=0 hides again and clears storage.');

// 2c. A stored reveal shows the switch on a plain load; nothing means hidden.
{
  const env = makeEnv({ stored: '1' });
  assert.strictEqual(env.sw.hidden, false, 'stored reveal must show the switch');
  const quiet = makeEnv({});
  assert.strictEqual(quiet.sw.hidden, true, 'no gesture must stay hidden');
}
console.log('2c. Stored reveal honored; plain loads stay hidden.');

// 2d. Shift+D toggles reveal on and off, and is ignored inside editable fields.
{
  const env = makeEnv({});
  env.key(true, 'D');
  assert.strictEqual(env.attrs.get('data-dev'), '1', 'Shift+D must reveal');
  assert.strictEqual(env.sw.hidden, false, 'Shift+D must unhide the switch');
  env.key(true, 'D');
  assert.strictEqual(env.attrs.has('data-dev'), false, 'second Shift+D must hide again');
  assert.strictEqual(env.sw.hidden, true, 'second Shift+D must re-hide the switch');
  assert.strictEqual(env.store.has('portfolio:dev'), false, 'hiding via Shift+D must clear storage');

  const typed = makeEnv({});
  typed.key(true, 'D', { tagName: 'INPUT' });
  assert.strictEqual(typed.sw.hidden, true, 'Shift+D inside an input must do nothing');
}
console.log('2d. Shift+D toggles, and stays out of editable fields.');

// 2e. Five clicks on the footer copyright reveal -- through document delegation, so it still works
//     when the footer element is a fresh render (the reason element-level binding was dead code).
{
  const env = makeEnv({});
  for (let i = 0; i < 4; i += 1) env.click(env.footerTarget());
  assert.strictEqual(env.sw.hidden, true, 'four clicks must not reveal');
  env.click(env.footerTarget());
  assert.strictEqual(env.sw.hidden, false, 'five clicks must reveal');
  assert.strictEqual(env.attrs.get('data-dev'), '1', 'five clicks must set data-dev');

  const noise = makeEnv({});
  noise.click({ closest: () => null });
  assert.strictEqual(noise.sw.hidden, true, 'clicks elsewhere must do nothing');
}
console.log('2e. Five delegated clicks on .footer-copy reveal.');

// 2f. Demo/real wiring: hrefs point at the sibling site, search carried across case studies.
{
  const demo = makeEnv({ pathname: '/demo/index.html', search: '' });
  assert.strictEqual(demo.attrs.get('data-view-mode'), 'demo');
  assert.strictEqual(demo.sw.href, '../', 'demo index must link up to the real site');
  assert.strictEqual(demo.sw.textContent, 'View real');

  const real = makeEnv({ pathname: '/index.html', search: '' });
  assert.strictEqual(real.attrs.get('data-view-mode'), 'real');
  assert.strictEqual(real.sw.href, 'demo/', 'real index must link down to the demo');
  assert.strictEqual(real.sw.textContent, 'View demo');

  const demoCs = makeEnv({ pathname: '/demo/case-study.html', search: '?id=project-two' });
  assert.strictEqual(demoCs.sw.href, '../case-study.html?id=project-two', 'demo case study must keep its ?id=');
  const realCs = makeEnv({ pathname: '/case-study.html', search: '?id=project-two' });
  assert.strictEqual(realCs.sw.href, 'demo/case-study.html?id=project-two', 'real case study must keep its ?id=');
}
console.log('2f. Demo/real links and view-mode are correct on both pages.');

// 3. Missing switch element: the module must exit quietly and bind nothing.
{
  const env = makeEnv({ withSwitch: false });
  // makeEnv already ran the module; a throw would have failed the suite.
  assert.strictEqual(env.sw, null);
}
console.log('3. No switch element: module exits cleanly.');

console.log('\nALL DEV-SWITCH TESTS PASSED\n');
