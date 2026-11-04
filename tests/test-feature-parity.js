/* Feature parity between the master (main) and the generated template (skeleton).

   This is the guard against the failure that already happened here once: a placeholder value went
   missing, somebody deleted the element that showed it, and the design quietly lost a footer icon,
   the stats band, the process story, the featured tiles and the archive. Nothing noticed, because
   every suite was busy checking the content that was still there.

   Rules, in order:
     1. every feature that renders on main renders on the skeleton -- the copy is never poorer than
        the master;
     2. the skeleton renders every designed feature except the two that need a live third-party
        account or a real file, and those two are named with their reason;
     3. every key path main has exists on the skeleton, so the generator cannot forget a new field;
     4. every footer icon has a glyph in render.js, so an icon row cannot reference art that lacks;
     5. no personal value from main reaches the skeleton -- not in data.js, not in a file name.

   Whichever branch you are standing in, the side you are on is read from the working tree and the
   other side from git, so an uncommitted edit is checked before it becomes history. */

const { execFileSync } = require('node:child_process');
const path = require('node:path');
const assert = require('node:assert');
const { pathToFileURL } = require('node:url');

console.log('Starting feature-parity verification...\n');

const ROOT = path.resolve(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
const branch = git('rev-parse', '--abbrev-ref', 'HEAD').trim();

(async () => {
  const guard = await import(pathToFileURL(path.join(ROOT, 'tools', 'feature-guard.mjs')).href);
  const side = (name) => guard.inventory(guard.load(name === branch ? null : name));
  const main = side('main');
  const skel = side('skeleton');
  if (branch !== 'main' && branch !== 'skeleton') console.log(`(note: this checkout is on "${branch}", so both sides are read from their branch refs, not from these files)`);

  // 1. The template can only ever be as rich as the master.
  const lost = Object.values(main.features).filter((f) => f.shows && !skel.features[f.id].shows);
  assert(!lost.length, `the skeleton does not render ${lost.map((f) => `${f.id} (${f.cost})`).join('; ')} that main does. Re-run: node tools/make-skeleton.mjs --out=<skeleton worktree>`);
  console.log(`1. All ${Object.values(main.features).filter((f) => f.shows).length} features main renders also render on the skeleton.`);

  // 2. The template is feature-complete on purpose. Two features cannot be faked: the GitHub band
  //    would fetch somebody else's repositories, and a résumé link that points at nothing is worse
  //    than no link. They are named here so the exception stays visible instead of becoming normal.
  const NEEDS_REAL_DATA = {
    'open-source': "person.github must name a live account or the band prints another person's work",
    'footer.resume': 'a resume button needs a real PDF; a demo PDF is a broken promise',
  };
  const unfed = guard.gaps(guard.load(branch === 'skeleton' ? null : 'skeleton')).map((line) => line.split(' not fed')[0]);
  const unexplained = unfed.filter((id) => !NEEDS_REAL_DATA[id]);
  assert(!unexplained.length, `the skeleton is not feature-complete: ${unexplained.join(', ')} designed but not demoed. Re-run the generator.`);
  console.log(`2. The skeleton renders every designed feature except ${Object.keys(NEEDS_REAL_DATA).length} gated on real data (${Object.values(NEEDS_REAL_DATA).join('; ')}).`);

  // 3. Schema parity, by dotted key path. Arrays are compared through their first row, so a list
  //    that main leaves empty cannot invent a difference.
  const pathsOf = (o, pre = '') => {
    if (Array.isArray(o)) return o.length ? pathsOf(o[0], `${pre}[]`) : [];
    if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => [`${pre}${k}`, ...pathsOf(v, `${pre}${k}.`)]);
    return [];
  };
  const masterPaths = pathsOf(guard.load(branch === 'main' ? null : 'main').P);
  const skelPaths = new Set(pathsOf(guard.load(branch === 'skeleton' ? null : 'skeleton').P));
  const missing = masterPaths.filter((p) => !skelPaths.has(p));
  assert(!missing.length, `the skeleton has no ${missing.join(', ')} -- main has it, so the design moved and the generator did not follow`);
  console.log(`3. All ${masterPaths.length} key paths from main exist in the skeleton.`);

  // 4. Footer icons need a glyph. A row naming art render.js cannot draw renders an empty button --
  //    that is how a designed element stops existing while its data still looks fine.
  [main, skel].forEach((inv, i) => {
    assert(!inv.missingGlyphs.length, `${i ? 'skeleton' : 'main'} asks for icon(s) ${inv.missingGlyphs.join(', ')} with no glyph in render.js (available: ${inv.iconGlyphs.join(', ')})`);
  });
  const richer = skel.socials.filter((s) => !main.socials.includes(s));
  console.log(`4. Glyphs resolve on both sides. Footer: main [${main.socials.join(', ')}], skeleton [${skel.socials.join(', ')}]${richer.length ? ` -- ${richer.join(', ')} demoed only on the skeleton; main still needs the handle` : ''}.`);

  // 5. Nothing about the owner crosses into the template: names, employers, cities, handles,
  //    credential text -- checked against the whole generated file and the artwork file names.
  const m = guard.load(branch === 'main' ? null : 'main').P;
  const personal = new Set();
  const add = (v) => { if (typeof v === 'string' && v.trim().length > 2) personal.add(v.trim()); };
  ['name', 'initials', 'role', 'location', 'email', 'github'].forEach((k) => add(m.person?.[k]));
  (m.experience || []).concat(m.education || []).forEach((r) => ['role', 'company', 'location', 'period', 'summary'].forEach((k) => add(r[k])));
  (m.badges || []).concat(m.stickers || []).forEach((r) => ['name', 'issuer', 'summary', 'img'].forEach((k) => add(r[k])));
  (m.about?.facts || []).forEach((f) => add(f.value));
  (m.socials || []).forEach((s) => add(s.url));
  add(m.meta?.description);
  (m.person?.location || '').split(/,\s*/).forEach((token) => add(token));
  const here = branch === 'skeleton';
  const skelDataSrc = here ? fs.readFileSync(path.join(ROOT, 'web', 'js', 'data.js'), 'utf8') : git('show', 'skeleton:web/js/data.js');
  const skelArt = here
    ? (fs.existsSync(path.join(ROOT, 'web', 'assets', 'badges')) ? fs.readdirSync(path.join(ROOT, 'web', 'assets', 'badges')).join(' ') : '')
    : git('ls-tree', '-r', '--name-only', 'skeleton', 'web/assets/badges').replace(/\n/g, ' ');
  const target = `${skelDataSrc} ${skelArt}`;
  const leaks = [...personal].filter((v) => target.includes(v));
  assert(!leaks.length, `${leaks.length} value(s) from main appear in the skeleton template: ${leaks.slice(0, 4).map((l) => `"${l}"`).join(', ')}${leaks.length > 4 ? '...' : ''}. Nothing personal may be published on the other branch.`);
  console.log(`5. None of the ${personal.size} personal values from main reach the skeleton.`);

  console.log('\nALL FEATURE-PARITY TESTS PASSED\n');
})().catch((e) => { console.error(`FAIL ${e.message}`); process.exit(1); });
