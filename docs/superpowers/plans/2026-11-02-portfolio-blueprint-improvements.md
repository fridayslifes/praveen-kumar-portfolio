# Portfolio Blueprint Improvements Implementation Plan

> **Status:** delivered — the blueprint work below has shipped into the skeleton. This plan is kept
> for the reasoning behind it; the live sources of truth are `HANDOFF.md`, `docs/figma-tokens.md`,
> `docs/lit-migration.md` and `docs/content-contract.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the static portfolio skeleton into a fully data-driven, theme-aware, filterable, and SEO-optimized showcase system.

**Architecture:** Maintain zero-dependency vanilla ES6+, HTML5, and CSS3 design token system. Expand `web/js/data.js` to store structured case studies and metadata. Upgrade `web/js/case-study.js` to dynamically render any project case study via URL parameter (`case-study.html?id=...`). Introduce a system/manual dark mode engine across `base.css` and `app.js`. Add dynamic category filtering to the projects archive rail and rich OpenGraph/Twitter social meta tags.

**Tech Stack:** Vanilla JavaScript (ES6+), HTML5, CSS Custom Properties (Design Tokens), Canvas API.

**Spec:** Blueprint improvements requested by user to elevate the skeleton portfolio into a scalable, production-grade template.

## Global Constraints

- No external runtime dependencies, bundlers, or frameworks (pure vanilla HTML/CSS/JS).
- Maintain 100% backward compatibility with existing `window.PORTFOLIO` schema in `web/js/data.js`.
- Strictly preserve WCAG AA contrast standards, responsive layouts, and `prefers-reduced-motion` compliance.
- Keep file structure clean inside `web/`.

## Review Focus

1. Direct navigation to `case-study.html` without `?id=` query parameter must gracefully fall back to the first available case study (or `project-one`) without JavaScript errors.
2. Direct navigation to `case-study.html?id=nonexistent` must display a clean "Case study not found" state with a link back to all projects.
3. Dark mode toggle must remember user preference in `localStorage` and synchronize without flashing unstyled content on reload.
4. Project rail filter buttons must update ARIA attributes (`aria-pressed`) and announce filtered counts to assistive tech.
5. In environments with JavaScript disabled (`<noscript>`), basic portfolio info (name, role, contact) must remain visible and legible.

---

### Task 1: Data-Driven Case Study Engine & Schema

**Files:**
- Modify: `web/js/data.js`
- Modify: `web/case-study.html`
- Modify: `web/js/case-study.js`
- Modify: `web/js/render.js`

**Interfaces:**
- Consumes: `window.PORTFOLIO`
- Produces: `window.PORTFOLIO.caseStudies`, dynamic case study renderer in `web/js/case-study.js`, dynamic links in `web/js/render.js`

- [ ] **Step 1: Define `caseStudies` data schema in `web/js/data.js`**
Add rich case study entries (`project-one`, `project-two`, `project-three`) with title, subtitle, eyebrow, meta, overview, design, craft, interface, impact, specs, and nextProject.

- [ ] **Step 2: Update `web/js/render.js` to link to dynamic case studies**
Ensure featured projects link to `case-study.html?id=${project.id || 'project-one'}` instead of static links.

- [ ] **Step 3: Refactor `web/js/case-study.js` to parse URL params and render dynamically**
Extract `const params = new URLSearchParams(window.location.search); const id = params.get('id') || 'project-one';` and populate `#cs-title`, hero tags, metrics, chapter copy, and specs from `window.PORTFOLIO.caseStudies[id]`. Handle unknown IDs with fallback.

- [ ] **Step 4: Verify dynamic case study rendering**
Test navigation with `?id=project-one` and `?id=project-two` in browser / node DOM check to confirm correct text, stats, and next links render without errors.

---

### Task 2: System & Manual Dark Mode Theme Engine

**Files:**
- Modify: `web/css/base.css`
- Modify: `web/css/sections.css`
- Modify: `web/css/case-study.css`
- Modify: `web/index.html`
- Modify: `web/case-study.html`
- Modify: `web/js/app.js`

**Interfaces:**
- Consumes: CSS custom properties (`--bg`, `--ink`, `--surface`, `--line`, etc.)
- Produces: `[data-theme="dark"]` / `[data-theme="light"]` selectors, theme toggle button in nav, `localStorage` persistence

- [ ] **Step 1: Add dark theme tokens to `web/css/base.css`**
Add `[data-theme="dark"]` rules overriding `--bg`, `--bg-cloud`, `--surface`, `--ink`, `--ink-soft`, `--muted`, `--line`, `--shadow-card`, and borders for dark mode. Include `@media (prefers-color-scheme: dark)` root defaults.

- [ ] **Step 2: Add Theme Toggle Button to headers**
Insert an accessible `<button class="theme-toggle" id="theme-toggle" type="button" aria-label="Toggle theme">` in `web/index.html` and `web/case-study.html` nav actions.

- [ ] **Step 3: Implement theme switching logic in `web/js/app.js` and `web/js/case-study.js`**
Read saved theme from `localStorage` or `prefers-color-scheme`. Apply `document.documentElement.setAttribute('data-theme', theme)` immediately before render to avoid flash. Toggle on button click and persist.

- [ ] **Step 4: Verify theme switching**
Verify that toggling the button switches tokens cleanly across both `index.html` and `case-study.html`, with correct contrast and preserved accent gradients.

---

### Task 3: Interactive Project Archive Filtering

**Files:**
- Modify: `web/index.html`
- Modify: `web/js/render.js`
- Modify: `web/js/app.js`
- Modify: `web/css/sections.css`

**Interfaces:**
- Consumes: `window.PORTFOLIO.projects` (categories and tags)
- Produces: Interactive filter pill buttons above `#rail`, rail card filtering animation and visibility toggles

- [ ] **Step 1: Add filter bar markup and styling**
Add `#projects-filters` container above `#rail` in `web/index.html`. Add CSS styles for `.filter-pills`, `.filter-pill.is-active` in `web/css/sections.css`.

- [ ] **Step 2: Render filter categories dynamically in `web/js/render.js`**
Extract categories from `PORTFOLIO.projects` (e.g. "All", "Branding", "Open source", "Dashboard", "E-commerce") and render pill buttons with `role="tab"` or `aria-pressed`.

- [ ] **Step 3: Add click handlers and filtering logic in `web/js/app.js`**
Listen for clicks on `.filter-pill`. Filter visible cards on the `#rail` by category or tags with smooth transition classes (`is-hidden` / `is-fade-in`).

- [ ] **Step 4: Verify category filtering**
Verify clicking each category displays only matching project cards and updates ARIA states properly.

---

### Task 4: SEO, Open Graph & Social Cards

**Files:**
- Modify: `web/index.html`
- Modify: `web/case-study.html`
- Modify: `web/js/render.js`
- Modify: `web/js/case-study.js`

**Interfaces:**
- Consumes: `window.PORTFOLIO.meta` and `caseStudies[id]`
- Produces: Dynamic `<meta property="og:...">` and `<meta name="twitter:...">` tags

- [ ] **Step 1: Add OpenGraph and Twitter meta tags in HTML `<head>`**
Insert standard tags for `og:title`, `og:description`, `og:image`, `og:url`, `og:type`, `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image` into `web/index.html` and `web/case-study.html`.

- [ ] **Step 2: Synchronize meta tags with `data.js` dynamically**
In `render.js` and `case-study.js`, update meta properties dynamically when rendering so shared links always reflect customized portfolio data.

- [ ] **Step 3: Verify meta tags**
Inspect DOM head elements to confirm all OpenGraph and Twitter tags exist and contain valid values.

---

### Task 5: Progressive Enhancement & Conversion Enhancements

**Files:**
- Modify: `web/index.html`
- Modify: `web/js/render.js`
- Modify: `web/js/app.js`
- Modify: `web/css/sections.css`

**Interfaces:**
- Consumes: `PORTFOLIO.person.email`
- Produces: Rich `<noscript>` fallback, one-click copy email button with toast notification

- [ ] **Step 1: Enhance `<noscript>` in `web/index.html`**
Provide a structured fallback inside `<noscript>` that displays the user's name, role, bio, and contact links if JavaScript is disabled.

- [ ] **Step 2: Add one-click email copy action to Contact section**
In `render.js` and `app.js`, add a "Copy email" action alongside "Let's talk" that writes to clipboard and shows the existing `#toast` alert ("Email copied to clipboard!").

- [ ] **Step 3: End-to-end verification**
Run a full verification pass: test navigation, theme toggling, case study URL loading, filtering, copy actions, and console error checks.
