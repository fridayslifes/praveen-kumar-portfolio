# Full-page 3D plan

## What the owner asked for

- Make the whole site feel three-dimensional, not only the hero panel.
- Add thirty JavaScript effects that read like a picture or a 3D model across the page.
- Research the plan first, then integrate only two branches: `main` with real data and
  `skeleton` with the same design and placeholder (empty) content.

## Research summary

Sources inspected: Chrome for Developers motion and scrollytelling guidance, W3C WAI SC 2.3.3
(Animation from Interactions), W3C WAI SC 2.2.2 (Pause, Stop, Hide), and current 3D/WebGL
performance guides (AETumi, HorizonX, MotionLab, 3dBuilder, Syncore).

Key findings:

1. **Do not turn every section into WebGL.** CSS transforms, individual transform properties and
   the Web Animations API give the depth read at no library cost. WebGL stays where it already
   earns its keep — the Data Sky hero and the case-study hero canvas.
2. **Reduced motion means no motion.** The effects layer returns before it adds any class,
   listener, observer or element when `prefers-reduced-motion: reduce` matches. CSS is scoped to
   `html.fx3d`, which only JavaScript adds, so the static page is the fallback.
3. **Animate only compositor-friendly properties.** The effects write custom properties that feed
   transform, translate, scale and opacity. No layout properties are animated.
4. **One property, one owner.** Existing reveal, scroll-timeline, card arc and tilt effects own
   `transform`, `rotate` and `translate` on their elements. New effects target inner elements or
   use the individual `translate` / `scale` properties, so no two systems fight over a property.
5. **Content stays in HTML.** Decorative layers are `aria-hidden`; no effect touches text, focus,
   or the accessibility tree.
6. **Performance limits.** Pointer effects require `(hover: hover) and (pointer: fine)`. Scroll
   work is batched in one `requestAnimationFrame`; off-screen sections skip their math. One shared
   MutationObserver serves dynamic content (repos, badges, filtered cards, case-study blocks).
7. **Legibility stays first.** Angles are 1–2 degrees on text containers, lifts are 4–14 px, and
   nothing dims below a readable level in its resting state.

## Architecture

- `template/web/js/page3d.js` — one deferred module. Adds `html.fx3d`, registers exactly thirty
  effects, exposes `window.Page3D.effects`, and uses shared helpers for pointer, scroll, visibility
  and animation. It never loads if reduced motion is set.
- `template/web/css/page3d.css` — scoped presentation for all thirty effects. Loaded after the
  existing stylesheets on both pages.
- No new library, no build step, no network request. Three.js and GSAP stay unchanged.

## The thirty effects

| # | Effect | Where | Driver |
|---|---|---|---|
| 01 | Section-plane depth | Home sections + case-study chapters | Scroll |
| 02 | Sky pointer pan | Hero sky | Pointer |
| 03 | Hero text depth | Home + case-study hero copy | Pointer |
| 04 | Sky scroll recede | Hero sky | Scroll |
| 05 | Reading progress orb | Fixed rail on both pages | Scroll |
| 06 | Stats value pop | Home stats + case-study stats | Visibility |
| 07 | Process copy slide | Process section | Scroll |
| 08 | Process glow drift | Process glow | Pointer |
| 09 | Tile text pop | Featured tiles | Pointer |
| 10 | Media shine sweep | Featured + project media | Pointer |
| 11 | Project card depth | Project rail cards | Pointer |
| 12 | Filter cube reveal | Filtered project cards | Click + visibility |
| 13 | Tile title drift | Featured tile copy | Scroll |
| 14 | OSS counter roll | Open-source counters | Visibility |
| 15 | Repo glare track | Open-source repo cards | Pointer |
| 16 | Badge coin spin | Credential artwork | Pointer |
| 17 | Badge wall wave | Credential wall | Scroll |
| 18 | Experience logo flip | Experience accordion | Click |
| 19 | Skill icon orbit | Skill bento cards | Pointer |
| 20 | Skill chip levitate | Skill chips | Scroll |
| 21 | Tools line tilt | Tools strip | Pointer |
| 22 | Portrait parallax | About portrait | Pointer |
| 23 | Fact cascade | About facts + case-study specs | Visibility |
| 24 | Quote turn | Testimonial carousel | Mutation |
| 25 | FAQ fold unfold | FAQ answers | Toggle |
| 26 | Contact glow orbit | Contact section | Pointer |
| 27 | Social icon tilt | Social buttons | Pointer |
| 28 | Footer beam | Footer | Pointer |
| 29 | Case-study heading depth | Case-study chapter heads | Pointer |
| 30 | Theme button flip | Theme toggle, both pages | Click |

## Branch integration

Local branches inspected:

| Branch | Latest commit | Role | Decision |
|---|---|---|---|
| `main` | `4bd1132` — 3D boot timeout fallback | Real portfolio data | **Keep.** Add the new design and our verified fixes. |
| `skeleton` | `72abd90` — latest timestamp, placeholder data | Empty design mirror | **Keep.** Sync the same design, keep placeholder content. |
| `freebuff/merging-github-portfolio-branches-into-cinematic-3` | `8873ab6` | Design work + hover lift/tilt fixes | Merge into `main`, then retire the local branch. |
| `release-main` | `dcc62b1` | Older release of main | Superseded; retire locally. |
| `restore-main-real-data` | `ba44a8d` | Recovery branch | Superseded; retire locally. |
| `freebuff/full-website-3-d-upgrade` | `44a45b3` | 2026-12-10 backup snapshot, unrelated history | Reference only; retire locally. |
| `github/arena/...`, `github/*`, `ghbackup/*` | — | Remote refs | Reference only; do not delete or push. |

Design moves through `tools/promote-design.mjs` and `tools/sync-design.mjs`, never by merging
`skeleton` into `main`. That keeps real data in `main/web/js/data.js` and placeholder data in
`skeleton`.

## Verification plan

- `bash tests/run.sh` — all 17 suites on `main` and on `skeleton`.
- `node tools/make-template.mjs --check` and `node tools/tokens.mjs --check`.
- Local browser check: `window.Page3D.effects.length === 30`, section depth variables on scroll,
  pointer effects on card hover, zero horizontal overflow at desktop and phone widths.
- Forced reduced motion: no `fx3d` class, no `Page3D`, no progress rail, no transforms added.
