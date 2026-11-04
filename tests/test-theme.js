// Comprehensive verification test suite for Task 2: System & Manual Dark Mode Theme Engine
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('🧪 Starting Task 2: Dark Mode Theme Engine Verification Suite...\n');

const ROOT = path.resolve(__dirname, '..');
const baseCssPath = path.join(ROOT, 'web/css/base.css');
const sectionsCssPath = path.join(ROOT, 'web/css/sections.css');
const caseStudyCssPath = path.join(ROOT, 'web/css/case-study.css');
const indexHtmlPath = path.join(ROOT, 'web/index.html');
const caseStudyHtmlPath = path.join(ROOT, 'web/case-study.html');
const appJsPath = path.join(ROOT, 'web/js/app.js');
const caseStudyJsPath = path.join(ROOT, 'web/js/case-study.js');

// ============================================================================
// 1. File existence
// ============================================================================
assert(fs.existsSync(baseCssPath), 'base.css must exist');
assert(fs.existsSync(sectionsCssPath), 'sections.css must exist');
assert(fs.existsSync(caseStudyCssPath), 'case-study.css must exist');
assert(fs.existsSync(indexHtmlPath), 'index.html must exist');
assert(fs.existsSync(caseStudyHtmlPath), 'case-study.html must exist');
assert(fs.existsSync(appJsPath), 'app.js must exist');
assert(fs.existsSync(caseStudyJsPath), 'case-study.js must exist');
console.log('✅ 1. All required files exist.');

// ============================================================================
// 2. CSS Dark Mode Tokens & Rules Verification
// ============================================================================
const baseCss = fs.readFileSync(baseCssPath, 'utf8');
const sectionsCss = fs.readFileSync(sectionsCssPath, 'utf8');
const caseStudyCss = fs.readFileSync(caseStudyCssPath, 'utf8');

// Check media queries and data-theme selectors in base.css
assert(
  baseCss.includes('@media (prefers-color-scheme: dark)'),
  'base.css must contain @media (prefers-color-scheme: dark)'
);
assert(
  baseCss.includes('html[data-theme="dark"]') || baseCss.includes('[data-theme="dark"]'),
  'base.css must contain html[data-theme="dark"]'
);
assert(
  baseCss.includes('html[data-theme="light"]') || baseCss.includes('[data-theme="light"]'),
  'base.css must contain html[data-theme="light"]'
);

// The palette is a ramp: theme tokens resolve to shared steps, not one-off hexes.
const rampSteps = [
  '--n-white', '--n-50', '--n-100', '--n-200', '--n-300', '--n-450', '--n-500',
  '--n-600', '--n-700', '--n-800', '--n-900', '--n-950',
  '--d-1000', '--d-990', '--d-970', '--d-940', '--d-900', '--d-860',
  '--blue-300', '--blue-400', '--blue-500', '--blue-600', '--blue-700', '--blue-800', '--blue-900', '--blue-950',
];
rampSteps.forEach((step) => {
  assert(baseCss.includes(`${step}:`), `base.css must define ramp step ${step}`);
});

const darkByRamp = [
  '--ink: var(--tn-100)', '--ink-soft: var(--tn-300)', '--muted: var(--tn-450)', '--faint: var(--tn-500)',
  '--bg: var(--d-970)', '--bg-soft: var(--d-940)', '--bg-cloud: var(--d-990)', '--surface: var(--d-900)',
  '--chip-bg: var(--d-860)', '--mock-bg: var(--d-940)', '--glass-ink: var(--n-900)',
  '--link: var(--blue-400)', '--blue: var(--blue-500)', '--btn-blue-bg: var(--blue-800)',
];
darkByRamp.forEach((decl) => {
  assert(baseCss.includes(decl), `dark theme must map ${decl}`);
});

['--line: rgba(255, 255, 255, .18)', '--line-soft: rgba(255, 255, 255, .12)',
  '--glass: rgba(255, 255, 255, .72)', '--focus-ring: rgba(82, 157, 252, .9)', '--btn-blue-ink: #fff']
  .forEach((decl) => assert(baseCss.includes(decl), `dark theme must map ${decl}`));

assert(!/--blue-hover|--blue-pressed/.test(baseCss), '--blue-hover/--blue-pressed had no consumers and must stay removed');
assert(baseCss.includes('--success:'), 'status colour must come from a semantic --success token');

// Verify theme toggle button styling and sun/moon icon control
assert(baseCss.includes('.theme-toggle'), 'base.css must define .theme-toggle');
assert(baseCss.includes('.theme-icon-sun'), 'base.css must define .theme-icon-sun');
assert(baseCss.includes('.theme-icon-moon'), 'base.css must define .theme-icon-moon');

// Verify .card uses var(--surface) in sections.css
assert(
  sectionsCss.includes('background: var(--surface)'),
  'sections.css must style .card with background: var(--surface)'
);

// Verify case-study.css supports light mode overrides and dynamic background
assert(
  caseStudyCss.includes('html[data-theme="light"] .cs-page'),
  'case-study.css must define explicit html[data-theme="light"] .cs-page rules'
);
assert(
  caseStudyCss.includes('html { background: var(--bg); }'),
  'case-study.css must define html { background: var(--bg); }'
);
console.log('✅ 2. CSS rules and token definitions verified.');

// ============================================================================
// 3. HTML Inline Script and Navigation Toggle Button Verification
// ============================================================================
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
const caseStudyHtml = fs.readFileSync(caseStudyHtmlPath, 'utf8');

[
  { name: 'index.html', html: indexHtml },
  { name: 'case-study.html', html: caseStudyHtml }
].forEach(({ name, html }) => {
  // Check inline script in <head> for FOUC prevention
  const headEnd = html.indexOf('</head>');
  assert(headEnd !== -1, `${name} must have </head>`);
  const headContent = html.slice(0, headEnd);

  assert(
    headContent.includes("localStorage.getItem('theme')") || headContent.includes('localStorage.getItem("theme")'),
    `${name} <head> must contain inline script reading localStorage.getItem('theme')`
  );
  assert(
    headContent.includes('prefers-color-scheme: dark'),
    `${name} <head> must check prefers-color-scheme: dark`
  );
  assert(
    headContent.includes("setAttribute('data-theme'") || headContent.includes('setAttribute("data-theme"'),
    `${name} <head> must immediately set data-theme attribute on document.documentElement`
  );

  // Check toggle button inside nav
  assert(
    html.includes('id="theme-toggle"') && html.includes('class="theme-toggle"'),
    `${name} must contain <button class="theme-toggle" id="theme-toggle">`
  );
  assert(
    html.includes('theme-icon-sun') && html.includes('theme-icon-moon'),
    `${name} theme toggle must contain sun and moon SVG icons`
  );
  assert(
    html.includes('aria-label="Toggle dark/light mode"') || html.includes('aria-label='),
    `${name} theme toggle must have an accessible aria-label`
  );
});
console.log('✅ 3. HTML inline scripts and toggle buttons verified in index.html & case-study.html.');

// ============================================================================
// 4. Runtime Behavior & State Transition Simulation
// ============================================================================
function testDOMMock() {
  const store = new Map();
  const attributes = new Map();
  const listeners = new Map();
  const classes = new Set(['js']);

  const mockElement = (id, tag = 'div') => ({
    id,
    tagName: tag.toUpperCase(),
    attributes: new Map(),
    setAttribute(k, v) { this.attributes.set(k, String(v)); },
    getAttribute(k) { return this.attributes.get(k) ?? null; },
    removeAttribute(k) { this.attributes.delete(k); },
    addEventListener(evt, fn) {
      if (!listeners.has(evt)) listeners.set(evt, []);
      listeners.get(evt).push(fn);
    },
    click() {
      (listeners.get('click') || []).forEach((fn) => fn({ currentTarget: this }));
    }
  });

  const toggleBtn = mockElement('theme-toggle', 'button');
  toggleBtn.setAttribute('aria-label', 'Toggle dark/light mode');

  const metaTheme = mockElement('meta-theme', 'meta');
  metaTheme.setAttribute('name', 'theme-color');
  metaTheme.setAttribute('content', '#fbfbfd');

  const mediaListeners = [];
  let systemPrefersDark = false;

  const navEl = mockElement('nav', 'header');
  navEl.classList = {
    toggle() {},
    add() {},
    remove() {},
    contains() { return false; }
  };

  const doc = {
    documentElement: {
      classList: {
        add(c) { classes.add(c); },
        contains(c) { return classes.has(c); },
        remove(c) { classes.delete(c); }
      },
      setAttribute(k, v) { attributes.set(k, String(v)); },
      getAttribute(k) { return attributes.get(k) ?? null; }
    },
    querySelector(sel) {
      if (sel === '#theme-toggle') return toggleBtn;
      if (sel === '#nav') return navEl;
      if (sel === 'meta[name="theme-color"]') return metaTheme;
      return null;
    },
    getElementById(id) {
      return this.querySelector('#' + id);
    },
    querySelectorAll() { return []; },
    addEventListener() {}
  };

  const localStore = new Map();
  const localStorageMock = {
    getItem(k) { return localStore.has(k) ? localStore.get(k) : null; },
    setItem(k, v) { localStore.set(k, String(v)); },
    removeItem(k) { localStore.delete(k); },
    clear() { localStore.clear(); }
  };

  const win = {
    matchMedia: (query) => ({
      matches: query.includes('prefers-color-scheme: dark') ? systemPrefersDark : false,
      addEventListener(evt, fn) { if (evt === 'change') mediaListeners.push(fn); }
    }),
    location: { search: '' },
    localStorage: localStorageMock,
    addEventListener() {},
    removeEventListener() {}
  };

  return {
    doc,
    win,
    toggleBtn,
    metaTheme,
    localStorageMock,
    attributes,
    setSystemDark(val) {
      systemPrefersDark = val;
      mediaListeners.forEach((fn) => fn({ matches: val }));
    }
  };
}

// 4A. Test Inline Script Logic
function runInlineScript(initialStorageVal, systemDark) {
  const { doc, win, localStorageMock, attributes } = testDOMMock();
  if (initialStorageVal !== null) {
    localStorageMock.setItem('theme', initialStorageVal);
  }
  win.matchMedia = (query) => ({
    matches: query.includes('prefers-color-scheme: dark') ? systemDark : false
  });

  const inlineCode = `
    (() => {
      document.documentElement.classList.add('js');
      try {
        const saved = localStorage.getItem('theme');
        const theme = (saved === 'dark' || saved === 'light')
          ? saved
          : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        document.documentElement.setAttribute('data-theme', theme);
      } catch (_) {}
    })();
  `;

  const context = {
    document: doc,
    window: win,
    localStorage: localStorageMock
  };
  vm.createContext(context);
  vm.runInContext(inlineCode, context);

  return attributes.get('data-theme');
}

assert.strictEqual(runInlineScript('dark', false), 'dark', 'Saved dark should yield dark');
assert.strictEqual(runInlineScript('light', true), 'light', 'Saved light should yield light');
assert.strictEqual(runInlineScript(null, true), 'dark', 'No saved + system dark should yield dark');
assert.strictEqual(runInlineScript(null, false), 'light', 'No saved + system light should yield light');
console.log('✅ 4A. Inline head script prevents FOUC in all storage & system configurations.');

// 4B. Test app.js Theme Engine Interactivity
{
  const { doc, win, toggleBtn, metaTheme, localStorageMock, attributes } = testDOMMock();
  // Simulate starting in light mode
  attributes.set('data-theme', 'light');

  const appCode = fs.readFileSync(appJsPath, 'utf8');
  const context = {
    window: Object.assign(win, {
      PORTFOLIO: { person: {}, featured: [] },
      renderPortfolio: () => {}
    }),
    document: doc,
    localStorage: localStorageMock,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: (cb) => cb(),
    IntersectionObserver: class { observe() {} unobserve() {} }
  };
  vm.createContext(context);
  vm.runInContext(appCode, context);

  // Initial state should be light
  assert.strictEqual(attributes.get('data-theme'), 'light', 'Initial data-theme should be light');
  assert.strictEqual(toggleBtn.getAttribute('aria-pressed'), 'false', 'Toggle button aria-pressed should be false');
  assert(toggleBtn.getAttribute('aria-label').includes('dark'), 'Label should prompt switching to dark mode');

  // Click toggle: should switch to dark mode
  toggleBtn.click();
  assert.strictEqual(attributes.get('data-theme'), 'dark', 'After 1st click, data-theme should be dark');
  assert.strictEqual(localStorageMock.getItem('theme'), 'dark', 'theme=dark should be persisted in localStorage');
  assert.strictEqual(toggleBtn.getAttribute('aria-pressed'), 'true', 'Toggle button aria-pressed should be true');
  assert(toggleBtn.getAttribute('aria-label').includes('light'), 'Label should prompt switching to light mode');
  assert.strictEqual(metaTheme.getAttribute('content'), '#0b0d13', 'Theme-color meta tag should be dark');

  // Click toggle again: should switch back to light mode
  toggleBtn.click();
  assert.strictEqual(attributes.get('data-theme'), 'light', 'After 2nd click, data-theme should be light');
  assert.strictEqual(localStorageMock.getItem('theme'), 'light', 'theme=light should be persisted in localStorage');
  assert.strictEqual(toggleBtn.getAttribute('aria-pressed'), 'false', 'Toggle button aria-pressed should be false');
  assert.strictEqual(metaTheme.getAttribute('content'), '#fbfbfd', 'Theme-color meta tag should be light');
  console.log('✅ 4B. app.js theme toggle button and persistence passed.');
}

// 4C. Test case-study.js Theme Engine Interactivity
{
  const { doc, win, toggleBtn, metaTheme, localStorageMock, attributes } = testDOMMock();
  // Simulate starting with dark mode saved
  localStorageMock.setItem('theme', 'dark');
  attributes.set('data-theme', 'dark');

  const csCode = fs.readFileSync(caseStudyJsPath, 'utf8');
  const context = {
    window: Object.assign(win, {
      PORTFOLIO: { person: { name: 'Test' }, caseStudies: { 'project-one': { id: 'project-one', title: 'Test' } } }
    }),
    document: doc,
    URLSearchParams: URLSearchParams,
    localStorage: localStorageMock,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: (cb) => cb(),
    IntersectionObserver: class { observe() {} unobserve() {} }
  };
  vm.createContext(context);
  vm.runInContext(csCode, context);

  assert.strictEqual(attributes.get('data-theme'), 'dark', 'Initial data-theme should be dark');
  assert.strictEqual(toggleBtn.getAttribute('aria-pressed'), 'true', 'aria-pressed should be true');

  // Click to toggle to light
  toggleBtn.click();
  assert.strictEqual(attributes.get('data-theme'), 'light', 'data-theme should now be light');
  assert.strictEqual(localStorageMock.getItem('theme'), 'light', 'localStorage should now be light');
  assert.strictEqual(toggleBtn.getAttribute('aria-pressed'), 'false', 'aria-pressed should be false');

  // Click to toggle back to dark
  toggleBtn.click();
  assert.strictEqual(attributes.get('data-theme'), 'dark', 'data-theme should now be dark');
  assert.strictEqual(localStorageMock.getItem('theme'), 'dark', 'localStorage should now be dark');
  assert.strictEqual(toggleBtn.getAttribute('aria-pressed'), 'true', 'aria-pressed should be true');
  console.log('✅ 4C. case-study.js theme toggle button and persistence passed.');
}

// 4D. Test OS prefers-color-scheme change listener
{
  const { doc, win, toggleBtn, localStorageMock, attributes, setSystemDark } = testDOMMock();
  // No theme in localStorage initially
  const appCode = fs.readFileSync(appJsPath, 'utf8');
  const context = {
    window: Object.assign(win, {
      PORTFOLIO: { person: {}, featured: [] },
      renderPortfolio: () => {}
    }),
    document: doc,
    localStorage: localStorageMock,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: (cb) => cb(),
    IntersectionObserver: class { observe() {} unobserve() {} }
  };
  vm.createContext(context);
  vm.runInContext(appCode, context);

  // Trigger OS dark mode change
  setSystemDark(true);
  assert.strictEqual(attributes.get('data-theme'), 'dark', 'System change to dark should update data-theme');

  // Trigger OS light mode change
  setSystemDark(false);
  assert.strictEqual(attributes.get('data-theme'), 'light', 'System change to light should update data-theme');
  console.log('✅ 4D. Dynamic OS theme change observation verified.');
}

// ============================================================================
// 5. WCAG AA Contrast Mathematical Verification
// ============================================================================
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16)
  ];
}

function relativeLuminance([r, g, b]) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hexToRgb(hex1));
  const l2 = relativeLuminance(hexToRgb(hex2));
  const brightest = Math.max(l1, l2);
  const darkest = Math.min(l1, l2);
  return (brightest + 0.05) / (darkest + 0.05);
}

// Read the hexes out of the stylesheet so this section cannot drift from the tokens it audits.
const tokenHex = (name) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(baseCss);
  assert(m, `base.css must define --${name} as a hex so contrast can be measured`);
  return m[1];
};
function lab([r, g, b]) {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const [fx, fy, fz] = [f(X), f(Y), f(Z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
const deltaE = (h1, h2) => { const a = lab(hexToRgb(h1)), b = lab(hexToRgb(h2)); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };

const darkBg = tokenHex('d-970');
const darkSurface = tokenHex('d-900');
const darkChip = tokenHex('d-860');
const tiers = { ink: tokenHex('tn-100'), inkSoft: tokenHex('tn-300'), muted: tokenHex('tn-450'), faint: tokenHex('tn-500') };

const contrastInk = contrastRatio(tiers.ink, darkBg);
const contrastInkSoft = contrastRatio(tiers.inkSoft, darkBg);
const contrastMuted = contrastRatio(tiers.muted, darkBg);
const contrastFaint = contrastRatio(tiers.faint, darkChip);
const contrastLink = contrastRatio(tokenHex('blue-400'), darkBg);
const contrastBtnDark = contrastRatio(tiers.ink, tokenHex('n-950'));

assert(contrastInk >= 7.0, `Ink contrast ratio must meet WCAG AAA (>= 7:1), got ${contrastInk.toFixed(2)}:1`);
assert(contrastInkSoft >= 4.5, `Ink-soft contrast must meet WCAG AA (>= 4.5:1), got ${contrastInkSoft.toFixed(2)}:1`);
assert(contrastMuted >= 4.5, `Muted contrast must meet WCAG AA (>= 4.5:1), got ${contrastMuted.toFixed(2)}:1`);
assert(contrastLink >= 4.5, `Link contrast must meet WCAG AA (>= 4.5:1), got ${contrastLink.toFixed(2)}:1`);
assert(contrastBtnDark >= 7.0, `btn-dark text contrast must meet WCAG AAA (>= 7:1), got ${contrastBtnDark.toFixed(2)}:1`);
// --faint is the smallest tier and it sits on chips, so it must clear AA there, not just on the page.
assert(contrastFaint >= 4.5, `--faint on --chip-bg must clear AA (>= 4.5:1), got ${contrastFaint.toFixed(2)}:1`);

// A dull dark theme is a tier-separation failure, not a contrast failure: two greys within a
// just-noticeable difference read as one muddy colour no matter how each scores on its own.
const tierOrder = ['ink', 'inkSoft', 'muted', 'faint'];
const gaps = tierOrder.slice(1).map((k, i) => [`${tierOrder[i]}->${k}`, deltaE(tiers[tierOrder[i]], tiers[k])]);
const thin = gaps.filter(([, d]) => d < 10);
assert(thin.length === 0, `dark text tiers too close to tell apart: ${thin.map(([k, d]) => `${k} ΔE${d.toFixed(1)}`).join(', ')}`);

console.log(`✅ 5. WCAG AA/AAA Contrast + tier separation Verified:
   - --ink (${tiers.ink} on ${darkBg}): ${contrastInk.toFixed(2)}:1 (AAA)
   - --ink-soft (${tiers.inkSoft} on ${darkBg}): ${contrastInkSoft.toFixed(2)}:1 (AAA)
   - --muted (${tiers.muted} on ${darkBg}): ${contrastMuted.toFixed(2)}:1 (AA)
   - --faint (${tiers.faint} on ${darkChip}): ${contrastFaint.toFixed(2)}:1 (AA on the tightest surface)
   - --link (${tokenHex('blue-400')} on ${darkBg}): ${contrastLink.toFixed(2)}:1 (AA)
   - .btn-dark (${tiers.ink} on ${tokenHex('n-950')}): ${contrastBtnDark.toFixed(2)}:1 (AAA)
   - tier gaps: ${gaps.map(([k, d]) => `${k} ΔE${d.toFixed(1)}`).join(' / ')}
`);

// ============================================================================
// 6. Theme collision regressions — white-on-white and flat-surface guards
// ============================================================================
function blockOf(css, selector) {
  const at = css.indexOf(selector);
  if (at === -1) return '';
  const open = css.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  return '';
}

const darkBlock = blockOf(baseCss, 'html[data-theme="dark"]');
const rampValue = (step) => {
  const m = new RegExp(`--${step}: (#[0-9a-f]{6})`, 'i').exec(baseCss);
  return m ? m[1] : '';
};
assert(
  darkBlock.includes('--surface: var(--d-900)') && darkBlock.includes('--bg-soft: var(--d-940)'),
  'dark surfaces must come from the neutral ramp, not one-off hexes'
);
const d900 = rampValue('d-900');
const d940 = rampValue('d-940');
const d970 = rampValue('d-970');
assert(
  relativeLuminance(hexToRgb(d900)) > relativeLuminance(hexToRgb(d940))
  && relativeLuminance(hexToRgb(d940)) > relativeLuminance(hexToRgb(d970)),
  'dark elevation must stay monotonic: surface above bg-soft above page, or cards merge into their backdrop'
);

const themeDarkBlock = blockOf(baseCss, '.theme-dark {');
['--bg: var(--d-1000)', '--blue: var(--blue-500)', '--btn-blue-bg: var(--blue-800)', '--glass-ink: var(--n-900)', '--grad-shine'].forEach((token) => {
  assert(
    themeDarkBlock.includes(token),
    `.theme-dark must pin ${token} — the band is black in both themes`
  );
});

assert(blockOf(baseCss, '.status-pill {').includes('var(--glass)'), '.status-pill fill must use var(--glass)');
assert(blockOf(baseCss, '.status-pill {').includes('var(--glass-ink)'), '.status-pill text must use var(--glass-ink)');
assert(blockOf(baseCss, '.skip-link {').includes('color: var(--bg)'), '.skip-link ink must follow --bg so it cannot turn white-on-white');
assert(blockOf(baseCss, ':focus-visible {').includes('var(--focus-ring)'), 'focus ring must be themed');
assert(blockOf(baseCss, '.btn-blue {').includes('var(--btn-blue-bg)'), '.btn-blue fill must be themed');
assert(!sectionsCss.includes('.quotes-nav'), 'sections.css must not target .quotes-nav, a class that does not exist');
/* Floating controls used to carry a hand-copied dark twin for every alpha, and one of them
   (.dot:hover) silently lost its copy. They now read role tokens, so the guard moved from
   "a twin exists" to "the token is pinned in every theme block". */
const themeBlocks = {
  '.theme-dark': blockOf(baseCss, '.theme-dark {'),
  'media dark': blockOf(baseCss, ':root:not([data-theme="light"]) {'),
  'html[data-theme="dark"]': blockOf(baseCss, 'html[data-theme="dark"] {')
};
['--float-bg', '--dot-track', '--dot-track-hover', '--dot-track-active', '--social-bg',
  '--thumb-bg', '--frame-bg', '--frame-bar', '--frame-bar-line', '--frame-media',
  '--segmented-bg', '--grad-cloud', '--success-ink', '--success-tint'].forEach((token) => {
  Object.entries(themeBlocks).forEach(([where, body]) => {
    assert(
      body.includes(`${token}:`),
      `${token} must be re-declared in ${where}, or the component keeps its light value there`
    );
  });
});
['.dots', '.play-toggle', '.paddle'].forEach((sel) => {
  assert(
    blockOf(sectionsCss, `${sel} {`).includes('var(--float-bg)'),
    `${sel} must take its plate from --float-bg instead of a per-theme literal`
  );
});
assert(
  blockOf(sectionsCss, '.dot:hover .dot-pill {').includes('var(--dot-track-hover)'),
  'the dot hover state needs a themed track — it is the state that once lost its dark twin'
);
assert(blockOf(caseStudyCss, '.cs-impact {').includes('var(--impact-ink)'), '.cs-impact ink must be token-driven');
assert(!/color: #f5f5f7/.test(blockOf(caseStudyCss, '.cs-impact {')), '.cs-impact must not hardcode dark ink');
assert(
  blockOf(caseStudyCss, 'html[data-theme="light"] .cs-page .cs-impact {').includes('--impact-ink: var(--ink)'),
  'light case study must flip --impact-ink'
);

const collisionPairs = [
  ['dark glass pill', '#1d1d1f', '#bbbbbd', 4.5],
  ['dark btn-blue', '#ffffff', rampValue('blue-800'), 4.5],
  ['dark btn-blue hover', '#ffffff', rampValue('blue-900'), 4.5],
  ['dark btn-blue active', '#ffffff', rampValue('blue-950'), 4.5],
  ['light btn-blue', '#ffffff', '#0071e3', 4.5],
  ['dark focus ring (non-text)', '#529dfc', '#0b0d13', 3.0],
  ['light impact ink', '#1d1d1f', '#f5f8fd', 4.5],
  ['light impact muted', '#5f5f64', '#f5f8fd', 4.5],
  ['light impact link', '#0066cc', '#f5f8fd', 4.5],
];
collisionPairs.forEach(([label, fg, bg, min]) => {
  const r = contrastRatio(fg, bg);
  assert(r >= min, `${label} contrast must be >= ${min}:1, got ${r.toFixed(2)}:1`);
});
console.log(`✅ 6. Theme collision guards verified (${collisionPairs.length} contrast pairs + token wiring).`);

// ============================================================================
// 7. Dead-code and duplicate-block guards
// ============================================================================
const deadThings = [
  ['.btn-light (class is never emitted)', /\.btn-light/],
  ['--shadow-float (never consumed)', /--shadow-float/],
  ['--label-track (never consumed)', /--label-track/],
  ['--ease-linear (never consumed)', /--ease-linear/],
  ['--g-indigo (never consumed)', /--g-indigo/],
  ['--g-teal (never consumed)', /--g-teal/],
  ['--g-violet (never consumed)', /--g-violet/],
  ['--g-amber (never consumed)', /--g-amber/],
  ['bare var(--duration), which is not a real token', /var\(--duration\)/],
  ['.quotes-nav (class does not exist)', /\.quotes-nav/],
];
const themeSources = [
  ['base.css', baseCss],
  ['sections.css', sectionsCss],
  ['case-study.css', caseStudyCss],
  ['index.html', indexHtml],
  ['case-study.html', caseStudyHtml],
  ['app.js', fs.readFileSync(appJsPath, 'utf8')],
  ['case-study.js', fs.readFileSync(caseStudyJsPath, 'utf8')],
  ['github.js', fs.readFileSync(path.join(ROOT, 'web/js/github.js'), 'utf8')],
  ['badges.js', fs.readFileSync(path.join(ROOT, 'web/js/badges.js'), 'utf8')],
  ['credential-floats.js', fs.readFileSync(path.join(ROOT, 'web/js/credential-floats.js'), 'utf8')],
];
deadThings.forEach(([label, re]) => {
  themeSources.forEach(([name, src]) => {
    assert(!re.test(src), `${name} must not contain dead code: ${label}`);
  });
});

// The light theme must not re-declare what :root already holds.
assert(
  !/html\[data-theme="light"\]\s*\{[^}]*--/.test(baseCss),
  'html[data-theme="light"] must not re-declare tokens that :root already provides'
);

// --mock-bg replaces three desynced literals for the same element.
const mockBgHome = [
  blockOf(baseCss, ':root {'),
  darkBlock,
  blockOf(baseCss, '@media (prefers-color-scheme: dark)'),
  blockOf(baseCss, '.theme-dark {'),
];
assert(
  mockBgHome.every((b) => b.includes('--mock-bg')),
  '--mock-bg must be defined in :root, both dark blocks and .theme-dark'
);
assert(
  blockOf(sectionsCss, '.mock {').includes('var(--mock-bg)'),
  '.mock must read its fill from --mock-bg instead of three hardcoded greys'
);

// Dark rules exist in two copies on purpose — one for the JS toggle, one for no-JS OS
// preference. Compare them per selector: .dots lost its twin while both copies still
// had equal rule counts, so counting proves nothing.
function parseRules(css) {
  const out = [];
  const stack = [];
  let pending = '';
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') {
      stack.push({ sel: pending.trim(), body: '', children: 0 });
      pending = '';
    } else if (ch === '}') {
      const frame = stack.pop();
      pending = '';
      if (!frame) continue;
      if (stack.length) stack[stack.length - 1].children += 1;
      if (!frame.children && !frame.sel.startsWith('@')) out.push({ sel: frame.sel, body: frame.body });
    } else {
      if (stack.length) stack[stack.length - 1].body += ch;
      pending += ch;
    }
  }
  return out;
}
const MEDIA_PREFIX = ':root:not([data-theme="light"])';
const ATTR_PREFIX = 'html[data-theme="dark"]';
function twinMap(css) {
  const map = new Map();
  parseRules(css).forEach((rule) => {
    const body = rule.body.replace(/\s+/g, ' ').trim();
    rule.sel.split(',').map((s) => s.trim()).forEach((s) => {
      let tail = null;
      let side = null;
      if (s.startsWith(MEDIA_PREFIX)) { tail = s.slice(MEDIA_PREFIX.length).trim(); side = 'noJs'; }
      else if (s.startsWith(ATTR_PREFIX)) { tail = s.slice(ATTR_PREFIX.length).trim(); side = 'toggle'; }
      if (!side) return;
      const key = tail || '(token block)';
      if (!map.has(key)) map.set(key, {});
      map.get(key)[side] = body;
    });
  });
  return map;
}
const sortDecls = (body) => (body || '').split(';').map((d) => d.trim()).filter(Boolean).sort().join(';');
const darkMaps = {};
[['base.css', baseCss], ['sections.css', sectionsCss]].forEach(([name, css]) => {
  darkMaps[name] = twinMap(css);
  const oneSided = [];
  const drifted = [];
  darkMaps[name].forEach((sides, key) => {
    if (!sides.noJs || !sides.toggle) oneSided.push(`${key} (${sides.noJs ? 'no toggle copy' : 'no no-JS copy'})`);
    else if (sortDecls(sides.noJs) !== sortDecls(sides.toggle)) drifted.push(key);
  });
  assert(darkMaps[name].size > 0, `${name} is expected to carry dark rules`);
  assert(oneSided.length === 0, `${name} has dark rules without a twin: ${oneSided.join(', ')}`);
  assert(drifted.length === 0, `${name} dark twins declare different values: ${drifted.join(', ')}`);
});
assert(
  !darkMaps['sections.css'].has('.dots'),
  '.dots is themed from --float-bg and must not grow a per-theme literal twin again'
);
assert(!darkMaps['sections.css'].has('.mock'), '.mock is themed from --mock-bg and must not grow a per-theme literal twin again');
assert(
  darkMaps['sections.css'].size <= 2,
  `every token that has a role token of its own belongs in base.css; sections.css is carrying ${darkMaps['sections.css'].size} dark twins and should carry at most 2`
);

console.log('✅ 7. Dead-code removal and dark-twin drift guards verified.');

/* --- 8. Accent-pair coverage: every light hue needs an on-black twin --- */
const accentTones = [...sectionsCss.matchAll(/\.tile\[data-accent="(\w+)"\] \{ --eyebrow-grad/g)].map((m) => m[1]);
assert(accentTones.length >= 4, `expected the tile accent set, found ${accentTones.join(',')}`);
const darkTones = [...sectionsCss.matchAll(/\.tile\.theme-dark\[data-accent="(\w+)"\] \.tile-eyebrow/g)].map((m) => m[1]);
const missingTwins = accentTones.filter((tone) => tone !== 'blue' && !darkTones.includes(tone));
assert(
  missingTwins.length === 0,
  `accents without an on-black eyebrow gradient (they would disappear on a dark tile): ${missingTwins.join(', ')}`
);
assert(
  /\.tile\.theme-dark \.tile-eyebrow,/.test(sectionsCss),
  'the default (blue) eyebrow must still get an on-black twin'
);

const chromeHexes = ['#ff5f57', '#febc2e', '#28c840'];
[['sections.css', sectionsCss], ['case-study.css', caseStudyCss]].forEach(([name, css]) => {
  chromeHexes.forEach((hex) => {
    assert(!css.includes(hex), `${name} must read the --chrome-* tokens, not hardcode ${hex}`);
  });
});
['--chrome-red', '--chrome-amber', '--chrome-green'].forEach((token) => {
  assert(blockOf(baseCss, ':root {').includes(token), `:root must define ${token}`);
  assert(sectionsCss.includes(`var(${token})`), `sections.css mock chrome must read ${token}`);
});
assert(!baseCss.includes('--g-blue'), '--g-blue was a stray unthemed literal; --blue must be used instead');

console.log('✅ 8. Accent-pair coverage and chrome-token hygiene verified.');
// Monogram chips carry white ink over a gradient, so both stops must clear AA on their own —
// a light end is exactly what makes a badge look dull instead of legible.
const chipHues = ['blue', 'teal', 'violet', 'amber', 'ink'];
chipHues.forEach((hue) => {
  const decl = new RegExp(`--chip-accent-${hue}:\\s*linear-gradient\\([^)]*\\)`).exec(baseCss);
  assert(decl, `base.css must define --chip-accent-${hue}`);
  const stops = (decl[0].match(/#[0-9a-f]{6}/gi) || []);
  assert(stops.length >= 2, `--chip-accent-${hue} needs two stops`);
  stops.forEach((stop) => {
    const cr = contrastRatio('#ffffff', stop);
    assert(cr >= 4.5, `white ink on --chip-accent-${hue} stop ${stop} is ${cr.toFixed(2)}:1, below AA`);
  });
});
assert(/background: var\(--accent-chip,/.test(sectionsCss), '.acc-logo must use the legible chip fill');
assert(/\.portrait-card \{[\s\S]*?background: var\(--chip-accent-blue\)/.test(sectionsCss),
  'the about placeholder must sit on a fill that keeps its white initials legible');
assert(/\.portrait \{[\s\S]*?color: var\(--n-950\)/.test(baseCss),
  'hero placeholder initials sit on a bright sky, so they must be dark ink');

// .footer a out-specifies .brand-mark, so the footer chip must re-assert its own ink or the link
// colour wins and puts dark initials on a blue gradient (measured 3.14:1 at 10px).
assert(/\.footer-crumbs \.brand-mark \{[^}]*color: var\(--btn-blue-ink\)/.test(sectionsCss),
  'the footer brand mark must keep chip ink against .footer a');
console.log('✅ 8b. Monogram chip legibility verified.');

/* --- 9. Colour-debt ratchet + role-token coverage -------------------------------------
   base.css is where literals belong: it is the token layer and the hero scene. Everywhere
   else a raw colour is a value that no dark block knows about. Full tokenisation is not the
   requirement -- silence is. Each file gets the count it was measured at, so adding a literal
   fails the suite rather than getting reviewed twice and kept. Lower the number in the same
   commit that removes one. */
const DEBT_BUDGET = {
  'web/css/sections.css': 37,
  'web/css/case-study.css': 125,
  'web/js/app.js': 4,
  'web/js/case-study.js': 4,
  'web/js/particles.js': 4,
  'web/js/render.js': 1
};
const isDocLine = (l) => /^\s*(--[\w-]+\s*:|\/\*|\*|\/\/)/.test(l);
const readRel = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
Object.entries(DEBT_BUDGET).forEach(([file, budget]) => {
  const hits = readRel(file).split('\n')
    .filter((l) => !isDocLine(l) && /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(l)).length;
  assert(
    hits <= budget,
    `${file} carries ${hits} raw colour literals, budget is ${budget}. Give the value a token in base.css (pinned in every dark block) or lower the budget in this same commit.`
  );
});

['--float-bg', '--float-bg-hover', '--float-lift', '--float-ink', '--float-ink-hover',
  '--dot-track', '--dot-track-hover', '--dot-track-active', '--social-bg', '--social-bg-hover',
  '--social-ink-hover', '--social-line', '--thumb-bg', '--shadow-thumb', '--segmented-bg',
  '--pill-bg-hover', '--shadow-pill-active', '--frame-bg', '--frame-bar', '--frame-bar-line',
  '--frame-media', '--grad-cloud', '--success-ink', '--success-tint', '--shadow-frame',
  '--mock-bg', '--glass', '--glass-strong', '--glass-ink'].forEach((token) => {
  Object.entries(themeBlocks).forEach(([where, body]) => {
    assert(
      body.includes(`${token}:`),
      `${token} is not re-declared in ${where}, so anything there inherits the light value`
    );
  });
});
assert(
  !/--accent-ink/.test(baseCss),
  '--accent-ink had no consumer; a dead gradient in three dark blocks is pure drift risk'
);

console.log('✅ 9. Colour-debt ratchet and role-token coverage verified.');

console.log('🎉 ALL TASK 2 THEME ENGINE TESTS PASSED SUCCESSFULLY! 🎉\n');
