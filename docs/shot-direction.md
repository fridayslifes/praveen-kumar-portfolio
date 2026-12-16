# Shot direction — "The Keeper of the Sky"

The hero is directed like a sequence, not drawn like a picture. This document is the
director's shot list and the verifier's checklist. The quality goal is One Piece fight
animation; its grammar (from the animators' own breakdowns) is written into every shot:
long holds punctuated by rapid flurries, anticipation before speed, smear ghosts and
speed lines on their own layers, impact frames that flash for a split second, auras on
their own timing cycle, animated zoom-ins (the Sakuga U.T.), and camera resets to wide
before the finishing beat.

The keeper is gentle — the flurry is a joyful display for the guest, never an attack.

## The shot list

| # | Shot | Beat | Camera | Duration | Technique verified against |
|---|------|------|--------|----------|----------------------------|
| 1 | **Establishing** | calm swim | Wide, centered on the name; slow drift; parallax with the guest | long hold (11–18s) | limited-animation baseline; the contrast that makes flurries read |
| 2 | **The Look** | windup | Slow push-in toward the head (anticipation) | 0.6s | anticipation before speed — the breath before the burst |
| 3 | **Low-angle pass** | flurry, cut 1 | Camera drops low and looks up; slight roll; the body sweeps overhead | 0.8s | forced perspective / extreme low angle (the One Piece upward shot) |
| 4 | **Tracking shot** | flurry, cut 2 | Hard cut; lateral track across the scene following the body | 0.75s | lateral tracks that reassert stage geography mid-burst |
| 5 | **Head close** | flurry, cut 3 | Hard cut; push close on the face, narrow FOV (telephoto) | 0.75s | Sakuga U.T. — zoom-in while the figure keeps moving |
| 6 | **The beat** | impact | Hard cut to wide — the reset before the finishing beat | 0.14s | impact frame: full flash + shock ring + dust kick |
| 7 | **Come home** | settle | Ease back to the establishing shot | 1.5s | follow-through; return to the long hold |

Within every flurry shot the camera keeps moving (animated zoom-in), the body smears
along its velocity, three ghost afterimages trail it, speed lines streak on their own
layer, and haki-style aura bolts crackle on their own timing cycle.

## Timing budget (the contrast is the drama)

- Calm hold: 11–18s. Windup: 0.6s. Flurry: 2.3s (three cuts). Impact: 0.14s. Settle: 1.5s.
- The wave clock itself speeds up ~2× during the flurry ("on ones"), and tempo changes
  are smoothed so the body never teleports between speeds.

## The verifier's checklist

The verifier pass is a separate discipline from the directing: it checks the built scene
against the reference grammar, and its checks are encoded in `tests/test-keeper.js` so
the sign-off is machine-checked.

| Criterion (from the reference craft) | Where it lives | Verified by | Status |
|--------------------------------------|----------------|-------------|--------|
| Long holds vs rapid flurries (tempo contrast) | `stepSakuga` state machine | test-keeper "sakuga layer" pins | ✅ |
| Anticipation before speed | windup phase (coil back + slow) | test-keeper | ✅ |
| Smear ghosts / Gatling-gust illusion | `updateGhosts` + velocity smear in `framePoint` | test-keeper | ✅ |
| Speed lines on separate layer | `updateSpeedLines` | test-keeper | ✅ |
| Impact frame (flash + shock ring + dust kick) | `triggerImpact` / `updateImpact` | test-keeper | ✅ |
| Aura on its own timing cycle | `spawnBolt` / `updateBolts` | test-keeper | ✅ |
| Animated zoom-in (Sakuga U.T.) | GSAP shot tweens (`camState`) | test-keeper "direction" pins | ✅ |
| Camera reset to wide before the finishing beat | impact cut | test-keeper | ✅ |
| Low-angle + tracking + close-up cuts | shots 3–5 (`cutTo`) | test-keeper | ✅ |
| Smooth tempo transitions | `MO` lerped toward targets | code review | ✅ |
| 60fps budget, pixel-ratio cap 1.5, pause off-screen | scene scaffold | test-keeper scaffold pins | ✅ |
| Reduced motion = one still composed pose | `T_STILL` path | test-keeper + live smoke | ✅ |
| The reference video itself | YouTube | — | ⚠️ cannot be viewed in this sandbox; verified against the documented grammar of those fights instead. Corrections from human eyes are the final authority. |

## How to watch it (the preview)

Open the hero with `?burst=1` to fire a flurry ~1s in, or call `window.__keeperBurst()`
from the console. Watch shots 3–5 cut inside the flurry, the flash beat at the impact,
and the settle back home.
