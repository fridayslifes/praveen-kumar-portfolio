# HANDOFF BRIEF — Portfolio site

You are picking up a static portfolio site. Read this file first, then `.overnight/GOAL.md`,
`.overnight/PROGRESS.md` and `.overnight/RESUME.md`.

There is **no build step**. It is plain HTML/CSS/JS served as files. No npm install, no bundler,
no package.json. If you find yourself reaching for a build tool, you have misread the project.

---

## 1. What this project is

Two trees that must not be confused:

| Path | What it is | Who it belongs to |
|---|---|---|
| `template/web/` | The **design source of truth**. Placeholder content only. | Nobody — it is a reusable skeleton |
| `web/` | The **deployed site**. Real personal content. | The site owner |

`template/web/` is where design work happens, because breaking it costs nothing. `web/` receives
design from it through exactly one path:

```sh
node tools/promote-design.mjs --dry-run   # show what would move
node tools/promote-design.mjs             # do it
```

**Never hand-copy design files from `template/` into `web/`.** The promote tool is deliberately
narrow and enforces the contract:

- `css/*`, `js/*` (except `data.js`), `*.html`, `assets/work`, `assets/sky` → copied
- `js/data.js` → **NEVER copied** (that is the owner's content, not the template's)
- `assets/badges/*` → **NEVER copied** (that artwork is evidence about a real person)

**The critical rule:** `template/` must never contain personal data. It carries placeholders only.
If you add design to `template/` and it leaks a real name, email or employer into the template,
`tests/test-template-parity.js` will fail — and it is right to.

---

## 2. Run it

```sh
# Serve the real site
cd web && python3 -m http.server 8796 --bind 127.0.0.1
#   -> http://127.0.0.1:8796/

# Serve the template instead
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

Current state: **9 passed, 0 failed.** This is the gate. Do not report work as done with a red
suite, and do not weaken an assertion to make it pass — the assertions encode real decisions.

Suites: `badges`, `case-study`, `e2e`, `filter`, `github`, `responsive`, `seo`,
`template-parity`, `theme`.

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
7. **All 9 suites stay green.**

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

### The tearable gate (`js/tearable.js`)

A paper sheet covers the page on first visit and is torn away by dragging. Things that are easy
to break here:

- The skip button must **not** be inside an `aria-hidden="true"` ancestor. `aria-hidden` on an
  ancestor hides every descendant, and `aria-hidden="false"` on a child cannot undo it.
- Keyboard handling is `Escape` only. Do **not** close the gate on `Tab` — that destroys the
  overlay the moment a keyboard user reaches for the one control it offers.
- Under `prefers-reduced-motion: reduce` the gate must not appear at all.
- If `init()` throws, the catch block removes the gate. A broken gate must never mean a broken site.

### 3D stage (`js/stage3d.js`, `js/stage3d-boot.js`)

WebGL2 via vendored three.js. Boots lazily and sets `.has-3d` on `.hero-stage`. If WebGL is
unavailable it must degrade to a static image, not an empty box.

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
the reduced-motion skip all work.

---

## 8. Two things that are NOT bugs

Save yourself the time:

- **The case-study `.cs-pill` "overflow" at 320px.** `.cs-pills` is `overflow-x: auto`. The pills
  scroll horizontally and all five are reachable. Off-screen-to-the-right is the intended rail
  behaviour, not a defect.
- **A 🐴 emoji in `<title>`.** That is injected by some browser-automation harnesses. Check the raw
  HTTP response before believing it: `curl -s <url> | grep -o '<title>[^<]*</title>'`.

---

## 9. Environment notes

- Node is required only to run the suites. The site itself needs nothing but a static server.
- Suites are plain `node` scripts with **no dependencies** — a fresh clone verifies itself with
  nothing installed. Keep it that way; do not add a package.json for test tooling.
- `.github/workflows/verify.yml` runs the suites plus an asset-resolution check. It is inert until
  the repo has a GitHub remote.
- There is no `.env`, no API keys, no credentials anywhere in this project.

---

## 10. How to work here

- **Measure, do not assume.** Several "bugs" in this project turned out to be misread screenshots,
  and several real bugs passed every source-text assertion. Render the page and measure the DOM.
- **Fix the class, not the instance.** If a rule is missing at 320px, check 360 and 390 too. If a
  token is wrong in one section, check whether a sibling has the same flaw.
- **Do not weaken a test to make it pass.** The assertions encode decisions someone made
  deliberately; if one fails, the code is usually wrong, not the test.
- **Update `.overnight/PROGRESS.md`** after meaningful changes. It is the handoff document and the
  next session reads it first.
- **Do not commit, push, or rewrite history** unless explicitly asked.
