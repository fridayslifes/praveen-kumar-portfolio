# Copy-paste prompt

Paste the block below into the other AI along with the zip. Fill in the bracket.

---

You are picking up a static portfolio site. The attached zip contains the full project.

**Start by reading `HANDOFF.md` at the root.** It explains the two-tree architecture
(`template/web/` is the design source of truth, `web/` is the deployed site), the promotion
contract between them, the seven non-negotiable rules, the known failure modes, and the two
things that look like bugs but are not. Read it before touching anything — most of the traps in
this project are architectural, not syntactic.

Then read `.overnight/GOAL.md` and `.overnight/PROGRESS.md` for the design intent and what was
verified.

## Ground rules

- **No build step.** Plain HTML/CSS/JS served as files. No npm install, no bundler, no
  package.json. If you reach for a build tool, you have misread the project.
- **`bash tests/run.sh` is the gate.** It currently passes 9/9. Keep it that way. Do not weaken
  an assertion to make it pass — if a test fails, the code is usually wrong, not the test.
- **Edit `template/web/`, then promote** with `node tools/promote-design.mjs`. Never hand-copy
  design files into `web/`, and never let personal data leak into `template/`.
- **Measure, do not assume.** Render the page in a browser and inspect the DOM. Several "bugs" in
  this project turned out to be misread screenshots, and several real bugs passed every
  source-text assertion. `tests/test-responsive.js` in particular only greps CSS source and never
  renders a viewport — verify responsive changes at 320/360/390/430 in a real browser yourself.
- **Do not commit, push, or rewrite git history.**

## To run it

```sh
cd web && python3 -m http.server 8796 --bind 127.0.0.1    # the real site
cd template/web && python3 -m http.server 8795             # the template
bash tests/run.sh                                          # the suite
```

## Your task

[DESCRIBE WHAT YOU WANT DONE HERE]

Work through it properly: read the relevant files first, fix root causes rather than symptoms,
verify your changes in a real browser, and confirm `bash tests/run.sh` is still green before you
report back.

When you are done, tell me plainly:
1. what you changed and why,
2. what you actually verified (with numbers, not adjectives),
3. anything you could not verify or chose not to touch.

If you hit something you cannot resolve, say so directly rather than working around it quietly.
