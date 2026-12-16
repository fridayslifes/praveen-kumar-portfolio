# Design Tokens & the Figma Pipeline

## Why

`web/css/base.css` used to be one hand-edited file with three theme blocks: the `:root` ramp and
light values, a `@media (prefers-color-scheme: dark)` override, and an explicit
`html[data-theme="dark"]` override. The two dark blocks are twins — the same tokens repeated — so
a value edited in one silently drifted from the other. Phase 2 makes one artifact the source of
truth and generates all three bodies.

## The pipeline

```
Figma Variables  ──(export, by hand or plugin)──►  design/tokens.json  ──tools/tokens.mjs──►  base.css regions
```

Figma is the design tool of record; `design/tokens.json` is the hand-off artifact committed to
this repo; `tools/tokens.mjs` is the only thing allowed to write the marked regions of
`base.css`. Figma is **never** loaded at runtime — the site stays a dependency-free static page
(HANDOFF §8).

## design/tokens.json

```jsonc
{
  "meta":  { ...provenance and docs pointers... },
  "root":  { "tokens": [ { "name": "--ink", "value": "var(--n-900)" }, ... ] },
  "dark":  { "tokens": [ { "name": "--ink", "value": "var(--tn-100)" }, ... ],
             "tail": "optional trailing comment for the block" }
}
```

- **`root`** renders into the `:root` region: theme-agnostic ramps plus the light-mode values.
- **`dark`** renders into **both** dark regions (the system-preference block and the explicit
  `html[data-theme="dark"]` block) from this single list — the twins cannot drift, which is a
  failure mode `tests/test-theme.js` used to guard by hand and still checks as a backstop.
- Entry fields: `name`, `value` (required), `note` (comment above the entry, stored without
  leading indent), `gap` (number of blank lines above the entry; preserves the original layout).
- `root` lists in the Figma Variables model: `root` ≈ Light mode + mode-independent ramps,
  `dark` ≈ Dark mode. A Figma export maps group-for-prefix (`blue` → `--blue-*`), mode-for-list.

## Commands

```
node tools/tokens.mjs           # compile the regions in both trees
node tools/tokens.mjs --check   # CI: exit 1 when committed CSS is not what this writes
```

`tests/test-tokens.js` runs the check, validates the JSON shape, resolves every `var(--x)`
reference in the lists, and pins that both `base.css` files stay byte-identical.

## Editing rules

- **Never** hand-edit inside `/* @tokens:start */ ... /* @tokens:end */` — edit `design/tokens.json`
  (or re-export from Figma into it) and run `node tools/tokens.mjs`.
- The `:root` tail (nav height, type scale, shape, motion durations) and the `.theme-dark` tile
  section rules are **hand-written** and stay outside the regions on purpose: they are not
  Figma-modelable color modes.
- Dark-only tokens (e.g. `--social-ink-hover`) simply live in `dark` without a `root` twin.

## Syncing from Figma

1. In Figma, keep the variables grouped by the ramp/prefix names used here (`n`, `tn`, `blue`, …)
   and define **Light**/**Dark** modes for the semantic names (`ink`, `bg`, `surface`, `link`, …).
2. Export the variables (Figma REST `GET /v1/files/:key/variables/local`, or a variables-export
   plugin) and map them into `design/tokens.json`: group → prefix, Light mode → `root`, Dark mode
   → `dark`. Values that reference other tokens stay as `var(--...)` strings.
3. Run `node tools/tokens.mjs`, then `node tools/tokens.mjs --check`, then the suite:
   `bash tests/run.sh`.
