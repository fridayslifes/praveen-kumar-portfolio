# HANDOFF BRIEF — Portfolio site

You are picking up a static portfolio site. Read this file first, then `.overnight/GOAL.md`,
`.overnight/PROGRESS.md` and `.overnight/RESUME.md`.

There is **no build step**. It is plain HTML/CSS/JS served as files. No npm install, no bundler,
no package.json. If you find yourself reaching for a build tool, you have misread the project.

---

## 1. What this project is

Two git branches, **same folder structure, different content**. They are mirrors in shape, not in data.

| Branch | Purpose | Content |
|---|---|---|
| `main` | Your real portfolio (deployed) | Real personal data in `web/js/data.js`, real badge art in `web/assets/badges/` |
| `skeleton` | Public demo/template (deployed under `/demo/`) | Placeholder data only. No real names, emails, employers, credential IDs. |

Both branches have the same shape:

```text
template/web/   <- design source of truth (placeholder content only)
web/            <- published site (real on main, placeholder on skeleton)
tools/ tests/ .github/
```

### The one rule that prevents all confusion

> **Design moves by tool. Content never crosses. Never merge main <-> skeleton.**

Merging `skeleton -> main` would overwrite your real `web/js/data.js` and replace real badges with placeholders. Merging `main -> skeleton` would leak personal data into the public demo. A read-only merge simulation already proved this — do not do it.

### Workflow

**Improve design (always start in `main:template/web/`):**

```sh
# 1) Edit design in template/web/ on main
node tools/promote-design.mjs --dry-run   # see what moves
node tools/promote-design.mjs             # template/web -> web (real data.js/badges untouched)
bash tests/run.sh                         # 9/9 green
git commit && git push origin main

# 2) Sync the same design to skeleton (never merge)
node tools/sync-design.mjs --to /path/to/skeleton-worktree --promote --dry-run
node tools/sync-design.mjs --to /path/to/skeleton-worktree --promote
cd /path/to/skeleton-worktree && bash tests/run.sh && git commit && git push origin skeleton
```

**What the tools protect:**

- `promote-design.mjs` copies design files only: `css/*`, `js/*` (except `data.js`), `*.html`, `assets/work`, `assets/sky`, `vendor/*`. It **NEVER** copies `js/data.js` or `assets/badges/*`. It refills generated HTML regions from the target branch's own `data.js`.
- `sync-design.mjs` copies the same design allowlist from `main:template/web/` to `skeleton:template/web/`. It **NEVER** copies `js/data.js` or `assets/badges/*`. With `--promote` it also runs promote inside the skeleton so `skeleton:web/` gets the new design.

**The critical rule:** `template/web/` must never contain personal data. It carries placeholders only. `tests/test-template-parity.js` enforces it.

---

## 2. Run it

```sh
# Real site + demo together, same layout as GitHub Pages (owner switch works)
node tools/serve.mjs
#   -> http://127.0.0.1:8796/  and  http://127.0.0.1:8796/demo/

# Real site only
cd web && python3 -m http.server 8796 --bind 127.0.0.1

# Template only
cd template/web && python3 -m http.server 8795 --bind 127.0.0.1
```

**Always check which tree is on which port before trusting a screenshot.** A stale server on the
wrong port serving `template/web` will make you diagnose bugs in the wrong file for an hour.

## 3. The gate

```sh
bash tests/run.sh          # all suites, one exit code
bash tests/run.sh -v       # per-suite output
bash tests/run.sh theme    # one suite by name
```

Current state: **17 passed, 0 failed.** This is the gate. Do not report work as done with a red
suite, and do not weaken an assertion to make it pass — the assertions encode real decisions.

Suites: `badges`, `case-study`, `data-sky`, `devswitch`, `e2e`, `enhance`, `faq`, `filter`, `github`,
`lit`, `responsive`, `schema`, `seo`, `syntax`, `template-parity`, `theme`, `tokens`.

Also worth running:

```sh
node tools/make-template.mjs --check   # template is in sync with web/
```

---

## 4. Non-negotiable rules

These came from the owner directly and are not up for redesign:

1. **Fuse into the existing template. Never create a parallel page.** Edit `template/web/`.
   No `v2.html`, no `new-index.html`, no rewrite-in-place-of-edit.
2. **`template/` carries placeholder content only.** No personal data may leak into it.
3. **No build step. Static files.** Third-party libraries are vendored locally in
   `web/vendor/` and `template/web/vendor/`. No runtime CDN for JS.
4. **Legibility outranks effect, always.** Reduced motion means *no animation*, not *slower
   animation*. If a choice is between beautiful and readable, readable wins.
5. **Never remove Apple-style elements already present.**
6. **The gate must never cover a page it cannot uncover.** If a script fails, the overlay must
   not strand the visitor on a blank sheet.
7. **All 17 suites stay green.**

---

## 5. Architecture you need to know before editing

### Content lives in one file

`web/js/data.js` is a single `window.PORTFOLIO` object. `js/render.js` renders sections from it.
Editing HTML to change content is almost always wrong — edit `data.js`. The HTML has generated
regions that get refilled from `data.js` on every promote.

### Theme tokens live in `base.css`

`tests/test-theme.js` enforces two things:

- Theme tokens are defined in `css/base.css`, not scattered into `sections.css`.
- `sections.css` contains no raw colour literals beyond a fixed baseline (currently **37**).

If you need a new colour in a section rule, add a token to `base.css` and reference the token.
The test counts literals; adding one directly will fail the suite.

Dark theme must be wired to **both** paths or it silently fails for half your visitors:

```css
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { /* ... */ } }
html[data-theme="dark"] { /* ... */ }
```

`.theme-dark` is **not** the site theme. It is an opt-in per-card variant. Do not conflate them.

### Hero 3D scene (`js/data-sky.js`)

The hero is the Data Sky: an abstract three.js scene (flow field, constellation graph, lit core)
with a calm four-shot GSAP camera sequence. It reads the `--hero-*` tokens from `design/tokens.json`
(compiled by `tools/tokens.mjs`), loads only vendored three.js and GSAP, pauses off-screen, and
under reduced motion renders one still pose without loading GSAP. No WebGL falls back to the CSS
token sky. `js/stage3d.js` is now a retired reference; `app.js` stands its stage down when
`.data-sky` is present. The case-study page shares the Pearl Dawn / Moon Ink sky in
`css/case-study.css`.

See `docs/website-design.md` for the full scene and camera spec.

---

## 6. Known failure modes — do not rediscover these

- **GLSL `smoothstep(edge0, edge1, x)` with `edge0 > edge1` is undefined** and silently returns
  garbage. Use `1.0 - smoothstep(lo, hi, x)` for a decreasing ramp.
- **Two systems writing `transform` on one element** means one silently wins. One property, one
  owner. `.rail-item` is also `.reveal`, and `.js .reveal.is-in { transform: none }` owns
  transform on it — put arc transforms on the inner `.card` instead.
- **`.more` has a translucent background.** An opaque sticky plate must use the composited colour
  (`color-mix(in srgb, var(--bg-soft) 82%, var(--bg))`) or you get a visible rectangle seam.
- **Stale CSS in the browser.** Bump the `?v=` query in `index.html` when you change CSS, or
  disable cache in devtools. The promote tool raises versions automatically for files it copies.
- **`tests/test-responsive.js` only greps CSS source text.** It never renders a viewport. This is
  why a broken mobile nav shipped silently once. If you change responsive behaviour, verify it in
  a real browser at 320/360/390/430 — the suite will not catch it for you.
- **A `.DS_Store` file can be served as content** if you zip a directory naively. They are now
  gitignored; keep it that way.

---

## 7. What was fixed most recently

A defect pass found and fixed these. Do not undo them:

1. **The deployed site was missing ~400 lines of design work.** `template/web/` had run ahead of
   `web/` — motion.css, the tear gate, the 3D stage and a nav responsive fix were never promoted.
   Resolved by promoting.
2. **Mobile nav overflowed and the hamburger sat off-screen at 320px.** Fixed by the promoted
   template rules. Now zero horizontal overflow at 320/360/390/430 on both pages.
3. **The tear gate hid its own escape hatch from screen readers** — skip button nested inside
   `aria-hidden="true"`. `aria-hidden` moved onto the canvas only.
4. **Tab destroyed the gate instead of moving focus.** Now only `Escape` closes it.
5. **Dark-theme eyebrow tokens lived in `sections.css`**, violating the token contract and failing
   `test-theme.js`. Moved to `base.css`, wired to both dark paths.
6. **Eight raw colour literals in the tear-gate CSS.** Tokenised as `--tear-*` in `base.css`.
7. **Three `.DS_Store` files were tracked with no `.gitignore` at all.** Added `.gitignore`.

Verified: 16 combinations (2 pages × 4 widths × light/dark) show `scrollWidth === clientWidth`
and zero JS errors. The tear interaction, scroll-lock release, `sessionStorage` suppression and
the reduced-motion skip all worked as described at the time.

> **Later change:** the tearable gate was removed entirely — markup, `js/tearable.js`, the
> `--tear-*` tokens and its `sections.css` block are all gone. The page now loads straight to the
> hero with no first-visit overlay. Items 3, 4 and 6 above are historical context only; do not
> reintroduce them.

---

## 8. Hidden real/demo switch

The live site has a **hidden owner switch** to compare the real site (`main`) and the demo (`skeleton`).
Normal visitors never see it.

- **Reveal:** add `?dev` to the URL, press `Shift+D`, or click the footer copyright 5 times quickly. The choice persists in `localStorage` (`portfolio:dev`).
- **Hide:** press `Shift+D` again, or visit with `?dev=0`.
- **What it does:** shows a small "View demo" / "View real" button in the nav. On the real site it goes to `/demo/...`; on the demo it goes back to `/...`.
- **How demo is deployed:** `.github/workflows/deploy-pages.yml` checks out both `main` and `skeleton`, copies `main/web/` to the Pages root and `skeleton/web/` to `demo/`. Only pushes to `main` run it (the `github-pages` environment only allows `main` to deploy); it still reads the latest `skeleton` branch, so push `skeleton` first and `main` second.
- **Visual cue:** when dev mode is revealed and you are on demo, a small "DEMO" badge appears in the bottom-left corner.

Do not remove or expose this switch to normal visitors. It is an owner tool.

## 9. Two things that are NOT bugs

Save yourself the time:

- **The case-study `.cs-pill` "overflow" at 320px.** `.cs-pills` is `overflow-x: auto`. The pills
  scroll horizontally and all five are reachable. Off-screen-to-the-right is the intended rail
  behaviour, not a defect.
- **A 🐴 emoji in `<title>`.** That is injected by some browser-automation harnesses. Check the raw
  HTTP response before believing it: `curl -s <url> | grep -o '<title>[^<]*</title>'`.

---

## 10. Environment notes

- Node is required only to run the suites. The site itself needs nothing but a static server.
- Suites are plain `node` scripts with **no dependencies** — a fresh clone verifies itself with
  nothing installed. Keep it that way; do not add a package.json for test tooling.
- `.github/workflows/verify.yml` runs the suites plus an asset-resolution check. It is inert until
  the repo has a GitHub remote.
- There is no `.env`, no API keys, no credentials anywhere in this project.

---

## 11. How to work here

- **Measure, do not assume.** Several "bugs" in this project turned out to be misread screenshots,
  and several real bugs passed every source-text assertion. Render the page and measure the DOM.
- **Fix the class, not the instance.** If a rule is missing at 320px, check 360 and 390 too. If a
  token is wrong in one section, check whether a sibling has the same flaw.
- **Do not weaken a test to make it pass.** The assertions encode decisions someone made
  deliberately; if one fails, the code is usually wrong, not the test.
- **Update `.overnight/PROGRESS.md`** after meaningful changes. It is the handoff document and the
  next session reads it first.
- **Do not commit, push, or rewrite history** unless explicitly asked.
