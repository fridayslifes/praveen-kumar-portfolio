# Portfolio — demo branch

This branch is the **placeholder demo** of
[`main`](https://github.com/fridayslifes/praveen-kumar-portfolio/tree/main): the same design, with
no personal data. It is published under `/demo/` on the live site so the design can be compared
against itself.

**Demo:** https://fridayslifes.github.io/praveen-kumar-portfolio/demo/

## Do not merge this branch

`main` holds real content and real credential artwork; this branch holds generated placeholders.
Merging in either direction either leaks personal data into the public demo or overwrites real
content with placeholder text.

Design moves between the branches through tools only. `sync-design.mjs` lives on `main` and
copies main's design into this worktree (never `js/data.js` or `assets/badges/`), so the two
halves run in their own checkouts:

```sh
# on main:
node tools/sync-design.mjs --to <path-to-this-worktree> --promote

# back in this worktree:
node tools/make-template.mjs
bash tests/run.sh
```

`sync-design.mjs` copies design files and never deletes them — if a file was removed on `main`,
delete the orphan here by hand and re-run the reference grep.

## Running it

```sh
cd web && python3 -m http.server 8798
bash tests/run.sh
```

No dependencies, no build step. See `main`'s README and `HANDOFF.md` for the full picture.
