# HANDOFF BRIEF — Portfolio skeleton/demo branch

Read this first. This branch is the **public demo mirror** of the real portfolio on `main`.

There is **no build step**. Plain HTML/CSS/JS served as files. No npm install, no bundler, no package.json.

## 1. What this branch is

| Branch | Purpose | Content |
|---|---|---|
| `main` | Real portfolio (deployed at site root) | Real personal data in `web/js/data.js`, real badges in `web/assets/badges/` |
| `skeleton` (this branch) | Demo/template (deployed at `/demo/`) | **Placeholder only**. No real names, emails, employers, credential IDs. |

Same folder structure on both branches:

```text
template/web/   <- design source (placeholder content only)
web/            <- published demo site (placeholder content)
tools/ tests/ .github/
```

## 2. The one rule

> **Design moves by tool. Content never crosses. Never merge main <-> skeleton.**

- **Never merge `skeleton -> main`**. It would overwrite real `web/js/data.js` and replace real badges with placeholders.
- **Never merge `main -> skeleton`**. It would leak personal data into the public demo.
- **Do not hand-copy files** between branches. Use `sync-design.mjs` from main.

## 3. Normal workflow

**Design changes start on `main`, not here.** 

On `main`:
```sh
# edit template/web/ on main, then:
node tools/promote-design.mjs          # template/web -> web on main
bash tests/run.sh
node tools/sync-design.mjs --to /path/to/skeleton-worktree --promote
```

On `skeleton` (this branch), after sync:
```sh
bash tests/run.sh
git add -A && git commit -m "sync: ..." && git push origin skeleton
```

If you must prototype a design here, sync it back to `main:template/web/` before treating it as real. Main is the design source of truth.

## 4. Run it

```sh
cd web && python3 -m http.server 8798 --bind 127.0.0.1
# -> http://127.0.0.1:8798/
```

## 5. The gate

```sh
bash tests/run.sh
node tools/make-template.mjs --check
```

All suites must be green. Do not weaken tests to make them pass.

## 6. Content contract

- `template/web/` and `web/` contain placeholder/demo content only.
- `template/web/js/data.js` is generated — edit `tools/make-template.mjs`, then run it.
- `web/js/data.js` is the demo data served by this branch. It should stay placeholder.
- `web/assets/badges/*` are placeholder plates generated from the template, not real credential art.
- `tests/test-template-parity.js` checks that no personal values from `main` leak into this branch.

## 7. Hidden real/demo switch

The live Pages site includes a hidden owner switch, wired by `web/js/dev-switch.js` on both pages.
Reveal it with `?dev` (or `?dev=1`), `Shift+D`, or 5 clicks on the footer copyright; `?dev=0` hides
it again and clears the stored state. On the demo it shows "View real"; on the real it shows "View
demo". The Pages deploy workflow assembles both branches together.

## 8. Do not

- Do not merge branches.
- Do not put real personal data here.
- Do not add a build step, package.json, or runtime CDN for JS.
- Do not commit, push, or rewrite history unless explicitly asked.
