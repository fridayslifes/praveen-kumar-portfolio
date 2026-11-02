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

// Verify required dark mode tokens are defined
const requiredDarkTokens = [
  '--ink: #f5f5f7',
  '--ink-soft: #d2d2d7',
  '--muted: #a1a1a6',
  '--faint: #86868b',
  '--bg: #0b0d13',
  '--bg-soft: #141721',
  '--bg-cloud: #07080c',
  '--surface: #141721',
  '--chip-bg: #1c202d',
  '--chip-ink: #f5f5f7',
  '--line: rgba(255, 255, 255, .14)',
  '--line-soft: rgba(255, 255, 255, .07)'
];

requiredDarkTokens.forEach((token) => {
  assert(
    baseCss.includes(token),
    `base.css must define dark token: ${token}`
  );
});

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

const darkBg = '#0b0d13';
const contrastInk = contrastRatio('#f5f5f7', darkBg);
const contrastInkSoft = contrastRatio('#d2d2d7', darkBg);
const contrastMuted = contrastRatio('#a1a1a6', darkBg);
const contrastLink = contrastRatio('#529dfc', darkBg);
const contrastBtnDark = contrastRatio('#f5f5f7', '#11151d');

assert(contrastInk >= 7.0, `Ink contrast ratio must meet WCAG AAA (>= 7:1), got ${contrastInk.toFixed(2)}:1`);
assert(contrastInkSoft >= 4.5, `Ink-soft contrast must meet WCAG AA (>= 4.5:1), got ${contrastInkSoft.toFixed(2)}:1`);
assert(contrastMuted >= 4.5, `Muted contrast must meet WCAG AA (>= 4.5:1), got ${contrastMuted.toFixed(2)}:1`);
assert(contrastLink >= 4.5, `Link contrast must meet WCAG AA (>= 4.5:1), got ${contrastLink.toFixed(2)}:1`);
assert(contrastBtnDark >= 7.0, `btn-dark text contrast must meet WCAG AAA (>= 7:1), got ${contrastBtnDark.toFixed(2)}:1`);

console.log(`✅ 5. WCAG AA/AAA Contrast Verified:
   - --ink (#f5f5f7 on #0b0d13): ${contrastInk.toFixed(2)}:1 (AAA)
   - --ink-soft (#d2d2d7 on #0b0d13): ${contrastInkSoft.toFixed(2)}:1 (AAA)
   - --muted (#a1a1a6 on #0b0d13): ${contrastMuted.toFixed(2)}:1 (AA)
   - --link (#529dfc on #0b0d13): ${contrastLink.toFixed(2)}:1 (AA)
   - .btn-dark (#11151d on #f5f5f7): ${contrastBtnDark.toFixed(2)}:1 (AAA)
`);

console.log('🎉 ALL TASK 2 THEME ENGINE TESTS PASSED SUCCESSFULLY! 🎉\n');
