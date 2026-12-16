# The website design — "The Keeper of the Sky"

The design for the portfolio: one living scene at the top, everything else in calm service of the
content. Mockups: `design/website-pearl-dawn.png` (light) and `design/website-moon-ink.png` (dark).
This document is the build spec — the mockups show it, the tokens carry it, the tests pin it.

## The idea

The visitor has found the home of a sky-dragon. A wide S-curve of clouds and one matte sculpted
dragon owns the hero: it loops once around the name without hurting readability, passes behind some
clouds and in front of others, and everything below the hero grows out of that sky. Not a dragon
picture — a place. Premium restraint: no gloss, no neon, no cloned vocabulary.

## Palettes (compiled tokens, `design/tokens.json` → `--keeper-*`)

| Element | Pearl Dawn (light) | Moon Ink (dark) |
|---|---|---|
| Sky | `#F6E7DC` → `#BFD3E6` | `#0B1024` → `#26325C` |
| Dragon body | porcelain `#F4EFE8` / shade `#E2D4C2` | slate jade `#27434A` / shade `#17292E` |
| Accent | antique gold `#C6A15B` | moon silver `#C9D4F0` |
| Eyes | warm amber `#B4762F` | quiet ember `#8F5B34` |
| Clouds | cream `#FBF1E4`, glow `#F0D3AC` (lit from below) | indigo `#232E58`, rim `#C9D4F0` (rimmed by moonlight) |
| Paper | warm off-white | deep navy `#0E1530` |

## Page architecture (top to bottom)

1. **Nav** — minimal: monogram + name left, section links center/right, theme toggle. Transparent over
   the sky; picks up paper background after the hero.
2. **Hero — the keeper's sky** (full-bleed, `is-keeper`): the dragon scene on one canvas behind the
   name; name + one-line role in the center; a row of five floating circular quick-jumps in a soft
   arc below. Quick-jumps stay clear and clickable (the canvas is pointer-transparent).
3. **Statistics** — one row of large serif numbers with quiet labels; count-up on first view.
4. **Experience** — vertical timeline on a thin gold/silver rule, cloud-shaped markers, one card per
   role: title, org, period, 2–3 line summary, skill chips.
5. **Skills** — calm pill chips in soft groups; no bars, no gauges, no percentages.
6. **Work / projects** — two elegant cards (image well + title + blurb + link); generous gaps.
7. **Open-source** — where real data exists: languages-by-volume and commits charts (Vega-Lite,
   house theme from the same tokens). Hidden when unfed.
8. **Footer** — wavy cloud-edge divider into the paper; contact links + résumé button when present.

## The hero scene (the build is `template/web/js/keeper.js`)

- One matte sculpted dragon: flowing spine, fine antlers, long whiskers, soft mane. Drawn in 2D
  canvas from the theme tokens (reads `--keeper-*` live, so the theme switch repaints).
- Composition: one wide S-curve across the full screen + one loop around the name; seeded cloud
  layers behind and in front of the body; mobile coils tighter; reduced-motion gets one still
  composed pose; the frame loop stops when off-screen.
- Motions: arrival (clouds part, head emerges first, body follows ≈2s) · idle (swimming wave down
  the spine, whisker drift, breathing, blinks) · cursor (only head + eyes follow) · scroll (the
  dragon rises into the clouds, the tail leads the eye down) · theme switch (a light sweeps
  head→tail).

## Type & spacing

Editorial serif for display (names, section titles, stat numbers), clean sans for body and UI.
Gradient-accent words stay on headings only (AA contrast for body copy). Generous whitespace;
section rhythm on the existing spacing scale (`--s-*` tokens). Legibility outranks effect, always.

## Motion language (the rest of the page)

Quiet and functional: 150–250ms hover lifts, one-shot count-ups, no parallax on content, no
loops outside the hero. `prefers-reduced-motion` = no animation, not slower animation.

## Guardrails (from the brief)

Quick-jumps stay clear + clickable · tighter mobile coil · reduced-motion still pose · animation
pauses off-screen · real animated theme-adaptive clouds (no photo sky, no photo credit) ·
no cloned UI vocabulary (no glass bubbles, chrome knots, frosted spheres, preview-card look,
"hover to explore" chips) · stretchable-cloth never returns.

## Where it lives in the repo

- Palette: `design/tokens.json` (`--keeper-*` + the global scale) → compiled by `tools/tokens.mjs`.
- Scene: `template/web/js/keeper.js` (canvas engine) + `template/web/css/base.css` (`.keeper-scene`).
- Wiring: `template/web/index.html` (`.hero.is-keeper`), `template/web/js/app.js` (legacy stage stands down).
- Pins: `tests/test-keeper.js` (contract + render smoke), `tests/test-e2e.js` (behavior).
- Content: always `web/js/data.js` (real, `main` only) / generated placeholder (`template/`).
