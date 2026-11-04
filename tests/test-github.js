// Verification suite for the open-source band: data contract, gate, rendering, hygiene.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert');

console.log('🧪 Starting Open-Source Band Verification Suite...\n');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const dataJs = read('web/js/data.js');
const renderJs = read('web/js/render.js');
const githubJs = read('web/js/github.js');
const indexHtml = read('web/index.html');
const sectionsCss = read('web/css/sections.css');
const baseCss = read('web/css/base.css');

/* 1. Data contract ------------------------------------------------------- */
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(dataJs, sandbox);
const P = sandbox.window.PORTFOLIO;
assert(P.person && Object.prototype.hasOwnProperty.call(P.person, 'github'), 'person.github must exist (empty string is a valid choice)');
assert(typeof P.person.github === 'string', 'person.github must be a username string, not a URL object');
const ossCopy = (P.sections || {})['open-source'];
assert(ossCopy && ossCopy.eyebrow && ossCopy.title, "sections['open-source'] must carry eyebrow and title");
console.log('✅ 1. data.js contract verified.');

/* 2. Markup, script order and progressive enhancement --------------------- */
const sectionTag = /<section[^>]*id="open-source"[^>]*>/.exec(indexHtml);
assert(sectionTag, 'index.html must contain the #open-source section');
assert(/hidden/.test(sectionTag[0]), '#open-source must start hidden so it cannot flash before the gate runs');
assert(/aria-labelledby="open-source-title"/.test(sectionTag[0]), '#open-source must be labelled by its heading');
['open-source-head', 'oss-profile', 'oss-activity', 'oss-repos', 'oss-status'].forEach((id) => {
  assert(indexHtml.includes(`id="${id}"`), `index.html must provide the ${id} mount point`);
});
const order = ['js/data.js', 'js/render.js', 'js/github.js', 'js/app.js'].map((s) => indexHtml.indexOf(s));
assert(order.every((i) => i > -1), 'all four scripts must be included');
assert(JSON.stringify(order) === JSON.stringify([...order].sort((a, b) => a - b)), 'github.js must load after render.js (it reads GITHUB_LOGIN) and before app.js');
const headMount = /<div class="container section-head reveal" id="open-source-head">/.test(indexHtml);
assert(headMount, 'the heading must land in a static .reveal container so the observer can see it');
console.log('✅ 2. Markup, script order and reveal wiring verified.');

/* 3. render.js owns the username normalisation --------------------------- */
assert(/window\.GITHUB_LOGIN/.test(renderJs), 'render.js must publish the normalised login');
assert(/githubLogin \? `https:\/\/github\.com\/\$\{githubLogin\}`/.test(renderJs), 'the GitHub social must resolve from person.github, not the placeholder URL');
assert(/'#open-source', 'Open source'/.test(renderJs), 'the footer must link the new section');
assert(/'open-source': 'work'/.test(read('web/js/app.js')), 'the nav spy must map the band to an existing nav item');
console.log('✅ 3. Single-source username wiring verified.');

/* 4. Network hygiene ----------------------------------------------------- */
const hosts = [...githubJs.matchAll(/https?:\/\/[a-z0-9.-]+/gi)].map((m) => m[0]);
hosts.forEach((h) => assert(
  /^https:\/\/api\.github\.com$/.test(h) || /^https:\/\/github\.com$/.test(h),
  `github.js may only talk to GitHub itself, found ${h}`
));
assert(!/<img[^>]*src="\$\{esc\(/.test(githubJs) || /trustHost\(profile\.avatar_url/.test(githubJs), 'avatar URLs must pass the host allow-list');
assert(/trustHost\(r\.html_url/.test(githubJs), 'repo links must pass the host allow-list');
console.log('✅ 4. Network hygiene verified.');

/* 5. CSS is token driven ------------------------------------------------- */
const ossBlock = sectionsCss.slice(sectionsCss.indexOf('/* Open source */'), sectionsCss.indexOf('/* Credentials */'));
assert(ossBlock.length > 400, 'the .oss rules must live in sections.css');
const textProps = [...ossBlock.matchAll(/(?:^|\n)\s*(color|background):\s*([^;]+);/g)].map((m) => m[2].trim());
const badColor = textProps.filter((v) => !/^(var\(|none|transparent|linear-gradient|radial-gradient|#)/.test(v));
assert(badColor.length === 0, `non-token colours in the .oss band: ${badColor.join(', ')}`);
const literalText = [...ossBlock.matchAll(/color:\s*#[0-9a-fA-F]{3,8}/g)];
assert(literalText.length === 0, 'text in the .oss band must follow the theme through tokens');
[':root {', '.theme-dark {', '@media (prefers-color-scheme: dark)', 'html[data-theme="dark"] {'].forEach((block) => {
  const body = block === '@media (prefers-color-scheme: dark)'
    ? baseCss.slice(baseCss.indexOf(block))
    : baseCss.slice(baseCss.indexOf(block));
  assert(/--heat-1/.test(body.slice(0, 2600)), `${block} must define the --heat-* activity scale`);
});
assert(/\.oss \[data-lang="TypeScript"\]/.test(ossBlock), 'language hues must be scoped to the .oss band');
console.log('✅ 5. Token discipline in the .oss band verified.');

/* 6. Runtime behaviour --------------------------------------------------- */
const makeDom = () => {
  const nodes = {};
  const node = (id) => (nodes[id] ||= { id, hidden: true, innerHTML: '', textContent: '', listeners: {}, addEventListener(t, fn) { this.listeners[t] = fn; }, getBoundingClientRect: () => ({ width: 1, height: 1 }) });
  return {
    nodes,
    document: { querySelector: (sel) => node(sel.replace('#', '')), documentElement: {} },
  };
};

const profile = {
  login: 'octocat',
  name: 'The Octocat',
  bio: 'XSS<img src=x onerror=alert(1)>probe',
  location: 'San Francisco',
  followers: 12,
  public_repos: 3,
  avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4',
  created_at: '2011-01-25T18:44:36Z',
};
const repos = [
  { name: 'hello-world', description: 'My first repository "on earth"', html_url: 'https://github.com/octocat/hello-world', language: 'Go', stargazers_count: 2041, forks_count: 9, size: 300, pushed_at: new Date(Date.now() - 864e5 * 3).toISOString(), open_issues_count: 1, archived: false, fork: false },
  { name: 'forked-thing', description: 'should be skipped', html_url: 'https://github.com/octocat/forked-thing', language: 'JS', stargazers_count: 9999, fork: true, archived: false, size: 10, pushed_at: new Date().toISOString() },
  { name: 'spaced-ship', description: 'archived, should be skipped', html_url: 'https://github.com/octocat/spaced-ship', language: 'Rust', stargazers_count: 8000, fork: false, archived: true, size: 400, pushed_at: new Date().toISOString(), open_issues_count: 0 },
  { name: 'tiny-tool', description: 'one byte of Lean', html_url: 'https://github.com/octocat/tiny-tool', language: 'Lean', stargazers_count: 1, forks_count: 0, size: 1, pushed_at: new Date().toISOString(), open_issues_count: 0, archived: false, fork: false },
  { name: 'xss-probe', description: 'a <script>alert(2)</script> description', html_url: 'https://evil.example/octocat/xss-probe', language: 'TypeScript', stargazers_count: 4, fork: false, archived: false, size: 100, pushed_at: new Date().toISOString(), open_issues_count: 0 },
];
const events = Array.from({ length: 5 }, (_, i) => ({ id: `E${i}`, type: i < 3 ? 'PushEvent' : 'PullRequestEvent', created_at: new Date(Date.now() - 864e5 * i).toISOString() }));

const run = async ({ login, fetchImpl }) => {
  const dom = makeDom();
  const calls = [];
  const ctx = {
    console,
    Promise,
    AbortSignal: { timeout: () => undefined },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    fetch: async (url, opts) => { calls.push(url); return fetchImpl(url, opts); },
    window: { GITHUB_LOGIN: login, PORTFOLIO: P },
  };
  ctx.document = dom.document;
  vm.createContext(ctx);
  vm.runInContext(githubJs, ctx);
  for (let i = 0; i < 12; i += 1) await Promise.resolve();
  return { dom, calls };
};

const ok = (body) => ({ ok: true, status: 200, json: async () => body });

(async () => {
  const gated = await run({ login: '', fetchImpl: async () => ok({}) });
  assert(gated.calls.length === 0, 'an empty username must not touch the network');
  assert(gated.dom.nodes['open-source'].hidden === true, 'an empty username must keep the band hidden');

  const good = await run({
    login: 'octocat',
    fetchImpl: async (url) => ok(url.includes('/events') ? events : url.includes('/repos') ? repos : profile),
  });
  const reposHtml = good.dom.nodes['oss-repos'].innerHTML;
  assert(good.dom.nodes['open-source'].hidden === false, 'a real username must reveal the band');
  assert(good.calls.length === 3, `exactly three GitHub calls are expected, saw ${good.calls.length}`);
  good.calls.forEach((u) => assert(u.startsWith('https://api.github.com/'), `unexpected request target ${u}`));
  assert(/hello-world/.test(reposHtml) && !/forked-thing/.test(reposHtml) && !/spaced-ship/.test(reposHtml), 'forks and archives must stay out of the showcase');
  assert(/2&#18;?k|2\.0k|2k/.test(reposHtml), 'star counts must be condensed for scanning');
  assert(/XSS&lt;img src=x onerror=alert\(1\)&gt;probe/.test(good.dom.nodes['oss-profile'].innerHTML), 'bio must be HTML-escaped');
  assert(!/<img src=x/.test(good.dom.nodes['oss-profile'].innerHTML), 'no injected markup tag may survive in the bio');
  assert(!/<script>/.test(reposHtml), 'no injected markup tag may survive in a repo description');
  assert(/&lt;script&gt;/.test(reposHtml), 'repo descriptions must be HTML-escaped');
  assert(!/evil\.example/.test(reposHtml), 'a repo URL off github.com must fall back to the profile URL');
  const legend = good.dom.nodes['oss-profile'].innerHTML;
  assert(/Lean<\/b>\u20391%<\/b>/.test(legend) || legend.includes('Lean<b>\u20391%</b>'), 'a sub-1% language must read as a floor, not a fake 1%');
  assert(!/flex:\D/.test(legend), 'flex-grow must stay numeric when the label rounds to a floor');
  assert(/flex:[\d.]+ 0 0/.test(legend), 'language segments must carry their share as flex-grow');
  assert(/data-lang="Go"/.test(reposHtml), 'language dots must carry the API spelling for the CSS hues');
  assert(/aria-hidden="true"/.test(good.dom.nodes['oss-activity'].innerHTML), 'the heat grid must be decoration for assistive tech');
  assert(/public GitHub events/i.test(good.dom.nodes['oss-status'].textContent), 'the live region must announce what loaded');
  assert(/id="open-source-title"/.test(good.dom.nodes['open-source-head'].innerHTML), 'the heading id must exist for aria-labelledby');
  assert(!/\*ship\*/.test(good.dom.nodes['open-source-head'].innerHTML) && /class="grad"/.test(good.dom.nodes['open-source-head'].innerHTML), 'asterisk emphasis must become the gradient span');

  const hostile = await run({
    login: 'octocat',
    fetchImpl: async (url) => ok(url.includes('/events') ? events : url.includes('/repos') ? repos : { ...profile, avatar_url: 'https://evil.example/track.png' }),
  });
  assert(!/evil\.example\/track/.test(hostile.dom.nodes['oss-profile'].innerHTML), 'an off-list avatar host must never be requested');
  assert(/oss-avatar-fallback/.test(hostile.dom.nodes['oss-profile'].innerHTML), 'an off-list avatar must fall back to initials');

  const broken = await run({ login: 'octocat', fetchImpl: async () => ({ ok: false, status: 403, json: async () => ({}) }) });
  assert(/didn/.test(broken.dom.nodes['oss-profile'].innerHTML), 'a failed fetch must say so in the band, not shrink it away');
  assert(/403/.test(broken.dom.nodes['oss-profile'].innerHTML), 'the HTTP status must reach the message');
  assert(/Open octocat on GitHub/.test(broken.dom.nodes['oss-profile'].innerHTML), 'the profile link must survive the failure');
  assert(typeof broken.dom.nodes['oss-retry']?.listeners?.click === 'function', 'the retry button must be wired');
  console.log('✅ 6. Runtime gate, escaping, trust hosts and failure state verified.');

  console.log('🎉 ALL OPEN-SOURCE BAND TESTS PASSED SUCCESSFULLY! 🎉\n');
})().catch((err) => {
  console.error('❌ Open-source band test failed:', err.message);
  process.exit(1);
});
