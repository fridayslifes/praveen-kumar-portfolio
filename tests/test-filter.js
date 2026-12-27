// Comprehensive automated test suite for Task 3: Interactive Project Archive Filtering
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('🧪 Starting Task 3: Interactive Project Archive Filtering Verification Suite...\n');

const ROOT = path.resolve(__dirname, '..');
const indexHtmlPath = path.join(ROOT, 'web/index.html');
const sectionsCssPath = path.join(ROOT, 'web/css/sections.css');
const dataJsPath = path.join(ROOT, 'web/js/data.js');
const renderJsPath = path.join(ROOT, 'web/js/render.js');
const appJsPath = path.join(ROOT, 'web/js/app.js');

// ============================================================================
// 1. File existence
// ============================================================================
assert(fs.existsSync(indexHtmlPath), 'web/index.html must exist');
assert(fs.existsSync(sectionsCssPath), 'web/css/sections.css must exist');
assert(fs.existsSync(dataJsPath), 'web/js/data.js must exist');
assert(fs.existsSync(renderJsPath), 'web/js/render.js must exist');
assert(fs.existsSync(appJsPath), 'web/js/app.js must exist');
console.log('✅ 1. All required files exist.');

// ============================================================================
// 2. HTML Markup & Structure in web/index.html
// ============================================================================
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

// Check container exists with role="group" and aria-label
assert(
  indexHtml.includes('id="projects-filters"') && indexHtml.includes('class="container projects-filters"'),
  'web/index.html must contain <div class="container projects-filters" id="projects-filters">'
);
assert(
  indexHtml.includes('role="group"'),
  'projects-filters must have role="group"'
);
assert(
  indexHtml.includes('aria-label="Filter projects by category"'),
  'projects-filters must have aria-label="Filter projects by category"'
);

// Verify placement: right between #projects-head and #rail
const headIndex = indexHtml.indexOf('id="projects-head"');
const filterIndex = indexHtml.indexOf('id="projects-filters"');
const statusIndex = indexHtml.indexOf('id="filter-status"');
const railIndex = indexHtml.indexOf('id="rail"');

assert(headIndex !== -1, 'index.html must have #projects-head');
assert(filterIndex !== -1, 'index.html must have #projects-filters');
assert(statusIndex !== -1, 'index.html must have #filter-status');
assert(railIndex !== -1, 'index.html must have #rail');
assert(
  headIndex < filterIndex && filterIndex < statusIndex && statusIndex < railIndex,
  '#projects-filters and #filter-status must be located strictly between #projects-head and #rail'
);

// Verify live region attributes
assert(
  indexHtml.includes('id="filter-status"') && indexHtml.includes('role="status"'),
  '#filter-status must have role="status"'
);
assert(
  indexHtml.includes('aria-live="polite"'),
  '#filter-status must have aria-live="polite"'
);
assert(
  indexHtml.includes('class="sr-only"'),
  '#filter-status must have class="sr-only"'
);

console.log('✅ 2. HTML markup and placement verified.');

// ============================================================================
// 3. CSS Styles in web/css/sections.css
// ============================================================================
const sectionsCss = fs.readFileSync(sectionsCssPath, 'utf8');

// Filter bar and pill classes
assert(sectionsCss.includes('.projects-filters'), 'sections.css must define .projects-filters');
assert(sectionsCss.includes('.filter-pills'), 'sections.css must define .filter-pills');
assert(sectionsCss.includes('.filter-pill'), 'sections.css must define .filter-pill');

// Apple-style design tokens & states
assert(
  sectionsCss.includes('border-radius: var(--radius-pill)') || sectionsCss.includes('var(--radius-pill)'),
  '.filter-pill must use var(--radius-pill)'
);
assert(sectionsCss.includes('.filter-pill:hover'), 'sections.css must define .filter-pill:hover');
assert(sectionsCss.includes('.filter-pill:focus-visible'), 'sections.css must define .filter-pill:focus-visible');
assert(sectionsCss.includes('.filter-pill.is-active') || sectionsCss.includes('.filter-pill[aria-pressed="true"]'), 'sections.css must define active state for .filter-pill');

// Dark theme support
assert(
  sectionsCss.includes('data-theme="dark"') || sectionsCss.includes('prefers-color-scheme: dark'),
  'sections.css must support dark mode for filter pills'
);

// Rail item transitions & filtering styles
assert(
  sectionsCss.includes('.card-item[hidden]') || sectionsCss.includes('.rail-item[hidden]') || sectionsCss.includes('.is-filtered-out'),
  'sections.css must handle hidden / filtered-out rail items'
);
assert(
  sectionsCss.includes('display: none !important') || sectionsCss.includes('display: none'),
  'sections.css must hide filtered out cards'
);
assert(
  sectionsCss.includes('filterFadeIn') || sectionsCss.includes('.is-fade-in'),
  'sections.css must define smooth transition / fade-in for filtered cards'
);

console.log('✅ 3. CSS design tokens, dark mode, and transition styles verified.');

// ============================================================================
// 4. Category Extraction & Dynamic Rendering in web/js/render.js
// ============================================================================
// Create a full DOM environment mock for VM execution
function createTestEnvironment(customProjects = null) {
  const elements = new Map();

  function createMockElement(tagName, id = '', className = '') {
    const classListSet = new Set(className.split(/\s+/).filter(Boolean));
    const attrs = new Map();
    const eventListeners = new Map();

    const el = {
      tagName: tagName.toUpperCase(),
      id,
      nodeType: 1,
      style: {
        setProperty: () => {},
        removeProperty: () => {},
        getPropertyValue: () => '',
      },
      hidden: false,
      scrollWidth: 1200,
      clientWidth: 800,
      scrollLeft: 0,
      scrollTo(opts) {
        if (typeof opts === 'number') this.scrollLeft = opts;
        else if (opts && typeof opts.left === 'number') this.scrollLeft = opts.left;
      },
      scrollBy(opts) {
        if (typeof opts === 'number') this.scrollLeft += opts;
        else if (opts && typeof opts.left === 'number') this.scrollLeft += opts.left;
      },
      getBoundingClientRect() {
        return { width: 300, height: 200, top: 0, left: 0, right: 300, bottom: 200 };
      },
      // A browser detaches this; the mock has no tree, so it only records the call. renderHero
      // removes the status pill when person.availability is empty, which is the skeleton's case.
      isRemoved: false,
      remove() { this.isRemoved = true; },
      classList: {
        add(...cls) { cls.forEach((c) => classListSet.add(c)); },
        remove(...cls) { cls.forEach((c) => classListSet.delete(c)); },
        toggle(c, force) {
          if (force !== undefined) {
            if (force) classListSet.add(c);
            else classListSet.delete(c);
            return force;
          }
          if (classListSet.has(c)) { classListSet.delete(c); return false; }
          classListSet.add(c);
          return true;
        },
        contains(c) { return classListSet.has(c); },
      },
      get className() { return Array.from(classListSet).join(' '); },
      set className(val) {
        classListSet.clear();
        (val || '').split(/\s+/).filter(Boolean).forEach((c) => classListSet.add(c));
      },
      attributes: attrs,
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k) ?? null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      dataset: new Proxy({}, {
        get(_, prop) {
          return attrs.get(`data-${prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`);
        },
        set(_, prop, val) {
          attrs.set(`data-${prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`, String(val));
          return true;
        }
      }),
      children: [],
      childNodes: [],
      parentNode: null,
      get textContent() {
        if (this._textContent !== undefined) return this._textContent;
        return this.children.map((c) => c.textContent).join('');
      },
      set textContent(v) {
        this._textContent = String(v);
        this.children = [];
      },
      _innerHTML: '',
      get innerHTML() { return this._innerHTML; },
      set innerHTML(html) {
        this._innerHTML = html;
        this.children = parseHtmlSnippet(html, this);
      },
      addEventListener(type, handler) {
        if (!eventListeners.has(type)) eventListeners.set(type, []);
        eventListeners.get(type).push(handler);
      },
      removeEventListener(type, handler) {
        if (!eventListeners.has(type)) return;
        const list = eventListeners.get(type).filter((h) => h !== handler);
        eventListeners.set(type, list);
      },
      dispatchEvent(event) {
        event.currentTarget = this;
        if (!event.target) event.target = this;
        const handlers = eventListeners.get(event.type) || [];
        handlers.forEach((h) => h(event));
        if (event.bubbles && this.parentNode) {
          this.parentNode.dispatchEvent(event);
        }
      },
      click() {
        const evt = {
          type: 'click',
          target: this,
          currentTarget: this,
          bubbles: true,
          defaultPrevented: false,
          preventDefault() { this.defaultPrevented = true; }
        };
        this.dispatchEvent(evt);
      },
      closest(selector) {
        let curr = this;
        while (curr) {
          if (matchesSelector(curr, selector)) return curr;
          curr = curr.parentNode;
        }
        return null;
      },
      querySelector(selector) {
        return querySelectorInternal(this, selector);
      },
      querySelectorAll(selector) {
        return querySelectorAllInternal(this, selector);
      }
    };

    if (id) elements.set(`#${id}`, el);
    return el;
  }

  function matchesSelector(el, selector) {
    if (!el || !selector) return false;
    selector = selector.trim();
    if (selector === '*') return true;
    if (selector.startsWith('#')) return el.id === selector.slice(1);
    if (selector.startsWith('.')) return el.classList && el.classList.contains(selector.slice(1));
    if (selector.startsWith('[') && selector.endsWith(']')) {
      const inside = selector.slice(1, -1);
      if (inside.includes('=')) {
        const [k, v] = inside.split('=').map((s) => s.replace(/^['"]|['"]$/g, '').trim());
        return el.getAttribute(k) === v;
      }
      return el.hasAttribute(inside);
    }
    return el.tagName && el.tagName.toLowerCase() === selector.toLowerCase();
  }

  function querySelectorAllInternal(root, selector) {
    const results = [];
    const selectors = selector.split(',').map((s) => s.trim());
    function walk(node) {
      for (const child of node.children || []) {
        if (selectors.some((sel) => matchesSelector(child, sel))) {
          results.push(child);
        }
        walk(child);
      }
    }
    walk(root);
    return results;
  }

  function querySelectorInternal(root, selector) {
    const all = querySelectorAllInternal(root, selector);
    return all.length ? all[0] : null;
  }

  // Lightweight HTML parser for our generated templates
  function parseHtmlSnippet(html, parent = null) {
    if (!html || typeof html !== 'string') return [];
    const children = [];
    // Match tags: <tag attr1="val" ...>content</tag> or self-closing
    const tagRegex = /<([a-zA-Z0-9-]+)([^>]*)>(.*?)<\/\1>|<([a-zA-Z0-9-]+)([^>]*)\/?>/gs;
    let match;
    while ((match = tagRegex.exec(html)) !== null) {
      const tagName = match[1] || match[4];
      const rawAttrs = match[2] || match[5] || '';
      const innerContent = match[3] || '';

      const node = createMockElement(tagName);
      node.parentNode = parent;

      // Parse attributes
      const attrRegex = /([a-zA-Z0-9-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
      let aMatch;
      while ((aMatch = attrRegex.exec(rawAttrs)) !== null) {
        const attrName = aMatch[1];
        const attrVal = aMatch[2] ?? aMatch[3] ?? aMatch[4] ?? '';
        node.setAttribute(attrName, attrVal);
        if (attrName === 'id') {
          node.id = attrVal;
          elements.set(`#${attrVal}`, node);
        }
        if (attrName === 'class') node.className = attrVal;
        if (attrName === 'hidden') node.hidden = true;
      }

      if (innerContent && !innerContent.includes('<')) {
        node.textContent = innerContent.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
      } else if (innerContent) {
        node.children = parseHtmlSnippet(innerContent, node);
      }

      children.push(node);
    }
    return children;
  }

  // Setup Document structure
  const document = {
    documentElement: createMockElement('html'),
    head: createMockElement('head'),
    body: createMockElement('body'),
    createElement: (tag) => createMockElement(tag),
    getElementById: (id) => elements.get(`#${id}`) || null,
    querySelector: (sel) => {
      if (elements.has(sel)) return elements.get(sel);
      const found = querySelectorInternal(document.body, sel) || querySelectorInternal(document.head, sel);
      if (found) return found;
      const dummy = createMockElement('div');
      elements.set(sel, dummy);
      return dummy;
    },
    querySelectorAll: (sel) => {
      const found = querySelectorAllInternal(document.body, sel);
      return found;
    },
    addEventListener: () => {},
  };

  // Build standard portfolio elements into document.body
  const moreSection = createMockElement('section', 'projects', 'section more');
  const projectsHead = createMockElement('div', 'projects-head', 'container section-head');
  const projectsFilters = createMockElement('div', 'projects-filters', 'container projects-filters');
  projectsFilters.setAttribute('role', 'group');
  projectsFilters.setAttribute('aria-label', 'Filter projects by category');
  const filterStatus = createMockElement('div', 'filter-status', 'sr-only');
  filterStatus.setAttribute('role', 'status');
  filterStatus.setAttribute('aria-live', 'polite');
  const rail = createMockElement('ul', 'rail', 'rail');
  const railNav = createMockElement('div', '', 'container rail-nav');
  const paddleLeft = createMockElement('button', '', 'paddle');
  paddleLeft.setAttribute('data-dir', '-1');
  const paddleRight = createMockElement('button', '', 'paddle');
  paddleRight.setAttribute('data-dir', '1');
  railNav.children = [paddleLeft, paddleRight];
  paddleLeft.parentNode = railNav;
  paddleRight.parentNode = railNav;

  elements.set('#projects-filters', projectsFilters);
  elements.set('#filter-status', filterStatus);
  elements.set('#rail', rail);
  elements.set('.rail-nav', railNav);
  elements.set('#projects-head', projectsHead);
  elements.set('#projects', moreSection);

  moreSection.children = [projectsHead, projectsFilters, filterStatus, rail, railNav];
  projectsHead.parentNode = moreSection;
  projectsFilters.parentNode = moreSection;
  filterStatus.parentNode = moreSection;
  rail.parentNode = moreSection;
  railNav.parentNode = moreSection;

  document.body.children.push(moreSection);
  moreSection.parentNode = document.body;

  let rAFId = 1;
  const rAFQueue = new Map();
  const mockRAF = (cb) => {
    const id = rAFId++;
    rAFQueue.set(id, cb);
    setImmediate(() => {
      if (rAFQueue.has(id)) {
        rAFQueue.delete(id);
        cb(Date.now());
      }
    });
    return id;
  };
  const mockCancelRAF = (id) => {
    rAFQueue.delete(id);
  };

  // Window mock
  const window = {
    document,
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    getComputedStyle: () => ({
      getPropertyValue: () => ''
    }),
    requestAnimationFrame: mockRAF,
    cancelAnimationFrame: mockCancelRAF,
    addEventListener: () => {},
    localStorage: {
      getItem: () => null,
      setItem: () => {},
    },
    innerWidth: 1200,
    setTimeout: (fn, ms) => setTimeout(fn, ms || 0),
    clearTimeout: (id) => clearTimeout(id),
    setInterval: (fn, ms) => setInterval(fn, ms || 1000),
    clearInterval: (id) => clearInterval(id),
  };

  // Run data.js
  const dataCode = fs.readFileSync(dataJsPath, 'utf8');
  const sandbox = {
    window,
    document,
    console,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: mockRAF,
    cancelAnimationFrame: mockCancelRAF,
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    localStorage: {
      getItem: () => null,
      setItem: () => {},
    },
    IntersectionObserver: class { observe() {} unobserve() {} },
    setTimeout: (fn, ms) => setTimeout(fn, ms || 0),
    clearTimeout: (id) => clearTimeout(id),
    setInterval: (fn, ms) => setInterval(fn, ms || 1000),
    clearInterval: (id) => clearInterval(id),
  };
  vm.createContext(sandbox);
  vm.runInContext(dataCode, sandbox);

  if (customProjects) {
    sandbox.window.PORTFOLIO.projects = customProjects;
  }

  // Run render.js
  const renderCode = fs.readFileSync(renderJsPath, 'utf8');
  vm.runInContext(renderCode, sandbox);

  return { sandbox, window, document, rail, projectsFilters, filterStatus, railNav, paddleLeft, paddleRight };
}

// ----------------------------------------------------------------------------
// Test Step 4A: Category Extraction and DOM Rendering
// ----------------------------------------------------------------------------
// The owner's archive is empty on purpose, so the renderer gets a fixture: this suite is
// about pill extraction and filtering, not about how many projects are published.
const env = createTestEnvironment(require('./fixture').projects());
const { window, document, sandbox } = env;

// Call renderProjects
sandbox.window.renderProjects();

const filterBar = document.querySelector('#projects-filters');
assert(filterBar, '#projects-filters must exist');
assert(!filterBar.hidden, '#projects-filters should be visible when projects exist');

const pills = filterBar.querySelectorAll('.filter-pill');
assert(pills.length > 1, 'Should render multiple filter pills for available categories');

// Check that the first pill is "All"
assert.strictEqual(pills[0].textContent.trim(), 'All', 'First filter pill must be "All"');
assert(pills[0].classList.contains('is-active'), 'First pill ("All") must have .is-active by default');
assert.strictEqual(pills[0].getAttribute('aria-pressed'), 'true', 'First pill must have aria-pressed="true"');

// Check other pills have aria-pressed="false" and no .is-active
for (let i = 1; i < pills.length; i++) {
  assert(!pills[i].classList.contains('is-active'), `Pill ${i} (${pills[i].textContent}) should not be active by default`);
  assert.strictEqual(pills[i].getAttribute('aria-pressed'), 'false', `Pill ${i} should have aria-pressed="false"`);
  assert(pills[i].getAttribute('data-filter'), `Pill ${i} must have data-filter attribute`);
}

// Verify dynamic categories from data.js
const originalProjects = sandbox.window.PORTFOLIO.projects;
const expectedCategories = ['All', ...new Set(originalProjects.map((p) => p.category).filter(Boolean))];
const renderedCategories = pills.map((p) => p.textContent.trim());
assert.deepStrictEqual(renderedCategories, expectedCategories, 'Rendered pills must match unique categories starting with All');

// Check rendered rail cards have data-category and data-tags
const rail = document.querySelector('#rail');
const cards = rail.querySelectorAll('.card-item, .rail-item');
assert.strictEqual(cards.length, originalProjects.length, 'Should render all project cards in rail');

cards.forEach((card, idx) => {
  const p = originalProjects[idx];
  assert.strictEqual(card.getAttribute('data-category'), p.category, `Card ${idx} data-category must match ${p.category}`);
  const expectedTags = (p.tags || []).join('|');
  assert.strictEqual(card.getAttribute('data-tags'), expectedTags, `Card ${idx} data-tags must match "${expectedTags}"`);
});

console.log('✅ 4. Dynamic category extraction and filter pill rendering passed.');

// ============================================================================
// 5. Interactive Click Handling, Filtering & ARIA states in web/js/app.js
// ============================================================================
// Load and run app.js in the environment
const appCode = fs.readFileSync(appJsPath, 'utf8');
vm.runInContext(appCode, sandbox);

// Re-query current pills rendered by app.js (via renderPortfolio)
const currentPills = filterBar.querySelectorAll('.filter-pill');
assert.strictEqual(currentPills.length, pills.length, 'Pills count should remain consistent after app.js init');

// Test 5A: click the pill for the first real category and check only its cards stay visible.
// The categories come from data.js rather than a literal, so replacing the placeholder archive
// with real projects cannot silently stop testing the filter.
const catA = originalProjects[0].category;
const catB = originalProjects.slice(1).map((p) => p.category).find((c) => c !== catA);
assert(catB, 'the archive needs two distinct categories before the switching test means anything');
const countA = originalProjects.filter((p) => p.category === catA).length;
const countB = originalProjects.filter((p) => p.category === catB).length;

const pillA = currentPills.find((x) => x.textContent.trim() === catA);
assert(pillA, `Must find the "${catA}" filter pill`);

pillA.click();

assert(pillA.classList.contains('is-active'), `"${catA}" pill must have .is-active after click`);
assert.strictEqual(pillA.getAttribute('aria-pressed'), 'true', `"${catA}" pill must have aria-pressed="true"`);

currentPills.forEach((x) => {
  if (x !== pillA) {
    assert(!x.classList.contains('is-active'), `Sibling pill ${x.textContent} must not be active`);
    assert.strictEqual(x.getAttribute('aria-pressed'), 'false', `Sibling pill ${x.textContent} must have aria-pressed="false"`);
  }
});

// Re-query cards: the click above may have replaced the rail contents.
const currentCards = rail.querySelectorAll('.card-item, .rail-item');
assert.strictEqual(currentCards.length, originalProjects.length, 'Rail cards must be present');

currentCards.forEach((card, idx) => {
  const prj = originalProjects[idx];
  if (prj.category === catA) {
    assert.strictEqual(card.hidden, false, `Matching card "${prj.title}" must be visible (hidden === false)`);
    assert(!card.classList.contains('is-filtered-out'), `Matching card "${prj.title}" must not have .is-filtered-out`);
  } else {
    assert.strictEqual(card.hidden, true, `Non-matching card "${prj.title}" must be hidden (hidden === true)`);
    assert(card.classList.contains('is-filtered-out'), `Non-matching card "${prj.title}" must have .is-filtered-out`);
  }
});

assert.strictEqual(rail.scrollLeft, 0, 'Rail scrollLeft must reset to 0 upon filtering');

const filterStatus = document.querySelector('#filter-status');
assert(filterStatus, '#filter-status live region must exist');
assert.strictEqual(filterStatus.textContent, `Showing ${countA} project${countA === 1 ? '' : 's'}`,
  `Live region must announce the ${catA} count`);

console.log(`✅ 5A. Category filtering (${catA}) and sibling deactivation passed.`);

// Test 5B: switch to the other real category and confirm the first one deactivates.
const pillB = currentPills.find((x) => x.textContent.trim() === catB);
assert(pillB, `Must find the "${catB}" filter pill`);

pillB.click();

assert(pillB.classList.contains('is-active'), `"${catB}" pill must have .is-active`);
assert.strictEqual(pillB.getAttribute('aria-pressed'), 'true', `"${catB}" pill aria-pressed must be "true"`);
assert(!pillA.classList.contains('is-active'), `"${catA}" pill must no longer be active`);
assert.strictEqual(pillA.getAttribute('aria-pressed'), 'false', `"${catA}" pill aria-pressed must be false`);

currentCards.forEach((card, idx) => {
  const prj = originalProjects[idx];
  if (prj.category === catB) {
    assert.strictEqual(card.hidden, false, `${catB} card "${prj.title}" must be visible`);
  } else {
    assert.strictEqual(card.hidden, true, `Non-${catB} card "${prj.title}" must be hidden`);
  }
});

assert.strictEqual(filterStatus.textContent, `Showing ${countB} project${countB === 1 ? '' : 's'}`,
  'Live region must follow the switched category');

console.log(`✅ 5B. Category switching (${catA} -> ${catB}) passed.`);

// Test 5C: Click "All" filter to reset and restore all projects
const allPill = currentPills.find((p) => p.textContent.trim() === 'All');
assert(allPill, 'Must find All pill');

allPill.click();

assert(allPill.classList.contains('is-active'), 'All pill must have .is-active');
assert.strictEqual(allPill.getAttribute('aria-pressed'), 'true', 'All pill aria-pressed must be true');

// Every single card must be visible again
currentCards.forEach((card, idx) => {
  const p = originalProjects[idx];
  assert.strictEqual(card.hidden, false, `All projects: card "${p.title}" must be visible`);
  assert(!card.classList.contains('is-filtered-out'), `All projects: card "${p.title}" must not be filtered out`);
});

assert.strictEqual(filterStatus.textContent, `Showing ${originalProjects.length} projects`, 'Live region must announce all projects count when reset to All');

console.log('✅ 5C. Filter reset to "All" restored all project cards.');

// ============================================================================
// 6. Test with Custom Category Dataset (Robustness & Edge cases)
// ============================================================================
const customProjects = [
  { title: 'Alpha', category: 'Design System', tags: ['Figma', 'Design Tokens'] },
  { title: 'Beta', category: 'Design System', tags: ['CSS'] },
  { title: 'Gamma', category: 'Mobile App', tags: ['SwiftUI'] },
  { title: 'Delta', category: 'Web App', tags: ['React'] }
];

const customEnv = createTestEnvironment(customProjects);
customEnv.sandbox.window.renderProjects();
const customFilterBar = customEnv.document.querySelector('#projects-filters');
const customPills = customFilterBar.querySelectorAll('.filter-pill');

assert.strictEqual(customPills.length, 4, 'Should extract ["All", "Design System", "Mobile App", "Web App"]');
assert.deepStrictEqual(
  customPills.map((p) => p.textContent.trim()),
  ['All', 'Design System', 'Mobile App', 'Web App'],
  'Custom dataset extracted exact unique categories'
);

// Run app.js on custom environment
vm.runInContext(appCode, customEnv.sandbox);

// Re-query custom pills rendered by app.js
const freshCustomPills = customFilterBar.querySelectorAll('.filter-pill');
const dsPill = freshCustomPills.find((p) => p.textContent.trim() === 'Design System');
dsPill.click();

const customCards = customEnv.rail.querySelectorAll('.card-item');
assert.strictEqual(customCards[0].hidden, false, 'Alpha (Design System) must be visible');
assert.strictEqual(customCards[1].hidden, false, 'Beta (Design System) must be visible');
assert.strictEqual(customCards[2].hidden, true, 'Gamma (Mobile App) must be hidden');
assert.strictEqual(customCards[3].hidden, true, 'Delta (Web App) must be hidden');

const customStatus = customEnv.document.querySelector('#filter-status');
assert.strictEqual(customStatus.textContent, 'Showing 2 projects', 'Live region must announce "Showing 2 projects" for Design System in custom dataset');

// 6B: a tag containing a space must survive the data-tags round trip and match as one token.
customEnv.sandbox.window.filterProjects('Design Tokens');
assert.strictEqual(customCards[0].hidden, false, 'Alpha (tag "Design Tokens") must be visible');
assert.strictEqual(customCards[1].hidden, true, 'Beta must be hidden when filtering by the "Design Tokens" tag');
assert.strictEqual(customCards[2].hidden, true, 'Gamma must be hidden when filtering by the "Design Tokens" tag');
assert.strictEqual(customCards[3].hidden, true, 'Delta must be hidden when filtering by the "Design Tokens" tag');
assert.strictEqual(customStatus.textContent, 'Showing 1 project', 'Live region must announce "Showing 1 project" for the multi-word tag');

console.log('✅ 6. Custom category dataset and multi-match filtering passed.');
console.log('✅ 6B. Multi-word tags survive data-tags and filter as one token.');

// ============================================================================
// 7. ARIA Accessibility & Keyboard Compatibility Verification
// ============================================================================
assert.strictEqual(filterBar.getAttribute('role'), 'group', 'Filter container role must be "group"');
assert.strictEqual(filterBar.getAttribute('aria-label'), 'Filter projects by category', 'Filter container must have descriptive aria-label');

const filterStatusEl = document.querySelector('#filter-status');
assert(filterStatusEl, 'Live region #filter-status must exist');
assert.strictEqual(filterStatusEl.getAttribute('role'), 'status', '#filter-status must have role="status"');
assert.strictEqual(filterStatusEl.getAttribute('aria-live'), 'polite', '#filter-status must have aria-live="polite"');

pills.forEach((pill) => {
  assert.strictEqual(pill.getAttribute('type'), 'button', 'Filter pills must have type="button" for accessibility');
  const pressed = pill.getAttribute('aria-pressed');
  assert(pressed === 'true' || pressed === 'false', 'Filter pills must explicitly define boolean aria-pressed');
});

console.log('✅ 7. Full ARIA accessibility and button semantics verified.');

console.log('\n🎉 ALL TASK 3 PROJECT FILTERING TESTS PASSED SUCCESSFULLY! 🎉\n');
process.exit(0);
