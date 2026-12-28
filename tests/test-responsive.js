// Responsive invariants. These are the classes of breakage that a viewport sweep catches only while
// they are already shipped, so they are asserted against the source instead.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');

console.log('Starting responsive-invariant verification...\n');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const CSS = {
  'web/css/base.css': read('web/css/base.css'),
  'web/css/sections.css': read('web/css/sections.css'),
  'web/css/case-study.css': read('web/css/case-study.css'),
};
const appJs = read('web/js/app.js');

// Strip minmax() calls: a bare fr is legal as their max bound, and only there.
const stripMinmax = (s) => s.replace(/minmax\((?:[^()]|\([^()]*\))*\)/g, 'MINMAX');

// Every declaration value for `prop`, whether a rule packs several declarations on one line or
// wraps one across several. Splitting file text on newlines misses both and passes vacuously.
function valuesOf(css, prop) {
  const re = new RegExp(`(?:^|[\\s;{])${prop}:\\s*([^;{}]+)`, 'g');
  const out = [];
  let m;
  while ((m = re.exec(css))) out.push(m[1].trim());
  return out;
}

function splitTracks(value) {
  const out = [];
  let depth = 0;
  let cur = '';
  const flush = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
  for (const ch of value) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    // Tracks separate on commas and on plain spaces; either way, only outside parentheses.
    if (depth === 0 && (ch === ',' || /\s/.test(ch))) { flush(); continue; }
    cur += ch;
  }
  flush();
  return out;
}

const trackOf = (token) =>
  /^repeat\(/.test(token)
    ? token.replace(/^repeat\(\s*[^,]+,\s*/, '').replace(/\)\s*$/, '').trim()
    : token;

// 1. Every grid *column* that is a bare fraction must be able to shrink to zero. A plain `1fr` is
//    minmax(auto, 1fr), so one long token in that column forces the track past the container.
//    Rows are excluded: the accordion collapse is built on grid-template-rows: 0fr / 1fr.
let checked = 0;
for (const [file, css] of Object.entries(CSS)) {
  for (const prop of ['grid-template-columns']) {
    for (const value of valuesOf(css, prop)) {
      for (const token of splitTracks(stripMinmax(value))) {
        const track = trackOf(token);
        if (/^\d*\.?\d*f[rR]$/.test(track)) {
          throw new Error(
            `${file}: bare "${track}" track in ${prop}: ${value} — write minmax(0, ${track}) so it can shrink`
          );
        }
        checked += 1;
      }
    }
  }
}
assert(checked > 40, `only saw ${checked} grid tracks; the parser has probably stopped matching`);
console.log(`1. All ${checked} grid tracks are shrinkable or fixed-size.`);

// 2. The pinned scroll story may only stay pinned while the sticky box is taller than the content
//    it clips. Both the CSS unlock and the JS gate must exist and agree on the same height.
const unlock = CSS['web/css/sections.css'].match(/@media[^\n]*\bmax-height:\s*(\d+)px[^\n]*\{([\s\S]{0,400}?)\.process\s*\{\s*height:\s*auto/);
assert(unlock, 'sections.css must unlock the pinned .process layout on a short viewport');
const pinMin = appJs.match(/PIN_MIN_H\s*=\s*(\d+)/);
assert(pinMin, 'app.js must define PIN_MIN_H next to the processOn() height gate');
assert(
  /processOn[\s\S]{0,400}innerHeight\s*>\s*PIN_MIN_H/.test(appJs),
  'app.js processOn() must require innerHeight > PIN_MIN_H, or JS keeps driving a pinned story the CSS has unstacked'
);
assert(
  Number(unlock[1]) === Number(pinMin[1]),
  `CSS unpins at ${unlock[1]}px but JS pins above ${pinMin[1]}px — the band between the two clips the story`
);
console.log(`2. Pinned story unlocks below ${unlock[1]}px in CSS and JS together.`);

// 3. Vertical rhythm has to track the shorter axis, otherwise a wide-but-short window spends most
//    of its height on section padding. The cap must sit OUTSIDE the clamp: a clamp floor below the
//    designed value would quietly re-space every phone.
assert(
  /--section-y:\s*min\(\s*clamp\(84px,\s*11vw,\s*148px\),\s*\d+svh\s*\)/.test(CSS['web/css/base.css']),
  '--section-y must stay min(clamp(84px, 11vw, 148px), <svh cap>) so short windows tighten and phones keep 84px'
);
console.log('3. Section rhythm is height-aware and keeps its designed floor.');

// 4. Controls that only appear at tablet widths still need a finger-sized target.
const coarse = Object.entries(CSS).filter(([, css]) => /@media\s*\(pointer:\s*coarse\)/.test(css)).map(([f]) => f);
assert(
  coarse.length === 3,
  `expected a (pointer: coarse) target block in all three stylesheets, found: ${coarse.join(', ') || 'none'}`
);
assert(
  /@media\s*\(pointer:\s*coarse\)[\s\S]{0,900}min-height:\s*44px/.test(CSS['web/css/base.css']),
  'base.css coarse block must raise nav and button targets to 44px'
);
console.log('4. Coarse-pointer hit areas present in base, sections and case-study.');

// 5. A hard px width above the smallest supported viewport needs a fluid ceiling beside it.
const MIN_VIEWPORT = 320;
for (const [file, css] of Object.entries(CSS)) {
  for (const value of valuesOf(css, 'width')) {
    const px = [...value.matchAll(/(\d+(?:\.\d+)?)px/g)].map((x) => Number(x[1]));
    const widest = Math.max(0, ...px);
    const fluid = /min\(|clamp\(|vw|%/.test(value);
    assert(
      widest <= MIN_VIEWPORT || fluid,
      `${file}: "width: ${value}" sets ${widest}px with no fluid ceiling — it overflows a ${MIN_VIEWPORT}px viewport`
    );
  }
}
console.log('5. No unbounded fixed widths in the stylesheets.');

// 6. At phone widths the initials retain the brand while the long name yields enough room for a
//    full-size navigation target. The menu is the only navigation route at these widths.
const phoneStart = CSS['web/css/base.css'].indexOf('@media (max-width: 430px)');
const phoneEnd = CSS['web/css/base.css'].indexOf('@media (max-width: 734px)', phoneStart);
const phoneCss = CSS['web/css/base.css'].slice(phoneStart, phoneEnd);
assert(phoneStart >= 0 && phoneEnd > phoneStart, 'the phone navigation section must be present');
assert(/\.menu-toggle\s*\{\s*width:\s*44px;\s*height:\s*44px;/.test(phoneCss),
  'the <=430px menu button must have a 44x44px target');
assert(/\.brand-name\s*\{[^}]*display:\s*none/.test(phoneCss),
  'the long brand name must yield to the compact initials at <=430px');
console.log('6. Phone navigation keeps a 44px target and a compact brand.');

// 7. The credential sticker wall must not roam where there is no gutter to roam in. Below the
//    threshold the chips stay docked, so they cannot land on the CTAs or the body copy.
const floatsSrc = fs.readFileSync(path.join(ROOT, 'web/js/credential-floats.js'), 'utf8');
assert(/const ROAM_MIN_WIDTH = 1000;/.test(floatsSrc),
  'the sticker wall needs an explicit minimum width for roaming');
assert(/if \(!canRoam\(\)\) roaming = false;/.test(floatsSrc),
  'a narrow viewport must force the sticker wall into docked mode');
assert(/roamBtn\.hidden = !canRoam\(\);/.test(floatsSrc),
  'the roam switch must be hidden where roaming is not offered');
assert(/if \(!want && roaming\) \{ roaming = false; applyRoam\(false\); \}/.test(floatsSrc),
  'resizing below the threshold must re-dock roaming stickers');
assert(/@media \(max-width: 999px\) \{\s*\.site-floats \{ display: none !important; \}/.test(CSS['web/css/base.css']),
  'the sticker wall must be hidden below the roaming threshold instead of covering the reading column');
console.log('7. The sticker wall is suppressed below its roaming threshold.');

console.log('\nALL RESPONSIVE TESTS PASSED\n');
