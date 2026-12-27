/* One folder, two halves: web/ is your site, template/ is the design with demo content.

   Design is authored in template/, content is authored in web/js/data.js, and the only thing that
   crosses between them is tools/promote-design.mjs. This suite is what makes that safe without
   anybody remembering the rules:

     1. the template renders every feature the design supports, except the ones that cannot be
        faked -- those are named with their reason, so the exception stays visible;
     2. every key path your data.js has exists in the template, so a new field cannot be forgotten
        by the generator;
     3. nothing personal reaches the template -- names, employers, cities, dates, handles, stack,
        credential text, or a file name;
     4. nothing placeholder reaches your site -- the same rule in the other direction, because a
        promoted "Your Name" on a page with your work on it is the worse failure;
     5. every footer icon has a glyph in render.js, on both sides;
     6. template/ is byte-for-byte what the generator writes, and both sites still carry their
        generated regions -- so nobody hand-edits a file that is owned by a tool;
     7. the design in your site is not ahead of the template. Files that differ are promotion owed;
        a file your site has and the template lacks is a promotion that would DELETE design, so it
        fails instead of warning. */

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');
const { pathToFileURL } = require('node:url');

console.log('Starting template-parity verification...\n');

const ROOT = path.resolve(__dirname, '..');
const SITE = path.join(ROOT, 'web');
const TPL = path.join(ROOT, 'template', 'web');
const MARKS = ['<!-- @head:start -->', '<!-- @head:end -->', '<!-- @noscript:start -->', '<!-- @noscript:end -->'];

(async () => {
  const guard = await import(pathToFileURL(path.join(ROOT, 'tools', 'feature-guard.mjs')).href);
  // guard.load takes the folder that *contains* web/, not web/ itself.
  const loadDir = (rootDir) => guard.load(null, rootDir);
  const site = loadDir(ROOT);
  const tpl = loadDir(path.join(ROOT, 'template'));
  const siteInv = guard.inventory(site);
  const tplInv = guard.inventory(tpl);

  // 1. The template is the feature demo. Two things cannot be invented: a GitHub band needs a live
  //    account (or it prints somebody else's repositories), and a resume button needs a real PDF.
  const NEEDS_REAL_DATA = {
    'open-source': "person.github must name a live account or the band prints another person's work",
    'footer.resume': 'a résumé button needs a real PDF; a demo PDF is a broken promise',
  };
  const unfed = guard.gaps(tpl).map((line) => line.split(' not fed')[0]);
  const unexplained = unfed.filter((id) => !NEEDS_REAL_DATA[id]);
  assert(!unexplained.length, `the template is not feature-complete: ${unexplained.join(', ')} is designed but not demoed. Feed it in tools/make-template.mjs.`);
  console.log(`1. Template renders ${Object.values(tplInv.features).filter((f) => f.shows).length}/${Object.keys(tplInv.features).length} features; ${Object.keys(NEEDS_REAL_DATA).length} gated on real data (${Object.values(NEEDS_REAL_DATA).join('; ')}).`);

  // 2. Schema parity, by dotted key path. Arrays compare through their first row, so a list your
  //    site leaves empty cannot invent a difference.
  const pathsOf = (o, pre = '') => {
    if (Array.isArray(o)) return o.length ? pathsOf(o[0], `${pre}[]`) : [];
    if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => [`${pre}${k}`, ...pathsOf(v, `${pre}${k}.`)]);
    return [];
  };
  const sitePaths = pathsOf(site.P);
  const tplPaths = new Set(pathsOf(tpl.P));
  const missing = sitePaths.filter((p) => !tplPaths.has(p));
  assert(!missing.length, `the template has no ${missing.join(', ')} -- your site gained a field and the generator did not follow. Add it to tools/make-template.mjs.`);
  console.log(`2. All ${sitePaths.length} key paths from your data.js exist in the template.`);

  // 3+4. Leaks, both directions. Values below the length floor are skipped on purpose: "Earned" and
  //    "PK" are vocabulary, not identifiers, and matching them turns a leak check into noise nobody
  //    reads. 'Project One' is excluded by the same logic -- it is a real case-study title on both
  //    sides, not a placeholder that wandered.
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
    fs.readdirSync(path.join(dir, 'assets', 'badges')).join(' '),
  ].join('\n');
  const siteText = readTree(SITE);
  const tplText = readTree(TPL);
  const forward = [...collect(site.P)].filter((v) => tplText.includes(v));
  assert(!forward.length, `${forward.length} value(s) from your site reached the template: ${forward.slice(0, 3).map((l) => `"${l}"`).join(', ')}${forward.length > 3 ? '...' : ''}. The template must stay publishable as anybody's.`);
  // A placeholder is a phrase, not a word. "Automation" is the template's generic tool chip and also
  // ordinary vocabulary that appears legitimately in a real workshop title -- matching single words
  // would keep this rule red forever, and a rule that is always red is a rule nobody reads. Same
  // reason "Project One" is excluded: it is a case-study title on both sides, not a stranger's text.
  const isPlaceholder = (v) => /^(Your |Example |Reviewer |Category |Second |Live site$)/.test(v)
    || /20XX|19XX|example\.com|your[-_]handle|Company Name|University Name|Role, Company/.test(v);
  const backward = [...collect(tpl.P)].filter((v) => isPlaceholder(v) && siteText.includes(v));
  assert(!backward.length, `${backward.length} placeholder value(s) are live on your site: ${backward.slice(0, 3).map((l) => `"${l}"`).join(', ')}${backward.length > 3 ? '...' : ''}. A promoted template sentence on a page with your work on it reads as you.`);
  console.log(`3. None of the ${collect(site.P).size} personal values leave your site.`);
  console.log(`4. None of the ${collect(tpl.P).size} placeholder values entered it.`);

  // 5. A footer icon with no glyph renders an empty button: a designed element that stops existing
  //    while its data still looks fine.
  [['site', siteInv], ['template', tplInv]].forEach(([who, inv]) => {
    assert(!inv.missingGlyphs.length, `${who} asks for icon(s) ${inv.missingGlyphs.join(', ')} with no glyph in render.js (available: ${inv.iconGlyphs.join(', ')})`);
  });
  console.log(`5. Footer glyphs resolve. site [${siteInv.socials.join(', ')}], template [${tplInv.socials.join(', ')}].`);

  // 6. Generated files stay generated. Hand-editing template/web/js/data.js is invisible until the
  //    next regeneration silently undoes it, so the generator itself is asked whether it agrees.
  execFileSync('node', [path.join(ROOT, 'tools', 'make-template.mjs'), '--check'], { cwd: ROOT, stdio: 'pipe' });
  for (const [dir, who] of [[SITE, 'web'], [TPL, 'template/web']]) {
    for (const file of ['index.html', 'case-study.html']) {
      const html = fs.readFileSync(path.join(dir, file), 'utf8');
      MARKS.forEach((m) => assert(html.includes(m), `${who}/${file} is missing ${m} -- without both regions a promote cannot refill the page's own words.`));
    }
  }
  console.log('6. template/ is byte-for-byte what the generator writes, and all four pages carry their regions.');

  // 7. Promotion debt is fine; design that exists only on your site is not, because the next
  //    promote would delete it.
  const list = (dir, pre = '') => fs.readdirSync(path.join(dir, pre || '.'), { withFileTypes: true }).flatMap((e) => {
    const rel = pre ? `${pre}/${e.name}` : e.name;
    if (e.isDirectory()) return e.name === 'badges' ? [] : list(dir, rel);
    // .deployinn.json is where this site is published, not how it looks: it names an account folder
    // and has no business in a template anybody can download.
    // assets/me/ is the owner's own photo folder (docs/content-system.md): personal content, never
    // a design file, and promote-design skips it too -- so it must not count as promotion debt.
    if (e.name === '.DS_Store' || e.name === '.deployinn.json' || rel === 'js/data.js' || /^assets\/(badges|me)\//.test(rel)) return [];
    return [rel];
  });
  const tplFiles = new Set(list(TPL));
  const siteFiles = new Set(list(SITE));
  const orphan = [...siteFiles].filter((f) => !tplFiles.has(f));
  assert(!orphan.length, `web/ has design files the template does not: ${orphan.join(', ')}. Promote would delete them -- move that work into template/ first.`);
  const differ = [...siteFiles].filter((f) => {
    const a = path.join(SITE, f);
    const b = path.join(TPL, f);
    return fs.existsSync(b) && !fs.readFileSync(a).equals(fs.readFileSync(b));
  });
  console.log(`7. Design files: ${siteFiles.size} in web/. ${differ.length ? `${differ.length} ahead of or behind the template (${differ.join(', ')}) -- run tools/promote-design.mjs.` : 'web and template agree.'}`);

  // 8. A file whose bytes differ from what is committed cannot still be advertised at the committed
  //    version: the browser serves the cached one and the change is invisible to exactly the person
  //    who was supposed to see it. Promotion raises these numbers; this rule catches everything else.
  const git = (...a) => { try { return execFileSync('git', a, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }); } catch { return null; } };
  const stale = [];
  for (const page of ['index.html', 'case-study.html']) {
    const now = fs.readFileSync(path.join(SITE, page), 'utf8');
    const was = git('show', `HEAD:web/${page}`)?.toString('utf8') || '';
    for (const m of now.matchAll(/([A-Za-z0-9/_.-]+\.(?:css|js))\?v=(\d+)/g)) {
      const rel = m[1];
      const bytes = fs.existsSync(path.join(SITE, rel)) ? fs.readFileSync(path.join(SITE, rel)) : null;
      const committed = git('show', `HEAD:web/${rel}`);
      if (!bytes || (committed && bytes.equals(committed))) continue;
      const headV = (new RegExp(`${rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\?v=(\\d+)`).exec(was) || [])[1];
      if (headV && Number(m[2]) <= Number(headV)) stale.push(`${page}: ${rel} is at v=${m[2]} but its bytes changed (committed v=${headV})`);
    }
  }
  assert(!stale.length, `version numbers are lying:\n  ${stale.join('\n  ')}\n\nRun: node tools/promote-design.mjs (it raises ?v= for whatever changed).`);
  console.log(`8. Every versioned file whose bytes changed since HEAD carries a raised ?v=.`);

  // Template HTML is shared design, but cache versions belong to each target's own published
  // history. Promotion must never reintroduce the template's older number for an unchanged asset:
  // a returning browser could otherwise reuse bytes older than the target's current publication.
  const regressed = [];
  for (const page of ['index.html', 'case-study.html']) {
    const now = fs.readFileSync(path.join(SITE, page), 'utf8');
    const was = git('show', `HEAD:web/${page}`)?.toString('utf8') || '';
    for (const m of now.matchAll(/([A-Za-z0-9/_.-]+\.(?:css|js))\?v=(\d+)/g)) {
      const esc = m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const headV = (new RegExp(`${esc}\\?v=(\\d+)`).exec(was) || [])[1];
      if (headV && Number(m[2]) < Number(headV)) regressed.push(`${page}: ${m[1]} moved backwards from v=${headV} to v=${m[2]}`);
    }
  }
  assert(!regressed.length, `promotion moved cache versions backwards:\n  ${regressed.join('\n  ')}`);
  console.log('9. No promoted cache version moves behind the target branch\'s committed publication.');

  console.log('\nALL TEMPLATE-PARITY TESTS PASSED\n');
})().catch((e) => { console.error(`FAIL ${e.message}`); process.exit(1); });
