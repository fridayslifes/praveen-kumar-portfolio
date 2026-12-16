// Comprehensive verification test for Task 1: Data-Driven Case Study Engine
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('🧪 Starting Task 1 Verification Suite...\n');

const ROOT = path.resolve(__dirname, '..');
const dataJsPath = path.join(ROOT, 'web/js/data.js');
const renderJsPath = path.join(ROOT, 'web/js/render.js');
const caseStudyJsPath = path.join(ROOT, 'web/js/case-study.js');
const caseStudyHtmlPath = path.join(ROOT, 'web/case-study.html');

// 1. Verify files exist
assert(fs.existsSync(dataJsPath), 'data.js must exist');
assert(fs.existsSync(renderJsPath), 'render.js must exist');
assert(fs.existsSync(caseStudyJsPath), 'case-study.js must exist');
assert(fs.existsSync(caseStudyHtmlPath), 'case-study.html must exist');
console.log('✅ File existence check passed.');

// 2. Verify case-study.html includes data.js before case-study.js
const htmlContent = fs.readFileSync(caseStudyHtmlPath, 'utf8');
const dataScriptMatch = /<script src="js\/data\.js(\?v=\d+)?" defer><\/script>/.exec(htmlContent);
const dataScriptIndex = dataScriptMatch ? dataScriptMatch.index : -1;
const caseStudyScriptIndex = htmlContent.indexOf('js/case-study.js');
assert(dataScriptIndex !== -1, 'case-study.html must include <script src="js/data.js" defer></script>');
assert(caseStudyScriptIndex !== -1, 'case-study.html must include js/case-study.js');
assert(dataScriptIndex < caseStudyScriptIndex, 'data.js script tag must appear before case-study.js script tag');
console.log('✅ HTML script include and order check passed.');

// 3. Verify data.js schema and contents
const dataCode = fs.readFileSync(dataJsPath, 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(dataCode, sandbox);

const portfolio = sandbox.window.PORTFOLIO;
assert(portfolio, 'window.PORTFOLIO must be defined in data.js');
assert(Array.isArray(portfolio.featured), 'portfolio.featured must be an array');
// The published archive may be empty by the owner's choice; the renderer checks below need
// rows, so they run against the shared fixture. test-badges.js guards the empty state itself.
require('./fixture').withContent(portfolio);
assert(portfolio.featured.length >= 3, 'the fixture must carry three featured items');

// Check featured items have ids and case study links
const expectedIds = ['project-one', 'project-two', 'project-three'];
expectedIds.forEach((id, idx) => {
  const item = portfolio.featured[idx];
  assert.strictEqual(item.id, id, `featured[${idx}].id must be ${id}`);
  assert(item.primary, `featured[${idx}] must have primary action`);
  assert(
    item.primary.href.includes(`case-study.html?id=${id}`),
    `featured[${idx}].primary.href must link to case-study.html?id=${id}`
  );
});
console.log('✅ Featured projects schema and IDs verified.');

// Check caseStudies object
assert(portfolio.caseStudies, 'portfolio.caseStudies must exist');
expectedIds.forEach((id) => {
  const cs = portfolio.caseStudies[id];
  assert(cs, `caseStudies['${id}'] must exist`);
  assert.strictEqual(cs.id, id, `caseStudies['${id}'].id must be ${id}`);
  assert(cs.title, `caseStudies['${id}'].title must be non-empty`);
  assert(cs.subtitle, `caseStudies['${id}'].subtitle must be non-empty`);
  assert(cs.eyebrow, `caseStudies['${id}'].eyebrow must be non-empty`);
  assert(cs.meta, `caseStudies['${id}'].meta must be non-empty`);
  assert('liveUrl' in cs, `caseStudies['${id}'].liveUrl must be present`);
  assert('filmUrl' in cs, `caseStudies['${id}'].filmUrl must be present`);
  assert(Array.isArray(cs.tags) && cs.tags.length > 0, `caseStudies['${id}'].tags must be non-empty array`);
  assert(Array.isArray(cs.highlights) && cs.highlights.length > 0, `caseStudies['${id}'].highlights must be non-empty array`);
  assert(cs.chapters, `caseStudies['${id}'].chapters must exist`);
  assert(cs.craft && Array.isArray(cs.craft.points), `caseStudies['${id}'].craft.points must be an array`);
  assert(cs.interface && Array.isArray(cs.interface.stats), `caseStudies['${id}'].interface.stats must be an array`);
  assert(Array.isArray(cs.stats) && cs.stats.length > 0, `caseStudies['${id}'].stats must be an array`);
  assert(cs.specs && Array.isArray(cs.specs.items) && cs.specs.items.length > 0, `caseStudies['${id}'].specs.items must be an array`);
  assert(cs.nextProject && cs.nextProject.id && cs.nextProject.title, `caseStudies['${id}'].nextProject must have id and title`);
});
console.log('✅ Complete caseStudies schema validation passed for all 3 projects.');

// 4. Test render.js featured card link generation
const renderCode = fs.readFileSync(renderJsPath, 'utf8');

function mockDOMEnvironment() {
  const elements = new Map();

  function createElement(tag, id = '', className = '') {
    const el = {
      tagName: tag.toUpperCase(),
      id: id,
      className: className,
      classList: {
        _classes: new Set(className.split(' ').filter(Boolean)),
        add(c) { this._classes.add(c); el.className = Array.from(this._classes).join(' '); },
        remove(c) { this._classes.delete(c); el.className = Array.from(this._classes).join(' '); },
        toggle(c, force) {
          const res = force !== undefined ? !!force : !this._classes.has(c);
          if (res) this.add(c); else this.remove(c);
          return res;
        },
        contains(c) { return this._classes.has(c); }
      },
      attributes: {},
      style: {
        setProperty(k, v) { this[k] = v; }
      },
      _innerHTML: '',
      get innerHTML() { return this._innerHTML; },
      set innerHTML(val) { this._innerHTML = String(val); },
      get textContent() {
        return this._innerHTML.replace(/<[^>]+>/g, '');
      },
      set textContent(val) { this._innerHTML = String(val); },
      hidden: false,
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] ?? null; },
      removeAttribute(k) { delete this.attributes[k]; },
      remove() { this.hidden = true; },
      getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 50 }; },
      closest() { return null; },
      addEventListener() {}
    };
    return el;
  }

  // Pre-populate key IDs from HTML
  const ids = [
    'cs-title', 'design-title', 'interface-title', 'specs-title', 'film-title',
    'nav', 'localnav', 'cs-local-links', 'cs-hero-canvas', 'cs-pills',
    'overview', 'design', 'craft', 'interface', 'motion', 'impact', 'specs',
    'film', 'toast', 'cs-main', 'work-head', 'featured', 'stats', 'ribbon'
  ];
  ids.forEach(id => elements.set('#' + id, createElement('div', id)));

  const classQueries = [
    '.cs-hero-eyebrow', '.cs-hero-tag', '.cs-hero-meta', '.cs-local-title',
    '.cs-local-cta', '.cs-hero-media .cs-frame-url', '.cs-hero-media .cs-frame-tag',
    '.cs-hero-ctas .btn-blue', '#design .cs-chapter-head', '#design .cs-frame-single .cs-frame-url',
    '#design .cs-figure-wide .cs-caption', '#craft .cs-craft-copy', '#craft .cs-craft-media .cs-caption',
    '#interface .cs-chapter-head', '#interface .cs-split-copy', '#interface .cs-frame-phone .cs-frame-url',
    '#motion .cs-motion-copy', '#motion .cs-motion-time', '#motion .cs-motion-steps',
    '#impact .cs-container', '#specs .cs-chapter-head', '#specs .cs-spec-grid',
    '#specs .cs-next', '.cs-end .btn-blue', '.footer-note', '.footer-crumbs span',
    '.footer-legal p', 'meta[name="description"]', '#favicon', '.cs-pills',
    '.cs-motion-demo', '.cs-motion-toggle', '.cs-hero'
  ];
  classQueries.forEach(q => {
    if (!elements.has(q)) {
      elements.set(q, createElement('div', '', q.replace(/^[.#]/, '')));
    }
  });

  const doc = {
    title: '',
    documentElement: {
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {} },
      scrollHeight: 1000
    },
    body: {
      style: { overflow: '' }
    },
    getElementById(id) {
      return elements.get('#' + id) || null;
    },
    querySelector(s) {
      return elements.get(s) || createElement('div');
    },
    querySelectorAll(s) {
      const match = elements.get(s);
      return match ? [match] : [];
    },
    addEventListener() {},
    elements
  };

  return doc;
}

// 5. Test dynamic rendering in case-study.js across multiple cases
const caseStudyCode = fs.readFileSync(caseStudyJsPath, 'utf8');

function runCaseStudyTest(searchQuery, mutate) {
  const doc = mockDOMEnvironment();
  const data = JSON.parse(JSON.stringify(portfolio));
  if (mutate) mutate(data);
  const win = {
    PORTFOLIO: data,
    location: { search: searchQuery },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
    scrollY: 0,
    innerHeight: 800,
    ParticleField: () => {}
  };

  const context = {
    window: win,
    document: doc,
    URLSearchParams: URLSearchParams,
    getComputedStyle: () => ({ scrollPaddingTop: '160px' }),
    requestAnimationFrame: (cb) => cb(),
    IntersectionObserver: class {
      observe() {}
      unobserve() {}
    },
    setTimeout: (cb) => cb(),
    clearTimeout: () => {}
  };
  vm.createContext(context);
  vm.runInContext(caseStudyCode, context);
  return { doc, win };
}

// Test Case A: ?id=project-one
{
  const { doc } = runCaseStudyTest('?id=project-one');
  assert(doc.title.includes('Project One'), `doc.title should contain Project One, got: "${doc.title}"`);
  assert(doc.getElementById('cs-title').innerHTML.includes('Project One'), 'cs-title should contain Project One');
  assert(doc.querySelector('.cs-hero-tag').innerHTML.includes('A calmer surface'), 'hero tag should match project one');
  assert(doc.querySelector('#specs .cs-next').innerHTML.includes('Project Two'), 'specs next should link to project two');
  console.log('✅ Test Case A (?id=project-one) passed.');
}

// Test Case B: ?id=project-two
{
  const { doc } = runCaseStudyTest('?id=project-two');
  assert(doc.title.includes('Project Two'), `doc.title should contain Project Two, got: "${doc.title}"`);
  assert(doc.getElementById('cs-title').innerHTML.includes('Project Two'), 'cs-title should contain Project Two');
  assert(doc.querySelector('.cs-hero-tag').innerHTML.includes('Real-time telemetry'), 'hero tag should match project two');
  assert(doc.querySelector('#interface .cs-split-copy').innerHTML.includes('42%'), 'interface should display 42% stat');
  assert(doc.querySelector('#specs .cs-next').innerHTML.includes('Project Three'), 'specs next should link to project three');
  console.log('✅ Test Case B (?id=project-two) passed.');
}

// Test Case C: ?id=project-three
{
  const { doc } = runCaseStudyTest('?id=project-three');
  assert(doc.title.includes('Project Three'), `doc.title should contain Project Three, got: "${doc.title}"`);
  assert(doc.getElementById('cs-title').innerHTML.includes('Project Three'), 'cs-title should contain Project Three');
  assert(doc.querySelector('.cs-hero-tag').innerHTML.includes('companion'), 'hero tag should match project three');
  assert(doc.querySelector('#interface .cs-split-copy').innerHTML.includes('42%'), 'interface should display 42% stat');
  assert(doc.querySelector('#specs .cs-next').innerHTML.includes('Project One'), 'specs next should link to project one');
  console.log('✅ Test Case C (?id=project-three) passed.');
}

// Test Case D: default navigation without ?id=
{
  const { doc } = runCaseStudyTest('');
  assert(doc.title.includes('Project One'), `Default without ?id= should fall back to project-one, got: "${doc.title}"`);
  assert(doc.getElementById('cs-title').innerHTML.includes('Project One'), 'Default cs-title should contain Project One');
  console.log('✅ Test Case D (default / no ?id= param) passed.');
}

// Test Case E: unknown ID e.g. ?id=nonexistent
{
  const { doc } = runCaseStudyTest('?id=nonexistent');
  assert(doc.title.includes('Not Found'), `Unknown ID should display not found in title, got: "${doc.title}"`);
  assert(doc.getElementById('cs-main').innerHTML.includes('Case study not <span class="grad">found</span>.'), 'cs-main should display not found heading');
  assert(doc.getElementById('cs-main').innerHTML.includes('nonexistent'), 'cs-main should mention nonexistent id');
  assert(doc.getElementById('localnav').hidden === true, 'localnav should be hidden on 404');
  assert(doc.getElementById('cs-pills').hidden === true, 'cs-pills should be hidden on 404');
  console.log('✅ Test Case E (?id=nonexistent 404 handling) passed.');
}

// 6. Test renderFeatured in render.js
{
  const doc = mockDOMEnvironment();
  const win = {
    PORTFOLIO: JSON.parse(JSON.stringify(portfolio)),
    location: { search: '' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
  };
  const context = {
    window: win,
    document: doc,
    URLSearchParams: URLSearchParams,
    getComputedStyle: () => ({}),
  };
  vm.createContext(context);
  vm.runInContext(renderCode, context);

  // Execute renderPortfolio
  assert(typeof win.renderPortfolio === 'function', 'window.renderPortfolio should be defined');
  win.renderPortfolio();

  const featuredHtml = doc.getElementById('featured').innerHTML;
  assert(featuredHtml.includes('case-study.html?id=project-one'), 'featured should render link to case-study.html?id=project-one');
  assert(featuredHtml.includes('case-study.html?id=project-two'), 'featured should render link to case-study.html?id=project-two');
  assert(featuredHtml.includes('case-study.html?id=project-three'), 'featured should render link to case-study.html?id=project-three');
  console.log('✅ renderFeatured dynamically generates correct case study URLs for all featured items.');
}

// Test Case F: URLs from data are scheme-checked -- javascript: must never reach an href or
// window.open. This is the data-driven contract: the owner fills data.js, the renderer decides
// what is safe to link (the same safeUrl allowlist the index renderers use).
{
  const { doc } = runCaseStudyTest('?id=project-one', (data) => {
    const cs = data.caseStudies['project-one'];
    cs.liveUrl = 'javascript:alert(1)';
    cs.filmUrl = 'javascript:alert(2)';
    cs.nextProject.href = 'javascript:alert(3)';
  });
  const heroLive = doc.querySelector('.cs-hero-ctas .btn-blue');
  assert.strictEqual(heroLive.href, '#', 'a javascript: liveUrl must fall back to # in the hero CTA');
  const endLive = doc.querySelector('.cs-end .btn-blue');
  assert.strictEqual(endLive.href, '#', 'a javascript: liveUrl must fall back to # in the fin section');
  const next = doc.querySelector('#specs .cs-next').innerHTML;
  assert(!next.includes('javascript'), 'the next-project card must not carry a javascript: URL');
  assert(next.includes('href="#"'), 'the next-project card must fall back to #');
  assert(/safeUrl\(cs\.filmUrl\)/.test(caseStudyCode), 'filmUrl must pass through safeUrl before window.open');
  console.log('✅ Test Case F (javascript: URLs are neutralised) passed.');
}

console.log('\n🎉 ALL TASK 1 TESTS PASSED SUCCESSFULLY! 🎉\n');
