# OVERNIGHT GOAL — Portfolio template, premium pass

User brief (verbatim intent):
- "complete this use brainstorming, add goal, and make sure the website you make template is really good."
- "Add whatever you want the libraries you are brainstorm it. however you like it, make it really good one."
- "recreate again and again, again and again. make it better every time"
- "add black and white transition like converting from white to white"
- "make sure it's beautiful ... readable ... visibility, readability, beautiful ability"
- "you have 12 hours"
- "whenever it cross 50 like 60 million context window, switch to new session with a carry forward"

Hard rules inherited from earlier in this project (non-negotiable):
1. FUSE into the existing template. NEVER create a parallel/new page. Edit `template/web/`.
2. `template/` = skeleton/template carrying PLACEHOLDER content only.
   `main` (`web/`) = the real details. Template must never contain personal values.
3. No build step. Static files. Third-party libs VENDORED locally, no runtime CDN for JS.
4. Legibility outranks effect, always. Reduced motion = no animation, not slower animation.
5. Apple elements present must not be removed.
6. Gate must never cover a page it cannot uncover.
7. All 9 test suites must stay green.

Definition of done for tonight:
- [x] Every one of the 10 scroll effects visually verified in a real browser (not just computed-style assertions)
- [x] Marquee edge mask verified by pixel measurement (1.000 -> 0.013 at 7%, matches CSS)
- [x] Hero stage chrome reads as premium metal in both themes (hint 14.53:1 light / 18.52:1 dark)
- [x] Light/dark theme transition implemented ("black and white transition")
- [x] Mobile 320/390/430 verified with zero overflow and no dead controls
- [x] Reduced-motion full pass: nothing hidden, nothing stranded
- [x] No-JS full pass: complete readable page
- [x] Contrast: all body/small text >= 4.5:1 in both themes
- [x] 9 test suites green
