// Verification suite for the credentials band: real data only, no invented badges.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('🧪 Starting Credentials Band Suite...\n');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const dataJs = read('web/js/data.js');
const renderJs = read('web/js/render.js');
const badgesJs = read('web/js/badges.js');
const indexHtml = read('web/index.html');
const sectionsCss = read('web/css/sections.css');
const baseCss = read('web/css/base.css');

/* 1. Data contract ------------------------------------------------------- */
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(dataJs, sandbox);
const P = sandbox.window.PORTFOLIO;
assert(Array.isArray(P.badges), 'badges must be an array');
assert(P.badges.length >= 1, 'the owner supplied a real badge, so the list must not be empty');
assert(Array.isArray(P.stickers), 'stickers[] is the chip-only container: an array, filled from the owner\'s achievement wall');
P.stickers.forEach((st, i) => {
  assert(st.name && st.id, `stickers[${i}] needs an id and the real name — nothing is invented onto this page`);
  assert(!st.href, 'a sticker keeps its detail inside the chip, so it must not carry an href');
  assert(st.img && /^assets\/badges\/[\w.-]+\.png$/.test(st.img), `stickers[${i}] must ship real artwork`);
  const onDisk = path.join(ROOT, 'web', st.img);
  assert(fs.existsSync(onDisk), `stickers[${i}] points at ${st.img}, which is not in web/`);
  assert(st.alt && st.alt.length > 20, `stickers[${i}] artwork needs descriptive alt text`);
  assert(st.earned === true && st.date, `stickers[${i}] is published as earned, so it needs the date the card prints`);
});
assert(P.stickers.length >= 5, `the owner supplied five Qoder stickers, found ${P.stickers.length}`);
assert(P.stickers.every((st) => !/Achievement number|QD-|No\.\d/.test(st.detail || '')),
  'achievement numbers differ between accounts, so they stay off the site');
['Qoder Pioneer', 'Remote Control', 'Playtime', 'Qoder 1st Anniversary', 'Find your north'].forEach((name) => {
  assert(P.stickers.some((st) => st.name === name), `the sticker set must include ${name}`);
});
const ids = P.stickers.map((st) => st.id);
assert(new Set(ids).size === ids.length, 'sticker ids must be unique');
assert(new Set(P.stickers.map((st) => st.img)).size === P.stickers.length,
  'two stickers must not point at the same artwork file');
P.stickers.forEach((st, i) => {
  assert(st.earned !== true || st.date, `stickers[${i}] cannot claim an earned date it does not have`);
  assert(st.earned === true || (st.howToEarn && /^https?:\/\//.test(st.verifyUrl || '')),
    `stickers[${i}] is unverified, so it must say how it is earned and link its source`);
});
assert(P.sections.credentials && P.sections.credentials.eyebrow, 'sections.credentials copy must exist');

const ASSET = /^assets\/badges\/[A-Za-z0-9._/-]+\.(?:png|jpg|jpeg|svg|webp|gif)$/;
P.badges.forEach((b, i) => {
  assert(b.name && typeof b.name === 'string', `badges[${i}] needs the name the issuer printed`);
  if (b.href) assert(/^#[\w:.-]+$|^https?:\/\//.test(b.href), `badges[${i}].href must be an on-page hash or a full URL`);
  assert(typeof b.earned === 'boolean', `badges[${i}].earned must be explicit`);
  if (b.img) {
    assert(ASSET.test(b.img), `badges[${i}].img must be a local crop under assets/badges/`);
    const onDisk = path.join(ROOT, 'web', b.img);
    assert(fs.existsSync(onDisk), `badges[${i}] points at ${b.img}, which does not exist in web/`);
    assert(b.alt && b.alt.length > 12, `badges[${i}] artwork needs descriptive alt text`);
  }
  if (b.verifyUrl) assert(/^https?:\/\//i.test(b.verifyUrl), `badges[${i}].verifyUrl must be http(s)`);
});
const aws = P.badges.find((b) => b.id === 'aws-cloud-foundations');
assert(aws, 'the AWS Academy Cloud Foundations badge must be present');
assert(/AWS Academy/.test(aws.issuer), 'the AWS badge must credit AWS Academy as issuer');
assert(/Cloud Foundations/.test(aws.name), 'the AWS badge name must match the badge artwork');
/* Artwork geometry. The canvases must be square and the artwork must fill them by roughly the
   same amount, or six stickers in identical plates render at six different apparent sizes -- the
   exact defect the die-cut crops shipped with. */
const zlib = require('node:zlib');
const paeth = (a, bb, c) => { const p = a + bb - c; const pa = Math.abs(p - a), pb = Math.abs(p - bb), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : (pb <= pc ? bb : c); };
function png(path) {
  const d = fs.readFileSync(path);
  let i = 8; const idat = []; let w = 0; let h = 0; let ct = 0; let bd = 0; let inter = 0;
  while (i < d.length) {
    const ln = d.readUInt32BE(i); const typ = d.toString('latin1', i + 4, i + 8);
    if (typ === 'IHDR') { w = d.readUInt32BE(i + 8); h = d.readUInt32BE(i + 12); bd = d[i + 16]; ct = d[i + 17]; inter = d[i + 20]; }
    if (typ === 'IDAT') idat.push(d.subarray(i + 8, i + 8 + ln));
    i += 12 + ln;
  }
  assert(bd === 8 && inter === 0 && (ct === 6 || ct === 2), `${path}: only 8-bit non-interlaced RGB/RGBA is measurable, saw depth ${bd} colour ${ct} interlace ${inter}`);
  const ch = ct === 6 ? 4 : 3;
  const img = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch; const rows = []; let prev = Buffer.alloc(stride); let pos = 0;
  for (let y = 0; y < h; y++) {
    const f = img[pos++]; const line = Buffer.from(img.subarray(pos, pos + stride)); pos += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? line[x - ch] : 0; const bb = prev[x]; const c = x >= ch ? prev[x - ch] : 0;
      if (f === 1) line[x] = (line[x] + a) & 255;
      else if (f === 2) line[x] = (line[x] + bb) & 255;
      else if (f === 3) line[x] = (line[x] + ((a + bb) >> 1)) & 255;
      else if (f === 4) line[x] = (line[x] + paeth(a, bb, c)) & 255;
    }
    prev = line; rows.push(line);
  }
  return { w, h, ch, rows };
}
function fillOf(img) {
  const { w, h, ch, rows } = img;
  const keyed = (() => { for (let y = 0; y < h; y += 5) for (let x = 0; x < w; x += 5) if (ch === 4 && rows[y][x * ch + 3] < 250) return true; return false; })();
  let x0 = w; let y0 = h; let x1 = -1; let y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (ch === 4 && rows[y][x * ch + 3] < 8) continue;   // transparent padding is never artwork
    const on = keyed ? true
      : Math.abs(rows[y][x * ch] - rows[0][0]) + Math.abs(rows[y][x * ch + 1] - rows[0][1]) + Math.abs(rows[y][x * ch + 2] - rows[0][2]) > 30;
    if (!on) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? 0 : Math.max(x1 - x0 + 1, y1 - y0 + 1) / Math.min(w, h);
}
const artFills = [];
[...P.badges, ...P.stickers].forEach((e) => {
  if (!e.img) return;
  const img = png(path.join(ROOT, 'web', e.img));
  assert(img.w === img.h, `${e.img} must be a square canvas, saw ${img.w}x${img.h}`);
  const fill = fillOf(img);
  assert(fill >= 0.84 && fill <= 1.0, `${e.img} artwork fills only ${(fill * 100).toFixed(0)}% of its canvas; between 84% and 100% keeps every plate the same size`);
  artFills.push(fill);
});
const spread = Math.max(...artFills) - Math.min(...artFills);
assert(spread <= 0.06, `artwork fills vary by ${(spread * 100).toFixed(0)}% (${artFills.map((f) => `${(f * 100).toFixed(0)}%`).join(', ')}); the stickers would render at visibly different sizes`);
console.log(`✅ 1. ${P.badges.length} credential(s) + ${P.stickers.length} stickers verified; artwork square, fills ${(Math.min(...artFills) * 100).toFixed(0)}-${(Math.max(...artFills) * 100).toFixed(0)}%.`);

/* 2. Markup: the band exists, the floating layer does not ----------------- */
const bandTag = /<section class="section credentials" id="credentials"[^>]*>/.exec(indexHtml);
assert(bandTag, 'index.html must contain the #credentials band');
assert(/aria-labelledby="credentials-title"/.test(bandTag[0]) && /hidden/.test(bandTag[0]),
  'the band must be labelled and start hidden until there is real data');
['credentials-head', 'badge-wall', 'badge-detail', 'badge-count'].forEach((id) => {
  assert(indexHtml.includes(`id="${id}"`), `index.html must provide the ${id} mount`);
});
assert(!/stage-stickers|stickers\.js/.test(indexHtml), 'the invented sticker layer must not come back');
assert(!/badge-float/.test(indexHtml + baseCss + sectionsCss),
  'the band-mounted float layer is gone; chips now live on the site-wide layer');
assert(/id="badge-detail"[^>]*role="region"/.test(indexHtml), 'the detail panel must be a labelled region');
const order = ['js/data.js', 'js/render.js', 'js/github.js', 'js/badges.js', 'js/credential-floats.js', 'js/app.js'].map((s) => indexHtml.indexOf(s));
assert(order.every((i) => i > -1) && JSON.stringify(order) === JSON.stringify([...order].sort((a, b) => a - b)),
  'credential-floats.js must load after badges.js and before app.js');
console.log('✅ 2. Band markup verified.');

/* 2b. The site-wide chip layer: same mount and script on every page -------- */
const caseHtml = read('web/case-study.html');
[['index.html', indexHtml], ['case-study.html', caseHtml]].forEach(([name, html]) => {
  assert(/<div class="site-floats(?: is-arriving)?" id="site-floats"><\/div>/.test(html),
    `${name} must mount the site-wide chip layer`);
  assert(/js\/credential-floats\.js\?v=\d+/.test(html), `${name} must load the chip layer script`);
  assert(/js\/data\.js\?v=\d+/.test(html), `${name} must load data.js, the chips read from it`);
  const at = html.indexOf('id="site-floats"');
  const end = html.indexOf('</body>');
  assert(at > -1 && at > html.indexOf('<main') && at < end,
    `${name} must mount the layer as page-level chrome, not inside a section`);
});
assert(!/<div class="site-floats[^"]*"[^>]*aria-hidden/.test(indexHtml),
  'the markup must not hard-code aria-hidden — docking has to hand the chips back to the accessibility tree');
['site-floats', 'site-float', 'float-pop', 'site-float-plate'].forEach((cls) => {
  assert(new RegExp(`\\.${cls}\\s*\\{`).test(baseCss), `base.css must style .${cls}`);
});
assert(/\.site-floats \{[^}]*position: fixed/.test(baseCss), 'the layer must be fixed so the chips follow the scroll');
assert(/\.site-floats \{[^}]*pointer-events: none/.test(baseCss), 'the layer must not eat clicks meant for the page');
assert(/\.site-float \{[^}]*touch-action: none/.test(baseCss), 'a drag must win over page scroll on touch');
const chipBlock = /\.site-float \{([^}]*)\}/.exec(baseCss);
assert(chipBlock && /pointer-events: none/.test(chipBlock[1]),
  'roaming is background: a chip that takes clicks would swallow one meant for the text painted over it');
assert(chipBlock && /opacity: var\(--chip-wall-opacity\)/.test(chipBlock[1]),
  'the wall is a veil, not full-strength artwork competing with the copy above it');
assert(/--chip-wall-opacity: \.\d+/.test(baseCss), 'the veil strength is a token so each theme can set its own');
const dockChip = /\.site-floats\.is-docked \.site-float \{([^}]*)\}/.exec(baseCss);
assert(dockChip && /pointer-events: auto/.test(dockChip[1]) && /opacity: 1/.test(dockChip[1]),
  'docked is where a sticker is read, so those chips take clicks again at full strength');
assert(/\.float-pop \{[^}]*pointer-events: auto/.test(baseCss), 'the popover must take its own clicks');
const layerZ = +( /\.site-floats \{[^}]*z-index: (-?\d+)/.exec(baseCss) || [])[1];
assert(layerZ === -1, `roaming chips must paint under every section, saw z-index ${layerZ}`);
const dockZ = +(/\.site-floats\.is-docked \{ z-index: (\d+)/.exec(baseCss) || [])[1];
assert(dockZ === 70, `docked chips must sit under the nav (100) and the highlights rail (80), saw z-index ${dockZ}`);
/* Under an opaque band the wall would disappear for a whole screen at a time — .process alone is
   three viewports tall. The bands are veils instead, and each keeps a plain declaration first so a
   browser without color-mix still gets a band rather than a hole. */
[['.more', '--bg-soft'], ['.oss', '--bg-cloud'], ['.credentials', '--bg'], ['.quotes', '--bg-soft'], ['.footer', '--bg-soft']]
  .forEach(([sel, token]) => {
    const rule = new RegExp(`^\\${sel} \\{([^}]*)\\}`, 'm').exec(sectionsCss);
    assert(rule && rule[1].includes(`background: var(${token});`)
      && rule[1].includes(`color-mix(in srgb, var(${token}) 82%, transparent)`),
      `${sel} must be an 82% veil with an opaque fallback, or the chip wall vanishes behind it`);
  });
assert(/color-mix\(in srgb, var\(--bg-cloud\) 82%, transparent\)/.test(sectionsCss)
  && /\.process \{[^}]*background-image:/s.test(sectionsCss),
  'the process band is the tallest on the page; its colour has to let the wall through, under its own gradients');
console.log('✅ 2b. Chip layer is background by default, docked and clickable on demand.');

/* 3. Numbering must not drift -------------------------------------------- */
const used = {};
[...renderJs.matchAll(/(\w[\w-]*): '(\d\d)'/g)].forEach(([, key, n]) => {
  assert(!used[n], `SECTION_NUM collision: ${used[n]} and ${key} both claim ${n}`);
  used[n] = key;
});
assert(used['04'] === 'credentials' && used['05'] === 'experience', `credentials must sit at 04, found ${used['04']}`);
const num = /credentials: '(\d\d)'/.exec(renderJs)[1];
assert(new RegExp(`aria-hidden="true">${num}<`).test(badgesJs), `badges.js must render render.js's number (${num})`);
assert(/'#credentials', 'Credentials'/.test(renderJs), 'the footer must link the band');
assert(/credentials: 'work'/.test(read('web/js/app.js')), 'the nav spy must map the band to an existing nav item');
console.log('✅ 3. Numbering and navigation wiring verified.');

/* 4. CSS ----------------------------------------------------------------- */

assert(!/--scrim-soft|--sticker-ink/.test(baseCss), 'tokens nothing consumes must be deleted with their rules');
const css = sectionsCss.slice(sectionsCss.indexOf('/* Credentials */'), sectionsCss.indexOf('/* Experience */'));
assert(css.length > 400, 'the .badge-* rules must live in sections.css');
assert(!/color:\s*#[0-9a-fA-F]/.test(css), 'credential text must be theme driven, never a literal colour');
assert(/\.badge-card\[aria-expanded="true"\]/.test(css), 'the open card needs a visible selected state');
assert(/\.badge-art-missing/.test(css), 'an entry without artwork must still render as a named placeholder');
assert(/\.badge-art \{[^}]*object-fit: contain/.test(css), 'badge artwork must never be cropped or stretched');
console.log('✅ 4. CSS is token driven and free of sticker leftovers.');

/* 5. Runtime ------------------------------------------------------------- */
const ACTIVE = { el: null };
const mkNode = (tag = 'div') => {
  const n = {
    tag, hidden: true, className: '', innerHTML: '', textContent: '', attrs: {}, dataset: {},
    listeners: {}, kids: {}, removed: 0,
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
    addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); },
    appendChild(c) { return c; },
    remove() { this.removed += 1; },
    focus() { ACTIVE.el = this; },
    closest() { return null; },
    querySelector(sel) { return (this.kids[sel] ||= mkNode('button')); },
    querySelectorAll() { return []; },
    scrollIntoView() { this.scrolled = (this.scrolled || 0) + 1; },
    classList: { add() {}, remove() {} },
    style: { props: {}, setProperty(k, v) { this.props[k] = v; }, getPropertyValue(k) { return this.props[k]; } },
  };
  return n;
};

const FIXTURE = [
  { id: 'full', name: 'AWS Academy Graduate — Cloud Foundations', issuer: 'Amazon Web Services · AWS Academy', img: 'assets/badges/aws-academy-cloud-foundations.png', alt: 'AWS Academy Cloud Foundations badge with a Trained band.', date: 'January 2026', status: 'Trained', summary: 'Core cloud concepts course.', detail: 'Covered economics, architecture and security basics.', credentialId: 'BADGE-2026-0130', verifyUrl: 'https://credly.com/bades/abc', earned: true },
  { id: 'second', name: 'Second Credential', issuer: 'Another Academy', img: 'assets/badges/second.png', alt: 'Second credential artwork.', date: 'March 2026', earned: true, summary: 'Another course badge.', detail: '', credentialId: '', verifyUrl: '' },
  { id: 'bare', name: 'Badge Without Artwork', issuer: 'Some School', earned: false },
  { id: 'hostile', name: 'Injection Attempt', img: 'https://evil.example/x.png', verifyUrl: 'javascript:alert(1)', issuer: 'Nobody', earned: true },
];

const run = (badges) => {
  const nodes = {};
  const docListeners = {};
  const winListeners = {};
  const id = (sel) => (nodes[sel.replace('#', '')] ||= mkNode());
  const ctx = {
    console, Promise, Number, Math, JSON, String, Object, Array, Boolean, RegExp, Error,
    window: { matchMedia: () => ({ matches: false }), PORTFOLIO: { ...P, badges }, addEventListener: (t, fn) => { (winListeners[t] ||= []).push(fn); } },
    document: {
      get activeElement() { return ACTIVE.el; },
      body: mkNode('body'),
      createElement: () => mkNode(),
      querySelector: (sel) => id(sel),
      addEventListener: (t, fn) => { (docListeners[t] ||= []).push(fn); },
      contains: () => true,
    },
  };
  vm.createContext(ctx);
  vm.runInContext(badgesJs, ctx);
  return { nodes, docListeners, winListeners, ctx };
};

const CARDS = {};
const openWith = (on, index) => {
  // one node per index, shared between the click target and querySelector, as a real DOM would
  const card = (CARDS[index] ||= Object.assign(mkNode('button'), { dataset: { index: String(index) } }));
  on.nodes['badge-wall'].querySelector = (sel) => {
    const m = /\[data-index="(\d+)"\]/.exec(sel);
    return m ? (CARDS[Number(m[1])] ||= Object.assign(mkNode('button'), { dataset: { index: m[1] } })) : mkNode();
  };
  on.nodes['badge-wall'].listeners.click[0]({ target: { closest: () => card } });
  return card;
};

const off = run([]);
assert(!off.nodes['credentials'] || off.nodes['credentials'].hidden !== false, 'no real badges must keep the band out of the page');
assert(off.nodes['badge-wall'].innerHTML === '', 'no real badges must render an empty wall');

const on = run(FIXTURE);
const wall = on.nodes['badge-wall'];
const panel = on.nodes['badge-detail'];
assert(on.nodes['credentials'].hidden === false, 'a real badge must reveal the band');
assert(/<button class="badge-card"/.test(wall.innerHTML), 'each credential must be a real button');
assert(/aria-expanded="false" aria-controls="badge-detail"/.test(wall.innerHTML), 'cards must advertise the panel they control');
assert(/<img class="badge-art" src="assets\/badges\//.test(wall.innerHTML), 'the crop must render as an img with alt');
assert(/badge-art-missing/.test(wall.innerHTML), 'an entry with no artwork still gets a named placeholder');
assert(!/evil\.example/.test(wall.innerHTML), 'a remote asset URL must never reach the DOM');
assert(/January 2026/.test(wall.innerHTML) && /Not earned yet|Earned/.test(wall.innerHTML), 'the card must show the date or an honest earned state');

const first = openWith(on, 0);
assert(panel.hidden === false && first.attrs['aria-expanded'] === 'true', 'clicking must open the panel and mark the card expanded');
assert(/Cloud Foundations/.test(panel.innerHTML) && /Amazon Web Services/.test(panel.innerHTML), 'the panel must name the credential and its issuer');
assert(/BADGE-2026-0130/.test(panel.innerHTML) && /Credential ID/.test(panel.innerHTML), 'a supplied credential ID must be shown');
assert(/Trained/.test(panel.innerHTML) && /January 2026/.test(panel.innerHTML), 'status and date belong in the detail rows');
assert(/Verify this credential/.test(panel.innerHTML) && /href="https:\/\/credly\.com/.test(panel.innerHTML), 'a real verify URL must become a link');
assert(panel.scrolled > 0, 'the panel should scroll into view so the click feels connected');

openWith(on, 0);
assert(panel.hidden === true && panel.innerHTML === '', 'clicking the open card again must close it');

const second = openWith(on, 3);
assert(!/javascript:/.test(panel.innerHTML), 'a non-http verify URL must be dropped, not rendered as a link');
assert(!/Verify this credential/.test(panel.innerHTML), 'no link at all when there is no trustworthy URL');
assert(/Injection Attempt/.test(panel.innerHTML), 'the entry itself must still be readable');

openWith(on, 1);
const escIdx = on.nodes['badge-wall'].querySelector('[data-index="1"]');
on.docListeners.keydown[0]({ key: 'Escape' });
assert(panel.hidden === true, 'Escape must close the panel');
assert(on.nodes['badge-wall'].querySelector('[data-index="1"]').attrs['aria-expanded'] === 'false', 'closing must reset aria-expanded');

const open = openWith(on, 0);
on.docListeners.keydown[0]({ key: 'Escape' });
assert(open.attrs['aria-expanded'] === 'false', 'Escape must release the expanded state');
  /* The chip layer hands a badge's detail back to this band through a window event. */
  const handoff = on.winListeners['credential:focus'];
  assert(Array.isArray(handoff) && handoff.length === 1, 'badges.js must listen for the chip handoff');
  handoff[0]({ detail: { id: 'second' } });
  assert(/Second Credential/.test(on.nodes['badge-detail'].innerHTML), 'the handoff must open that credential in the band panel');
  assert(on.nodes['credentials'].scrolled > 0, 'the handoff must bring the band into view');
  handoff[0]({ detail: { id: 'not-a-credential' } });
  console.log('✅ 5. Gate, detail panel, URL trust, keyboard behaviour and chip handoff verified.');

/* 6. The chip module itself: no invented data, no untrusted URLs, drag is real ------------- */
const chip = read('web/js/credential-floats.js');
assert(/D\.badges/.test(chip) && /D\.stickers/.test(chip), 'chips must come from badges[] and stickers[], nothing else');
assert(/if \(!entries\.length\) \{ layer\.remove\(\); return; \}/.test(chip),
  'an empty list must take the layer out of the page rather than render an empty overlay');
assert(/ASSET\.test\(/.test(chip) && !/img: *(raw\.img|\")/.test(chip),
  'artwork must pass the local-asset allow-list before it reaches the DOM');
assert(/hashUrl\(raw\.href\)/.test(chip) && /httpUrl\(raw\.href\)/.test(chip),
  'a badge href is either an on-page hash or a full URL; anything else is dropped');
assert(/kind === 'badge' \? hashUrl/.test(chip), 'stickers must not be given an href — their detail lives in the popover');
assert(/'aria-haspopup', e\.href \? 'false' : 'dialog'/.test(chip), 'a chip that hands off must not claim to open a dialog');
assert(/rel="noopener noreferrer"/.test(chip), 'an outbound verify link must not leak the referrer');
assert(/target="_blank", \'noopener\'/.test(chip) || /, \'noopener/.test(chip), 'window.open must pass noopener');
assert(/sessionStorage\.setItem\(STORE/.test(chip) && /catch \{/.test(chip),
  'positions are remembered for the visit and a storage failure is not fatal');
assert(/prefers-reduced-motion/.test(chip) && /reduce \? 0 :/.test(chip),
  'under reduced motion the chips must hold still instead of drifting');
assert(/touch-action/.test(baseCss) && /setPointerCapture/.test(chip) && /DRAG_SLOP/.test(chip),
  'a drag must capture the pointer and a tap must still register as a click');
assert(/try \{ c\.el\.setPointerCapture/.test(chip) && /hasPointerCapture\?\.\(ev\.pointerId\)/.test(chip),
  'pointer capture throws when the id is stale, and an uncaught throw there kills the click entirely');
assert(/credential:focus/.test(chip), 'a badge chip must hand its detail to the band instead of duplicating it');
assert(!/Date\.now\(\) - start\.t < /.test(chip),
  'a tap must be judged on distance, not on a clock — a slow deliberate click still has to land');
assert(/travelled < DRAG_SLOP/.test(chip) && /travelled = Math\.max/.test(chip),
  'the whole drag must be measured, not just the last position');
/* The owner removed the pointer game. The wall is background now: it drifts, and it never learns
   where the cursor is. These identifiers are the whole of that behaviour — leaving any of them
   behind would be state nothing reads, or worse, a listener that still moves the wall. */
assert(!/cursor\.(x|y|seen|live)|pointerLive|c\.caught|c\.mood|c\.stamina|c\.dash\b|FLEE_|CATCH_SPEED|DASH_|STAMINA_|FOLLOW_SPEED|\bTEASE\b/.test(chip),
  'the chase/flee game was removed; its state and constants must not survive in the module');
assert(!/window\.addEventListener\('pointermove'|document\.addEventListener\('pointerleave'/.test(chip),
  'nothing may track the pointer globally — the only pointer listeners are the drag on a docked chip');
assert(/if \(now >= c\.nextBias\) \{ buildOcc\(\); biasHeading\(c, now\); \}/.test(chip)
  && /let tvx = c\.biasX \* DRIFT;/.test(chip),
  'the heading comes from the widest opening on a slow clock, which is what makes the drift random');
assert(/const scan = /.test(chip) && /remeasure/.test(chip) && /addEventListener\('scroll', scheduleMeasure/.test(chip),
  'chips must steer around on-screen content and re-measure it as the page moves');
assert(!/escapeVector|overlaps\(c, s\)/.test(chip),
  'one block pass per frame, not two — walking the list twice was half of the frame cost');
assert(!/is-buried|setBuried/.test(chip + baseCss),
  'the sinking hack is gone: at z-index -1 the chip is genuinely behind the content, not dimmed over it');
assert(/howToEarn/.test(chip) && /float-pop-flag/.test(chip), 'an unearned sticker must say so and say how');
assert(/const AV = Number\(D\.assetsVersion\)/.test(chip) && /const AV = Number\(D\.assetsVersion\)/.test(badgesJs),
  'artwork URLs must be versioned from data.assetsVersion, the single source');
[['credential-floats.js', chip], ['badges.js', badgesJs]].forEach(([name, txt]) => {
  const bare = (txt.match(/src="\$\{esc\((?:e|b)\.img\)\}/g) || []).length;
  const wrapped = (txt.match(/assetUrl\(/g) || []).length;
  assert(bare === 0 && wrapped >= 2, `${name}: every <img src> must go through assetUrl (wrapped ${wrapped}, bare ${bare})`);
});
assert(/ASSET\.test\(String\(raw\.img/.test(chip),
  'the allow-list must still run on the bare path, before any query string is appended');
assert(Number.isInteger(P.assetsVersion) && P.assetsVersion > 0,
  'assetsVersion must be a positive integer; bump it whenever badge art is replaced in place');
assert(/document\.hidden/.test(chip), 'the wander must pause when the tab is hidden');
assert(!/navPad[\s\S]{0,120}getComputedStyle/.test(chip) && /let navH = 52;/.test(chip),
  'getComputedStyle inside the frame loop forces a style recalc per chip — cache --nav-h instead');
assert(/c\.x\.toFixed\(2\)/.test(chip) && !/translate3d\(\$\{Math\.round/.test(chip),
  'whole-pixel positions make a slow drift crawl then jump; paint must stay subpixel');
assert(/dt > 0\.25/.test(chip), 'a restored tab must not teleport the chips on its first frame');
assert(/const ease = Math\.min\(1, dt \* SMOOTH\)/.test(chip),
  'headings must ease, an instant velocity flip reads as jitter');
const plateRule = /^\.site-float-plate \{([^}]*)\}/m.exec(baseCss)[1];   // anchored: the bare selector, not a :hover compound
assert(!/background:|border-radius:|box-shadow:|overflow: hidden/.test(plateRule),
  'the chip must show the sticker\'s own die-cut silhouette — a background, radius, shadow or clipping on the plate puts a box back around it');
assert(/\.site-float-mono \{[^}]*border-radius:/.test(baseCss),
  'only the no-artwork fallback gets a surface of its own');
assert(!/\.site-float \{[^}]*filter:/.test(baseCss),
  'a drop-shadow on the animated element re-blurs every frame; the shadow belongs on the plate');
assert(!/assets\/badges\/[a-z-]*\.(png|jpg)/.test(chip), 'no artwork path may be hard-coded in the script');
console.log('✅ 6. Chip module contract verified.');

/* 7. Banking and the roaming switch ------------------------------------- */
[['index.html', indexHtml], ['case-study.html', caseHtml]].forEach(([name, html]) => {
  assert(/id="roam-toggle"[^>]*aria-pressed="(true|false)"/.test(html),
    `${name} must carry the roaming switch with a pressed state, next to the theme toggle`);
  assert(/roam-toggle/.test(html) && /roam-label/.test(html), `${name} needs the switch and its accessible name`);
  assert(html.indexOf('id="roam-toggle"') < html.indexOf('id="theme-toggle"') && html.indexOf('id="roam-toggle"') > html.indexOf('nav-actions'),
    `${name} must place the switch inside nav-actions, before the theme toggle`);
});
assert(!/site-float-idx/.test(chip + baseCss + indexHtml + caseHtml),
  'the docked stack carries no numbers — a numbered list reads as a ranking of credentials');
assert(!/site-float-tag/.test(chip + baseCss + indexHtml),
  'the caption under the sticker is gone — artwork only, the name lives in the label and popover');
assert(/AVOID_RADIUS/.test(chip) && /out\.avoid/.test(chip) && /strength: \(AVOID_RADIUS - nearGap\) \/ AVOID_RADIUS/.test(chip),
  'a chip must turn away before it reaches the text, not escape after landing on it');
assert(/near\.gx === 0 \? 'y' : \(near\.gy === 0 \? 'x'/.test(chip),
  'a wide paragraph has zero horizontal gap; the escape axis must be vertical or the chip slides along the text and lands on it');
assert(/assign = out\.avoid\.strength > 0\.5/.test(chip),
  'close to text the avoidance must replace the heading, not merely add to it');
for (const sel of ['.portrait', '.orbit-bubble', '.orbit-label', '.stage-hint', '.play-toggle', '.dots', '.btn']) {
  assert(new RegExp(sel.replace('.', '\\\\.') + ',').test(chip) || new RegExp(',' + sel + '\\s*$').test(chip) || chip.includes(sel + ',') || chip.includes(sel + "'"),
    `chips must steer around ${sel} — a sticker parked on the hero face or a section icon is the zoom-time defect`);
}
/* Paint order, hit-testing and the tab order are three separate gates. Moving any two of them
   leaves either a chip that eats a click meant for the page or a control a keyboard cannot reach. */
assert(/layer\.classList\.toggle\('is-docked', !roaming\)/.test(chip),
  'the dock class is what moves the layer between background and foreground');
assert(/c\.el\.tabIndex = roaming \? -1 : 0/.test(chip),
  'a chip painted under the page cannot be clicked, so it must leave the tab order while roaming');
assert(/if \(roaming\) layer\.setAttribute\('aria-hidden', 'true'\);\n\s*else layer\.removeAttribute\('aria-hidden'\);/.test(chip),
  'the accessibility tree has to follow the same switch, in both directions');
assert(/const held = chips\.find\(\(c\) => c\.el === document\.activeElement\)/.test(chip),
  'focus sitting on a chip that just left the tab order must be handed back to the switch');
/* 3D banking was built, demoed and then removed by the owner. These guards keep it out: a
   leftover yaw, a vanishing point or an orphaned sheen token is debt with no behaviour behind it. */
/* Chip-scoped: the hero orbit and the project cards tilt in 3D on purpose, so the guard looks at
   the chip rules and the chip script, not the whole stylesheet. */
const chipRules = [...baseCss.matchAll(/\/\*[^]*?\*\/(\s*\.site-float[^{]*)\{([^}]*)\}/g)]
  .map((m) => m[1] + m[2]).join('\n')
  || baseCss.slice(baseCss.indexOf('.site-floats {'));
assert(!/rotateY|rotateX|perspective|sheen|is-banked/.test(chipRules),
  'the chip layer and its rules must stay flat -- no yaw, no pitch, no vanishing point');
assert(!/yaw|pitch|is-banked|site-float-sheen|YAW_|PITCH_/.test(chip),
  'credential-floats.js must not keep banking state');
assert(!/--sheen|\.site-float-sheen/.test(baseCss),
  'the sheen element and its token were removed; a leftover declaration is dead weight');
assert(!/site-float-sheen|is-banked/.test(indexHtml + caseHtml + sectionsCss),
  'no page or section stylesheet may reference the removed banking classes');
assert(/DOCK_GAP/.test(chip) && /c\.slot \* gap/.test(chip),
  'docked chips stack down the left edge by slot, not by data order');
assert(/const reshuffleSlots = /.test(chip) && /reshuffleSlots\(\);/.test(chip),
  'the dock order is redrawn every time the list is put away');
assert(!/c\.slot \* gap/.test(chip) || /Math\.random\(\) \* \(i \+ 1\)/.test(chip),
  'the slot order must come from a shuffle, not a fixed index');
assert(/Math\.min\(DOCK_GAP, room \/ \(chips\.length - 1\)\)/.test(chip),
  'a long sticker wall must tighten its gap instead of running off the viewport');
assert(/cancelAnimationFrame\(raf\)/.test(chip), 'a docked layer must release the frame loop, not idle in it');
assert(/localStorage\.(get|set)Item\(ROAM_STORE/.test(chip), 'the roaming choice is a visitor preference and must persist');
assert(/aria-pressed/.test(chip) && /roam-label/.test(chip), 'the switch must announce its state to assistive tech');
console.log('✅ 7. 3D banking and the roaming switch verified.');

/* 8. Arrival, separation and the visibility switch ------------------------
   Three behaviours the owner asked for, each with a performance condition attached: the wall
   arrives after the page paints, chips never settle on top of each other, and hidden means the
   loop is gone rather than running on invisible elements. */
[['index.html', indexHtml], ['case-study.html', caseHtml]].forEach(([name, html]) => {
  assert(/id="stickers-toggle"[^>]*aria-pressed="(true|false)"/.test(html),
    `${name} must carry the hide switch with a pressed state`);
  assert(/hide-icon-eye[\s\S]*hide-icon-eye-off/.test(html),
    `${name} needs both eye states so the switch reads without a label`);
  assert(html.indexOf('id="stickers-toggle"') < html.indexOf('id="roam-toggle"')
    && html.indexOf('id="stickers-toggle"') > html.indexOf('nav-actions'),
    `${name} must place the hide switch inside nav-actions, beside the roaming switch`);
  assert(/class="site-floats is-arriving" id="site-floats"/.test(html),
    `${name} must mount the layer already arriving — added by script it would flash visible first`);
});

const arriveBlock = /@keyframes chip-arrive \{([^}]*)\}/.exec(baseCss);
assert(arriveBlock, 'the arrival keyframes must exist');
assert(!/width|height|top|left|margin|padding|display/.test(arriveBlock[1]),
  `arrival animates ${arriveBlock[1].trim()} — only compositor properties may move, or every plate relayouts`);
assert(/opacity/.test(arriveBlock[1]) && /scale/.test(arriveBlock[1]),
  'arrival is opacity plus scale: the compositor can hold both without the main thread');
assert(!/scale: 0|scale: 0\./.test(arriveBlock[1]),
  'never scale from zero — it reads as a glitch, not an entrance');
assert(/animation: chip-arrive var\(--chip-arrive\) var\(--ease-out\) both/.test(baseCss),
  'fill mode both holds every plate invisible through its delay, so nothing flashes then hides');
assert(/animation-delay: calc\(var\(--chip-i, 0\) \* var\(--chip-stagger\)\)/.test(baseCss),
  'the stagger is one CSS calc per plate, not a JavaScript scheduler per frame');
assert(/--chip-arrive: \d+ms/.test(baseCss) && /--chip-stagger: \d+ms/.test(baseCss),
  'the arrival window is a token on the layer, so it is tuned in one place');
const rmArrive = /@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/.exec(baseCss.slice(baseCss.indexOf('@keyframes chip-arrive')));
assert(rmArrive && /animation: none; opacity: 1; scale: 1;/.test(rmArrive[1]),
  'reduced motion must skip the stagger outright and land on the end state');
const hiddenRule = /\.site-floats\.is-hidden \{([^}]*)\}/.exec(baseCss);
assert(hiddenRule, 'the hidden state must have a rule of its own');
assert(/visibility: hidden/.test(hiddenRule[1]) && /opacity: 0/.test(hiddenRule[1]) && /pointer-events: none/.test(hiddenRule[1]),
  'hidden has to leave the paint and the tab order outright, not merely fade');
assert(!/transition/.test(hiddenRule[1]),
  'hiding may not wait on a transition: a tab that never runs one would keep invisible chips focusable');
/* The same trap one level up: the motion reset applies to every element, and a hairline duration
   still transitions discrete properties. z-index would then change only on the next frame — and a
   docked, motion-reduced page has no frame loop left to produce one. */
const reduceReset = /@media \(prefers-reduced-motion: reduce\) \{[^]*?\*, \*::before, \*::after \{([^}]*)\}/.exec(baseCss);
assert(reduceReset && /transition-duration: 0s !important/.test(reduceReset[1]),
  'the reduced-motion reset must set transition-duration to 0s, not .01ms: a hairline transition on z-index leaves the docked layer behind the page');

assert(/el\.style\.setProperty\('--chip-i', String\(i\)\)/.test(chip),
  'each plate needs its own index or every chip arrives on the same frame');
assert(/arriveTimer = setTimeout\(endArrival, arriveMs\(\) \+ staggerMs\(\) \* chips\.length \+ 80\)/.test(chip),
  'one timer covers the whole sequence; it only has to outlive the last delay');
assert(/if \(!shown\) layer\.classList\.add\('is-hidden'\);/.test(chip),
  'a visitor who left the wall hidden must not watch it arrive');
assert(/if \(reduce \|\| raf \|\| !shown\) return;/.test(chip),
  'the loop may not start while the wall is hidden');
assert(/if \(raf\) \{ cancelAnimationFrame\(raf\); raf = 0; \}/.test(chip),
  'hiding releases the frame loop — an invisible wander is pure waste');
assert(/localStorage\.(get|set)Item\(VIS_STORE/.test(chip),
  'hidden is a visitor preference and must persist like the theme');
assert(/roamBtn\.disabled = !shown;/.test(chip),
  'docking a wall nobody can see is not a choice, so the switch says so');

/* Separation: a plain pair loop, deliberately. A spatial grid costs a rebuild every frame to save
   comparisons that do not add up until a few hundred agents; there are six chips here. */
assert(/const separate = \(s, dt\) => \{/.test(chip) && /for \(let j = i \+ 1; j < chips\.length; j \+= 1\)/.test(chip),
  'chips must push off each other, and the pair loop is the cheap answer at this count');
assert(/const push = SEP_SPEED \* \(1 - d \/ gap\) \* dt;/.test(chip),
  'the separation steer is scaled by dt, or the same push lands twice as hard on a 120Hz screen');
assert(/const overlap = s - d;/.test(chip) && /if \(overlap <= 0\) continue;/.test(chip),
  'the hard de-overlap fires only on a real touch, so free space stays free');
assert(/if \(roaming\) \{\n      separate\(s, dt\);/.test(chip),
  'separation belongs to roaming; a docked list is already spaced by slot');
assert(!/new Map\(\)|new Uint8Array|new Float/.test(chip.slice(chip.indexOf('const separate'), chip.indexOf('const chips = entries.map'))),
  'separation must allocate nothing per frame — no grid, no scratch arrays');
const stepBody = chip.slice(chip.indexOf('const step = (now) => {'), chip.indexOf('const reflow = ()'));
assert(!/getComputedStyle|querySelectorAll|getBoundingClientRect/.test(stepBody),
  'no layout read may re-enter the frame loop; that is where the old stutter came from');
assert((chip.match(/getComputedStyle/g) || []).length <= 4,
  'style reads stay at init and on explicit switches, never per frame');
console.log('✅ 8. Arrival, separation and the visibility switch verified.');

/* 9. Background drift and the balanced scatter ----------------------------
   The wall is scenery: it wanders on its own heading, steers around the copy and keeps out of the
   pointer's way by being under it rather than by reacting to it. Six of them also have to use the
   whole page instead of the one widest gap. */
const drift = Number(/const DRIFT = (\d+)/.exec(chip)[1]);
assert(drift > 0 && drift <= 40, `a background drift of ${drift}px/s must stay slow enough to read text over`);
assert(/c\.vx \+= \(tvx - c\.vx\) \* ease;/.test(chip) && !/const rate = c\.mood/.test(chip),
  'one easing rate for the whole wander — the fast bolt rate belonged to the removed game');
assert(/biasX: Math\.cos\(angle\), biasY: Math\.sin\(angle\)/.test(chip),
  'the heading starts on the same random angle as the velocity, or the first frames stall');
assert(/const biasHeading = \(c, now\) =>/.test(chip) && /c\.nextBias = now \+ BIAS_EVERY/.test(chip),
  'the heading is re-picked from the openness map on a slow clock, which is where the randomness lives');
assert(/const a = rand\(0, Math\.PI \* 2\);/.test(chip) && /c\.biasX = Math\.cos\(a\);/.test(chip),
  'resuming the roam scatters from wherever the chips were parked, so it reads as a release');
assert(/if \(!roaming && reduce\) \{ const t = dockTarget\(c\); c\.x = t\.x; c\.y = t\.y; c\.rot = 0; \}/.test(chip),
  'reduced motion never runs the loop, so docking has to snap — otherwise the scatter is left on top of the page');
assert(!/TAG_RADIUS|TAG_SPEED|TAG_BREAK|TAG_COOLDOWN|c\.tagging|c\.nextTag|c\.fleeing/.test(chip),
  'the one-shot tag dart is gone; leaving its identifiers behind is dead state with no behaviour');

assert(/const assignHomes = \(\) =>/.test(chip) && /if \(!grid\.cells\[i\]\) continue;/.test(chip),
  'homes are picked from open cells only — a home on top of a paragraph is a defect');
assert(/let nearest = Infinity;[\s\S]{0,320}if \(nearest > pickScore\)/.test(chip),
  'the pick maximises the distance to the nearest home already taken: farthest-point, not random');
assert(/chips\.forEach\(\(c, i\) => \{\s*const home = open\[chosen\[i % chosen\.length\]\];/.test(chip),
  'every chip gets its own opening, so the wall spreads instead of sharing one gap');
assert(/t - homesAt > HOME_EVERY/.test(chip),
  'homes re-pick on a clock, not every scroll frame, or the whole wall drifts as you read');
assert(/if \(hd > s \* HOME_STRAY\)/.test(chip),
  'the pull home only applies once a chip has strayed, so the wander is not cancelled by it');
const stepBody9 = chip.slice(chip.indexOf('const step = (now) => {'), chip.indexOf('const reflow = ()'));
assert(!/assignHomes|maybeAssignHomes|new Set\(|new Map\(\)/.test(stepBody9),
  'the frame loop must not re-pick homes or allocate — that work belongs to the debounced measure');
assert(!/clientX|clientY|cursor\.(x|y|seen)|pointerId|addEventListener\('pointer/.test(stepBody9),
  'the frame loop may not read the pointer at all: a background that reacts to it distracts from the text above');
assert(chip.indexOf('maybeAssignHomes();') < chip.indexOf('let measureTimer'),
  'homes are assigned inside remeasure, alongside the grid it depends on');
console.log('✅ 9. Pointer-free background drift and the balanced scatter verified.');

/* 10. What must stay off the page ----------------------------------------
   The owner asked for identity and education, not project detail. These guards make that a
   property of the build rather than a note in a commit message: no project name or project
   figure anywhere under web/, and an empty work archive may never leave two silent holes.
   Tool names in skills[] are allowed and deliberately not on this list. */
const BANNED = [
  'AquaSentinel', 'ERA5', 'Olist', 'Marine Audio', 'Telegram Bot', 'Drought Atlas',
  'PDSI', 'SPEI', 'JJAS', '98K', '700+', '50+ years', '57 passing', '12-day',
];
const webFiles = [];
(function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(full); }
    else if (/\.(html|js|css|json)$/.test(e.name)) webFiles.push(full);
  });
})('web');
const hits = [];
webFiles.forEach((f) => {
  const body = fs.readFileSync(f, 'utf8');
  BANNED.forEach((term) => { if (body.includes(term)) hits.push(`${term} in ${path.relative(ROOT, f)}`); });
});
assert(!hits.length, `project detail is back on the page: ${hits.join(', ')}`);
const emptyWork = !P.featured.length && !P.projects.length;
if (emptyWork) {
  assert(typeof P.workNote === 'string' && P.workNote.length > 40,
    'with nothing published the work bands need a note, or two sections vanish and the numbering holes');
  const renderJs = fs.readFileSync(path.join(ROOT, 'web/js/render.js'), 'utf8');
  assert(/if \(!D\.workNote\) \{ hideSection\('work'\)/.test(renderJs) && /if \(!D\.workNote\) \{ hideSection\('projects'\)/.test(renderJs),
    'both bands must fall back to hiding when the note is removed, not render an empty shell');
  assert(/\$\('#projects-filters'\)\.hidden = true;/.test(renderJs) && /\$\('#rail'\)\.hidden = true;/.test(renderJs),
    'an empty archive must not leave filter pills or an empty rail on the page');
  assert(/\.more\.is-no-work \.rail-nav \{ display: none; \}/.test(sectionsCss),
    'the rail paddles have nothing to scroll and must be hidden with the rail');
}
console.log(`✅ 10. Project detail kept off the page (${BANNED.length} terms across ${webFiles.length} files); work bands ${emptyWork ? 'carry the note' : 'have content'}.`);

console.log('🎉 ALL CREDENTIALS BAND TESTS PASSED SUCCESSFULLY! 🎉\n');
