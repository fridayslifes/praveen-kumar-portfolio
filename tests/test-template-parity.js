/* Skeleton/template parity: the same structure as main, the opposite content contract.

   main's web/ carries real personal content; skeleton's web/ carries placeholder demo content.
   Both branches share the same design-shape rules:
     1. template/web/ renders every designed feature (or the named real-data exceptions);
     2. every key path in web/js/data.js exists in template/web/js/data.js;
     3. NOTHING personal from main leaks into this branch -- not in template/, not in web/;
     4. every footer icon has a glyph in render.js, on both sides;
     5. template/ is byte-for-byte what the generator writes, and both page pairs carry regions;
     6. web/ design files are not ahead of template/web (promotion debt is fine; orphans are not);
     7. changed versioned assets carry a raised ?v=.

   This test reads main from a worktree when one exists, else from the committed ref, so it can
   run on the skeleton branch in CI without a main checkout. */

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');
const { pathToFileURL } = require('node:url');

console.log('Starting skeleton template-parity verification...\n');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'web');
const TPL = path.join(ROOT, 'template', 'web');
const MARKS = ['<!-- @head:start -->', '<!-- @head:end -->', '<!-- @noscript:start -->', '<!-- @noscript:end -->'];
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

(async () => {
  const guard = await import(pathToFileURL(path.join(ROOT, 'tools', 'feature-guard.mjs')).href);
  const loadDir = (rootDir) => guard.load(null, rootDir);
  const site = loadDir(ROOT);
  const tpl = loadDir(path.join(ROOT, 'template'));
  const siteInv = guard.inventory(site);
  const tplInv = guard.inventory(tpl);

  // 1. Template is the feature demo. Two things cannot be faked: live GitHub account, real resume PDF.
  const NEEDS_REAL_DATA = {
    'open-source': "person.github must name a live account or the band prints another person's work",
    'footer.resume': 'a résumé button needs a real PDF; a demo PDF is a broken promise',
  };
  const unfed = guard.gaps(tpl).map((line) => line.split(' not fed')[0]);
  const unexplained = unfed.filter((id) => !NEEDS_REAL_DATA[id]);
  assert(!unexplained.length, `template is not feature-complete: ${unexplained.join(', ')} is designed but not demoed. Feed it in tools/make-template.mjs.`);
  console.log(`1. Template renders ${Object.values(tplInv.features).filter((f) => f.shows).length}/${Object.keys(tplInv.features).length} features; ${Object.keys(NEEDS_REAL_DATA).length} gated on real data.`);

  // 2. Schema parity, by dotted key path.
  const pathsOf = (o, pre = '') => {
    if (Array.isArray(o)) return o.length ? pathsOf(o[0], `${pre}[]`) : [];
    if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => [`${pre}${k}`, ...pathsOf(v, `${pre}${k}.`)]);
    return [];
  };
  const sitePaths = pathsOf(site.P);
  const tplPaths = new Set(pathsOf(tpl.P));
  const missing = sitePaths.filter((p) => !tplPaths.has(p));
  assert(!missing.length, `template is missing ${missing.join(', ')} -- web/ gained a field the generator did not follow. Add it to tools/make-template.mjs.`);
  console.log(`2. All ${sitePaths.length} key paths from web/data.js exist in template/data.js.`);

  // 3. No personal data from main leaks into this skeleton branch. main is read from a worktree when
  // one exists, else from the local ref, else from origin/main (the ref GitHub Actions has even on a
  // detached checkout). Only a local, non-CI machine may skip: in CI the guard is the whole point,
  // so a missing ref is a failure, not a pass.
  const mainWorktree = guard.worktreeOf('main');
  let mainState = null;
  try {
    mainState = guard.load(mainWorktree ? null : 'main', mainWorktree);
  } catch (e) {
    try {
      mainState = guard.load('origin/main', null);
    } catch (e2) {
      if (process.env.CI) {
        throw new Error(`cannot read main or origin/main in CI (${e.message.split('\n')[0]}) -- the workflow must fetch the base branch (see .github/workflows/verify.yml), because the personal-leak guard cannot be allowed to skip itself here.`);
      }
      console.log(`3. SKIP personal-leak check: cannot read main (${e.message.split('\n')[0]}).`);
      mainState = null;
    }
  }
  if (mainState) {
    const collect = (P) => {
      const out = new Set();
      const add = (v, min = 6) => { if (typeof v === 'string' && v.trim().length > min) out.add(v.trim()); };
      ['name', 'role', 'location', 'email', 'github'].forEach((k) => add(P.person?.[k], 2));
      ['description', 'title'].forEach((k) => add(P.meta?.[k]));
      ['bio', 'caseStudyNote'].forEach((k) => add(P.static?.[k]));
      add(P.ribbon?.text);
      add(P.hero?.subtitle);
      (P.experience || []).concat(P.education || []).forEach((r) => {
        ['role', 'company', 'location', 'period', 'summary'].forEach((k) => add(r[k]));
        (r.tags || []).forEach((t) => add(t, 4));
      });
      (P.badges || []).concat(P.stickers || []).forEach((r) => ['name', 'issuer', 'summary', 'img', 'date', 'credentialId'].forEach((k) => add(r[k])));
      (P.skills || []).forEach((g) => (g.items || []).forEach((item) => add(item, 5)));
      (P.tools || []).forEach((t) => add(t, 5));
      (P.about?.facts || []).forEach((f) => add(f.value));
      (P.socials || []).forEach((s) => add(s.url, 4));
      (P.person?.location || '').split(/,\s*/).forEach((token) => add(token, 3));
      return out;
    };
    const readTree = (dir) => [
      fs.readFileSync(path.join(dir, 'js', 'data.js'), 'utf8'),
      fs.readFileSync(path.join(dir, 'index.html'), 'utf8'),
      fs.existsSync(path.join(dir, 'assets', 'badges')) ? fs.readdirSync(path.join(dir, 'assets', 'badges')).join(' ') : '',
    ].join('\n');
    const skelText = readTree(SITE) + '\n' + readTree(TPL);
    const leaks = [...collect(mainState.P)].filter((v) => skelText.includes(v));
    assert(!leaks.length, `${leaks.length} personal value(s) from main leaked into skeleton: ${leaks.slice(0, 4).map((l) => `"${l}"`).join(', ')}${leaks.length > 4 ? '...' : ''}. Skeleton must stay publishable as anybody's.`);
    console.log(`3. None of the ${collect(mainState.P).size} personal values from main leak into skeleton.`);
  }

  // 4. Footer icon glyphs resolve on both sides.
  [['web', siteInv], ['template', tplInv]].forEach(([who, inv]) => {
    assert(!inv.missingGlyphs.length, `${who} asks for icon(s) ${inv.missingGlyphs.join(', ')} with no glyph in render.js (available: ${inv.iconGlyphs.join(', ')})`);
  });
  console.log(`4. Footer glyphs resolve. web [${siteInv.socials.join(', ')}], template [${tplInv.socials.join(', ')}].`);

  // 5. Generated files stay generated.
  execFileSync('node', [path.join(ROOT, 'tools', 'make-template.mjs'), '--check'], { cwd: ROOT, stdio: 'pipe' });
  for (const [dir, who] of [[SITE, 'web'], [TPL, 'template/web']]) {
    for (const file of ['index.html', 'case-study.html']) {
      const html = fs.readFileSync(path.join(dir, file), 'utf8');
      MARKS.forEach((m) => assert(html.includes(m), `${who}/${file} is missing ${m} -- without both regions promote cannot refill the page's own words.`));
    }
  }
  console.log('5. template/ is byte-for-byte what the generator writes, and all four pages carry their regions.');

  // 6. Design drift: web/ must not have design files template/ lacks (promote would delete them).
  const list = (dir, pre = '') => fs.readdirSync(path.join(dir, pre || '.'), { withFileTypes: true }).flatMap((e) => {
    const rel = pre ? `${pre}/${e.name}` : e.name;
    if (e.isDirectory()) return e.name === 'badges' ? [] : list(dir, rel);
    if (e.name === '.DS_Store' || e.name === '.deployinn.json' || rel === 'js/data.js' || /^assets\/badges\//.test(rel)) return [];
    return [rel];
  });
  const tplFiles = new Set(list(TPL));
  const siteFiles = new Set(list(SITE));
  const orphan = [...siteFiles].filter((f) => !tplFiles.has(f));
  assert(!orphan.length, `web/ has design files template/ does not: ${orphan.join(', ')}. Promote would delete them -- move that work into template/ first.`);
  const differ = [...siteFiles].filter((f) => {
    const a = path.join(SITE, f); const b = path.join(TPL, f);
    return fs.existsSync(b) && !fs.readFileSync(a).equals(fs.readFileSync(b));
  });
  console.log(`6. Design files: ${siteFiles.size} in web/. ${differ.length ? `${differ.length} differ from template (${differ.join(', ')}) -- run tools/promote-design.mjs.` : 'web and template agree.'}`);

  // 7. Version honesty.
  const stale = [];
  for (const page of ['index.html', 'case-study.html']) {
    const now = fs.readFileSync(path.join(SITE, page), 'utf8');
    let was = '';
    try { was = git('show', `HEAD:web/${page}`); } catch { /* no HEAD version */ }
    for (const m of now.matchAll(/([A-Za-z0-9/_.-]+\.(?:css|js))\?v=(\d+)/g)) {
      const rel = m[1];
      const bytes = fs.existsSync(path.join(SITE, rel)) ? fs.readFileSync(path.join(SITE, rel)) : null;
      let committed = null;
      try { committed = execFileSync('git', ['show', `HEAD:web/${rel}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }); } catch { committed = null; }
      if (!bytes || (committed && bytes.equals(committed))) continue;
      const headV = (new RegExp(`${rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\?v=(\\d+)`).exec(was) || [])[1];
      if (headV && Number(m[2]) <= Number(headV)) stale.push(`${page}: ${rel} is at v=${m[2]} but its bytes changed (committed v=${headV})`);
    }
  }
  assert(!stale.length, `version numbers are lying:\n  ${stale.join('\n  ')}\n\nRun: node tools/promote-design.mjs (it raises ?v= for whatever changed).`);
  console.log(`7. Every versioned file whose bytes changed since HEAD carries a raised ?v=.`);

  console.log('\nALL SKELETON TEMPLATE-PARITY TESTS PASSED\n');
})().catch((e) => { console.error(`FAIL ${e.message}`); process.exit(1); });
