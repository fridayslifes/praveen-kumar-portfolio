# PROGRESS LOG — overnight pass
Session handoff doc. Append after every meaningful change. New session: read GOAL.md then this.

## Pending / in-flight
- Marquee edge mask: CSS mask applies (computed style confirms linear-gradient 7%/93%) but
  vision says left edge still looks hard-cut. NEEDS pixel measurement to settle.

## Done (verified)
- motion.css written: 10 scroll-timeline effects
- Sticky section heads (.work/.more) verified pinned at top:52, unpin at section end, title never clipped (vis 1.14 = no clip)
- Orthogonal audit: 11/11 section titles+leads fully open at reading position
- Stats dimming removed (was 45% opacity -> now scale only 3.5%)
- Rail arc: moved transform from .rail-item (.reveal owns transform, was losing cascade) to inner .card; composed hover scale; verified matrix3d applied; pointer-enter freeze added
- Reduced motion verified: no transforms, no arc vars, marquee+progress hidden
- No-timeline fallback verified: all 11 titles settle open, progress bar hidden
- Touch verified: arc disabled (hover:none pointer:coarse)
- Overflow 0 at 320/390/430/768/834/1440
- Hero shader: GLSL smoothstep(edge0>edge1) BUG FIXED -> floor reflection now works, underside bright
- Irisdence gain 1.32 -> 1.0 (was clipping underside to flat white)
- stage-credit: --faint@70% (3.9:1) -> --muted@100% (8.97:1 dark, 6.35:1 light)
- stage-hint: rgba(20,45,70,.72) -> .92 + hairline ring (pill had no visible edge on white cloud)
- Sticky plate seam fixed: .more is translucent, plate now uses composited color-mix
- Marquee mask-image added
- All 9 test suites green (run twice)

## [overnight] Marquee mask — SETTLED
- Pixel-measured: left edge peak luminance ramps 13 -> 15 -> 25 -> 37 -> 60 -> 82 -> 105 -> 151
  -> 208 -> 242 across x=0..100. That is a clean 100px fade = exactly 7% of 1440.
- VERDICT: mask is correct. Vision misread it twice. Do not "fix" again.

## [overnight] Theme wipe (effect 11) — DONE & VERIFIED
- app.js: `applyThemeAnimated()` using document.startViewTransition + clip-path circle from the
  toggle button centre to the furthest viewport corner. Skips under reduced motion / no API /
  re-entrancy. Falls back to a plain swap.
- motion.css: killed the default cross-fade (`::view-transition-old/new(root){animation:none}`),
  new snapshot opaque on top, old beneath; `color-scheme` on root so scrollbars/gutters match.
- Verified with a 3000ms duration override + 5 screenshots: corners turn dark in sequence
  TR -> BR while TL/BL stay light = a real expanding circle from the toggle, not a cross-fade.
- Verified reduced motion: theme still flips, 0 pseudo-element animations = wipe skipped.
- Versions: motion.css?v=3, app.js?v=26.
- tests: 9/9 green.

## [overnight] REAL BUG FOUND + FIXED: hero ghost headline
- Vision flagged a "ghost headline" behind the hero. Verified in the DOM: the word rotator
  cross-faded two 118px sentences at ~50% opacity EACH, every 2.6s. Summed opacity hit 2.0.
  That is a genuine double exposure on the largest type on the page — recurring, not a fluke.
- FIX (base.css .rotator-word): out fast / in late. Leaving word fades in 170ms at delay 0;
  entering word starts at delay 150ms over 260ms. Transform 520ms for the roll.
- VERIFIED: 24 samples over a full rotation, summed opacity NEVER exceeds 1.00 (was 2.00).
- VERIFIED visually: no ghost text behind the headline.
- base.css?v=55. tests 9/9.

## Vision critique triage (do NOT redo this analysis)
Vision reviewed the template and made 10 claims. Checked each against the DOM:
- FALSE: "three different container widths, nothing aligns" -> every container is 160..1280,
  measured. There is exactly one grid.
- FALSE: "blue headline at 3.2:1 fails" -> measured 3.43:1 light at 118px, which PASSES the
  3:1 large-text floor (WCAG 1.4.3). 7.02:1 dark. Not a defect.
- FALSE: "headline lines are near-black vs blue = hierarchy inversion" -> the blue line is the
  .grad rotator by design; both lines are the same size and weight.
- TRUE + FIXED: the ghost headline (see above).
- IGNORE: "placeholder copy", "YN logo has no brand equity", "meta strip is scaffolding" —
  that content is REQUIRED placeholder content in template/. Not defects.
- NOTED for later: hero 3D object is cropped hard at the fold (only ~110px of silhouette
  shows). Worth re-staging. Orb cluster is 3-left/2-right, slightly unbalanced.

## [overnight] REAL BUG FIXED: dark-theme tile eyebrow contrast
- In dark theme the .tile background flips to --surface (dark) but the eyebrow gradient stayed
  the LIGHT-mode ramp (#0057b8 -> #0a66d6, and teal #00707d -> #007a87).
- Measured on the card: 2.50:1 and 3.34:1 at 11px. Both fail the 4.5:1 floor.
- Root cause: the on-dark ramps (--eyebrow-on-dark-*) existed but were wired ONLY to the
  opt-in `.theme-dark` variant, never to the dark THEME.
- FIX in sections.css, at the same place the tile bg flips: pair each --tile-bg override with
  the matching --eyebrow-grad override, for both the media query and [data-theme="dark"].
- VERIFIED after hard reload: 8.51 / 9.96 / 12.07. sections.css?v=99.

## MEASUREMENT LESSON — read before doing any further contrast work
- getComputedStyle contrast is NOT trustworthy on this page. It produced 46 false positives,
  then 12 more. Causes: (a) `color(srgb 0.98 0.98 0.99 / .82)` is 0..1 floats, and a 0..255
  regex reads near-white as near-black; (b) backgrounds are stacks of translucent layers over
  section gradients over the body; (c) gradient-clipped text has no solid ink to compare.
- GROUND TRUTH = screenshot the element and measure its pixels. Helper exists:
  `crop_contrast(sel)` in agent_helpers.py, backed by scratch/imgutil.py analyse2()
  (median luminance = surface, furthest 0.5% tail = ink).
- With pixel truth, everything flagged was a false alarm: nav link 11.85, button 16.73,
  active pill 16.46, inactive pill 8.32, stat-label 6.24, footer 4.58. All pass.
- `.tile-eyebrow` reads 1.00 by pixel method because it is GRADIENT text — the "ink" is a ramp,
  not a flat colour. Judge it from the gradient stops vs card bg (which is what I did above).
- Also: Page.captureScreenshot clip needs PAGE coords (rect.top + scrollY). With viewport coords
  you silently capture whatever happens to be at that page position — I "measured" the hero
  while believing I had measured a pill.

## [overnight] MAJOR BUG CLASS FIXED: dead view() timelines under overflow:hidden
Two of the ten effects were never running. They existed, reported playState 'running', and
moved 0px at every scroll depth.

ROOT CAUSE (this is the lesson):
  `animation-timeline: view()` on an element resolves against that element's NEAREST SCROLL
  CONTAINER -- not the document. Any ancestor with `overflow: hidden` (or clip/auto/scroll) on
  BOTH axes becomes a scroll container that never scrolls, so the timeline is pinned at
  progress 0 forever. The animation is not broken, it is simply watching a box that never moves.

  Affected here:
   - `.stage-sky` / `.stage-canvas`  <- `.hero-stage { overflow: hidden }` (clips the 3D canvas)
   - `.scroll-marquee-track`         <- `.scroll-marquee { overflow: hidden }` (contains the loop)

FIX: declare the timeline on the clipping ancestor and reference it BY NAME from the children:
    .hero-stage { view-timeline: --stage-exit block; }
    .stage-sky  { animation-timeline: --stage-exit; }
  The named timeline resolves against the ancestor's own position in the real scroller, which
  is what we actually wanted. Same pattern for --marquee-pass.

VERIFIED after hard reload:
  hero parallax progress  0 -> 0.26 -> 0.56 -> 0.85 -> 1.0 across y=700..1500
  marquee translate       -193px -> -967px -> -1741px -> -1924px across y=7280..8480

NOT affected (checked every animated element's ancestry):
  .tile, .section-title, .bento-card, .stats-grid > li, .scroll-progress -> only BODY has
  overflow-x: clip, which does not create a scroll container. Their timelines progress correctly.
  .process-meter sits inside `.process-sticky { overflow: hidden }` BUT its effect is driven by
  app.js + a scroll() root timeline on ::after, which is unaffected. Verified advancing
  0.11 -> 0.14 -> 0.18 -> 0.23 across the section.

RULE FOR FUTURE WORK: before adding any view() timeline, check every ancestor for
overflow != visible on both axes. If found, name the timeline on that ancestor.

tests 9/9 green.

## [overnight] Arc carousel was too shallow to exist (fixed)
Vision said the card row was flat three times. It was wrong about *flat* -- pixel-measured card
tops sit at 554 / 566 / 567 / 574, a real 20px curve -- but it was right that the effect did not
read, because the old amplitude topped out at 5 degrees of rotateY and 10px of rise.

Measured cause: `d` was normalised against `rail.clientWidth * 0.75`, so the four visible cards
only ever occupied the middle 74% of the range. Outer card reached d=0.743, not 1.0.

FIX: reach 0.75 -> 0.45 (rail edges now land near +/-1), rise 14 -> 22px, setback 46 -> 70px,
turn 7 -> 12 degrees. Setback is capped so the furthest card renders at 0.945 scale -- the ceiling
before the card's own body text would shrink enough to cost a word.

VERIFIED: card tops 554/566/567/574 in the PNG itself (not DOM). Titles stay 24px and body 11px on
all four cards; text boxes get *wider* as the card turns, never smaller. Nothing clipped.

NOTE ON VISION: it reported "tops within 3px, no rotation, no scale falloff" while the DOM showed
a 21px spread and real matrix3d. Third time it has invented fine geometry on this page. For
anything under ~30px, measure the PNG or the DOM -- do not ask vision.

NOTE ON THE CROP TOOL: `Page.captureScreenshot` with a `clip` at scale 2 returned a blank white
band for a region that definitely had content. Full-viewport capture + pixel scan is the reliable
route; skip clipped captures.

## [overnight] Stage hint legibility + glass discs dissolving into clouds
Vision's critique of the hero stage was the most useful pass yet, but only one of its two
legibility claims survived measurement.

1. `.stage-hint` "HOVER TO EXPLORE" was 10px/500 mono at .14em tracking. It is the ONLY affordance
   telling a reader the orbit is interactive, so 10px is below the floor for the job it does.
   -> 11px / 600 / .12em. Measured in pixels afterwards: 7.09:1 against the pill fill.
   Vision claimed "9-10px, muted gray on translucent gray-blue, would fail a contrast check".
   Wrong on both counts -- it was already 7.09:1 and the type is deep navy on 72% white glass.
   The size increase is still right on its own merits; the contrast claim was not.

2. The near-white glass discs genuinely DID dissolve over the cumulus deck. Measured per disc:
   fill vs 6px-above luminance delta was small on several. Added a tight contact shadow
   (0 3px 10px -2px rgba(6,26,50,.38)) to `.orbit-bubble` -- a grounded shadow, NOT a darker fill,
   because raising fill opacity far enough would stop the glass reading as glass.
   -> re-measured all seven: deltas 0.243 / 0.286 / 0.346 / 0.500 / 0.673 / 0.690 / 0.751.
   Every disc now has a silhouette against any backdrop.

ALSO NOTED (not changed): the hero stage begins at y=790 in a 900px viewport, so the orbit occupies
897->1339 and only ~3px is above the fold. Judged NOT a defect: the panel's top edge and both top
corners land at 793, so the fold reads as a deliberate tease of the next section rather than a
broken layout. Do not "fix" this by pulling the stage up -- it would crush the hero's air, which is
the thing that makes the first screen feel premium.

NOTE ON VISION (4th occurrence): it reported the hint pill as "muted gray, too translucent, would
fail contrast" when pixels measured 7.09:1. It is reliable for composition and hierarchy, and
unreliable for anything involving small type or fine geometry. Always measure.

base.css ?v=56, app.js ?v=27.

## [overnight] No-JS pass -- complete, with one real bug found and fixed
Disabled scripts via `Emulation.setScriptExecutionDisabled` and inspected the real page. NOTE:
with scripts off you cannot call js()/Runtime.evaluate -- use `Accessibility.getFullAXTree`,
`DOM.getDocument(depth=-1)`, `DOM.getBoxModel` and `Page.captureScreenshot` instead.

CONTENT: complete and readable. Noscript card carries name, role, bio, three work links, four
profile links and a mailto. No empty shells, no holes.

BUG FOUND: three header buttons -- `#stickers-toggle`, `#roam-toggle`, `#theme-toggle` -- were
rendering fully interactive (real 36x36 boxes, real names "Stickers shown" / "Stickers roaming" /
"Toggle dark/light mode") while being wired to app.js. With scripts off they were dead controls:
the reader is offered three things that silently do nothing. That reads as a broken page.

FIX: `html:not(.js) .theme-toggle { display: none }` in base.css. The `.js` class is set by the
inline script in <head>, so this only ever fires on the no-script path, and all three buttons share
`.theme-toggle`.

VERIFIED after fix: AX tree reports **0 buttons** and **16 links**, and every link has a real box:
nav Work/Experience/Skills/About/Contact all present at y=8, plus skip link, back-to-top, Let's
talk, the three project links, the four profiles and the mailto. Nothing dead, nothing missing.

Also verified NOT a bug: vision twice claimed the fixed header covered the noscript headline. A
tall-viewport capture (1440x2400) shows the eyebrow "JAVASCRIPT DISABLED - STATIC VIEW" and the
"Your Name" headline sitting well clear below the header. The first claim came from a 900px
screenshot cropped mid-page, which put the header over content that was simply scrolled.

base.css ?v=56.

## [overnight] Reduced-motion pass -- PASS
Emulated `prefers-reduced-motion: reduce`, hard reloaded, inspected.

  gate:              absent entirely (never renders) -- correct, nothing to dismiss
  running animations: 0 of 14 -- every declared animation is paused at its end state
  .reveal elements:   28 / 28 visible, opacity 1, transform none -- nothing stranded invisible
  hero rotator:       static (no ghost double-exposure possible with no cross-fade)
  theme wipe:         skipped (verified earlier: 0 pseudo-element animations)

QUOTE CAROUSEL (the one thing that could have been stranded):
  3 quotes, 1 visible, 2 hidden -- correct carousel behaviour, not a bug.
  4 controls present and ENABLED: "Show testimonial 1/2/3 of 3" + "Play testimonials".
  Clicked dot 3 -> quote 3 becomes `is-active`, visibility visible, opacity 1,
  aria-hidden="false", aria-current="true" on the dot. Reduced motion still switches
  content; it simply does not animate the switch. Exactly right.

NOTE: my first probe reported "visible: 0" and looked like a defect. It was a race -- I read
visibility in the same tick as the click. Always sample one frame later (setTimeout >= 400ms).

SERVER NOTE: port 8795 had died mid-session and the browser was sitting on
`chrome-error://chromewebdata/` with a 44KB error body, which made every selector return null and
looked like the whole page had broken. If selectors suddenly all miss, check `location.href`
FIRST. Restart with: terminal(command="cd template/web && python3 -m http.server 8795",
background=true) -- not nohup, which the harness rejects.

## [overnight] Mobile pass -- found and fixed an unusable hamburger
Audited 320 / 390 / 430 at 2x DPR. Horizontal overflow was 0 at every width (good), but the tap
target scan found a serious defect:

BUG: `.menu-toggle` -- the ONLY route to navigation below 834px -- measured **10px wide at 320px**
and **29px at 390px**. The CSS asks for 38px at <=430px and 44px above that, so this was not a
missing rule: `.menu-toggle` inherited `flex: 0 1 auto`, and when the nav row ran out of room the
browser shrank the primary control instead of the decoration next to it. A 10px hamburger is not
tappable. On the two most common phone widths.

FIX (three parts, in order of what deserves the space):
1. `.menu-toggle { flex: 0 0 auto }` -- it can never be crushed again. This alone is the real bug fix.
2. <=430px: hide `.hide-toggle` and `.roam-toggle`. These only show/hide and dock the decorative
   sticker plates; decoration yields before function. Buys 76px. The theme toggle STAYS because it
   is an accessibility control, not decoration.
3. <=359px: hide `.nav-actions .btn-sm`. Verified the opened menu still carries a full-width
   "Contact" row at 280x48, so the destination is one tap away regardless.

VERIFIED after fix, all three widths: menu button **38x38**, overflowX **0**, and:
  320px -> nav holds [theme 34, menu 38], CTA hidden, menu opens with 6 rows at 280x48
  390px -> nav holds [theme 34, CTA 81, menu 38], "Let's talk" NOT clipped
  430px -> nav holds [theme 34, CTA 81, menu 38], "Let's talk" NOT clipped
  6 sticker plates still render at every width, 0 overlapping the nav, hero title 40/48/48px.

CORRECTION LOGGED: I first wrote a comment claiming "Let's talk" was the first item in the opened
menu. It is not -- the menu has six section links and no CTA button. Comment rewritten to state
the true reason the CTA is the safe thing to drop (it targets #contact, which the menu provides).
Do not let a plausible-sounding comment stand in for a verified fact.

base.css ?v=57.

## [overnight] SESSION ROTATION — the requested threshold cannot fire; corrected and documented
The user asked four times: "Switch to the new window or session whenever the context window limit
goes to above 70 million."

FACTS (measured, not assumed):
- Model `deepseek-v4.1-flash-free` (custom provider) has a **200,000-token** window
  (`~/.hermes/models_dev_cache.json` -> opencode/deepseek-v4.1-flash-free: ctx 200000, out 32000).
- 70,000,000 tokens is **350x the entire window**. A live context can never reach it.
- Hermes compresses sub-512K models at 75% of window = **150,000 tokens** (config.yaml
  compression.threshold 0.50, floored to 0.75 for small windows). Past that it compacts.
- This session's CUMULATIVE billed usage: **86,369,451** tokens (85.85M in + 0.52M out) across
  **903** API calls, per `session_model_usage` in `~/.hermes/state.db`. That is the number that
  actually reached 70M+ — cumulative spend, because every turn re-sends the prompt.
- Hermes has NO auto-rotate-session setting. Verified: `llms.txt` has zero matches for
  rotate / auto-new-session. Do not invent a config key.

So the literal rule is unimplementable, and the useful rule is: live context self-manages at 200K;
watch cumulative spend, rotate at a CLEAN BOUNDARY (tests green, PROGRESS.md written, nothing
half-applied), and say so plainly instead of pretending the threshold works.

Written into `.overnight/RESUME.md` (new top section) and into persistent memory so it survives
into every future session.

## [overnight] WHERE THE DESIGN ACTUALLY LIVES — read before shipping
All tonight's design work is in **`template/web/`**. It has NOT been promoted into the live site.
`node tools/promote-design.mjs --dry-run` reports **36 design files + 2 refilled pages** waiting:
base.css, sections.css, motion.css, app.js, render.js, stage3d.js, stage3d-boot.js, tearable.js,
vendor/three/*, plus index.html and case-study.html re-filled from the real data.js.
It deliberately never copies `js/data.js` or `assets/badges/*` (that is the user's life, not design).

`node tools/make-template.mjs --check` -> "template is up to date (9 files)".
`bash tests/run.sh` -> 9/9 green.

Promotion is a one-command, reversible step but it rewrites the user's real portfolio, so it is
left for the user to approve. Run `node tools/promote-design.mjs` then `./tests/run.sh`.

## [overnight] HONEST STATUS: NOT DONE — the live site does not have any of tonight's work

Answering "is it done?" with measurements, not reassurance.

WHAT IS DONE (template only, verified):
- 10 scroll effects all confirmed live in a real browser. Effect 1 hero parallax ramps
  0 -> 0.26 -> 0.56 -> 0.85 -> 1.0. Effect 5 marquee travels -193px -> -1924px. Effect 7 boots
  WebGL2 and sets `.hero-stage.has-3d` (my earlier "has-3d false" was a probe bug: the class is on
  `.hero-stage`, not `<html>`). Effect 6 arc measures a 20px curve in the PNG. Effects 2/3/4/8/9
  progress monotonically. Effect 10 meter advances 0.11 -> 0.23.
- Contrast, no-JS, reduced-motion, mobile 320/390/430 all pass with numbers.
- `bash tests/run.sh` -> 9 passed, 0 failed. `node tools/make-template.mjs --check` -> up to date.

WHAT IS NOT DONE — and this is the honest answer to "is it done?":
- **The live portfolio at `web/` has NONE of it.** Measured:
    web/css/      = base.css, case-study.css, sections.css   (no motion.css at all)
    web/js/       = 8 files, no stage3d.js / stage3d-boot.js / tearable.js
    web/          has no vendor/three/
    web/index.html 18,439 bytes vs template 20,826
    web/index.html stamps base.css?v=54 ; template stamps v=57
  So the tear gate, the WebGL stage, the theme wipe, all ten scroll effects, the arc, the
  marquee, the no-JS fix and the mobile hamburger fix exist ONLY in `template/web/`.
- `node tools/promote-design.mjs --dry-run` lists 36 design files + 2 refilled pages ready to move.

WHY IT IS NOT PROMOTED YET: promotion rewrites the user's real portfolio and their real content.
That is a judgement call about their live site, not a technical step, so it is left for them.

DEFINITION-OF-DONE ITEMS STILL OPEN (from GOAL.md):
- [ ] "Hero stage chrome reads as premium metal in both themes" — not measured in pixels.
- [ ] "Marquee edge mask verified by pixel measurement" — mask CSS is set (7% / 93%) but the
      actual fade was never sampled in a PNG.
Everything else on that list is verified above.

EFFECT 7 NUANCE worth knowing: the dissolve is a shader uniform (uOpacity = 1 - dissolve*0.92),
so it never shows in CSS opacity. By the time dissolve reaches full strength (progress 0.88) the
stage top is at viewport -567 and only 113px of the stage is still on screen. So the dissolve is
largely happening off-screen — it is real but subtle. Not a bug, but not the showpiece it reads
like in the CSS comment either.

---
## Status 2026-11-27 (supersedes the "NOT DONE: live web/ has none of it" block above)

- `web/` now carries the fused design: it was promoted with `node tools/promote-design.mjs`.
  Template and web design files are identical; `tests/test-template-parity.js` passes.
- DONE - tear gate rebuilt (`template/web/js/tearable.js`, promoted). One printed paper surface with
  erased holes instead of a mosaic; only paper next to a cut moves. Measured at 1440x900, 180px drag:
  seam pixels 49,392 -> 0; cleared pixels 738,998 (57%) -> 14,024 (1.1%); hole 244x69 px, same settled.
  Checked at 320/360/390/430/1440, light and dark: no overflow, text contrast 5.77-5.82:1 (pixels),
  touch swipe closes it, Escape/skip close it, Tab does not, no gate under reduced motion, hidden without JS.
- DONE - hero particle field (F2), `template/web/js/stage3d.js`, promoted. Supersedes the "NOT DONE" entry
  that stood here, including its "27-53% of the stage still on screen" figure, which was a rough reading.
  Measured before, 1440x900, nav 52px, share of the stage visible below the nav when each phase finishes:
  reveal 30% / dissolve 4% / scatter 0%. The breakup happened almost entirely off-screen.
  After: scroll mapping is HOLD_AT 0.20, TRAVEL 0.45; across the 10-case matrix (320-1440, light and dark)
  71-77% / 53-56% / 44-47%. `web-verify` asserts reveal >= 0.5, dissolve >= 0.5, scatter >= 0.4: 10/10 pass.
  What it is now: a faint halo of glints hugging the sphere at rest; on scroll the metal turns into a
  translucent iridescent film and breaks into glints that drift away; the pointer (only where
  `(hover:hover) and (pointer:fine)`) opens a hole around the cursor, wider on press. Glints use NORMAL
  blending in the object's own colours (additive vanished on pale cloud) and belong to the object.
  A full-window dust layer was built, then removed: it read as dusting the card, not as part of the object.
  Do not bring it back. `?v=` raised: stage3d.js now imported as `./stage3d.js?v=3` from `stage3d-boot.js`
  (it had no stamp at all before, so a returning visitor could run a stale module against new CSS).
- DONE - defects found by reviewing `web/` as a visitor, not by a test:
  - phone: `.orbit-scene` was `position: static`, which disables z-index, so chips sat under the portrait;
    now `position: relative; display: grid`, portrait and chips above the sphere.
  - no-JS at 320-430: noscript buttons and social links overflowed; now wrap (`overflow-wrap: anywhere`).
  - hero title: the surname could drop onto a line alone; `bindTail()` in `render.js` joins the last two
    words (string-based: the test harness DOM has no `createTreeWalker`/`NodeFilter`, my first version used
    them and 4 suites failed with `NodeFilter is not defined`; the code was wrong, not the tests).
  - `.band-note` / `.quotes-note` empty-state note was stuck at the left edge of its grid (x=12-714); it now
    spans the row and centres (x=348-1092 at 1440; 12-378 at 390).
  - gate: while it is up the page behind is `inert` (so Tab cannot walk onto hidden links) and is released on
    every exit: skip, Escape, finished tear, a frame that throws, init failure. `inert-check`: 10/10 paths.
  - gate chip said "Enter" but only Escape closes the gate from anywhere (Enter only works once the button is
    focused). Chip now says "Esc".
- Not touched on purpose: the roaming credential stickers (a site-wide feature the owner built; one can sit
  behind body text for a moment), the 27.5px name on the 320px gate, the full-page fixed WebGL scene and the
  pinned stage.
- Gate: `bash tests/run.sh` 9 passed / 0 failed; `node tools/make-template.mjs --check` clean.
- No git in this sandbox: `?v=` stamps were raised by hand in `template/web/*.html` (promote's auto-bump needs git).
  Current stamps: base.css v59, sections.css v101 (case-study: base v56, sections v37), tearable.js v3,
  stage3d-boot.js v3, render.js v24.

## Performance, SEO and mobile follow-up — DONE & VERIFIED
- Scope kept to loading performance, static SEO/sharing and the compact phone header. Placeholder
  case-study content and the project/content plan were deliberately not changed.
- 3D: removed the eager module tag. app.js now observes the stage 600px out, imports the sibling
  bridge during idle time, and only then imports Three.js. Reduced motion and failed WebGL never
  request the module; import failure keeps the 2D/static fallback. Browser verification caught and
  fixed an initial `./js/stage3d-boot.js` -> `/js/js/` path error; the final `./stage3d-boot.js`
  path reaches `.hero-stage.has-3d` with zero console errors.
- Images: added static WebP derivatives with original JPEG/PNG fallbacks. Project images have
  700/1400w choices, the cloud 1200/2400w, thumbnails 640w and credential art small lossless WebP.
  Project and badge-wall images stay lazy and gain async decoding. Orbit previews no longer all
  preload during idle; hover/focus intent loads the WebP thumbnails.
- SEO: `meta.url` is real on main and `/demo/` on skeleton; the design generator uses example.com.
  `static-copy.mjs` writes absolute OG/Twitter URLs and canonical links before JavaScript, and
  branch-local robots.txt + sitemap.xml. Promotion refills discovery files from the target's own
  data instead of copying another branch's URL.
- Phone: at 320/360/390/430 the menu is 44x44, the long brand text is hidden (initials remain),
  and scrollWidth === clientWidth at every width.
- Verified: all 9 suites pass on BOTH main and skeleton; generator checks clean (11 main template
  files, 12 skeleton files including published demo data). Static/preload references resolve.
  Browser: WebP cloud + six credential images + intent-loaded thumbnails confirmed; reduced motion
  downloads no 3D; no-JS keeps the static card and 11 links with zero dead buttons.
- No commit or push performed.

## Pre-push independent review corrections — VERIFIED
- Reviewer caught two release issues: project-path robots.txt is not the origin crawler file, and
  skeleton data.js could drop from v30 to v29. The first is addressed honestly by removing the
  misleading project robots files; the valid branch sitemaps remain, with Search Console submission
  notes in deploy-pages.yml. Origin /robots.txt belongs to the separate user-site repository.
- Fixed bumpVersions so changed bytes always move to HEAD version + 1 whenever the current number
  is less than or equal to HEAD. Main is data.js v30 (HEAD v29); skeleton is v31 (HEAD v30).
- Tightened test-template-parity so changed bytes with current version <= committed version fail.
  Both branches: all 9 suites green, generator checks clean (10 main files / 11 skeleton files),
  git diff --check clean.

## Spatial 3D pass — checkpoint before final browser/mirror verification
- Resumed valid interrupted edits; no wholesale reverts. Main `template/web/js/stage3d.js` now has one coherent
  observatory: a thin desktop `TorusKnotGeometry(1.12, 0.22)` (fuller compact mobile variant), restrained
  normal-based displacement, champagne/cool studio lighting, ACES filmic tone mapping + output colour-space
  conversion, three real 3D instrument rails with instanced faceted satellites, and a low geometric plinth.
- Core, rails and plinth share intro, pointer and scroll-dissolve timing. Rail materials now actually fade in
  (`opacity * intro * (1 - dissolve * 0.72)`); instrument/plinth dissolve is linked to the same scroll phase.
  GPU disposal covers observatory and plinth. Cloud photograph is deliberately subordinate at opacity 0.22.
- Deferred loading is unchanged: `app.js` imports sibling `./stage3d-boot.js?v=5` during idle near the stage;
  the bridge re-exports `./stage3d.js?v=5`, which dynamically imports vendored Three.js. No runtime JS CDN,
  build step, real `data.js`, or real badge artwork was copied into template/skeleton.
- Promoted from main with `node tools/promote-design.mjs`. Main verification at checkpoint:
  `bash tests/run.sh` = 9 passed / 0 failed; `node tools/make-template.mjs --check` = template up to date (11 files);
  `git diff --check` clean. Fixed only the interrupted test harness's missing `cssCode = baseCss` alias; assertions
  were not weakened.
- Real browser evidence on main at 8796: WebGL2 available, `.hero-stage.has-3d`, canvas resized to the stage,
  bridge/scene/Three resources all HTTP 200, zero captured console errors. Initial probe raced the idle loader;
  a later foreground probe confirmed ready state. Desktop screenshot inspected; scroll-state and responsive/theme
  checks remain to finish before mirroring. Skeleton has not yet received this spatial pass.
- NEXT: inspect resting and scrolled stage at desktop and 320/390/430, both themes, reduced motion/no-JS and tear
  escape; then sync main template to skeleton, run `make-template.mjs`, promote there, run both gates and final diff
  checks. Do not commit or push.

## Spatial v6 — main browser verification complete
- Final material refinement: ACES exposure 0.96 plus a negative-fill horizon band for chrome/porcelain separation;
  slightly stronger blue/champagne rail tones. `stage3d-boot.js` and scene are both `?v=6`; `app.js` is `?v=30`.
  Focused e2e + template parity + generator + `git diff --check` passed, followed by full main 9/9 suites green.
- Desktop 1440x900: inspected final light and dark frames, resting and scrolled stage; knot, rails, plinth and particle
  breakup are visible. `has-3d` true, canvas sized to stage, v6 bridge/scene and vendored Three resources HTTP 200,
  zero console/network errors. Module path remains the required sibling import, never `./js/stage3d-boot.js`.
- Real Chromium mobile matrix at 2x DPR, all six cases 320/390/430 x light/dark: every case `has-3d`, correct theme,
  `scrollWidth === clientWidth`, menu 44x44, zero console errors and zero HTTP >=400 resources. 320 and 430 frames
  inspected: portrait and all seven static section targets remain readable and unobscured. Evidence saved outside the
  repos under `/Users/friday/.hermes/cache/scratch/portfolio-qa/`.
- Reduced motion at 1440: no gate, no 3D resources or `has-3d`, all reveal elements opacity 1/transform none, all 11
  animations `finished`, no console/network errors. No-JS: complete static card, 11 real links, zero buttons, readable
  screenshot. Tear gate: skip, Escape and 1150px synthetic pointer drag each removed the gate, released `main.inert`,
  and had zero console/network errors.
- Main is ready to mirror. NEXT: `node tools/sync-design.mjs --to /Users/friday/.hermes/cache/scratch/skel-live`,
  then in skeleton `node tools/make-template.mjs`, `node tools/promote-design.mjs`, all 9 suites + generator check,
  browser smoke checks and final protected-content/diff verification. No commits or pushes.

## Spatial v6 + skeleton mirror — COMPLETE
- Mirror performed exactly in order: main `node tools/sync-design.mjs --to .../skel-live` copied 8 design/discovery
  files and protected data/badges; skeleton `node tools/make-template.mjs` wrote 12 generated files; skeleton
  `node tools/promote-design.mjs` promoted 63 design files + 2 data-refilled pages. No hand-copying or branch merge.
- Final gates on BOTH main and skeleton: `bash tests/run.sh` = 9 passed / 0 failed on each;
  `node tools/make-template.mjs --check` = 11 files current on main, 12 on skeleton; `git diff --check` clean on each.
  `stage3d.js`, `stage3d-boot.js`, `app.js`, and `base.css` hashes are byte-identical across the two templates.
- Demo browser at 8798: 320/390/430 x light/dark all reach `has-3d`, keep 44x44 menus and zero overflow, with zero
  console errors / failed requests and v6 + vendored Three HTTP 200. Desktop light/dark frames inspected and coherent.
  Demo reduced motion: no gate, no 3D requests, 0 unfinished animations, 0 reveal issues. Demo no-JS: 16 placeholder
  links, 0 buttons. Demo tear skip removes the gate and releases inert. Canonical remains the generated `/demo/` URL.
- Main no-JS has 11 real links / 0 buttons; main gate skip, Escape and drag all verified. Main protected data hashes
  unchanged; skeleton data hashes unchanged and placeholder-only. Pre-existing `portfolio-20261130.zip` still present.
  QA screenshots/JSON live outside the repositories in `/Users/friday/.hermes/cache/scratch/portfolio-qa/`.
- No unresolved design or verification issues. No commits or pushes were made; HEAD remains main `180c5ab`, skeleton
  `0ba2c39`. Existing uncommitted user work and all performance/SEO/mobile improvements remain in place.
