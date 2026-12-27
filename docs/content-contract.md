# The Content Contract

`window.PORTFOLIO` — one generated file, `js/data.js`, on every page — is the only content source
the site has. Every renderer reads from it: the hero, the bands, the case studies, the sharing
tags, the no-JS card. A key that goes missing there breaks pages far away from the edit, which is
why Phase 4 pins its shape.

## The pieces

| file | role |
| --- | --- |
| `tools/data.schema.json` | the contract itself — a permissive JSON Schema |
| `tools/validate-data.mjs` | dependency-free validator (the subset of JSON Schema the file uses) |
| `tests/test-schema.js` | CI gate: the generated files pass, and the validator rejects bad shapes |

```
node tools/validate-data.mjs              # check web/js/data.js and template/web/js/data.js
node tools/validate-data.mjs <file> ...   # check specific files
bash tests/run.sh schema                  # run the contract suite alone
```

## Deliberately permissive

The schema pins **the load-bearing keys and the type of every item field** — nothing else.
`additionalProperties` is true everywhere on purpose: content may grow freely (a new knob on a
badge, a new line in a section), and the contract only names what the renderers cannot work
without. It is not a content-management system and adds no build step: the file stays plain JS,
`tools/make-template.mjs` stays its only writer, and this gate only says "what you generated is
complete enough to render."

Violations print with their path (`PORTFOLIO.projects[2].category: expected string, got number`),
so the fix is usually one line in the make-template manifest — not a hunt through the renderers.

## Adding a key

1. Add it to the manifest in `tools/make-template.mjs` (the single content source).
2. If the renderers *need* it: add it to `tools/data.schema.json` (top-level `required`, or the
   relevant item's `required`), and to this document's table if it deserves a note.
3. If it is optional flavor: add it to the renderer and leave the schema alone — free-form keys
   are allowed by design.
4. `node tools/make-template.mjs` to regenerate, `node tools/validate-data.mjs` to check,
   `bash tests/run.sh` before committing.

## Recruiter-facing fields

- `faq` is required: a list of `{ q, a }` rows for the home-page FAQ band. Keep each answer to
  one or two plain sentences. An empty list hides the band, its nav links and its footer link.
- `person.photo` is optional and holds a path under `assets/me/` (for example
  `assets/me/portrait.jpg`). The About card shows it above the initials; the initials stay
  underneath as the fallback when the file is missing. The folder is personal content and is
  never copied to the template or the demo.
- `person.resume` is optional: set it only when the PDF is safe to share in public.
- Each case study may carry an optional `blocks` array (text, split, media, quote, steps, stats,
  specs, callout, gallery) to choose its own chapters. Projects without it keep the classic fixed
  layout. The block shapes and rules are in `docs/content-system.md`.
- Reading order, copy rules and the photo guide: `docs/content-system.md`.

## Related contracts

- Theme tokens: `design/tokens.json` → `tools/tokens.mjs` (docs/figma-tokens.md).
- 3D scene knobs: `hero.stage3d` merges over the engine's defaults (docs/lit-migration.md
  describes the component side of the same data flow).
