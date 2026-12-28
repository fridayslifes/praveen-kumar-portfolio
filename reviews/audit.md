# Audit notes: fused hero stage and tear gate

Scope: `template/web/` (design source) and `web/` (deployed, identical design files). Every
number below was measured in headless Chromium 1440x900 unless a width is named. Nothing here was
measured on a real GPU, a real network, a phone, or a screen reader. See "Not verified".

The audit-suite lenses were written for a Tauri/React developer tool. Lenses that assume that stack
(backend/Rust, React/Vercel, dev-tool DX) have nothing to inspect in a plain HTML/CSS/JS site and are
marked not applicable rather than padded with invented findings.

## Accessibility (a11y lens)

| Check | Result | Evidence |
|---|---|---|
| Gate cannot trap a user | pass | page behind is `inert` while the gate is up; released on all 10 exit paths (skip button, Escape, finished tear, frame that throws, no 2D context, reduced motion, already seen, keyboard Enter on the button) |
| Tab stays inside the gate | pass | 6 Tab presses visit only `tear-skip`; after Escape the next Tab lands on the skip link |
| Screen-reader tree with gate up | pass | exactly one control, `button: "Open the portfolio"`; the canvas is `aria-hidden`, the button is not inside an `aria-hidden` ancestor |
| Visible shortcut chip | fixed | chip said "Enter", which only works once the button has focus; Escape works from anywhere. Chip is now "Esc", `aria-hidden`, and the button carries `aria-keyshortcuts="Escape"` so the name is not "Open the portfolio Esc" |
| Reduced motion | pass | no gate; no animation loop; the 2D field or static picture takes over. Reduced motion means none, not slower |
| No JS | pass | gate hidden by CSS unless its stylesheet and script are present; overflow at 320-430 was a real defect and is fixed (buttons and links now wrap) |
| Contrast, gate text | pass | 5.77-5.82:1 measured from pixels, not computed styles |
| Hint and credit text on the stage | pass | 7.09:1 (hint pill), 8.97:1 dark / 6.35:1 light (credit) |
| Pointer effect | pass | only under `(hover:hover) and (pointer:fine)`; touch devices get no pointer-driven state |
| Name of the focused control | open | the gate has no `role="dialog"` / `aria-modal`. It is a single labelled button over an inert page, which announces correctly, but a dialog role with a label would also announce *that a gate is open*. Not changed: untested with a screen reader, and a wrong role is worse than none |

## Design engineering and web-design guidelines

| Finding | Status |
|---|---|
| Particles were scattered across the whole stage (a "dust" layer) so the pointer always had something to part. It looked like the card had been dusted, not like part of the object | removed. Glints now belong to the object: a faint halo at rest, its skin when it breaks up, whatever the pointer lights. No full-window layer remains |
| Additive blending was invisible on pale cloud | normal blending, white-hot core, tinted body, faint cool edge |
| Phone: portrait and chips sat under the sphere. `.orbit-scene` was `position: static`, which disables `z-index` | `position: relative; display: grid`, portrait and chips above the sphere |
| Hero title could leave the surname alone on a line | `bindTail()` joins the last two words, string-based so the test harness DOM can run it |
| `.band-note` empty-state note stuck to the left of its grid (x=12-714) | spans the row, centred (x=348-1092 at 1440, 12-378 at 390) |
| Credential stickers can drift over body text (seen over "what I built and what changed" in the Work section) | **open, not changed.** The stickers are a deliberate site-wide feature with roam/dock/hide toggles. They are faint, but legibility outranks effect, so this is the first thing I would give the owner a decision on. They do not intercept the pointer: 720 sample points across the empty-state paragraph over 7 s of roaming, `elementFromPoint` returned the text itself every time. The overlap is visual only |
| Raw colour literals | within budget: `sections.css` not above its baseline of 37, `app.js` budget of 4; new colours live in `css/base.css` tokens or as shader uniforms |

## UX

- First-visit flow: gate, then hero, then the stage. The gate is skippable in one click or one key, and
  never shown again in the same session (`sessionStorage`).
- Scroll timing of the stage, share of the stage visible below the 52px nav when each phase completes.
  Before: reveal 30% / dissolve 4% / scatter 0%. After (10 cases, 320-1440, light and dark):
  71-77% / 53-56% / 44-47%. The breakup now happens where it can be seen.
- Hover: a hole opens around the cursor and widens on press. Judged from frames at 2x density in both
  themes, not only from a metric.

## Performance

| Item | Measure | Note |
|---|---|---|
| three.js | `vendor/three/three.core.js` 1,474,799 B + `three.module.js` 658,900 B | fetched by dynamic `import()` only when a stage asks for it, never on reduced motion or without WebGL |
| Project loops | three mp4 files, 811,462 / 903,149 / 937,345 B | not touched |
| Frame rate | 22-34 fps in headless Chromium on SwiftShader (software GL) | **not representative of a real GPU.** Point counts are 900 / 1800 / 2800 by viewport width |
| Render loop | pauses when the stage leaves the viewport (`IntersectionObserver`, `stage3d.js` ~L687) | background tabs are throttled by the browser's own `requestAnimationFrame`; there is no separate `visibilitychange` handler. `get state().running` exposes the flag |
| Reduced motion / no WebGL | three.js is never requested | `stage3d.js` returns before the dynamic import under reduced motion (L741); `app.js` does not call it without WebGL. `fallback-check`: `has-3d` false, 0 console errors, overflow 0 at 1440 and 390 |

Candidate, not done: vendor three's minified build instead of the unminified module pair. That is a file
swap, not a build step, but I did not test it, so it stays a suggestion.

## Production readiness and repo hygiene

- Gate: `bash tests/run.sh` 9 passed / 0 failed. `node tools/make-template.mjs --check`: up to date.
  `tests/test-template-parity.js` confirms no personal data in `template/` and identical design files.
- No git in this sandbox, so `promote-design.mjs` could not raise cache stamps. They were raised by hand,
  once per change: `base.css?v=59`, `sections.css?v=101`, `tearable.js?v=3`, `stage3d-boot.js?v=3`
  (which also stamps its import of `stage3d.js`, previously unstamped), `render.js?v=24`;
  case-study page `base.css?v=56`, `sections.css?v=37`. Re-check these if the project is later committed.
- A real failure of my own: my first `bindTail` used `createTreeWalker` and `NodeFilter`, which the test
  harness's DOM shim lacks. Four suites failed with `NodeFilter is not defined`. The code was wrong, so I
  rewrote it as a string regex; no assertion was touched.
- Test seams: `window.Stage3D(...)` returns an instance with a read-only `state`
  (`scroll, breakup, reveal, dissolve, scatter, presence, press, mouse, running`). It only reads.

## Not applicable to this project

backend-eng (no Rust, no IPC), frontend-eng and vercel-react-best-practices (no React, no bundler, and the
brief forbids adding one), dx-eng (not a developer tool), structural-eng (two trees with a one-way
promote; checked by the parity test rather than redesigned).

## Not verified

- Any real GPU, any phone, Safari, Firefox, or a screen reader (NVDA, VoiceOver).
- Google Fonts: blocked in the sandbox, so every measurement used the fallback stack. Text widths and
  line breaks can differ slightly with the real fonts.
- Long-session memory and battery cost of the WebGL stage.
- Touch behaviour of the field (there is none by design) and the tear gate on a real touchscreen; touch was
  simulated with synthetic swipes.
