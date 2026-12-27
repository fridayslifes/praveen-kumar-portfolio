/* ============================================================================
   Design Token Pipeline Tests (design/tokens.json -> tools/tokens.mjs -> CSS)
   ============================================================================
   base.css used to be hand-edited in three theme blocks, and the two dark
   blocks were twins that could drift apart silently. Phase 2 makes
   design/tokens.json the single source: tools/tokens.mjs compiles the marked
   regions, and CI runs `node tools/tokens.mjs --check`. This suite pins the
   contract: the check passes, the JSON is well formed, references resolve,
   and the twin files stay byte-identical.
   ============================================================================ */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');

const ROOT = path.resolve(__dirname, '..');
const TOKENS_JSON = path.join(ROOT, 'design', 'tokens.json');
const TOKENS_TOOL = path.join(ROOT, 'tools', 'tokens.mjs');
const CSS_FILES = [path.join(ROOT, 'web', 'css', 'base.css'), path.join(ROOT, 'template', 'web', 'css', 'base.css')];

// 1. tools/tokens.mjs --check accepts the committed CSS.
const check = spawnSync(process.execPath, [TOKENS_TOOL, '--check'], { cwd: ROOT, encoding: 'utf8' });
assert.strictEqual(check.status, 0, `tools/tokens.mjs --check must pass, got: ${check.stderr || check.stdout}`);
assert(/token regions up to date/.test(check.stdout), '--check must report regions up to date');
console.log('✅ 1. tools/tokens.mjs --check accepts the committed CSS.');

// 2. design/tokens.json is well formed.
const tokens = JSON.parse(fs.readFileSync(TOKENS_JSON, 'utf8'));
assert(tokens.meta && tokens.meta.docs === 'docs/figma-tokens.md', 'meta.docs must point at docs/figma-tokens.md');
assert(Array.isArray(tokens.root.tokens) && tokens.root.tokens.length > 100, 'root section needs the ramp + light tokens');
assert(Array.isArray(tokens.dark.tokens) && tokens.dark.tokens.length > 30, 'dark section needs the dark overrides');

for (const [section, list] of [['root', tokens.root.tokens], ['dark', tokens.dark.tokens]]) {
  const seen = new Set();
  for (const e of list) {
    assert.strictEqual(typeof e.name, 'string', `${section}: name must be a string`);
    assert.match(e.name, /^--[a-z0-9-]+$/, `${section}: bad token name ${e.name}`);
    assert.strictEqual(typeof e.value, 'string', `${section}: ${e.name} needs a string value`);
    assert(!seen.has(e.name), `${section}: duplicate token ${e.name}`);
    seen.add(e.name);
    // A note is emitted verbatim into CSS: without comment markers the browser drops the
    // declaration block (the hero --hero-* tokens once vanished this way).
    if (e.note) assert(/^\/\*[\s\S]*\*\/$/.test(e.note.trim()), `${section}: ${e.name} note must be wrapped in /* ... */`);
  }
  if (tokens[section].tail) {
    assert(/^\/\*[\s\S]*\*\/$/.test(tokens[section].tail.trim()), `${section}: tail must be wrapped in /* ... */`);
  }
}

// 2b. The compiled regions never contain bare prose: strip comments and every remaining line
// must be a declaration or a closing brace.
for (const file of CSS_FILES) {
  const css = fs.readFileSync(file, 'utf8');
  for (const m of css.matchAll(/\/\* @tokens:start \*\/\n([\s\S]*?)\n\s*\/\* @tokens:end \*\//g)) {
    const bare = m[1].replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trim())
      .filter((l) => l && !l.startsWith('--') && !l.endsWith(';') && l !== '}');
    assert(!bare.length, `${file}: bare text inside a token region: ${bare.slice(0, 2).join(' | ')}`);
  }
}
console.log('✅ 2b. Token notes are valid CSS comments and compiled regions carry no bare prose.');

// The semantic overrides the theme suite pins must survive in the dark list — they are the
// whole point. (--surface-2 deliberately has no dark override; it keeps its light value.)
for (const name of ['--ink', '--bg', '--surface', '--link', '--line', '--muted', '--faint']) {
  assert(tokens.dark.tokens.some((e) => e.name === name), `dark list must carry ${name}`);
}
console.log('✅ 2. design/tokens.json is well formed (' + tokens.root.tokens.length + ' root + ' + tokens.dark.tokens.length + ' dark tokens).');

// 3. Every var(--x) reference resolves to a defined token.
const defined = new Set([...tokens.root.tokens, ...tokens.dark.tokens].map((e) => e.name));
for (const e of [...tokens.root.tokens, ...tokens.dark.tokens]) {
  for (const m of e.value.matchAll(/var\((--[a-z0-9-]+)/g)) {
    assert(defined.has(m[1]), `${e.name} references undefined ${m[1]}`);
  }
}
console.log('✅ 3. Every var(--x) reference in the token lists resolves.');

// 4. base.css carries exactly three token regions in both trees.
for (const file of CSS_FILES) {
  const css = fs.readFileSync(file, 'utf8');
  const starts = css.match(/\/\* @tokens:start \*\//g) || [];
  const ends = css.match(/\/\* @tokens:end \*\//g) || [];
  assert.strictEqual(starts.length, 3, `${file}: expected 3 @tokens:start markers`);
  assert.strictEqual(ends.length, 3, `${file}: expected 3 @tokens:end markers`);
  assert(css.indexOf('/* @tokens:start */') < css.indexOf('/* @tokens:end */'), `${file}: markers out of order`);
}
console.log('✅ 4. base.css carries exactly three token regions in both trees.');

// 5. The two base.css files are byte-identical design twins.
const [a, b] = CSS_FILES.map((f) => fs.readFileSync(f, 'utf8'));
assert.strictEqual(a, b, 'web/css/base.css and template/web/css/base.css must not drift');
console.log('✅ 5. The two base.css files are byte-identical design twins.');

console.log('\n🎉 ALL DESIGN TOKEN PIPELINE TESTS PASSED SUCCESSFULLY! 🎉\n');
