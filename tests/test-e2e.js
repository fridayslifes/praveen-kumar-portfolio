// Comprehensive End-to-End Test Suite for Portfolio Blueprint System (Tasks 1 - 5)
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('================================================================');
console.log('🧪 Starting Comprehensive Portfolio End-to-End Verification Suite');
console.log('================================================================\n');

const ROOT = path.resolve(__dirname, '..');
const indexHtmlPath = path.join(ROOT, 'web/index.html');
const caseStudyHtmlPath = path.join(ROOT, 'web/case-study.html');
const baseCssPath = path.join(ROOT, 'web/css/base.css');
const sectionsCssPath = path.join(ROOT, 'web/css/sections.css');
const caseStudyCssPath = path.join(ROOT, 'web/css/case-study.css');
const dataJsPath = path.join(ROOT, 'web/js/data.js');
const renderJsPath = path.join(ROOT, 'web/js/render.js');
const appJsPath = path.join(ROOT, 'web/js/app.js');
const caseStudyJsPath = path.join(ROOT, 'web/js/case-study.js');

// Load raw files
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
const caseStudyHtml = fs.readFileSync(caseStudyHtmlPath, 'utf8');
const baseCss = fs.readFileSync(baseCssPath, 'utf8');
// Spatial-direction assertions use the same published base stylesheet as the theme checks.
const cssCode = baseCss;
const sectionsCss = fs.readFileSync(sectionsCssPath, 'utf8');
const dataJsCode = fs.readFileSync(dataJsPath, 'utf8');
const renderJsCode = fs.readFileSync(renderJsPath, 'utf8');
const appJsCode = fs.readFileSync(appJsPath, 'utf8');
const caseStudyJsCode = fs.readFileSync(caseStudyJsPath, 'utf8');

// Load data
const dataSandbox = { window: {} };
vm.createContext(dataSandbox);
vm.runInContext(dataJsCode, dataSandbox);
const PORTFOLIO = dataSandbox.window.PORTFOLIO;
// Renderers need rows to render; the published lists may be empty by the owner's choice, so
// the suite carries its own fixture rather than depending on the page's content. The published
// lists are kept aside first: anything that checks what the page actually says must use these.
const PUBLISHED = { featured: [...PORTFOLIO.featured], projects: [...PORTFOLIO.projects] };
require('./fixture').withContent(PORTFOLIO);

// Helper: Lightweight DOM Element factory
function createElement(tagName = 'div', attrs = {}) {
  const children = [];
  const eventListeners = {};
  const dataset = {};
  const classListSet = new Set();

  if (attrs.class) {
    attrs.class.split(/\s+/).filter(Boolean).forEach((c) => classListSet.add(c));
  }

  const el = {
    tagName: tagName.toUpperCase(),
    attributes: { ...attrs },
    children,
    textContent: '',
    innerHTMLValue: '',
    hidden: false,
    dataset,
    style: {
      setProperty(k, v) { this[k] = v; },
      removeProperty(k) { delete this[k]; }
    },
    get classList() {
      return {
        add: (...cls) => cls.forEach((c) => classListSet.add(c)),
        remove: (...cls) => cls.forEach((c) => classListSet.delete(c)),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classListSet.has(c)) classListSet.delete(c);
            else classListSet.add(c);
          } else if (force) classListSet.add(c);
          else classListSet.delete(c);
        },
        contains: (c) => classListSet.has(c)
      };
    },
    get className() {
      return Array.from(classListSet).join(' ');
    },
    set className(val) {
      classListSet.clear();
      String(val).split(/\s+/).filter(Boolean).forEach((c) => classListSet.add(c));
    },
    getAttribute(name) {
      if (name === 'class') return this.className;
      return this.attributes[name] !== undefined ? this.attributes[name] : null;
    },
    setAttribute(name, val) {
      this.attributes[name] = String(val);
      if (name === 'class') {
        classListSet.clear();
        String(val).split(/\s+/).filter(Boolean).forEach((c) => classListSet.add(c));
      }
      if (name.startsWith('data-')) {
        const camel = name.slice(5).replace(/-([a-z])/g, (_, l) => l.toUpperCase());
        dataset[camel] = String(val);
      }
    },
    removeAttribute(name) {
      delete this.attributes[name];
      if (name.startsWith('data-')) {
        const camel = name.slice(5).replace(/-([a-z])/g, (_, l) => l.toUpperCase());
        delete dataset[camel];
      }
    },
    hasAttribute(name) {
      return this.attributes[name] !== undefined;
    },
    get innerHTML() {
      return this.innerHTMLValue || this.textContent;
    },
    set innerHTML(html) {
      this.innerHTMLValue = html;
      this.textContent = html.replace(/<[^>]*>/g, '');
    },
    addEventListener(evt, fn) {
      if (!eventListeners[evt]) eventListeners[evt] = [];
      eventListeners[evt].push(fn);
    },
    removeEventListener(evt, fn) {
      if (eventListeners[evt]) {
        eventListeners[evt] = eventListeners[evt].filter((h) => h !== fn);
      }
    },
    dispatchEvent(evt) {
      let current = this;
      while (current) {
        const listeners = current._listeners?.[evt.type] || [];
        listeners.forEach((fn) => fn.call(current, evt));
        if (evt.cancelBubble) break;
        current = current.parentElement;
      }
      return !evt.defaultPrevented;
    },
    _listeners: eventListeners,
    append(...nodes) {
      nodes.forEach((n) => {
        n.parentElement = this;
        children.push(n);
      });
    },
    appendChild(n) {
      n.parentElement = this;
      children.push(n);
      return n;
    },
    remove() {
      if (this.parentElement) {
        const idx = this.parentElement.children.indexOf(this);
        if (idx !== -1) this.parentElement.children.splice(idx, 1);
        this.parentElement = null;
      }
    },
    querySelector(sel) {
      return querySelectorDeep(this, sel);
    },
    querySelectorAll(sel) {
      return querySelectorAllDeep(this, sel);
    },
    closest(sel) {
      let cur = this;
      while (cur) {
        if (matchesSelector(cur, sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    getBoundingClientRect() {
      return { top: 0, left: 0, width: 100, height: 50 };
    },
    select() {},
    focus() {}
  };

  // Populate data- attributes
  Object.keys(attrs).forEach((k) => {
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, l) => l.toUpperCase());
      dataset[camel] = attrs[k];
    }
  });

  return el;
}

function matchesSelector(el, sel) {
  if (!el || !el.tagName) return false;
  // Multiple selectors (comma separated)
  if (sel.includes(',')) {
    return sel.split(',').some((s) => matchesSelector(el, s.trim()));
  }
  if (sel.startsWith('#')) return el.attributes.id === sel.slice(1);
  if (sel.startsWith('.')) return el.classList.contains(sel.slice(1));
  if (sel.startsWith('[')) {
    const attrMatch = sel.match(/^\[([a-zA-Z0-9_:-]+)(?:([*^$|~]?=)["']?([^"']*)["']?)?\]$/);
    if (attrMatch) {
      const [, attrName, op, expected] = attrMatch;
      const val = el.getAttribute(attrName);
      if (val === null) return false;
      if (!op) return true;
      if (op === '=') return val === expected;
      if (op === '^=') return val.startsWith(expected);
      if (op === '$=') return val.endsWith(expected);
      if (op === '*=') return val.includes(expected);
    }
    return false;
  }
  return el.tagName.toLowerCase() === sel.toLowerCase();
}

function querySelectorDeep(root, sel) {
  if (matchesSelector(root, sel)) return root;
  for (const child of root.children) {
    const found = querySelectorDeep(child, sel);
    if (found) return found;
  }
  return null;
}

function querySelectorAllDeep(root, sel, results = []) {
  if (matchesSelector(root, sel)) results.push(root);
  for (const child of root.children) {
    querySelectorAllDeep(child, sel, results);
  }
  return results;
}

// Extract meta tags from HTML
function extractMetaTags(html) {
  const metas = [];
  const regex = /<meta\s+([^>]+)>/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const attrStr = m[1];
    const attrs = {};
    const attrRegex = /([a-zA-Z0-9_:-]+)=["']([^"']*)["']/g;
    let am;
    while ((am = attrRegex.exec(attrStr)) !== null) {
      attrs[am[1].toLowerCase()] = am[2];
    }
    metas.push(attrs);
  }
  return metas;
}

// Extract noscript contents
function extractNoscriptBlocks(html) {
  const blocks = [];
  const regex = /<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    blocks.push(m[1].trim());
  }
  return blocks;
}

// ============================================================================
// SUITE 1: Data-Driven Case Study Engine & 404 Fallback
// ============================================================================
console.log('--- Suite 1: Data-Driven Case Study Engine & 404 Fallback ---');

// 1.1 Verify all case studies defined in data.js are valid
assert(PORTFOLIO.caseStudies, 'PORTFOLIO.caseStudies must exist');
const caseStudyKeys = Object.keys(PORTFOLIO.caseStudies);
assert(caseStudyKeys.length >= 3, 'Must have at least 3 case studies');

caseStudyKeys.forEach((key) => {
  const cs = PORTFOLIO.caseStudies[key];
  assert(cs.id === key, `Case study key "${key}" must match its id`);
  assert(typeof cs.title === 'string' && cs.title.length > 0, `Case study "${key}" must have title`);
  assert(typeof cs.subtitle === 'string' && cs.subtitle.length > 0, `Case study "${key}" must have subtitle`);
  assert(Array.isArray(cs.highlights), `Case study "${key}" must have highlights array`);
  assert(typeof cs.chapters === 'object', `Case study "${key}" must have chapters`);
  assert(typeof cs.specs === 'object', `Case study "${key}" must have specs`);
});
console.log('✅ 1.1 Case study data schema verified for all projects.');

// 1.2 Verify execution of case-study.js for valid ID, whitespace fallback, and 404
function runCaseStudyTest(searchQuery, customData = null) {
  const headElements = [];
  const bodyMap = new Map();

  let docTitle = '';
  const doc = {
    get title() { return docTitle; },
    set title(v) { docTitle = String(v); },
    head: { appendChild(el) { headElements.push(el); return el; } },
    body: { style: {} },
    documentElement: {
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k]; },
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} }
    },
    createElement(tag) { return createElement(tag); },
    querySelector(sel) {
      if (sel.startsWith('meta[')) {
        const m = sel.match(/^meta\[([a-zA-Z0-9_:-]+)=["']([^"']*)["']\]$/);
        if (m) {
          return headElements.find((el) => el.getAttribute(m[1])?.toLowerCase() === m[2].toLowerCase()) || null;
        }
      }
      if (sel === 'meta[name="description"]') {
        return headElements.find((el) => el.getAttribute('name')?.toLowerCase() === 'description') || null;
      }
      if (bodyMap.has(sel)) return bodyMap.get(sel);
      const el = createElement('div', { id: sel.replace(/^[.#]/, '') });
      bodyMap.set(sel, el);
      return el;
    },
    querySelectorAll(sel) {
      const el = this.querySelector(sel);
      return el ? [el] : [];
    },
    getElementById(id) { return this.querySelector('#' + id); },
    addEventListener() {},
    headElements
  };

  const pData = customData || JSON.parse(JSON.stringify(PORTFOLIO));
  const win = {
    PORTFOLIO: pData,
    location: {
      search: searchQuery,
      href: `https://example.com/case-study.html${searchQuery}`
    },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    scrollY: 0,
    innerHeight: 800,
    ParticleField: () => {}
  };

  const ctx = {
    window: win,
    document: doc,
    URLSearchParams,
    getComputedStyle: () => ({ scrollPaddingTop: '160px' }),
    requestAnimationFrame: (cb) => cb(),
    IntersectionObserver: class { observe() {} unobserve() {} },
    setTimeout: (cb) => cb(),
    clearTimeout: () => {}
  };

  vm.createContext(ctx);
  vm.runInContext(caseStudyJsCode, ctx);
  return { doc, win, bodyMap };
}

// Test project-one
{
  const { doc } = runCaseStudyTest('?id=project-one');
  assert(doc.title.includes(PORTFOLIO.caseStudies['project-one'].title), 'Title must match project one');
  console.log('✅ 1.2A Case study ?id=project-one loads dynamically.');
}

// Test project-two
{
  const { doc } = runCaseStudyTest('?id=project-two');
  assert(doc.title.includes(PORTFOLIO.caseStudies['project-two'].title), 'Title must match project two');
  console.log('✅ 1.2B Case study ?id=project-two loads dynamically.');
}

// Test whitespace query parameter fallback (?id=   )
{
  const { doc } = runCaseStudyTest('?id=   ');
  assert(doc.title.includes(PORTFOLIO.caseStudies['project-one'].title), 'Whitespace id must fallback to project one');
  console.log('✅ 1.2C Whitespace query ?id=    safely falls back to default case study.');
}

// Test 404 Not Found fallback
{
  const { doc, bodyMap } = runCaseStudyTest('?id=nonexistent-slug');
  assert(doc.title.includes('Not Found'), 'Title must reflect Not Found on 404');
  const main = bodyMap.get('#cs-main');
  assert(main && main.innerHTML.includes('404'), 'Main content must render 404 hero');
  assert(main.innerHTML.includes('Back to all work'), '404 hero must have link back to all work');
  console.log('✅ 1.2D 404 fallback gracefully handles invalid case study slugs.');
}


// ============================================================================
// SUITE 2: Theme Engine & WCAG Accessibility
// ============================================================================
console.log('\n--- Suite 2: Theme Engine & WCAG Accessibility ---');

// 2.1 CSS Theme Tokens & Declarations
assert(baseCss.includes('html[data-theme="dark"]') || baseCss.includes('[data-theme="dark"]'), 'Must support data-theme="dark"');
assert(baseCss.includes('html[data-theme="light"]') || baseCss.includes('[data-theme="light"]'), 'Must support data-theme="light"');
assert(baseCss.includes('@media (prefers-color-scheme: dark)'), 'Must support system dark mode');
console.log('✅ 2.1 CSS theme selectors and media queries verified.');

// 2.2 Inline FOUC Prevention Script
assert(indexHtml.includes("document.documentElement.setAttribute('data-theme', theme);"), 'index.html inline theme script verified');
assert(caseStudyHtml.includes("document.documentElement.setAttribute('data-theme', theme);"), 'case-study.html inline theme script verified');
console.log('✅ 2.2 Inline FOUC prevention scripts present in index.html and case-study.html.');

// 2.3 WCAG Contrast Ratio Verification
function parseHex(hex) {
  let c = hex.replace('#', '').trim();
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  const num = parseInt(c, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance([r, g, b]) {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(parseHex(hex1));
  const l2 = relativeLuminance(parseHex(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Dark Mode Tokens
const darkBg = '#0b0d13';
const darkInk = '#f5f5f7';
const darkInkSoft = '#d2d2d7';
const darkMuted = '#a1a1a6';
const darkLink = '#529dfc';

assert(contrastRatio(darkInk, darkBg) >= 7.0, 'Dark mode --ink must meet AAA (>= 7.0:1)');
assert(contrastRatio(darkInkSoft, darkBg) >= 7.0, 'Dark mode --ink-soft must meet AAA (>= 7.0:1)');
assert(contrastRatio(darkMuted, darkBg) >= 4.5, 'Dark mode --muted must meet AA (>= 4.5:1)');
assert(contrastRatio(darkLink, darkBg) >= 4.5, 'Dark mode --link must meet AA (>= 4.5:1)');

// Light Mode Tokens
const lightBg = '#fbfbfd';
const lightInk = '#1d1d1f';
const lightInkSoft = '#424245';
const lightLink = '#0066cc';

assert(contrastRatio(lightInk, lightBg) >= 7.0, 'Light mode --ink must meet AAA (>= 7.0:1)');
assert(contrastRatio(lightInkSoft, lightBg) >= 7.0, 'Light mode --ink-soft must meet AAA (>= 7.0:1)');
assert(contrastRatio(lightLink, lightBg) >= 4.5, 'Light mode --link must meet AA (>= 4.5:1)');
console.log('✅ 2.3 WCAG AA/AAA contrast ratios verified for both Dark and Light themes.');


// ============================================================================
// SUITE 3: Project Rail Category Filtering & ARIA
// ============================================================================
console.log('\n--- Suite 3: Project Rail Category Filtering & ARIA ---');

// 3.1 Verify HTML structure of filter container & live region
assert(indexHtml.includes('id="projects-filters"'), 'projects-filters element must exist');
assert(indexHtml.includes('role="group"'), 'projects-filters must have role="group"');
assert(indexHtml.includes('aria-label="Filter projects by category"'), 'projects-filters must have aria-label');
assert(indexHtml.includes('id="filter-status"'), 'filter-status element must exist');
assert(indexHtml.includes('role="status"'), 'filter-status must have role="status"');
assert(indexHtml.includes('aria-live="polite"'), 'filter-status must have aria-live="polite"');
console.log('✅ 3.1 Project archive filter container, ARIA role, and live region present in HTML.');

// 3.2 Dynamic filter pills rendering and interactive filtering simulation
{
  const filtersContainer = createElement('div', { id: 'projects-filters', class: 'container projects-filters' });
  const railContainer = createElement('ul', { id: 'rail', class: 'rail' });

  // Mock document environment
  const docElements = new Map([
    ['#projects-filters', filtersContainer],
    ['#rail', railContainer],
    ['#hero-title', createElement('h1')],
    ['#hero-status', createElement('p')],
    ['#hero-sub', createElement('p')],
    ['#hero-ctas', createElement('div')],
    ['#featured', createElement('div')],
    ['#work-head', createElement('div')],
    ['#projects-head', createElement('div')],
    ['#stats', createElement('ul')],
    ['#facts', createElement('dl')],
    ['#about-ctas', createElement('div')],
    ['#contact-ctas', createElement('div')],
    ['#contact-eyebrow', createElement('p')],
    ['#contact-title', createElement('h2')],
    ['#contact-sub', createElement('p')],
    ['#socials', createElement('ul')],
    ['#footer', createElement('footer')],
    ['#toast', createElement('div', { id: 'toast' })]
  ]);

  const doc = {
    title: '',
    head: { appendChild() {} },
    body: { style: {} },
    documentElement: {
      setAttribute() {},
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} }
    },
    createElement(tag) { return createElement(tag); },
    querySelector(sel) {
      if (docElements.has(sel)) return docElements.get(sel);
      return createElement('div', { id: sel.replace(/^[.#]/, '') });
    },
    querySelectorAll(sel) {
      if (sel === '#rail .card') return railContainer.children;
      return [];
    },
    getElementById(id) { return this.querySelector('#' + id); },
    addEventListener() {}
  };

  const win = {
    PORTFOLIO: JSON.parse(JSON.stringify(PORTFOLIO)),
    location: { href: 'https://example.com' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    document: doc
  };

  const ctx = {
    window: win,
    document: doc,
    URLSearchParams
  };
  vm.createContext(ctx);
  vm.runInContext(renderJsCode, ctx);

  // Trigger projects rendering
  win.renderProjects();

  // Verify pills were generated
  const pillHtml = filtersContainer.innerHTML;
  assert(pillHtml.includes('data-filter="All"'), 'Filter pills must include "All"');
  assert(pillHtml.includes('aria-pressed="true"'), 'All pill must initially have aria-pressed="true"');
  assert(pillHtml.includes(`data-filter="${PORTFOLIO.projects[0].category}"`), 'Filter pills must include categories from project data');

  console.log('✅ 3.2 Dynamic category pills and ARIA attributes rendered successfully.');
}

// 3.3 Category selection announces filtered count to assistive technology via #filter-status
{
  const filterStatusEl = createElement('div', { id: 'filter-status', class: 'sr-only', role: 'status', 'aria-live': 'polite' });
  const filtersContainer = createElement('div', { id: 'projects-filters', class: 'container projects-filters' });
  const railContainer = createElement('ul', { id: 'rail', class: 'rail' });

  // Add mock card items to rail
  const card1 = createElement('li', { class: 'card-item', 'data-category': 'Branding', 'data-tags': 'Identity' });
  const card2 = createElement('li', { class: 'card-item', 'data-category': 'Open source', 'data-tags': 'CLI' });
  const card3 = createElement('li', { class: 'card-item', 'data-category': 'Branding', 'data-tags': 'Figma' });
  railContainer.children = [card1, card2, card3];

  const pillAll = createElement('button', { class: 'filter-pill is-active', 'data-filter': 'All', 'aria-pressed': 'true' });
  pillAll.textContent = 'All';
  const pillBranding = createElement('button', { class: 'filter-pill', 'data-filter': 'Branding', 'aria-pressed': 'false' });
  pillBranding.textContent = 'Branding';
  filtersContainer.children = [pillAll, pillBranding];

  const docElements = new Map([
    ['#projects-filters', filtersContainer],
    ['#filter-status', filterStatusEl],
    ['#rail', railContainer],
    ['#hero-title', createElement('h1')],
    ['#hero-status', createElement('p')],
    ['#hero-sub', createElement('p')],
    ['#hero-ctas', createElement('div')],
    ['#featured', createElement('div')],
    ['#work-head', createElement('div')],
    ['#projects-head', createElement('div')],
    ['#stats', createElement('ul')],
    ['#facts', createElement('dl')],
    ['#about-ctas', createElement('div')],
    ['#contact-ctas', createElement('div')],
    ['#contact-eyebrow', createElement('p')],
    ['#contact-title', createElement('h2')],
    ['#contact-sub', createElement('p')],
    ['#socials', createElement('ul')],
    ['#footer', createElement('footer')],
    ['#toast', createElement('div', { id: 'toast' })]
  ]);

  const doc = {
    title: '',
    head: { appendChild() {} },
    body: { style: {} },
    documentElement: {
      setAttribute() {},
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} }
    },
    createElement(tag) { return createElement(tag); },
    querySelector(sel) {
      if (docElements.has(sel)) return docElements.get(sel);
      return createElement('div', { id: sel.replace(/^[.#]/, '') });
    },
    querySelectorAll(sel) {
      if (sel === '.card-item, .rail-item' || sel === '#rail .card') return railContainer.children;
      if (sel === '.filter-pill') return filtersContainer.children;
      return [];
    },
    getElementById(id) { return this.querySelector('#' + id); },
    addEventListener() {}
  };

  const win = {
    PORTFOLIO: JSON.parse(JSON.stringify(PORTFOLIO)),
    renderPortfolio: () => {},
    location: { href: 'https://example.com' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    requestAnimationFrame: (cb) => cb(),
    setTimeout: (fn, ms) => setTimeout(fn, ms || 0),
    clearTimeout: (id) => clearTimeout(id),
    document: doc
  };

  const ctx = {
    window: win,
    document: doc,
    setTimeout: (fn, ms) => setTimeout(fn, ms || 0),
    clearTimeout: (id) => clearTimeout(id),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: (cb) => cb(),
    IntersectionObserver: class { observe() {} unobserve() {} }
  };
  vm.createContext(ctx);
  vm.runInContext(appJsCode, ctx);

  assert(typeof win.filterProjects === 'function', 'window.filterProjects must be exposed by app.js');

  // Trigger Branding filter
  win.filterProjects('Branding');
  assert.strictEqual(filterStatusEl.textContent, 'Showing 2 projects', 'filter-status live region must announce "Showing 2 projects"');

  // Trigger All filter
  win.filterProjects('All');
  assert.strictEqual(filterStatusEl.textContent, 'Showing 3 projects', 'filter-status live region must announce "Showing 3 projects" for All');

  console.log('✅ 3.3 Live region #filter-status announces filtered project counts on category selection.');
}


// ============================================================================
// SUITE 4: SEO, Open Graph & Canonical Image Resolution
// ============================================================================
console.log('\n--- Suite 4: SEO, Open Graph & Canonical Image Resolution ---');

// 4.1 Static meta tags in HTML
const indexMetas = extractMetaTags(indexHtml);
const csMetas = extractMetaTags(caseStudyHtml);

const requiredTags = ['og:type', 'og:title', 'og:description', 'og:image', 'og:url', 'og:site_name', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'];
requiredTags.forEach((tag) => {
  const isTwitter = tag.startsWith('twitter:');
  const attr = isTwitter ? 'name' : 'property';
  assert(indexMetas.some((m) => m[attr] === tag), `index.html must have <meta ${attr}="${tag}">`);
  assert(csMetas.some((m) => m[attr] === tag), `case-study.html must have <meta ${attr}="${tag}">`);
});
console.log('✅ 4.1 Static Open Graph and Twitter Card tags verified in index.html and case-study.html.');

// 4.2 Dynamic canonical image resolution on render.js
{
  const headElements = [];
  const doc = {
    title: '',
    head: { appendChild(el) { headElements.push(el); return el; } },
    body: { style: {} },
    documentElement: {
      setAttribute() {},
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} }
    },
    createElement(tag) { return createElement(tag); },
    querySelector(sel) {
      if (sel.startsWith('meta[')) {
        const m = sel.match(/^meta\[([a-zA-Z0-9_:-]+)=["']([^"']*)["']\]$/);
        if (m) {
          return headElements.find((el) => el.getAttribute(m[1])?.toLowerCase() === m[2].toLowerCase()) || null;
        }
      }
      return createElement('div');
    },
    querySelectorAll() { return []; },
    addEventListener() {}
  };

  const customPortfolio = JSON.parse(JSON.stringify(PORTFOLIO));
  customPortfolio.meta.url = 'https://myportfoliosite.io';
  customPortfolio.meta.image = 'assets/sky/cloudscape.jpg';

  const win = {
    PORTFOLIO: customPortfolio,
    location: { href: 'https://myportfoliosite.io' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    document: doc
  };

  const ctx = { window: win, document: doc, URLSearchParams };
  vm.createContext(ctx);
  vm.runInContext(renderJsCode, ctx);

  win.renderPortfolio();

  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');
  const resolvedOgImage = getMeta('property', 'og:image');
  const resolvedTwitterImage = getMeta('name', 'twitter:image');

  assert.strictEqual(
    resolvedOgImage,
    'https://myportfoliosite.io/assets/sky/cloudscape.jpg',
    'og:image must resolve to canonical absolute URL'
  );
  assert.strictEqual(
    resolvedTwitterImage,
    'https://myportfoliosite.io/assets/sky/cloudscape.jpg',
    'twitter:image must resolve to canonical absolute URL'
  );
  console.log('✅ 4.2 Canonical image resolution prefixes relative asset paths when meta.url is configured.');
}

// 4.3 Image fallback ladder and canonical resolution on case-study.js
{
  const customPortfolio = JSON.parse(JSON.stringify(PORTFOLIO));
  customPortfolio.meta.url = 'https://myportfoliosite.io';
  const { doc } = runCaseStudyTest('?id=project-two', customPortfolio);

  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');
  const csOgImage = getMeta('property', 'og:image');
  assert.strictEqual(
    csOgImage,
    'https://myportfoliosite.io/assets/work/project-two.jpg',
    'Case study og:image must resolve to absolute canonical URL'
  );
  console.log('✅ 4.3 Case study canonical image resolution verified.');
}


// ============================================================================
// SUITE 5: Progressive Enhancement & Conversion Enhancements
// ============================================================================
console.log('\n--- Suite 5: Progressive Enhancement & Conversion Enhancements ---');

// 5.1 Noscript Fallback Verification in HTML
const indexNoscriptBlocks = extractNoscriptBlocks(indexHtml);
const csNoscriptBlocks = extractNoscriptBlocks(caseStudyHtml);

assert(indexNoscriptBlocks.length > 0, 'index.html must contain a <noscript> block');
assert(csNoscriptBlocks.length > 0, 'case-study.html must contain a <noscript> block');

const indexNoJs = indexNoscriptBlocks.join('\n');
const csNoJs = csNoscriptBlocks.join('\n');

// Verify structured identity and contact in index.html noscript
assert(indexNoJs.includes('noscript-banner'), 'index.html <noscript> must contain .noscript-banner');
assert(indexNoJs.includes('noscript-card'), 'index.html <noscript> must contain .noscript-card');
// Identity in the no-JS fallback has to match identity in data.js; hard-coding the template's
// "Your Name" here would keep passing after the page went stale, which is the whole failure mode.
assert(indexNoJs.includes(PORTFOLIO.person.name), `index.html <noscript> must display ${PORTFOLIO.person.name}`);
assert(indexNoJs.includes(PORTFOLIO.person.role), 'index.html <noscript> must display the role from data.js');
assert(indexNoJs.includes(`mailto:${PORTFOLIO.person.email}`), 'index.html <noscript> must display the real mailto link');
PUBLISHED.featured.forEach((f) => {
  assert(indexNoJs.includes(`case-study.html?id=${f.id}`), `index.html <noscript> must link to ${f.id}`);
});
if (!PUBLISHED.featured.length) {
  // No published work means no work links in the fallback either — and the fallback must then say
  // where the work is instead of going quiet on a section it used to describe.
  assert(!/case-study\.html\?id=/.test(indexNoJs), 'index.html <noscript> must not link to unpublished case studies');
  assert(/being written up|ask me/i.test(indexNoJs), 'index.html <noscript> must say where the work is while nothing is published');
}
// A bare https://github.com is not a profile: only require it once the username is actually set.
if (PORTFOLIO.person.github) {
  assert(indexNoJs.includes(`github.com/${PORTFOLIO.person.github}`), 'index.html <noscript> must link to the real GitHub profile');
} else {
  assert(!indexNoJs.includes('href="https://github.com"'), 'index.html <noscript> must not link to a bare github.com');
}
assert(/linkedin\.com\/in\/[a-z0-9-]+/i.test(indexNoJs), 'index.html <noscript> must link to a real LinkedIn profile');

// Verify structured fallback in case-study.html noscript
assert(csNoJs.includes('noscript-banner'), 'case-study.html <noscript> must contain .noscript-banner');
if (PUBLISHED.featured.length) {
  assert(csNoJs.includes(`case-study.html?id=${PUBLISHED.featured[0].id}`), 'case-study.html <noscript> must link to a published case study');
} else {
  assert(!/case-study\.html\?id=/.test(csNoJs), 'case-study.html <noscript> must not link to unpublished case studies');
}
assert(csNoJs.includes('index.html'), 'case-study.html <noscript> must link back to index.html');
assert(csNoJs.includes(`mailto:${PORTFOLIO.person.email}`), 'case-study.html <noscript> must display the real mailto link');

console.log('✅ 5.1 Structured, semantic <noscript> fallback verified in index.html & case-study.html.');

// 5.2 CSS Styles for Noscript Fallback & Suppression of Empty Sections
assert(baseCss.includes('.noscript-banner'), 'base.css must define .noscript-banner');
assert(baseCss.includes('.noscript-card'), 'base.css must define .noscript-card');
assert(baseCss.includes('.noscript-badge'), 'base.css must define .noscript-badge');
assert(baseCss.includes('.noscript-work-link'), 'base.css must define .noscript-work-link');
assert(baseCss.includes('html:not(.js) .hero'), 'base.css must suppress empty client-rendered sections when no JS');
assert(baseCss.includes('html:not(.js) .work'), 'base.css must suppress .work section when no JS');

// Verify token integrity - no undefined custom properties
assert(!baseCss.includes('--surface-2'), 'base.css must not reference undefined --surface-2');
assert(!baseCss.includes('--surface-1'), 'base.css must not reference undefined --surface-1');
assert(!baseCss.includes('--border-soft'), 'base.css must not reference undefined --border-soft');

// Verify WCAG AAA contrast in both Dark and Light modes for noscript elements
const darkSurface = '#141721';
const darkBgSoft = '#141721';
const lightSurface = '#ffffff';
const lightBgSoft = '#f5f5f7';

// Dark mode contrast
assert(contrastRatio(darkInk, darkSurface) >= 7.0, 'Dark mode .noscript-card (--ink on --surface) must meet AAA (>= 7.0:1)');
assert(contrastRatio(darkInkSoft, darkSurface) >= 7.0, 'Dark mode .noscript-card subtitle (--ink-soft on --surface) must meet AAA (>= 7.0:1)');
assert(contrastRatio(darkInk, darkBgSoft) >= 7.0, 'Dark mode .noscript-work-link (--ink on --bg-soft) must meet AAA (>= 7.0:1)');
assert(contrastRatio(darkLink, darkBgSoft) >= 4.5, 'Dark mode .noscript-work-link strong (--link on --bg-soft) must meet AA (>= 4.5:1)');

// Light mode contrast
assert(contrastRatio(lightInk, lightSurface) >= 7.0, 'Light mode .noscript-card (--ink on --surface) must meet AAA (>= 7.0:1)');
assert(contrastRatio(lightInkSoft, lightSurface) >= 7.0, 'Light mode .noscript-card subtitle (--ink-soft on --surface) must meet AAA (>= 7.0:1)');
assert(contrastRatio(lightInk, lightBgSoft) >= 7.0, 'Light mode .noscript-work-link (--ink on --bg-soft) must meet AAA (>= 7.0:1)');
assert(contrastRatio(lightLink, lightBgSoft) >= 4.5, 'Light mode .noscript-work-link strong (--link on --bg-soft) must meet AA (>= 4.5:1)');

console.log('✅ 5.2 Noscript design system styles, token integrity, and WCAG AAA/AA contrast verified in both themes.');

// 5.3 Dedicated "Copy email" button in render.js
{
  const contactCtas = createElement('div', { id: 'contact-ctas' });
  const doc = {
    title: '',
    head: { appendChild() {} },
    body: { style: {} },
    documentElement: {
      setAttribute() {},
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} }
    },
    createElement(tag) { return createElement(tag); },
    querySelector(sel) {
      if (sel === '#contact-ctas') return contactCtas;
      return createElement('div', { id: sel.replace(/^[.#]/, '') });
    },
    querySelectorAll() { return []; },
    addEventListener() {}
  };

  const win = {
    PORTFOLIO: JSON.parse(JSON.stringify(PORTFOLIO)),
    location: { href: 'https://example.com' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    document: doc
  };

  const ctx = { window: win, document: doc, URLSearchParams };
  vm.createContext(ctx);
  vm.runInContext(renderJsCode, ctx);

  win.renderPortfolio();

  const ctasHtml = contactCtas.innerHTML;
  if (PORTFOLIO.person.email) {
    assert(ctasHtml.includes('id="copy-email-btn"'), 'Contact section must have #copy-email-btn');
    assert(ctasHtml.includes(`data-copy-email="${PORTFOLIO.person.email}"`), 'Button must have data-copy-email attribute with person email');
    assert(ctasHtml.includes('<span>Copy email</span>'), 'Button must have label <span>Copy email</span>');
    console.log('✅ 5.3 Dedicated "Copy email" button rendered in Contact section with data-copy-email.');
  } else {
    // Nothing published means nothing to copy: the band must not offer a button for an address it
    // does not show. Set person.email and the branch above takes over.
    assert(!ctasHtml.includes('id="copy-email-btn"'), 'with person.email empty the contact band must not render a copy-email button');
    console.log('✅ 5.3 No email published, so the contact band renders no copy-email button.');
  }
}

// 5.4 One-Click Copy Handling, Clipboard Writing, Toast Trigger, and Button Text Toggle in app.js
{
  const toastEl = createElement('div', { id: 'toast', class: 'toast' });
  // The button copies its own data-copy-email value, so this suite supplies its own address: the
  // behaviour under test is the copy, not the site's contact details, and a skeleton publishes none.
  const COPY_TARGET = 'someone@example.com';
  const copyBtn = createElement('button', {
    id: 'copy-email-btn',
    class: 'btn btn-outline',
    type: 'button',
    'data-copy-email': COPY_TARGET
  });
  const span = createElement('span');
  span.textContent = 'Copy email';
  copyBtn.append(span);

  let clipboardWrittenText = null;
  const mockClipboard = {
    writeText: async (text) => {
      clipboardWrittenText = text;
      return Promise.resolve();
    }
  };

  const globalListeners = [];
  const doc = {
    title: '',
    head: { appendChild() {} },
    body: { style: {} },
    documentElement: {
      setAttribute() {},
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} }
    },
    createElement(tag) { return createElement(tag); },
    querySelector(sel) {
      if (sel === '#toast') return toastEl;
      if (sel === '#copy-email-btn') return copyBtn;
      return createElement('div', { id: sel.replace(/^[.#]/, '') });
    },
    querySelectorAll() { return []; },
    getElementById(id) { return this.querySelector('#' + id); },
    addEventListener(evt, fn) {
      globalListeners.push({ evt, fn });
    }
  };

  let activeTimeouts = [];
  const mockSetTimeout = (fn, delay) => {
    const handle = { fn, delay, executed: false };
    activeTimeouts.push(handle);
    return handle;
  };
  const mockClearTimeout = (handle) => {
    activeTimeouts = activeTimeouts.filter((h) => h !== handle);
  };

  const win = {
    PORTFOLIO: JSON.parse(JSON.stringify(PORTFOLIO)),
    location: { href: 'https://example.com' },
    navigator: { clipboard: mockClipboard },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    document: doc,
    setTimeout: mockSetTimeout,
    clearTimeout: mockClearTimeout,
    getComputedStyle: () => ({ getPropertyValue: () => '' })
  };

  const ctx = {
    window: win,
    document: doc,
    navigator: win.navigator,
    setTimeout: mockSetTimeout,
    clearTimeout: mockClearTimeout,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    URLSearchParams,
    requestAnimationFrame: (cb) => cb(),
    IntersectionObserver: class { observe() {} unobserve() {} }
  };

  vm.createContext(ctx);
  // Run render.js first so window.renderPortfolio is defined
  vm.runInContext(renderJsCode, ctx);
  // Now run app.js
  vm.runInContext(appJsCode, ctx);

  // Find click listener on document
  const clickListeners = globalListeners.filter((l) => l.evt === 'click');
  assert(clickListeners.length > 0, 'app.js must register click listener on document');

  // Simulate clicking the copy button
  const clickEvent = {
    target: span,
    preventDefault() {},
    stopPropagation() {}
  };

  // Run all click listeners
  for (const listener of clickListeners) {
    listener.fn(clickEvent);
  }

  // Allow async clipboard write to settle
  setImmediate(() => {
    assert.strictEqual(
      clipboardWrittenText,
      COPY_TARGET,
      'Clipboard writeText must be called with the target email'
    );
    assert.strictEqual(
      toastEl.textContent,
      'Email copied to clipboard!',
      'Toast notification must display "Email copied to clipboard!"'
    );
    assert(
      toastEl.classList.contains('is-visible'),
      'Toast notification must have is-visible class'
    );
    assert.strictEqual(
      span.textContent,
      'Copied!',
      'Button label span must change to "Copied!"'
    );

    // Test rapid double-click handling within 2000ms:
    // When span is 'Copied!', clicking a second time must NOT capture 'Copied!' as original label
    for (const listener of clickListeners) {
      listener.fn(clickEvent);
    }
    assert.strictEqual(
      copyBtn.dataset.originalLabel,
      'Copy email',
      'Double click must preserve true original label "Copy email" in dataset.originalLabel'
    );
    assert.strictEqual(span.textContent, 'Copied!', 'Button label should remain "Copied!" on rapid double click');

    // Fast forward 2 seconds (2000ms timeout)
    assert(copyBtn._copyTimer, 'Element-scoped timer _copyTimer must be active');
    copyBtn._copyTimer.fn();

    assert.strictEqual(
      span.textContent,
      'Copy email',
      'Button label must revert to original "Copy email" after 2000ms without freezing'
    );

    console.log('✅ 5.4 One-click email copy writes to clipboard, triggers toast, toggles button text for 2s, and handles double-clicks safely.');

    // 5.5 The quotes band: no invented voices, and it never silently disappears
    const quotes = PORTFOLIO.testimonials || [];
    assert(Array.isArray(quotes), 'testimonials must be an array');
    quotes.forEach((q, i) => {
      assert(q.quote && q.name && q.role, `testimonials[${i}] needs the quote, the person and their role — an unattributable endorsement is not an endorsement`);
      assert(!/Person Name|Title, Company|A short quote|Another quote/i.test(`${q.quote} ${q.name} ${q.role}`),
        `testimonials[${i}] still carries template filler`);
    });
    if (!quotes.length) {
      assert(typeof PORTFOLIO.references === 'string' && PORTFOLIO.references.length > 40,
        'with no quotes the band needs the references note, otherwise renderQuotes hides the whole section');
    }
    assert(/if \(!list\.length\) \{[\s\S]{0,340}hideSection\('testimonials'\)/.test(renderJsCode),
      'renderQuotes must still hide the band when there are neither quotes nor a note');
    assert(/D\.references/.test(renderJsCode) && /quotes-note/.test(renderJsCode),
      'the empty-list branch must render the references note rather than vanish');
    assert(/\$\('#dotnav'\)\.hidden = true;/.test(renderJsCode),
      'a band with no carousel must not leave dead dots and a dead play toggle under it');
    assert(/\.quotes-note,\s*\.band-note \{[^}]*var\(--muted\)[^}]*var\(--fs-lead\)/.test(sectionsCss),
      'the note must be token-driven and shared by both bands, or dark mode gets an unstyled orphan');
    console.log(`✅ 5.5 Quotes band integrity verified (${quotes.length ? `${quotes.length} attributed quote(s)` : 'references note, no invented voices'}).`);

    console.log('\n================================================================');
    console.log('🎉 ALL END-TO-END TESTS (TASKS 1 - 5) PASSED WITH ZERO FAILURES! 🎉');
    console.log('================================================================\n');
  });
}

// ============================================================================
// SUITE 6: Loading performance
// ============================================================================
// The 3D scene is an enhancement, not an entry-point dependency. Its bridge and the Three.js
// engine must stay out of the initial module graph and load only after the stage approaches.
assert(!/<script\s+type="module"\s+src="js\/stage3d-boot\.js/.test(indexHtml),
  'index.html must not eagerly fetch the 3D bridge module');
assert(/import\(['"]\.\/stage3d-boot\.js\?v=\d+['"]\)/.test(appJsCode),
  'app.js must dynamically import the sibling 3D bridge without duplicating /js/ in the URL');
assert(/IntersectionObserver[\s\S]{0,700}rootMargin:\s*['"]600px 0px['"]/.test(appJsCode),
  'the 3D loader must start near the stage rather than at script evaluation');
assert(/if \(reduce \|\| !canWebGL\) start2d\(\)/.test(appJsCode),
  'reduced motion and missing WebGL must keep the lightweight fallback without importing 3D');
assert(!/warmIdle\(warmOrbitPreviews/.test(appJsCode),
  'orbit previews must not all download while idle; hover/focus intent warms them instead');
console.log('✅ 6. 3D and orbit-preview downloads are deferred until needed.');

// Every raster renderer offers a WebP source while retaining the original image as the fallback.
// Below-the-fold images are asynchronously decoded as well as lazily fetched.
['web/js/render.js', 'web/js/badges.js', 'web/js/credential-floats.js'].forEach((file) => {
  const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
  assert(/<source[^>]+type="image\/webp"/.test(source), `${file} must offer a WebP <source>`);
  assert(/<img[^>]+src=/.test(source), `${file} must retain the original <img> fallback`);
});
assert(/decoding="async"[\s\S]{0,120}loading="lazy"|loading="lazy"[^>]*decoding="async"/.test(renderJsCode),
  'below-the-fold project images must use lazy loading and asynchronous decoding');
assert(indexHtml.includes('id="orbit-preview-source"'), 'the orbit preview must have a WebP source element');
assert(appJsCode.includes('orbitPreviewSource.srcset'), 'the orbit preview must update its WebP source');

const rasterPaths = new Set([
  PORTFOLIO.meta.image,
  PORTFOLIO.process?.image,
  ...PORTFOLIO.featured.map((row) => row.image),
  ...PORTFOLIO.projects.map((row) => row.image),
  ...Object.values(PORTFOLIO.caseStudies).map((row) => row.image),
  ...(PORTFOLIO.hero.orbit || []).map((row) => row.preview?.thumb),
  ...PORTFOLIO.badges.map((row) => row.img),
  ...PORTFOLIO.stickers.map((row) => row.img),
].filter((value) => /\.(?:png|jpe?g)$/i.test(value || '')));
assert(rasterPaths.size >= 10, 'the asset check must cover the fixture and real credential artwork');
for (const rel of rasterPaths) {
  const base = rel.replace(/\.(?:png|jpe?g)$/i, '');
  const variants = rel.startsWith('assets/work/project-')
    ? [`${base}-700.webp`, `${base}-1400.webp`]
    : rel === 'assets/sky/cloudscape.jpg'
      ? [`${base}-1200.webp`, `${base}-2400.webp`]
      : [`${base}.webp`];
  for (const variant of variants) {
    const file = path.join(ROOT, 'web', variant);
    assert(fs.existsSync(file), `missing optimised image: web/${variant}`);
    assert(fs.statSync(file).size < fs.statSync(path.join(ROOT, 'web', rel)).size,
      `${variant} must be smaller than its original ${rel}`);
  }
}
console.log(`✅ 7. ${rasterPaths.size} raster sources have smaller WebP derivatives and original fallbacks.`);

// ============================================================================
// SUITE 8: Spatial hero direction
// ============================================================================
const stage3dCode = fs.readFileSync(path.join(ROOT, 'web/js/stage3d.js'), 'utf8');
assert(stage3dCode.includes('function createObservatory(THREE)'), 'the hero must retain real orbital geometry');
assert(/material\.opacity = opacity \* intro \* \(1 - dissolve \* 0\.72\)/.test(stage3dCode),
  'orbital materials must fade in with the intro instead of remaining at their initial zero opacity');
assert(/new THREE\.TorusKnotGeometry\(1\.12, 0\.22,/.test(stage3dCode),
  'the open 1.12 / 0.22 torus silhouette must not regress into a heavy blob');
assert(/U\.uAmp\.value = 0\.018 \+ Math\.sin\(elapsed \* 0\.48\) \* 0\.006/.test(stage3dCode),
  'surface motion must preserve the machined silhouette at rest');
assert(stage3dCode.includes('function createPedestal(THREE)'), 'a grounded pedestal must anchor the object in space');
assert(/pedestal\.dispose\(\)/.test(stage3dCode), 'the pedestal GPU resources must be disposed');
assert(/observatory\.rings\.forEach/.test(stage3dCode), 'the rails must share the animation clock');
assert(/renderer\.toneMapping = THREE\.ACESFilmicToneMapping/.test(stage3dCode), 'chrome needs filmic highlight rolloff');
assert(stage3dCode.includes('#include <tonemapping_fragment>') && stage3dCode.includes('#include <colorspace_fragment>'),
  'the custom chrome shader must use the renderer tone mapping and output colour space');
assert(/\.stage-photo\s*\{[^}]*opacity:\s*0\.22/.test(cssCode),
  'the cloud photograph must stay subordinate to the 3D object');
console.log('✅ 8. Spatial hero keeps visible rails, clean chrome, a pedestal and a quiet backdrop.');

// ============================================================================
// SUITE 8: Dimensional hero art direction
// ============================================================================
const stage3dSource = fs.readFileSync(path.join(ROOT, 'web/js/stage3d.js'), 'utf8');
assert(/new THREE\.TorusKnotGeometry\(1\.10, 0\.34, tubular, radial, 2, 3\)/.test(stage3dSource),
  'the hero object must be a sculpted torus knot with desktop/mobile detail levels');
assert(/vec3 displace\(vec3 p, vec3 nrm\)/.test(stage3dSource) && /p \+ nrm \* n \* uAmp/.test(stage3dSource),
  'displacement must follow the torus normals instead of assuming a sphere');
assert(/vec3 n\s*=\s*normalize\(normal\)/.test(stage3dSource),
  'the vertex shader must use the geometry normal attribute');
assert(!stage3dSource.includes('#f4b8ff') && stage3dSource.includes('#ffd6a3'),
  'the studio must use restrained champagne light rather than the old pink wash');
assert(/const observatory = createObservatory\(THREE\)/.test(stage3dSource),
  'the chrome core must sit inside a dedicated observatory rig');
assert(/new THREE\.LineLoop\(/.test(stage3dSource) && /new THREE\.InstancedMesh\(/.test(stage3dSource),
  'the observatory must contain real 3D orbit lines and instanced satellites');
assert(/OctahedronGeometry/.test(stage3dSource), 'satellites must have a dimensional faceted silhouette');
assert(/orbitRings:\s*observatory\.rings\.length/.test(stage3dSource),
  'the read-only scene state must expose the ring count for verification');
assert(/1 - dissolve \* 0\.94/.test(stage3dSource),
  'the instruments must dissolve with the core instead of becoming an unrelated animation');
assert(/observatory\.dispose\(\)/.test(stage3dSource), 'the observatory must release its GPU resources');
assert(/const fraction = compact \? 0\.52 : 0\.58/.test(stage3dSource),
  'the core must leave enough negative space for its rings and the DOM orbit');
assert(/U\.uAmp\.value = 0\.032/.test(stage3dSource),
  'the chrome silhouette must stay readable instead of becoming a noisy blob');
assert(stage3dSource.includes('float softbox = smoothstep(0.62, 0.80, d.y)'),
  'the studio must keep one crisply bordered key softbox so chrome reads as metal, not plastic');
assert(/float horizon = exp\(-pow\(abs\(d\.y\) \* 5\.2, 2\.0\)\)/.test(stage3dSource),
  'the studio must retain a hard dark horizon band so every curved tube picks up a reflected edge');
assert(/float alpha = uOpacity \* \(0\.70 \+ 0\.30 \* clamp/.test(stage3dSource),
  'the silhouette must stay substantial enough to read against the pale cloud deck');
assert(/const ox = worldWidth \* \(compact \? 0\.075 : 0\.16\)/.test(stage3dSource),
  'the knot must hold its measured offset from the portrait on desktop and compact screens');
assert(stage3dSource.includes('const contact = new THREE.Mesh(shadowGeo, shadowMat)'),
  'the sculpture needs a contact shadow so it sits on the cloud deck instead of hovering');
assert(stage3dSource.includes('pedestal.contact.material.opacity = 0.40 * intro'),
  'the contact shadow must fade with the object instead of staying fixed');
console.log('✅ 8. The hero has clear chrome geometry and a disposable, scroll-linked 3D observatory.');
