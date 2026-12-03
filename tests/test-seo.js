// Comprehensive verification test for Task 4: SEO, Open Graph & Social Cards
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('🧪 Starting Task 4: SEO, Open Graph & Social Cards Verification Suite...\n');

const ROOT = path.resolve(__dirname, '..');
const indexHtmlPath = path.join(ROOT, 'web/index.html');
const caseStudyHtmlPath = path.join(ROOT, 'web/case-study.html');
const dataJsPath = path.join(ROOT, 'web/js/data.js');
const renderJsPath = path.join(ROOT, 'web/js/render.js');
const caseStudyJsPath = path.join(ROOT, 'web/js/case-study.js');
const appJsPath = path.join(ROOT, 'web/js/app.js');

// Helper to extract meta tags from HTML raw text
function extractMetaTags(html) {
  const metaTags = [];
  const metaRegex = /<meta\s+([^>]+)>/gi;
  let match;
  while ((match = metaRegex.exec(html)) !== null) {
    const attrString = match[1];
    const attrs = {};
    const attrRegex = /([a-zA-Z0-9_:-]+)=["']([^"']*)["']/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(attrString)) !== null) {
      attrs[attrMatch[1].toLowerCase()] = attrMatch[2];
    }
    metaTags.push(attrs);
  }
  return metaTags;
}

// ---------------------------------------------------------------------------
// 1. Static HTML Verification
// ---------------------------------------------------------------------------
console.log('--- 1. Static HTML Verification ---');
assert(fs.existsSync(indexHtmlPath), 'web/index.html must exist');
assert(fs.existsSync(caseStudyHtmlPath), 'web/case-study.html must exist');

const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
const csHtml = fs.readFileSync(caseStudyHtmlPath, 'utf8');

const indexMeta = extractMetaTags(indexHtml);
const csMeta = extractMetaTags(csHtml);

function getMetaContent(metas, key, attr = 'property') {
  const tag = metas.find((m) => m[attr] && m[attr].toLowerCase() === key.toLowerCase());
  return tag ? tag.content : null;
}

// Check index.html static tags
const requiredIndexTags = [
  { attr: 'name', key: 'description' },
  { attr: 'property', key: 'og:type', expected: 'website' },
  { attr: 'property', key: 'og:title' },
  { attr: 'property', key: 'og:description' },
  { attr: 'property', key: 'og:image' },
  { attr: 'property', key: 'og:url' },
  { attr: 'property', key: 'og:site_name' },
  { attr: 'name', key: 'twitter:card', expected: 'summary_large_image' },
  { attr: 'name', key: 'twitter:title' },
  { attr: 'name', key: 'twitter:description' },
  { attr: 'name', key: 'twitter:image' },
];

requiredIndexTags.forEach(({ attr, key, expected }) => {
  const content = getMetaContent(indexMeta, key, attr);
  assert(content !== null, `index.html must have <meta ${attr}="${key}">`);
  if (expected) {
    assert.strictEqual(content, expected, `index.html <meta ${attr}="${key}"> must be "${expected}", got: "${content}"`);
  }
});
assert(/<title>[^<]+<\/title>/i.test(indexHtml), 'index.html must have non-empty <title>');
console.log('✅ web/index.html has all required Open Graph and Twitter Card tags in <head>.');

// Check case-study.html static tags
const requiredCsTags = [
  { attr: 'name', key: 'description' },
  { attr: 'property', key: 'og:type', expected: 'article' },
  { attr: 'property', key: 'og:title' },
  { attr: 'property', key: 'og:description' },
  { attr: 'property', key: 'og:image' },
  { attr: 'property', key: 'og:url' },
  { attr: 'property', key: 'og:site_name' },
  { attr: 'name', key: 'twitter:card', expected: 'summary_large_image' },
  { attr: 'name', key: 'twitter:title' },
  { attr: 'name', key: 'twitter:description' },
  { attr: 'name', key: 'twitter:image' },
];

requiredCsTags.forEach(({ attr, key, expected }) => {
  const content = getMetaContent(csMeta, key, attr);
  assert(content !== null, `case-study.html must have <meta ${attr}="${key}">`);
  if (expected) {
    assert.strictEqual(content, expected, `case-study.html <meta ${attr}="${key}"> must be "${expected}", got: "${content}"`);
  }
});
assert(/<title>[^<]+<\/title>/i.test(csHtml), 'case-study.html must have non-empty <title>');
console.log('✅ web/case-study.html has all required Open Graph and Twitter Card tags in <head>.');

// ---------------------------------------------------------------------------
// 2. Data Schema & Asset Integrity (web/js/data.js)
// ---------------------------------------------------------------------------
console.log('\n--- 2. Data Schema & Asset Integrity ---');
const dataCode = fs.readFileSync(dataJsPath, 'utf8');
const dataSandbox = { window: {} };
vm.createContext(dataSandbox);
vm.runInContext(dataCode, dataSandbox);

const portfolio = dataSandbox.window.PORTFOLIO;
// Fixture content, for the same reason as the other suites: image fallbacks and OG tags are
// renderer behaviour, and the real lists are intentionally empty.
require('./fixture').withContent(portfolio);
assert(portfolio, 'window.PORTFOLIO must exist');
assert(portfolio.meta, 'portfolio.meta must exist');
assert(typeof portfolio.meta.title === 'string' && portfolio.meta.title.length > 0, 'portfolio.meta.title must be a non-empty string');
assert(typeof portfolio.meta.description === 'string' && portfolio.meta.description.length > 0, 'portfolio.meta.description must be a non-empty string');
assert(typeof portfolio.meta.image === 'string' && portfolio.meta.image.length > 0, 'portfolio.meta.image must be a non-empty string');
assert(typeof portfolio.meta.url === 'string', 'portfolio.meta.url must be a string');

// Social crawlers and search engines must not need JavaScript to discover the canonical address or
// absolute sharing assets. These values are generated into the published HTML from meta.url.
const siteBase = portfolio.meta.url.replace(/\/+$/, '');
const absoluteAsset = (value) => siteBase && value && !/^(?:https?:)?\/\//i.test(value)
  ? `${siteBase}/${value.replace(/^\/+/, '')}`
  : value;
assert(siteBase, 'meta.url must contain the deployed site origin and base path');
const canonicalOf = (html) => /<link\s+rel="canonical"\s+href="([^"]+)">/.exec(html)?.[1] || '';
assert.strictEqual(canonicalOf(indexHtml), `${siteBase}/`, 'index canonical must be absolute and static');
assert.strictEqual(canonicalOf(csHtml), `${siteBase}/case-study.html`, 'case-study canonical must be absolute and static');
for (const [html, page] of [[indexHtml, 'index.html'], [csHtml, 'case-study.html']]) {
  const metas = extractMetaTags(html);
  for (const [attr, key] of [['property', 'og:url'], ['property', 'og:image'], ['name', 'twitter:image']]) {
    const value = getMetaContent(metas, key, attr) || '';
    assert(/^https:\/\/[^\s]+\.[a-z]{2,}\//i.test(value), `${page} static ${key} must be an absolute HTTPS URL, got "${value}"`);
  }
}
const sitemapPath = path.join(ROOT, 'web/sitemap.xml');
assert(!fs.existsSync(path.join(ROOT, 'web/robots.txt')),
  'a project-path robots.txt is not the origin robots file and must not be presented as one');
assert(fs.existsSync(sitemapPath), 'web/sitemap.xml must exist');
const sitemap = fs.readFileSync(sitemapPath, 'utf8');
assert(sitemap.includes(`<loc>${siteBase}/</loc>`), 'sitemap.xml must list the absolute portfolio root');
console.log('✅ Static canonical/sharing URLs and sitemap.xml verified; no misleading project robots file.');

// Verify default image exists
const metaImagePath = path.join(ROOT, 'web', portfolio.meta.image);
assert(fs.existsSync(metaImagePath), `Image referenced in portfolio.meta.image (${portfolio.meta.image}) must exist on disk at ${metaImagePath}`);
console.log(`✅ portfolio.meta defaults verified (image: "${portfolio.meta.image}", file exists).`);

// Verify caseStudies have image and files exist
assert(portfolio.caseStudies, 'portfolio.caseStudies must exist');
const expectedCaseStudyIds = ['project-one', 'project-two', 'project-three'];
expectedCaseStudyIds.forEach((csId) => {
  const cs = portfolio.caseStudies[csId];
  assert(cs, `caseStudies['${csId}'] must exist`);
  assert(typeof cs.image === 'string' && cs.image.length > 0, `caseStudies['${csId}'].image must be defined`);
  const csImgPath = path.join(ROOT, 'web', cs.image);
  assert(fs.existsSync(csImgPath), `Image for ${csId} (${cs.image}) must exist on disk at ${csImgPath}`);
});
console.log('✅ All caseStudies have valid image properties referencing real files.');

// ---------------------------------------------------------------------------
// 3. DOM & Rendering Environment Setup
// ---------------------------------------------------------------------------
function createDOMEnvironment(initialHtml) {
  const headElements = [];
  const bodyElements = new Map();

  function makeElement(tagName, attrs = {}) {
    const el = {
      tagName: tagName.toUpperCase(),
      attributes: Object.assign({}, attrs),
      dataset: new Proxy({}, {
        get(target, prop) {
          if (prop in target) return target[prop];
          const attr = 'data-' + String(prop).replace(/([A-Z])/g, '-$1').toLowerCase();
          return el.attributes[attr];
        },
        set(target, prop, val) {
          target[prop] = val;
          const attr = 'data-' + String(prop).replace(/([A-Z])/g, '-$1').toLowerCase();
          el.attributes[attr] = val;
          return true;
        }
      }),
      classList: {
        _classes: new Set((attrs.class || '').split(' ').filter(Boolean)),
        add(c) { this._classes.add(c); el.attributes.class = Array.from(this._classes).join(' '); },
        remove(c) { this._classes.delete(c); el.attributes.class = Array.from(this._classes).join(' '); },
        toggle(c, f) {
          const res = f !== undefined ? !!f : !this._classes.has(c);
          if (res) this.add(c); else this.remove(c);
          return res;
        },
        contains(c) { return this._classes.has(c); }
      },
      style: {
        setProperty(k, v) { this[k] = v; },
        removeProperty(k) { delete this[k]; }
      },
      _innerHTML: '',
      get innerHTML() { return this._innerHTML; },
      set innerHTML(val) { this._innerHTML = String(val); },
      get textContent() { return this._innerHTML.replace(/<[^>]+>/g, ''); },
      set textContent(val) { this._innerHTML = String(val); },
      hidden: false,
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] ?? null; },
      removeAttribute(k) { delete this.attributes[k]; },
      getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 50 }; },
      remove() { this.hidden = true; },
      closest(sel) {
        if (sel === '.filter-pill' && this.classList.contains('filter-pill')) return this;
        return null;
      },
      addEventListener() {}
    };
    return el;
  }

  // Parse initial meta elements from HTML
  const metaRegex = /<meta\s+([^>]+)>/gi;
  let match;
  while ((match = metaRegex.exec(initialHtml)) !== null) {
    const attrString = match[1];
    const attrs = {};
    const attrRegex = /([a-zA-Z0-9_:-]+)=["']([^"']*)["']/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(attrString)) !== null) {
      attrs[attrMatch[1]] = attrMatch[2];
    }
    headElements.push(makeElement('meta', attrs));
  }

  // Extract initial title
  const titleMatch = initialHtml.match(/<title>([^<]+)<\/title>/i);
  let docTitle = titleMatch ? titleMatch[1] : '';

  const doc = {
    get title() { return docTitle; },
    set title(t) { docTitle = String(t); },
    head: {
      appendChild(child) { headElements.push(child); return child; }
    },
    body: {
      style: {}
    },
    documentElement: {
      setAttribute(k, v) { this[k] = v; },
      getAttribute(k) { return this[k]; },
      classList: { add() {}, remove() {}, contains() { return false; } },
      style: { setProperty() {}, removeProperty() {} }
    },
    createElement(tag) {
      return makeElement(tag);
    },
    querySelector(sel) {
      // Check head elements (metas)
      const metaAttrMatch = sel.match(/^meta\[([a-zA-Z0-9_:-]+)=["']([^"']*)["']\]$/);
      if (metaAttrMatch) {
        const [, attr, val] = metaAttrMatch;
        const found = headElements.find((el) => {
          const a = el.attributes[attr];
          return a && a.toLowerCase() === val.toLowerCase();
        });
        return found || null;
      }

      if (sel === 'meta[name="description"]') {
        return headElements.find((el) => el.attributes.name && el.attributes.name.toLowerCase() === 'description') || null;
      }
      if (sel === '#favicon') {
        let fav = headElements.find((el) => el.attributes.id === 'favicon');
        if (!fav) {
          fav = makeElement('link', { id: 'favicon', rel: 'icon' });
          headElements.push(fav);
        }
        return fav;
      }

      // Check registered body elements or return mock
      if (bodyElements.has(sel)) return bodyElements.get(sel);
      const newEl = makeElement('div', { id: sel.replace(/^[.#]/, '') });
      bodyElements.set(sel, newEl);
      return newEl;
    },
    querySelectorAll(sel) {
      if (sel.startsWith('meta[')) {
        const el = this.querySelector(sel);
        return el ? [el] : [];
      }
      const el = this.querySelector(sel);
      return el ? [el] : [];
    },
    getElementById(id) {
      return this.querySelector('#' + id);
    },
    addEventListener() {},
    headElements
  };

  return doc;
}

// ---------------------------------------------------------------------------
// 4. Dynamic Synchronization on Index (web/js/render.js)
// ---------------------------------------------------------------------------
console.log('\n--- 3. Dynamic Meta Synchronization on Index ---');
const renderCode = fs.readFileSync(renderJsPath, 'utf8');

// Test 3A: Default index rendering
{
  const doc = createDOMEnvironment(indexHtml);
  const win = {
    PORTFOLIO: JSON.parse(JSON.stringify(portfolio)),
    location: { href: 'https://example.com/portfolio/' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    document: doc
  };
  const context = {
    window: win,
    document: doc,
    URLSearchParams: URLSearchParams,
    getComputedStyle: () => ({})
  };
  vm.createContext(context);
  vm.runInContext(renderCode, context);

  win.renderPortfolio();

  // Verify document.title
  assert.strictEqual(doc.title, portfolio.meta.title, `doc.title should be "${portfolio.meta.title}", got: "${doc.title}"`);

  // Verify meta tags
  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  assert.strictEqual(getMeta('name', 'description'), portfolio.meta.description, 'description meta must match portfolio.meta.description');
  assert.strictEqual(getMeta('property', 'og:type'), 'website', 'og:type must be "website"');
  assert.strictEqual(getMeta('property', 'og:title'), portfolio.meta.title, 'og:title must match meta.title');
  assert.strictEqual(getMeta('property', 'og:description'), portfolio.meta.description, 'og:description must match meta.description');
  assert.strictEqual(getMeta('property', 'og:image'), absoluteAsset(portfolio.meta.image), 'og:image must match meta.image');
  assert.strictEqual(getMeta('property', 'og:site_name'), `${portfolio.person.name} — Portfolio`, 'og:site_name must match person name portfolio');
  assert.strictEqual(getMeta('name', 'twitter:card'), 'summary_large_image', 'twitter:card must be summary_large_image');
  assert.strictEqual(getMeta('name', 'twitter:title'), portfolio.meta.title, 'twitter:title must match meta.title');
  assert.strictEqual(getMeta('name', 'twitter:description'), portfolio.meta.description, 'twitter:description must match meta.description');
  assert.strictEqual(getMeta('name', 'twitter:image'), absoluteAsset(portfolio.meta.image), 'twitter:image must match meta.image');

  console.log('✅ Default index render correctly synchronizes all Open Graph & Twitter Card tags.');
}

// Test 3B: Custom portfolio data on index
{
  const customPortfolio = JSON.parse(JSON.stringify(portfolio));
  customPortfolio.meta = {
    title: 'Dr. Jane Doe — Lead AI Engineer',
    description: 'Autonomous systems, machine learning architectures and production platforms.',
    image: 'assets/work/project-two.jpg',
    url: 'https://janedoe.ai',
    siteName: 'Jane Doe Labs'
  };
  customPortfolio.person.name = 'Dr. Jane Doe';
  customPortfolio.person.role = 'Lead AI Engineer';

  const doc = createDOMEnvironment(indexHtml);
  const win = {
    PORTFOLIO: customPortfolio,
    location: { href: 'https://janedoe.ai' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    document: doc
  };
  const context = {
    window: win,
    document: doc,
    URLSearchParams: URLSearchParams,
    getComputedStyle: () => ({})
  };
  vm.createContext(context);
  vm.runInContext(renderCode, context);

  win.renderPortfolio();

  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  assert.strictEqual(doc.title, 'Dr. Jane Doe — Lead AI Engineer');
  assert.strictEqual(getMeta('name', 'description'), customPortfolio.meta.description);
  assert.strictEqual(getMeta('property', 'og:title'), 'Dr. Jane Doe — Lead AI Engineer');
  assert.strictEqual(getMeta('property', 'og:description'), customPortfolio.meta.description);
  assert.strictEqual(getMeta('property', 'og:image'), 'https://janedoe.ai/assets/work/project-two.jpg');
  assert.strictEqual(getMeta('property', 'og:url'), 'https://janedoe.ai');
  assert.strictEqual(getMeta('property', 'og:site_name'), 'Jane Doe Labs');
  assert.strictEqual(getMeta('name', 'twitter:title'), 'Dr. Jane Doe — Lead AI Engineer');
  assert.strictEqual(getMeta('name', 'twitter:description'), customPortfolio.meta.description);
  assert.strictEqual(getMeta('name', 'twitter:image'), 'https://janedoe.ai/assets/work/project-two.jpg');

  console.log('✅ Custom portfolio metadata updates all tags dynamically on index.');
}

// ---------------------------------------------------------------------------
// 5. Dynamic Synchronization on Case Study (web/js/case-study.js)
// ---------------------------------------------------------------------------
console.log('\n--- 4. Dynamic Meta Synchronization on Case Study ---');
const caseStudyCode = fs.readFileSync(caseStudyJsPath, 'utf8');

function runCaseStudyExecution(searchQuery, customPortfolio = null, mockLocation = null) {
  const doc = createDOMEnvironment(csHtml);
  const pData = customPortfolio ? customPortfolio : JSON.parse(JSON.stringify(portfolio));
  const loc = Object.assign({
    search: searchQuery,
    href: `https://example.com/case-study.html${searchQuery}`
  }, mockLocation || {});

  const win = {
    PORTFOLIO: pData,
    location: loc,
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

// Test 4A: ?id=project-one
{
  const { doc } = runCaseStudyExecution('?id=project-one');
  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  const cs1 = portfolio.caseStudies['project-one'];
  assert(doc.title.includes(cs1.title), `doc.title should include "${cs1.title}", got: "${doc.title}"`);
  assert.strictEqual(getMeta('property', 'og:type'), 'article', 'og:type must be "article"');
  assert(getMeta('property', 'og:title').includes(cs1.title), 'og:title must include project title');
  assert.strictEqual(getMeta('property', 'og:description'), cs1.subtitle, 'og:description must match subtitle');
  assert.strictEqual(getMeta('property', 'og:image'), absoluteAsset(cs1.image), 'og:image must match project one image');
  assert.strictEqual(getMeta('name', 'twitter:card'), 'summary_large_image', 'twitter:card must be summary_large_image');
  assert(getMeta('name', 'twitter:title').includes(cs1.title), 'twitter:title must include project title');
  assert.strictEqual(getMeta('name', 'twitter:description'), cs1.subtitle, 'twitter:description must match subtitle');
  assert.strictEqual(getMeta('name', 'twitter:image'), absoluteAsset(cs1.image), 'twitter:image must match project one image');

  console.log('✅ Test Case Study ?id=project-one meta tags verified.');
}

// Test 4B: ?id=project-two
{
  const { doc } = runCaseStudyExecution('?id=project-two');
  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  const cs2 = portfolio.caseStudies['project-two'];
  assert(doc.title.includes(cs2.title), `doc.title should include "${cs2.title}"`);
  assert.strictEqual(getMeta('property', 'og:type'), 'article');
  assert(getMeta('property', 'og:title').includes(cs2.title));
  assert.strictEqual(getMeta('property', 'og:description'), cs2.subtitle);
  assert.strictEqual(getMeta('property', 'og:image'), absoluteAsset('assets/work/project-two.jpg'));
  assert.strictEqual(getMeta('name', 'twitter:image'), absoluteAsset('assets/work/project-two.jpg'));

  console.log('✅ Test Case Study ?id=project-two meta tags verified.');
}

// Test 4C: ?id=project-three
{
  const { doc } = runCaseStudyExecution('?id=project-three');
  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  const cs3 = portfolio.caseStudies['project-three'];
  assert(doc.title.includes(cs3.title), `doc.title should include "${cs3.title}"`);
  assert.strictEqual(getMeta('property', 'og:type'), 'article');
  assert(getMeta('property', 'og:title').includes(cs3.title));
  assert.strictEqual(getMeta('property', 'og:description'), cs3.subtitle);
  assert.strictEqual(getMeta('property', 'og:image'), absoluteAsset('assets/work/project-three.jpg'));
  assert.strictEqual(getMeta('name', 'twitter:image'), absoluteAsset('assets/work/project-three.jpg'));

  console.log('✅ Test Case Study ?id=project-three meta tags verified.');
}

// Test 4D: Whitespace query parameter fallback (?id=   )
{
  const { doc } = runCaseStudyExecution('?id=   ');
  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  const defaultCs = portfolio.caseStudies['project-one'];
  assert(doc.title.includes(defaultCs.title), 'Whitespace ?id=   must fall back to default project-one title');
  assert(getMeta('property', 'og:title').includes(defaultCs.title), 'og:title must fall back to default project-one');
  assert.strictEqual(getMeta('property', 'og:image'), absoluteAsset(defaultCs.image), 'og:image must fall back to default project-one');

  console.log('✅ Whitespace query fallback (?id=   ) correctly falls back to default case study.');
}

// Test 4E: Image fallback when cs.image is missing
{
  const pNoImg = JSON.parse(JSON.stringify(portfolio));
  delete pNoImg.caseStudies['project-one'].image;
  // It should fall back to featured[0].image
  const { doc } = runCaseStudyExecution('?id=project-one', pNoImg);
  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  assert.strictEqual(getMeta('property', 'og:image'), absoluteAsset('assets/work/project-one.jpg'), 'Missing cs.image should fall back to featured[].image');
  assert.strictEqual(getMeta('name', 'twitter:image'), absoluteAsset('assets/work/project-one.jpg'), 'Missing cs.image should fall back for twitter:image');

  // If both cs.image and featured[].image are missing, fall back to meta.image
  delete pNoImg.featured[0].image;
  const { doc: doc2 } = runCaseStudyExecution('?id=project-one', pNoImg);
  const getMeta2 = (attr, key) => doc2.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');
  assert.strictEqual(getMeta2('property', 'og:image'), absoluteAsset(pNoImg.meta.image), 'Should fall back to portfolio.meta.image');

  console.log('✅ Image fallback ladder (cs.image -> featured.image -> meta.image) verified.');
}

// Test 4F: 404 / Nonexistent ID (?id=nonexistent)
{
  const { doc } = runCaseStudyExecution('?id=nonexistent');
  const getMeta = (attr, key) => doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

  assert(doc.title.includes('Not Found'), 'Title must reflect Not Found on 404');
  assert.strictEqual(getMeta('name', 'description'), 'Case study not found.', 'Description must state Not Found');
  assert(getMeta('property', 'og:title').includes('Not Found'), 'og:title must reflect Not Found');
  assert.strictEqual(getMeta('property', 'og:description'), 'Case study not found.', 'og:description must reflect Not Found');
  assert(getMeta('name', 'twitter:title').includes('Not Found'), 'twitter:title must reflect Not Found');
  assert.strictEqual(getMeta('name', 'twitter:description'), 'Case study not found.', 'twitter:description must reflect Not Found');

  console.log('✅ 404 / Nonexistent case study correctly synchronizes meta tags.');
}

// ---------------------------------------------------------------------------
// 6. Verification of app.js Filter Delegation
// ---------------------------------------------------------------------------
console.log('\n--- 5. Verification of Event Delegation in app.js ---');
const appCode = fs.readFileSync(appJsPath, 'utf8');

// Ensure the redundant pill listener loop was removed
assert(!appCode.includes('pills.forEach((pill) => {\n        pill.addEventListener(\'click\''), 'Redundant pill.addEventListener loop must be removed in app.js');
assert(appCode.includes('filtersContainer.addEventListener(\'click\''), 'filtersContainer delegation listener must be present');
console.log('✅ app.js cleanly uses event delegation on filtersContainer without redundant pill listeners.');

console.log('\n🎉 ALL TASK 4 SEO & OPEN GRAPH TESTS PASSED SUCCESSFULLY! 🎉\n');
