/* design/tokens.json is the source of truth for the token blocks of base.css.

   The stylesheet carries three marked regions -- the :root body (ramps + light values), and the
   two dark-override bodies (the system-preference block and the explicit html[data-theme="dark"]
   block). This module is the only thing allowed to write inside them. The two dark regions are
   rendered from ONE list on purpose: a token can no longer drift between the dark twins, which
   is a failure mode the theme suite used to guard by hand.

   The pipeline this completes lives in docs/figma-tokens.md: Figma Variables -> tokens.json ->
   here -> CSS. Figma is never loaded at runtime; tokens.json is the hand-off artifact.

     node tools/tokens.mjs           compile the regions
     node tools/tokens.mjs --check   exit 1 when the committed CSS is not what this writes (CI)
*/

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHECK = process.argv.includes('--check');
const SOURCE = path.join(ROOT, 'design', 'tokens.json');
const FILES = ['web/css/base.css', 'template/web/css/base.css'];

const MARK_START = '/* @tokens:start */';
const MARK_END = '/* @tokens:end */';

const tokens = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));

/* One entry per line, notes above, blank lines wherever the source had them (gap = count). Notes
   and the section tail are stored relative (no leading indent) so one list can render at 2 or 4
   spaces. */
function render(section, indent) {
  const out = [];
  section.tokens.forEach((e, i) => {
    if (e.gap && i > 0) for (let g = 0; g < e.gap; g++) out.push('');
    if (e.note) for (const line of e.note.split('\n')) out.push(line ? indent + line : '');
    out.push(`${indent}${e.name}: ${e.value};`);
  });
  if (section.tail) for (const line of section.tail.split('\n')) out.push(line ? indent + line : '');
  return out.join('\n');
}

function compile(css) {
  // Three regions in document order: :root body, media-dark body, explicit-dark body.
  const regions = [render(tokens.root, '  '), render(tokens.dark, '    '), render(tokens.dark, '  ')];
  let i = 0;
  const esc = (s) => s.replace(/[*/]/g, '\\$&');
  const out = css.replace(
    new RegExp(`([ \\t]*)${esc(MARK_START)}\\n[\\s\\S]*?([ \\t]*)${esc(MARK_END)}`, 'g'),
    (m, sIndent, eIndent) => {
      if (i >= regions.length) throw new Error('more token regions than the three this tool fills');
      const body = regions[i];
      i += 1;
      return `${sIndent}${MARK_START}\n${body}\n${eIndent}${MARK_END}`;
    }
  );
  if (i !== regions.length) throw new Error(`expected 3 token regions, found ${i}`);
  return out;
}

const stale = [];
for (const rel of FILES) {
  const full = path.join(ROOT, rel);
  const css = fs.readFileSync(full, 'utf8');
  const compiled = compile(css);
  if (compiled === css) continue;
  if (CHECK) {
    stale.push(rel);
  } else {
    fs.writeFileSync(full, compiled);
    console.log(`  ${rel}: token regions compiled`);
  }
}

if (CHECK && stale.length) {
  console.error(`token regions are not what tools/tokens.mjs writes:\n  ${stale.join('\n  ')}\n\nRun: node tools/tokens.mjs`);
  process.exit(1);
}
if (CHECK) {
  console.log(`token regions up to date (${tokens.root.tokens.length} root + ${tokens.dark.tokens.length} dark tokens, ${FILES.length} files).`);
}
