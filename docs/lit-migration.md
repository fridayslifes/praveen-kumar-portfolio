# Migrating the roster bands to Lit

Phase 3 vendors Lit and moves ONE band — the stats band, `<stat-band>` — as the exemplar. This
document is the recipe for the rest (github, badges, filter, quotes …).

## Why vendored, not bundled

The site ships with no build step, no package.json and no runtime CDN imports (HANDOFF §8). Lit
arrives the same way three.js did: real files in `web/vendor/lit/`, copied from the published npm
packages (`lit@3.3.3`, `lit-html@3.3.3`, `lit-element@4.2.2`, `@lit/reactive-element@2.1.2`) with
their bare import specifiers rewritten to sibling paths, so a plain browser resolves the graph
with no import map. `tests/test-lit.js` pins that the two trees' vendor copies never drift and
that no bare specifier survives.

### Updating the vendor copy

```
npm pack lit lit-html lit-element @lit/reactive-element   # in a scratch dir
tar xzf each; copy lit-html.js is-server.js reactive-element.js css-tag.js lit-element.js
rewrite from"@lit/reactive-element" -> from"./reactive-element.js"
        from"lit-html"             -> from"./lit-html.js"
add index.js re-exporting ./lit-element.js and ./is-server.js
copy into web/vendor/lit/ AND template/web/vendor/lit/, then run the suite
```

## The two rules every migrated band follows

1. **Light DOM only.** `createRenderRoot() { return this; }`. The bands' styles live in
   class-based CSS (`sections.css`), and a shadow boundary would strand them. The host element is
   a styled wrapper, not a component boundary.
2. **Synchronous hand-off.** `render.js` owns the data. It builds plain row objects, assigns them
   (`host.rows = …`), then calls `host.performUpdate?.()` so the DOM is populated *before* the
   caller's next line — app.js's count-up queries `.count[data-to]` in the same tick as
   `renderStats()`.

## The fallback is part of the design

`render.js` probes `window.customElements.get('stat-band')`. Element defined → the Lit path.
Anything else (old browser, failed vendor import, module disabled) → the same rows are written
as a plain innerHTML string. A broken vendor file must cost the band nothing — the markup a
reader sees is identical on both paths, and `tests/test-lit.js` pins both halves of that
contract.

## Migrating another band

1. Add `js/components/<band-name>.js` (both trees) with a `class extends LitElement`, light DOM,
   and a `render()` that reproduces the band's existing markup one-for-one.
2. In `render.js`, split that band's renderer into "build rows" + "two paths", exactly like
   `renderStats()`.
3. Replace the band's mount element in the HTML with the custom element host, keeping its id,
   classes and ARIA roles (roles live on the host and the row children, since a custom element
   has no implicit semantics — see `role="list"` / `role="listitem"` on the stats band).
4. Load the component as `<script type="module" src="js/components/<name>.js?v=1">` *before*
   `js/app.js` (deferred classic scripts and module scripts execute in document order).
5. Extend `tests/test-lit.js` with the band's contract lines.

Do not migrate a band whose suite asserts on its internals until those asserts are re-pointed at
the row objects — the github/badges/filter bands are test-entangled and come last.
