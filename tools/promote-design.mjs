/* Move the design from the template into your site -- and only the design.

   The template is where design work happens now, because breaking it costs nothing. Your site keeps
   its content. This command is the only path between them, and it is deliberately narrow:

     css/*                     design, copied
     js/* except data.js       design, copied
     *.html                    design, copied, then its generated regions refilled from YOUR data.js
     assets/work, assets/sky    stock imagery the design ships with, copied
     assets/badges/*            NEVER copied -- that artwork is evidence about a person
     js/data.js                 NEVER copied -- that is your life, not the template's

     node tools/promote-design.mjs --dry-run   show what would move
     node tools/promote-design.mjs --convert   one-time: wrap a page's head and no-JS card in region
                                               markers and lift their prose into data.js, losing no
                                               sentence; run it before the first promote
     node tools/promote-design.mjs             promote
*/

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { inject, extract, MARKS, discoveryFiles } from './static-copy.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'template', 'web');
const opt = (name, dflt) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? path.resolve(ROOT, hit.split('=')[1]) : dflt;
};
// --target=template/web converts the template's own pages; the default target is your site.
const DEST = opt('target', path.join(ROOT, 'web'));
const DRY = process.argv.includes('--dry-run');
const CONVERT = process.argv.includes('--convert');
const PAGES = { 'index.html': 'index', 'case-study.html': 'case-study' };

const load = (dir) => {
  const file = path.join(dir, 'js', 'data.js');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox);
  return sandbox.window.PORTFOLIO;
};

const copy = (rel) => {
  const from = path.join(SRC, rel);
  const to = path.join(DEST, rel);
  console.log(`  ${rel}${fs.existsSync(to) ? '' : ' (new)'}`);
  if (!DRY) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  }
};

// What counts as design. Anything not listed here is content or evidence, and stays put.
const designFiles = () => {
  const out = [];
  const walk = (dir, pre = '') => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = pre ? `${pre}/${e.name}` : e.name;
      if (e.isDirectory()) { if (e.name !== 'badges' && e.name !== 'me') walk(path.join(dir, e.name), rel); continue; }
      if (e.name === '.DS_Store' || rel === 'js/data.js') continue;
      if (/^assets\/badges\//.test(rel)) continue;
      out.push(rel);
    }
  };
  walk(SRC);
  return out.sort();
};

if (CONVERT) {
  const P = load(DEST);
  const generated = /^\s*\/\* GENERATED/m.test(fs.readFileSync(path.join(DEST, 'js', 'data.js'), 'utf8'));
  if (generated) console.log(`${path.relative(ROOT, DEST)}: data.js is generator-owned, so its static keys and theme colors come from tools/make-template.mjs. Marking regions only.`);
  const added = [];
  for (const [file, page] of Object.entries(PAGES)) {
    const full = path.join(DEST, file);
    const before = fs.readFileSync(full, 'utf8');
    if (before.includes(MARKS.head[0]) && before.includes(MARKS.noscript[0])) { console.log(`${file}: already marked.`); continue; }
    const { html, statics } = extract(before, page);
    fs.writeFileSync(full, html);
    if (!generated) added.push(...Object.entries(statics));
    console.log(`${file}: regions marked${Object.keys(statics).length ? ` (${Object.keys(statics).length} prose line(s) ${generated ? 'left with the generator' : 'to move into data.js'})` : ''}.`);
  }
  // theme-color now lives inside the generated region, so whatever the page carries is captured
  // first -- otherwise converting a page would silently repaint it with the template's default.
  const themeFile = path.join(DEST, 'js', 'data.js');
  const themeSrc = fs.readFileSync(themeFile, 'utf8');
  const urlAt = themeSrc.indexOf('    url: "",');
  if (!generated && !themeSrc.includes('themeColor') && urlAt > -1) {
    const themes = [];
    for (const [file, page] of Object.entries(PAGES)) {
      const m = /<meta name="theme-color" content="([^"]+)"/.exec(fs.readFileSync(path.join(DEST, file), 'utf8'));
      if (m) themes.push(`${JSON.stringify(page)}: ${JSON.stringify(m[1])}`);
    }
    if (themes.length) {
      const at = urlAt + '    url: "",'.length;
      const line = `\n    themeColor: { ${themes.join(', ')} },`;
      if (!DRY) fs.writeFileSync(themeFile, themeSrc.slice(0, at) + line + themeSrc.slice(at));
      console.log(`data.js: themeColor captured from the pages so the generated region can own it (${themes.join(', ')}).`);
    }
  }
  if (added.length) {
    const dataFile = path.join(DEST, 'js', 'data.js');
    const src = fs.readFileSync(dataFile, 'utf8');
    if (src.includes('  static: {')) console.log('data.js already has static keys; leaving them alone.');
    else {
      const anchor = src.indexOf('  hero: {');
      if (anchor === -1) throw new Error('data.js has no "hero: {" to insert the static block before -- add `static: { bio, caseStudyNote }` yourself, then re-run.');
      const block = `\n  // Managed by tools/promote-design.mjs: the words only the no-JS card needs. Lifted out of\n  // the HTML so promoting the design can never paste somebody else's name over yours.\n  static: ${JSON.stringify(Object.fromEntries(added), null, 4).replace(/\n/g, '\n  ')},\n\n`;
      if (!DRY) fs.writeFileSync(dataFile, src.slice(0, anchor) + block + src.slice(anchor));
      console.log(`data.js: added static keys for ${added.map(([k]) => k).join(', ')} -- unchanged wording, now owned by content.`);
    }
  }
  process.exit(0);
}

const headBytes = (rel) => {
  try { return execFileSync('git', ['show', `HEAD:${path.posix.join('web', rel)}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }); } catch { return null; }
};

/* Cache-busting is content, not design: the numbers in the template's HTML mean nothing here, and a
   promoted file that keeps its old ?v= is served to every returning visitor straight from cache. So
   any versioned reference whose bytes now differ from what is committed gets its number raised. */
function bumpVersions() {
  const refs = new Map();
  for (const file of Object.keys(PAGES)) {
    const html = fs.readFileSync(path.join(DEST, file), 'utf8');
    for (const m of html.matchAll(/([A-Za-z0-9/_.-]+\.(?:css|js))\?v=(\d+)/g)) {
      if (!refs.has(m[1])) refs.set(m[1], new Set());
      refs.get(m[1]).add(file);
    }
  }
  const bumped = [];
  for (const [rel, pages] of refs) {
    const now = fs.existsSync(path.join(DEST, rel)) ? fs.readFileSync(path.join(DEST, rel)) : null;
    const was = headBytes(rel);
    if (!now) continue;
    const changed = !was || !now.equals(was);
    // Changed bytes need HEAD + 1. Unchanged bytes still need at least HEAD: the shared template
    // may carry an older number, but it must never move this target's published version backwards.
    let raised = false;
    const esc = rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const file of pages) {
      const full = path.join(DEST, file);
      const headPage = headBytes(file)?.toString('utf8') || '';
      const headV = new RegExp(`${esc}\\?v=(\\d+)`).exec(headPage)?.[1];
      const before = fs.readFileSync(full, 'utf8');
      const out = before.replace(new RegExp(`(${esc}\\?v=)(\\d+)`), (m, a, b) => {
        if (!headV) return m;
        const minimum = Number(headV) + (changed ? 1 : 0);
        return Number(b) < minimum ? `${a}${minimum}` : m;
      });
      if (out !== before) { raised = true; if (!DRY) fs.writeFileSync(full, out); }
    }
    if (raised) bumped.push(rel);
  }
  return bumped;
}

const P = load(DEST);
const discovery = discoveryFiles(P);
console.log(`promote ${path.relative(ROOT, SRC)} -> ${path.relative(ROOT, DEST)}${DRY ? ' (dry run, nothing written)' : ''}\n`);
const files = designFiles();
for (const rel of files) {
  if (discovery[rel]) {
    console.log(`  ${rel} (generated from your data.js)`);
    if (!DRY) fs.writeFileSync(path.join(DEST, rel), discovery[rel]);
    continue;
  }
  if (PAGES[rel]) {
    const html = fs.readFileSync(path.join(SRC, rel), 'utf8');
    if (!html.includes(MARKS.head[0])) throw new Error(`template/${rel} has no generated regions -- the template is older than this tool. Run make-template.`);
    let filled = inject(html, P, PAGES[rel]);
    // inject() also fills the identity marks (brand name, initials, favicon, copyright line), so a
    // promoted page cannot keep showing the template's "Your Name" above your own work.
    console.log(`  ${rel} (regions refilled from your data.js)`);
    if (!DRY) fs.writeFileSync(path.join(DEST, rel), filled);
    continue;
  }
  copy(rel);
}

const drift = files.filter((rel) => !PAGES[rel]).length;
console.log(`\ndesign files moved: ${drift}, pages refilled: ${Object.keys(PAGES).length}.`);
const bumped = bumpVersions();
console.log(bumped.length ? `cache-busting raised for: ${bumped.join(', ')}` : 'cache-busting: no file changed against what is committed, nothing raised.');
console.log('next: ./tests/run.sh   (the parity guard re-checks leaks, regions and version honesty)');
if (!DRY && !fs.existsSync(path.join(DEST, 'index.html'))) console.error('web/index.html missing after promote -- something is wrong with the copy list.');
void execFileSync;
