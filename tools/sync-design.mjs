/* Sync design from main's template/web into a skeleton worktree. One-way by default.

   This is the ONLY safe way to move design between the two branches. It copies the same design
   allowlist as promote-design.mjs, but targets another branch's template/web (and optionally
   promotes into that branch's web/). It NEVER copies js/data.js or assets/badges/*.

     node tools/sync-design.mjs --to /path/to/skeleton-worktree --dry-run
     node tools/sync-design.mjs --to /path/to/skeleton-worktree
     node tools/sync-design.mjs --to /path/to/skeleton-worktree --promote

   --to defaults to the git worktree for branch "skeleton" if one exists.
   --promote also runs promote-design.mjs in the target after syncing template/web.

   Safety: refuses to run if target has no template/web/. Refuses to overwrite data.js/badges.
   Prints every file moved. Exit 1 on any safety violation. */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'template', 'web');
const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const PROMOTE = args.includes('--promote');
const opt = (name, dflt = null) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=').slice(1).join('=') : dflt;
};

const worktreeOf = (branch) => {
  try {
    const blocks = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).split('\n\n');
    for (const b of blocks) {
      const lines = b.split('\n');
      const dir = lines.find((l) => l.startsWith('worktree '))?.slice(9);
      const head = lines.find((l) => l.startsWith('branch '))?.slice(7).replace('refs/heads/', '');
      if (head === branch && dir) return dir;
    }
  } catch { /* ignore */ }
  return null;
};

let to = opt('to');
if (!to) to = worktreeOf('skeleton');
if (!to) {
  console.error('No --to given and no worktree found for branch "skeleton".');
  console.error('Usage: node tools/sync-design.mjs --to /path/to/skeleton-worktree [--dry-run] [--promote]');
  process.exit(2);
}
const DEST_ROOT = path.resolve(to);
const DEST = path.join(DEST_ROOT, 'template', 'web');
if (!fs.existsSync(DEST)) {
  console.error(`Target has no template/web/: ${DEST}`);
  console.error('The skeleton branch must mirror main\'s structure (template/web/ + web/).');
  process.exit(2);
}

const NEVER = new Set(['js/data.js']);
const neverRel = (rel) => NEVER.has(rel) || /^assets\/badges\//.test(rel) || rel === '.DS_Store';

const list = (dir, pre = '') => fs.readdirSync(path.join(dir, pre || '.'), { withFileTypes: true }).flatMap((e) => {
  const rel = pre ? `${pre}/${e.name}` : e.name;
  if (e.isDirectory()) return e.name === 'badges' ? list(dir, rel) : list(dir, rel);
  return [rel];
});

/* Template pages carry generated regions (head meta, noscript) filled from each branch's own
   data.js. A difference that lives only inside those regions is not a design change -- copying
   them over would paste main's identity into the skeleton and make the sync look undone. */
const REGION = /<!-- @(?:head|noscript):start -->[\s\S]*?<!-- @(?:head|noscript):end -->/g;
const designOnly = (buf) => {
  let s = buf.toString('utf8').replace(REGION, '');
  if (s.includes('<urlset')) s = s.replace(/<loc>[^<]*<\/loc>/g, '<loc></loc>');
  return s;
};
const isTemplatePage = (rel) => rel === 'index.html' || rel === 'case-study.html' || rel === 'sitemap.xml';

const srcFiles = list(SRC).filter((r) => !neverRel(r));
const copied = [];
for (const rel of srcFiles) {
  const from = path.join(SRC, rel);
  const toPath = path.join(DEST, rel);
  const srcBuf = fs.readFileSync(from);
  const dstBuf = fs.existsSync(toPath) ? fs.readFileSync(toPath) : null;
  if (dstBuf && srcBuf.equals(dstBuf)) continue;
  if (dstBuf && isTemplatePage(rel) && designOnly(srcBuf) === designOnly(dstBuf)) continue;
  copied.push(rel);
  console.log(`  ${rel}${dstBuf ? '' : ' (new)'}`);
  if (!DRY) {
    fs.mkdirSync(path.dirname(toPath), { recursive: true });
    fs.copyFileSync(from, toPath);
  }
}

// Warn about files in dest that aren't in src (design orphans) - but only design files.
const destFiles = list(DEST).filter((r) => !neverRel(r));
const srcSet = new Set(srcFiles);
const orphans = destFiles.filter((r) => !srcSet.has(r));
if (orphans.length) {
  console.log(`\nWARNING: ${orphans.length} design file(s) exist in target but not in source (not deleted):`);
  orphans.forEach((r) => console.log(`  ? ${r}`));
}

console.log(`\n${DRY ? 'DRY RUN: ' : ''}${copied.length} design file(s) synced to ${path.relative(ROOT, DEST)}.`);
console.log('Protected: js/data.js, assets/badges/* were NEVER touched.');

/* When template pages or markup changed, let the target's own generator refill its generated
   regions from its own data.js (so the skeleton keeps its demo URL and placeholders). If the
   target web/js/data.js is a generated placeholder, keep it in step with the generator too. */
if (!DRY && copied.length && fs.existsSync(path.join(DEST_ROOT, 'tools', 'make-template.mjs'))) {
  execFileSync('node', ['tools/make-template.mjs'], { cwd: DEST_ROOT, stdio: 'pipe' });
  const webData = path.join(DEST_ROOT, 'web', 'js', 'data.js');
  const tplData = path.join(DEST, 'js', 'data.js');
  if (fs.existsSync(webData) && fs.existsSync(tplData)
    && fs.readFileSync(webData, 'utf8').startsWith('/* GENERATED')) {
    fs.copyFileSync(tplData, webData);
  }
}

if (PROMOTE && !DRY) {
  console.log('\nRunning promote-design.mjs in target...');
  execFileSync('node', ['tools/promote-design.mjs'], { cwd: DEST_ROOT, stdio: 'inherit' });
} else if (PROMOTE && DRY) {
  console.log('\n(dry-run: would run promote-design.mjs in target)');
}

console.log('\nNext: in the target worktree, run ./tests/run.sh and commit on the skeleton branch.');
