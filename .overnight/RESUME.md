# RESUME — read this first in a new session

## SESSION ROTATION RULE (the user asked for this explicitly, twice)

The user's words: "Switch to the new window or session whenever the context window limit goes to
above 70 million."

THE NUMBER AS LITERALLY STATED CAN NEVER FIRE, and it is important not to pretend otherwise:
- This model (`deepseek-v4.1-flash-free` on the `custom` provider) has a **200,000-token** window.
- 70,000,000 tokens is **350x the entire window**. A context can never reach it.
- Hermes compresses at 75% of window for sub-512K models = **150,000 tokens**. Past that the
  conversation is compacted, not grown.

THE REAL SIGNAL THE USER CARES ABOUT — total tokens billed across the session. From
`~/.hermes/state.db` -> `session_model_usage`, this session has already billed **86.4M input +
0.52M output tokens over 903 API calls**, because every turn re-sends the whole prompt. That is
where "70 million" comes from: cumulative spend, not live context. The intent behind the request
is "when this session gets expensive and long, start a fresh one and carry the work forward."

SO THE OPERATIONAL RULE IS:
1. **Live context** is capped at 200K and auto-compacts at 150K. There is no action needed; Hermes
   handles it. Do not attempt to "switch at 70M of context" — it is not a reachable state.
2. **Cumulative session spend** is the number to watch. Check it with:
   `sqlite3 -column ~/.hermes/state.db "select sum(input_tokens+output_tokens) from session_model_usage where session_id='<id>';"`
   When a session passes **~50M cumulative tokens**, finish the current unit of work, update
   PROGRESS.md, and tell the user plainly that a fresh session is the cheaper way to continue,
   offering the exact first message to paste (below).
3. **Never silently abandon work.** Rotate only at a clean boundary: tests green, PROGRESS.md
   written, nothing half-applied. A rotation mid-edit loses more than it saves.
4. Hermes has **no built-in auto-rotate-session setting** (verified against
   https://hermes-agent.nousresearch.com/docs/llms.txt — zero matches for rotate/auto-new-session).
   Do not claim one exists, and do not invent a config key for it. The handoff files ARE the
   mechanism, plus `/new` for a clean window.

## How to continue (copy-paste this as the new session's first message)

> Read /Users/friday/Desktop/FIles/Portfolio/.overnight/GOAL.md, PROGRESS.md and RESUME.md.
> Continue the overnight portfolio polish. Work autonomously until the Definition of Done in
> GOAL.md is fully verified. Keep all 9 suites green. Fuse changes into template/web/ only —
> never create a new parallel page. Update PROGRESS.md after every meaningful change.

## Absolute rules (user's words, do not deviate)
1. FUSE into the existing template. NEVER a new page/file. Edit `template/web/`.
2. `template/` carries PLACEHOLDER content only — no personal data may leak into it.
3. No build step. Static. Vendor third-party libs locally; no runtime CDN.
4. Legibility > effect. Reduced motion = no animation, not slower animation.
5. Never remove Apple elements already present.
6. Gate must never cover a page it cannot uncover.
7. 9 test suites must stay green: `cd /Users/friday/Desktop/FIles/Portfolio && bash tests/run.sh`

## Environment
- Repo: /Users/friday/Desktop/FIles/Portfolio  (branch main, uncommitted work)
- Serve: `cd template/web && python3 -m http.server 8795`  → http://127.0.0.1:8795/
- Template title: "Your Name — Portfolio". Gate: click `#tear-skip` after load.
- Browser tool: set desktop viewport with
  cdp('Emulation.setDeviceMetricsOverride', width=1440, height=900, deviceScaleFactor=1, mobile=False)
  (it resets to 756x413 on every navigation — must re-apply after goto_url)
- Screenshots: `Page.captureScreenshot` clip needs PAGE coords (rect.top + scrollY), not viewport.

## Known failure modes hit tonight (don't rediscover)
- GLSL `smoothstep(edge0, edge1, x)` with edge0 > edge1 is UNDEFINED → silently returns garbage.
  Use `1.0 - smoothstep(lo, hi, x)` for decreasing ramps.
- `.rail-item` is also `.reveal`; `.js .reveal.is-in { transform: none }` owns transform on it.
  Put arc transforms on the inner `.card` instead.
- Two systems writing `transform` on one element = one silently wins. One property, one owner.
- `.more` section bg is translucent; an opaque sticky plate must use the COMPOSITED colour
  (`color-mix(in srgb, var(--bg-soft) 82%, var(--bg))`) or you get a visible rectangle seam.
- js() calls time out at 5s IPC. Chunk long scroll loops and persist state on `window`.
- Server returns stale CSS: bump `?v=` in index.html and/or cdp Network.setCacheDisabled.
