/* Feature guard: the page's designed elements as a checkable inventory.

   The failure this exists to stop: a value goes missing, someone deletes the element that showed it,
   and nothing notices. Here every designed element is a named feature with a rule for whether data
   makes it appear, so deleting one is a diff the guard prints instead of a hole nobody finds until
   the site is live.

     node tools/feature-guard.mjs inventory [ref]      what shows, per feature, on a ref or the tree
     node tools/feature-guard.mjs impact <refA> <refB>  what vanished between two states
     node tools/feature-guard.mjs gap [ref]             designed features the data is not feeding

   exit 1 on any removal, so it can gate a commit; --allow lists features you meant to drop. */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');

const read = (p, ref, dir) => (dir
  ? fs.readFileSync(path.join(dir, p), 'utf8')
  : ref
    ? execFileSync('git', ['show', `${ref}:${p}`], { cwd: ROOT, maxBuffer: 32 * 1024 * 1024 }).toString('utf8')
    : fs.readFileSync(path.join(ROOT, p), 'utf8'));

/* A side of the comparison is either this checkout (dir = null, ref = null -> working tree), a
   branch ref, or another worktree's working tree -- so the guard is usable before a commit, which
   is the only moment it can prevent anything. */
export function worktreeOf(branchName) {
  const blocks = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).split('\n\n');
  for (const b of blocks) {
    const lines = b.split('\n');
    const dir = lines.find((l) => l.startsWith('worktree '))?.slice(9);
    const head = lines.find((l) => l.startsWith('branch '))?.slice(7).replace('refs/heads/', '');
    if (head === branchName && dir) return dir;
  }
  return null;
}

export function load(ref, dir) {
  const src = read('web/js/data.js', ref, dir);
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return { ref: dir || ref || 'working tree', P: sandbox.window.PORTFOLIO, src, html: read('web/index.html', ref, dir), render: read('web/js/render.js', ref, dir) };
}

const len = (a) => (Array.isArray(a) ? a.length : 0);
const truthy = (v) => typeof v === 'string' ? v.trim().length > 0 : !!v;

/* The manifest. `shows` is the rule the renderer actually applies, taken from the hide gates in
   web/js/render.js, web/js/badges.js and web/js/github.js -- not from what we wish were true.
   `cost` is what the visitor loses, printed verbatim when the feature disappears. */
export const FEATURES = [
  { id: 'hero.identity', from: (P) => P.person?.name, cost: 'the name the page is built around' },
  { id: 'hero.rotator', from: (P) => len(P.hero?.rotating), cost: 'the animated sentence under the name' },
  { id: 'hero.subtitle', from: (P) => P.hero?.subtitle, cost: 'the line that says what you do' },
  { id: 'hero.status-pill', from: (P) => P.person?.availability, cost: 'the availability dot at the top of the hero' },
  { id: 'hero.ctas', from: (P) => [P.hero?.primary, P.hero?.secondary].filter(Boolean).length, cost: 'the two buttons under the hero' },
  { id: 'hero.orbit', from: (P) => len(P.hero?.orbit), cost: 'the section shortcuts circling the portrait' },
  { id: 'hero.stage', from: () => 1, cost: 'the cloudscape stage behind the hero' },
  { id: 'ribbon', from: (P) => truthy(P.ribbon?.text), cost: 'the announcement banner across the top' },
  { id: 'stats', from: (P) => len(P.stats), cost: 'the number band that counts up on scroll' },
  { id: 'process', from: (P) => len(P.process?.steps), cost: 'the pinned scroll story (meter, count, media)' },
  { id: 'work.tiles', from: (P) => len(P.featured), cost: 'the featured project grid and its case-study links' },
  { id: 'work.note', from: (P) => truthy(P.workNote), cost: 'the fallback that says where the work is' },
  { id: 'projects.rail', from: (P) => len(P.projects), cost: 'the archive rail you can swipe' },
  { id: 'projects.pills', from: (P) => new Set((P.projects || []).map((p) => p.category)).size, cost: 'the category filter pills and their live region' },
  { id: 'open-source', from: (P) => P.person?.github, cost: 'the live GitHub band (repos, languages, commits)' },
  { id: 'credentials.band', from: (P) => len(P.badges), cost: 'the credentials band with its detail accordion' },
  { id: 'credentials.chips', from: (P) => len(P.stickers), cost: 'the credential chips that drift over every page' },
  { id: 'experience.work', from: (P) => len(P.experience), cost: 'the work half of the career rail' },
  { id: 'experience.education', from: (P) => len(P.education), cost: 'the education half and the Work/Education tabs' },
  { id: 'skills.bento', from: (P) => len(P.skills), cost: 'the skills bento and its span rhythm' },
  { id: 'skills.tools-line', from: (P) => len(P.tools), cost: 'the one-line kit strip under the bento' },
  { id: 'about.statement', from: (P) => P.about?.statement, cost: 'the about paragraph with its gradient words' },
  { id: 'about.facts', from: (P) => len(P.about?.facts), cost: 'the fact list beside the portrait' },
  { id: 'testimonials.carousel', from: (P) => len(P.testimonials), cost: 'the quote cards, dot rail and autoplay' },
  { id: 'testimonials.references', from: (P) => truthy(P.references), cost: 'the note saying where a reference comes from' },
  { id: 'faq.items', from: (P) => len(P.faq), cost: 'the FAQ accordion answers' },
  { id: 'contact.copy-email', from: (P) => P.person?.email, cost: 'the copy-email button and its toast' },
  { id: 'footer.socials', from: (P) => len(P.socials), cost: 'the icon row at the foot of the page' },
  { id: 'footer.resume', from: (P) => P.person?.resume, cost: 'the download-resume button' },
  { id: 'case-studies', from: (P) => Object.keys(P.caseStudies || {}).length, cost: 'the case-study pages and their chapters' },
];

export function inventory(state) {
  const icons = new Set((state.render.match(/^\s{4}(?:const )?([A-Za-z]+): (?:svg\(|'<svg)/gm) || []).map((m) => m.match(/([A-Za-z]+):/)[1]));
  const rows = FEATURES.map((f) => {
    const value = f.from(state.P);
    const count = typeof value === 'number' ? value : value ? 1 : 0;
    return { id: f.id, shows: count > 0, count, cost: f.cost };
  });
  // The footer row is the one feature that is a set of parts, so name each part: dropping X has to
  // read as "X icon gone from the footer", not as "footer socials still show 2 of 4".
  const socials = (state.P.socials || []).map((s) => s.icon);
  return {
    ref: state.ref,
    features: Object.fromEntries(rows.map((r) => [r.id, r])),
    socials,
    socialLabels: (state.P.socials || []).map((s) => s.label),
    iconGlyphs: [...icons].sort(),
    missingGlyphs: socials.filter((i) => !icons.has(i)),
  };
}

export function diff(a, b) {
  const removed = [];
  const added = [];
  const changed = [];
  for (const id of Object.keys(a.features)) {
    const before = a.features[id];
    const after = b.features[id];
    if (!after) { removed.push({ id, count: before.count, cost: before.cost, note: 'feature no longer tracked' }); continue; }
    if (before.shows && !after.shows) removed.push({ id, count: before.count, cost: before.cost });
    else if (!before.shows && after.shows) added.push({ id, count: after.count, cost: after.cost });
    else if (before.count !== after.count) changed.push({ id, from: before.count, to: after.count, cost: after.cost });
  }
  for (const id of Object.keys(b.features)) if (!a.features[id]) added.push({ id, count: b.features[id].count, cost: b.features[id].cost, note: 'new tracked feature' });
  const goneSocials = a.socials.filter((i) => !b.socials.includes(i));
  const newSocials = b.socials.filter((i) => !a.socials.includes(i));
  return { removed, added, changed, goneSocials, newSocials };
}

export function report(a, b) {
  const d = diff(a, b);
  const lines = [`impact ${a.ref} -> ${b.ref}`, ''];
  if (!d.removed.length && !d.added.length && !d.changed.length && !d.goneSocials.length && !d.newSocials.length) lines.push('No feature changed.');
  d.removed.forEach((r) => lines.push(`- LOST ${r.id} (was ${r.count}) -> ${r.cost} disappears from the page${r.note ? `; ${r.note}` : ''}.`));
  d.goneSocials.forEach((s) => lines.push(`- LOST footer.${s} -> the ${s} icon vanishes from the footer row.`));
  d.added.forEach((r) => lines.push(`+ added ${r.id} (${r.count}) -> ${r.cost} appears.${r.note ? ` ${r.note}` : ''}`));
  d.newSocials.forEach((s) => lines.push(`+ added footer.${s} -> new icon in the footer row.`));
  d.changed.forEach((r) => lines.push(`~ ${r.id}: ${r.from} -> ${r.to} -> ${r.cost}`));
  return { lines, diff: d };
}

export function gaps(state, inv = inventory(state)) {
  const rows = Object.values(inv.features).filter((f) => !f.shows);
  return rows.map((r) => `${r.id} not fed -> ${r.cost} is designed and would render, but the data leaves it out.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd = 'inventory', ...rest] = process.argv.slice(2);
  const allow = (rest.find((r) => r.startsWith('--allow=')) || '').replace('--allow=', '').split(',').filter(Boolean);
  const refs = rest.filter((r) => !r.startsWith('--'));
  const show = (inv) => Object.values(inv.features).map((f) => `${f.shows ? 'on ' : 'OFF'} ${f.id.padEnd(24)} ${f.count}`).join('\n')
    + `\nfooter icons: ${inv.socials.join(', ') || 'none'}${inv.missingGlyphs.length ? ` (NO GLYPH FOR: ${inv.missingGlyphs.join(', ')})` : ''}`;

  if (cmd === 'inventory') console.log(show(inventory(load(refs[0]))));
  else if (cmd === 'gap') console.log(gaps(load(refs[0])).join('\n') || 'Every designed feature is fed.');
  else if (cmd === 'impact') {
    if (refs.length < 2) { console.error('impact needs two refs'); process.exit(2); }
    const { lines, diff: d } = report(inventory(load(refs[0])), inventory(load(refs[1])));
    console.log(lines.join('\n'));
    const unallowed = d.removed.filter((r) => !allow.includes(r.id));
    if (d.goneSocials.length) console.error(`\nBlocked: ${unallowed.length} feature(s) and ${d.goneSocials.length} footer icon(s) removed. Re-add the data, or pass --allow=<ids> if you meant to drop them.`);
    process.exit(d.removed.length || d.goneSocials.length ? 1 : 0);
  } else console.error('usage: feature-guard.mjs [inventory|gap|impact] [refs] [--allow=id,id]');
}
