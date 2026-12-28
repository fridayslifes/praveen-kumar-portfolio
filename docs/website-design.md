# The website design — "The Data Sky"

The design for the portfolio: one calm, abstract 3D scene at the top of the home page, and a
quiet sky motif that carries through both pages. The content does the talking. The scene sets the
mood.

## The idea

A data scientist's sky. A flowing field of data points, a constellation graph that loops the
name, and one softly lit faceted core. It reads as a place, not a picture. No character, no story,
no anime action: premium restraint, depth, and one slow camera.

Both pages share one palette, one motion language and one set of tokens.

## Palettes (compiled tokens, `design/tokens.json` → `--hero-*`)

| Element | Pearl Dawn (light) | Moon Ink (dark) |
|---|---|---|
| Sky | `#F6E7DC` → `#BFD3E6` | `#0B1024` → `#26325C` |
| Core | porcelain `#F4EFE8` / shade `#E2D4C2` | slate jade `#27434A` / shade `#17292E` |
| Accent / wires | antique gold `#C6A15B` | moon silver `#C9D4F0` |
| Sparks | warm amber `#B4762F` | quiet ember `#8F5B34` |
| Clouds | cream `#FBF1E4`, glow `#F0D3AC` | indigo `#232E58`, rim `#C9D4F0` |

## Page architecture

### 1. `index.html` — the portfolio

1. **Nav** — monogram, name, section links, theme toggle. Picks up the paper background after the hero.
2. **Hero — the Data Sky** (full-bleed, `is-data`): the 3D scene on one canvas behind the name;
   name, one-line role and CTAs centred; the quick-jump icons stay clickable above the canvas.
   A small shot slate (bottom-left, decorative) names the active camera shot.
3. **Statistics**, **Process**, **Work**, **Projects**, **Open source**, **Credentials**,
   **Experience**, **Skills**, **About**, **Testimonials**, **FAQ**, **Contact** — calm, readable bands.
   The FAQ is a native `<details>` accordion beside a sticky heading; the About card shows your
   photo when `person.photo` is set and your initials otherwise. The content rules live in
   `docs/content-system.md`.
4. **Footer** — contact links and résumé button when present.

### 2. `case-study.html` — the project deep-dive

Shares the same Pearl Dawn / Moon Ink sky on its hero, the same accent seam, and the same
reduced-motion rules. Its existing particles and chapter walkthroughs stay.

## The hero scene (`template/web/js/data-sky.js`)

A three.js scene loading only vendored files (`web/vendor/three`, `web/vendor/gsap`):

- **Flow field** — a shader-driven grid of points waving like a calm sea of data.
- **Constellation** — seeded graph nodes in a loose ring around the heading and across the width,
  joined by thin lines to their near neighbours.
- **Core** — a flat-shaded icosahedron with an accent wireframe, lit by a warm key light, a cool
  fill light and a soft rim light.
- **Studio set** — two thin orbital rings precessing around the core, a soft floor glow and three
  wide light washes behind the graph; the key light sweeps slowly and the rim light breathes. Phones
  keep fewer glints, clouds, hubs, nodes and sparks to save fill rate.
- **Light beads and glints** — three small highlight beads travel the rings, and a few four-point
  lens glints wake and sleep in the far field. Wires and points breathe together like a live signal.
- **Theme glide** — when the theme changes, every scene colour glides to the new palette over
  about a second instead of snapping. Both pages use the same circular theme wipe from the toggle
  button (`app.js`, `case-study.js`); per-element colour transitions freeze while the wipe runs so
  the incoming theme lands clean.
- **Constellation hubs** — a few bright glow beacons pulse softly on graph nodes for a near/far read.
- **Atmosphere** — drifting cloud sprites and rising sparks; a CSS light shaft and vignette frame.

## The calm camera sequence (GSAP)

There are no cuts, flashes or speed ramps. Four shots loop:

| # | Shot | Move | Time |
|---|---|---|---|
| 01 | Establishing — wide frame, soft key light | slow drift, wide FOV | 9.5 s + 0.6 s hold |
| 02 | Slow push-in — parallax on the signal | gentle push toward the core | 4.2 s + 1.4 s hold |
| 03 | Lateral track — rim light, depth | small side move showing depth | 4.6 s + 1.4 s hold |
| 04 | Return — settle back to the wide frame | ease back to establishing | 4.2 s + 2.2 s hold |

The pointer adds a small parallax offset. Scroll adds a gentle upward drift.

## Reduced motion and fallbacks

- `prefers-reduced-motion: reduce`: one still composed pose (`T_STILL`), no loop, no pointer
  listeners, no GSAP request, no camera sequence.
- No WebGL (or a failed three.js import): the canvas hides itself and the token sky gradient shows.
- Off-screen: the render loop pauses (`IntersectionObserver`). Hidden tab: it stops
  (`visibilitychange`). Pixel ratio is capped at 1.5.

## Type & spacing

Editorial serif for display, clean sans for body and UI. Gradient-accent words stay on headings
only. Legibility outranks effect, always.

## Where it lives in the repo

- Palette: `design/tokens.json` (`--hero-*` + the global scale) → compiled by `tools/tokens.mjs`.
- Scene: `template/web/js/data-sky.js` + `template/web/css/base.css` (`.data-sky`, `.sky-slate`).
- Wiring: `template/web/index.html` (`.hero.is-data`), `template/web/js/app.js` (legacy stage stands down).
- Case-study sky: `template/web/css/case-study.css` (`.cs-page .cs-hero`).
- Pins: `tests/test-data-sky.js` and `tests/test-e2e.js`.
- Content: `web/js/data.js` (real, `main` only) / generated placeholder (`template/`).
- Content rules, photo placement and the recruiter reading order: `docs/content-system.md`.
- FAQ: `faq[]` in `web/js/data.js` → `renderFaq()` in `template/web/js/render.js` → `.faq*` in
  `template/web/css/sections.css`, pinned by `tests/test-faq.js`.
