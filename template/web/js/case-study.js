(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = (v) => esc(v).replace(/\*([^*]+)\*/g, '<span class="grad">$1</span>');
  const safeUrl = (u) => {
    const s = String(u ?? '').trim();
    if (!s) return '#';
    const scheme = s.match(/^([a-z][a-z0-9+.-]*):/i);
    return scheme && !['http', 'https', 'mailto', 'tel'].includes(scheme[1].toLowerCase()) ? '#' : s;
  };
  const linkAttrs = (u) => {
    const href = safeUrl(u);
    return `href="${esc(href)}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}`;
  };

  /* Theme engine --------------------------------------------------------- */
  const initThemeEngine = () => {
    const toggleBtn = $('#theme-toggle');
    const getPreferredTheme = () => {
      try {
        const saved = typeof localStorage !== 'undefined' && localStorage ? localStorage.getItem('theme') : null;
        if (saved === 'dark' || saved === 'light') return saved;
      } catch (_) {}
      return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
    };

    const applyTheme = (theme, persist = false) => {
      document.documentElement.setAttribute?.('data-theme', theme);
      if (persist) {
        try {
          if (typeof localStorage !== 'undefined' && localStorage) {
            localStorage.setItem('theme', theme);
          }
        } catch (_) {}
      }
      if (toggleBtn) {
        const isDark = theme === 'dark';
        const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
        toggleBtn.setAttribute?.('aria-label', label);
        toggleBtn.setAttribute?.('title', label);
        toggleBtn.setAttribute?.('aria-pressed', String(isDark));
      }
      const metaTheme = $('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute?.('content', theme === 'dark' ? '#05070c' : '#fbfbfd');
      }
      if (typeof CustomEvent === 'function') {
        document.documentElement.dispatchEvent?.(new CustomEvent('themechange', { detail: { theme } }));
      }
    };

    const current = document.documentElement.getAttribute?.('data-theme') || getPreferredTheme();
    applyTheme(current, false);

    /* Same theme wipe as the home page: a circle grows from the toggle so the case-study page
       changes with the same calm motion instead of a hard flash. Falls back to an instant swap
       where View Transitions are missing, and is skipped for reduced motion. */
    let themeTransitionRunning = false;
    const applyThemeAnimated = (next, originEl) => {
      const canView = typeof document.startViewTransition === 'function';
      if (!canView || reduce || themeTransitionRunning) {
        applyTheme(next, true);
        return;
      }
      const root = document.documentElement;
      const rect = originEl?.getBoundingClientRect?.();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : 0;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      ) + 8;
      const tokens = getComputedStyle(root);
      const raw = tokens.getPropertyValue('--duration-slower').trim();
      const parsed = parseFloat(raw);
      const baseMs = Number.isFinite(parsed) ? (/ms$/.test(raw) ? parsed : parsed * 1000) : 550;
      const duration = Math.max(620, baseMs + 140);
      const easeOut = tokens.getPropertyValue('--ease-out').trim() || 'cubic-bezier(.16,1,.3,1)';

      themeTransitionRunning = true;
      root.classList.add('theme-changing');
      let transition;
      try {
        transition = document.startViewTransition(() => applyTheme(next, true));
      } catch (_) {
        root.classList.remove('theme-changing');
        themeTransitionRunning = false;
        applyTheme(next, true);
        return;
      }
      transition.ready.then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`
            ]
          },
          { duration, easing: easeOut, fill: 'both', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
      transition.finished
        .catch(() => {})
        .finally(() => {
          root.classList.remove('theme-changing');
          themeTransitionRunning = false;
        });
    };

    if (toggleBtn) {
      toggleBtn.addEventListener?.('click', () => {
        const active = document.documentElement.getAttribute?.('data-theme') || getPreferredTheme();
        const next = active === 'dark' ? 'light' : 'dark';
        applyThemeAnimated(next, toggleBtn);
      });
    }

    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    mediaQuery?.addEventListener?.('change', (e) => {
      let hasManual = false;
      try {
        hasManual = typeof localStorage !== 'undefined' && !!localStorage?.getItem('theme');
      } catch (_) {}
      if (!hasManual) {
        applyTheme(e.matches ? 'dark' : 'light', false);
      }
    });
  };
  initThemeEngine();

  const setMeta = (attr, key, content) => {
    if (content == null) return;
    let el = $(`meta[${attr}="${key}"]`);
    if (!el && typeof document.createElement === 'function') {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      const parent = document.head || document.documentElement || document.body;
      if (parent && typeof parent.appendChild === 'function') {
        parent.appendChild(el);
      }
    }
    if (el && typeof el.setAttribute === 'function') {
      el.setAttribute('content', content);
    }
  };

  const setCanonical = (href) => {
    if (!href) return;
    let el = $('link[rel="canonical"]');
    if (!el && typeof document.createElement === 'function') {
      el = document.createElement('link');
      el.setAttribute('rel', 'canonical');
      (document.head || document.documentElement).appendChild(el);
    }
    el?.setAttribute('href', href);
  };

  /* Data-Driven Rendering ----------------------------------------------- */
  const P = window.PORTFOLIO || {};
  const caseStudies = P.caseStudies || {};

  const params = new URLSearchParams(window.location.search);
  const reqId = params.get('id');
  const defaultId = Object.keys(caseStudies)[0] || 'project-one';
  const id = (reqId && reqId.trim()) || defaultId;
  const cs = caseStudies[id];

  function renderNotFound(invalidId) {
    const person = P.person || {};
    const personName = person.name || 'Your Name';
    const notFoundTitle = `Case Study Not Found — ${personName}`;
    document.title = notFoundTitle;
    const notFoundDesc = 'Case study not found.';
    setMeta('name', 'description', notFoundDesc);
    setMeta('property', 'og:title', notFoundTitle);
    setMeta('property', 'og:description', notFoundDesc);
    setMeta('name', 'twitter:title', notFoundTitle);
    setMeta('name', 'twitter:description', notFoundDesc);

    if (person.initials) $$('[data-initials]').forEach((el) => { el.textContent = person.initials; });
    if (person.name) $$('[data-name]').forEach((el) => { el.textContent = person.name; });

    const local = $('#localnav');
    if (local) local.hidden = true;

    const pillsBar = $('#cs-pills');
    if (pillsBar) pillsBar.hidden = true;

    const main = $('#cs-main');
    if (main) {
      main.innerHTML = `
        <section class="cs-hero cs-not-found" id="overview" aria-labelledby="cs-title">
          <canvas class="cs-hero-canvas" id="cs-hero-canvas" aria-hidden="true"></canvas>
          <div class="cs-container" style="text-align: center; padding: 6rem 1rem 8rem;">
            <p class="eyebrow cs-hero-eyebrow"><span class="eyebrow-num" aria-hidden="true">404</span>Case study</p>
            <h1 class="cs-hero-title" id="cs-title">Case study not <span class="grad">found</span>.</h1>
            <p class="cs-hero-tag" style="margin: 1.5rem auto 2.5rem; max-width: 32rem;">
              We couldn’t find a case study for "${esc(invalidId)}". It may have been moved or doesn’t exist.
            </p>
            <div class="cs-hero-ctas" style="justify-content: center;">
              <a class="btn btn-blue" href="index.html#work">Back to all work</a>
              <a class="btn btn-outline" href="case-study.html?id=${encodeURIComponent(defaultId)}">View featured project</a>
            </div>
          </div>
        </section>
      `;
    }

    const crumbs = $('.footer-crumbs span');
    if (crumbs) crumbs.textContent = 'Case study not found';

    const footerNote = $('.footer-note');
    if (footerNote) footerNote.innerHTML = 'Case study not found. <a href="index.html#work">Back to all work</a>.';
  }

  /* Flexible blocks -------------------------------------------------------
     A project may opt into its own chapter order with `blocks: [...]` instead of the fixed
     design/craft/interface/motion/impact/specs layout. Every block type is optional and small:
     text, split, media, quote, steps, stats, specs, callout, gallery. Sparse projects can use
     two blocks; deeper ones can use ten. The classic chapters stay untouched for old data. */
  function renderBlocks(cs, section) {
    const host = $('#cs-blocks-inner') || section;
    const list = (Array.isArray(cs.blocks) ? cs.blocks : []).filter((b) => b && typeof b === 'object' && b.type);
    if (!host || !list.length) return;
    const pad = (n) => String(n).padStart(2, '0');
    const statsHtml = (items) => (Array.isArray(items) && items.length) ? `<div class="cs-stats">${items.map((s) => `<div class="cs-stat"><span class="cs-stat-value">${esc(s.value)}</span><span class="cs-stat-label">${esc(s.label)}</span></div>`).join('')}</div>` : '';
    const pointsHtml = (pts) => (Array.isArray(pts) && pts.length) ? `<ul class="cs-points">${pts.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : '';
    const linkHtml = (l) => l && l.label ? `<a class="link-more cs-link" ${linkAttrs(l.href)}>${esc(l.label)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>` : '';
    const mediaHtml = (b) => b.image ? `<figure class="cs-block-media reveal"><img src="${esc(safeUrl(b.image))}" alt="${esc(b.alt || '')}" loading="lazy" decoding="async" width="1400" height="875">${b.caption ? `<figcaption class="cs-caption">${esc(b.caption)}</figcaption>` : ''}</figure>` : '';
    const headHtml = (b, i) => {
      if (!b.eyebrow && !b.title) return '';
      return `<header class="cs-block-head reveal">
        <p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">${esc(b.number || pad(i + 1))}</span>${esc(b.eyebrow || 'Chapter')}</p>
        ${b.title ? `<h2 class="cs-chapter-title">${rich(b.title)}</h2>` : ''}
      </header>`;
    };
    const bodyHtml = (b) => b.body ? `<p class="cs-lead">${rich(b.body)}</p>` : '';
    const html = list.map((b, i) => {
      const type = String(b.type).toLowerCase();
      const head = headHtml(b, i);
      if (type === 'text') {
        return `<section class="cs-block cs-block-text">${head}${bodyHtml(b)}${pointsHtml(b.points)}</section>`;
      }
      if (type === 'split') {
        const flipped = b.side === 'left' || b.mediaSide === 'left' ? ' is-flipped' : '';
        return `<section class="cs-block">${head}<div class="cs-block-split${flipped}"><div class="cs-block-copy reveal"><p class="cs-body">${rich(b.text || b.body || '')}</p>${pointsHtml(b.points)}${linkHtml(b.link)}${statsHtml(b.stats)}</div>${mediaHtml(b)}</div></section>`;
      }
      if (type === 'media') {
        return `<section class="cs-block cs-block-media-block">${head}${bodyHtml(b)}${mediaHtml(b)}</section>`;
      }
      if (type === 'quote') {
        return `<section class="cs-block cs-block-quote">${head}<blockquote class="cs-quote">${rich(b.quote || b.body || '')}</blockquote>${b.attribution ? `<p class="cs-attribution">${esc(b.attribution)}</p>` : ''}${statsHtml(b.stats || b.items)}</section>`;
      }
      if (type === 'steps') {
        const steps = (Array.isArray(b.steps) ? b.steps : []).map((st, si) => {
          const title = typeof st === 'string' ? st : (st.title || '');
          const text = typeof st === 'string' ? '' : (st.body || st.text || '');
          return `<li class="reveal"><span class="cs-step-num" aria-hidden="true">${esc(st.number || pad(si + 1))}</span><div>${title ? `<h3>${rich(title)}</h3>` : ''}${text ? `<p>${rich(text)}</p>` : ''}</div></li>`;
        }).join('');
        return `<section class="cs-block">${head}${bodyHtml(b)}<ol class="cs-block-steps">${steps}</ol></section>`;
      }
      if (type === 'stats' || type === 'specs') {
        const items = b.items || b.stats || [];
        const grid = type === 'specs'
          ? `<dl class="cs-spec-grid reveal">${items.map((sp) => `<div class="cs-spec"><dt>${esc(sp.label)}</dt><dd>${esc(sp.value)}</dd></div>`).join('')}</dl>`
          : statsHtml(items);
        return `<section class="cs-block">${head}${bodyHtml(b)}${grid}</section>`;
      }
      if (type === 'callout') {
        return `<section class="cs-block cs-block-callout reveal"><div class="cs-callout">${b.title ? `<h3>${rich(b.title)}</h3>` : ''}${b.body ? `<p>${rich(b.body)}</p>` : ''}${linkHtml(b.link)}</div></section>`;
      }
      if (type === 'gallery') {
        const shots = (Array.isArray(b.images) ? b.images : []).map((im) => `<figure class="cs-block-media"><img src="${esc(safeUrl(im.src || im.image))}" alt="${esc(im.alt || '')}" loading="lazy" decoding="async" width="1400" height="875">${im.caption ? `<figcaption class="cs-caption">${esc(im.caption)}</figcaption>` : ''}</figure>`).join('');
        return `<section class="cs-block">${head}${bodyHtml(b)}<div class="cs-block-gallery reveal">${shots}</div></section>`;
      }
      if (b.body || b.title) return `<section class="cs-block cs-block-text">${head}${bodyHtml(b)}${pointsHtml(b.points)}</section>`;
      return '';
    }).join('');

    const next = cs.nextProject;
    const nextHtml = next ? `<div class="cs-next reveal"><p class="eyebrow">Next project</p><a class="cs-next-card" href="${esc(safeUrl(next.href || `case-study.html?id=${encodeURIComponent(next.id)}`))}"><span class="cs-next-text"><strong>${esc(next.title)}</strong><span>${esc(next.category || '')}</span></span><span class="cs-next-arrow" aria-hidden="true">↗</span></a></div>` : '';
    host.innerHTML = `${html}${nextHtml}`;
    section.hidden = false;
  }

  function renderData(data, currentId = id) {
    let csObj = data;
    if (data && data.caseStudies && currentId) {
      csObj = data.caseStudies[currentId] || data.caseStudies[defaultId] || {};
    }
    const cs = csObj || {};

    const person = P.person || {};
    const personName = person.name || 'Your Name';
    const siteName = (P.meta && P.meta.siteName) || (personName ? `${personName} — Portfolio` : 'Portfolio');
    const title = `${cs.title || 'Case Study'} — Case Study — ${personName}`;
    document.title = title;

    const desc = cs.subtitle || cs.overview?.lead || cs.chapters?.overview?.lead || (P.meta && P.meta.description) || 'A placeholder case study skeleton.';
    setMeta('name', 'description', desc);

    // Determine image: cs.image -> featured item image -> meta image -> fallback
    let image = cs.image;
    if (!image && Array.isArray(P.featured)) {
      const feat = P.featured.find((f) => f.id === (currentId || cs.id));
      if (feat && feat.image) image = feat.image;
    }
    if (!image) {
      image = (P.meta && P.meta.image) || 'assets/work/project-one.jpg';
    }

    const canonicalBase = P.meta && P.meta.url ? P.meta.url.replace(/\/+$/, '') : '';
    if (canonicalBase && image && !/^(?:https?:)?\/\//i.test(image) && !image.startsWith('data:')) {
      image = `${canonicalBase}/${image.replace(/^\/+/, '')}`;
    }
    const fallbackUrl = canonicalBase ? `${canonicalBase}/case-study.html?id=${encodeURIComponent(currentId || cs.id || '')}` : '';
    const pageUrl = cs.url || (typeof window !== 'undefined' && window.location && window.location.href && window.location.href !== 'about:blank' ? window.location.href : fallbackUrl);

    // Open Graph tags
    setMeta('property', 'og:type', 'article');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:image', image);
    setMeta('property', 'og:url', pageUrl);
    setCanonical(pageUrl);
    setMeta('property', 'og:site_name', siteName);

    // Twitter Card tags
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', image);

    // Brand info
    if (person.initials) $$('[data-initials]').forEach((el) => { el.textContent = person.initials; });
    if (person.name) $$('[data-name]').forEach((el) => { el.textContent = person.name; });

    // Local Nav
    const localTitle = $('.cs-local-title');
    if (localTitle) {
      localTitle.innerHTML = `${rich(cs.title || 'Project')} <span>Case study</span>`;
    }
    const localCta = $('.cs-local-cta');
    if (localCta) {
      if (cs.liveUrl && cs.liveUrl !== '#') {
        localCta.href = safeUrl(cs.liveUrl);
        localCta.removeAttribute('data-placeholder');
        if (/^https?:/i.test(cs.liveUrl)) {
          localCta.setAttribute('target', '_blank');
          localCta.setAttribute('rel', 'noopener noreferrer');
        }
      } else {
        localCta.href = '#';
        localCta.setAttribute('data-placeholder', '');
        localCta.removeAttribute('target');
        localCta.removeAttribute('rel');
      }
    }

    // Hero (#overview)
    const heroEyebrow = $('.cs-hero-eyebrow');
    if (heroEyebrow) {
      const num = cs.number || '01';
      heroEyebrow.innerHTML = `<span class="eyebrow-num" aria-hidden="true">${esc(num)}</span>${esc(cs.eyebrow || 'Case study')}`;
    }
    const heroTitle = $('#cs-title');
    if (heroTitle) {
      heroTitle.innerHTML = rich(cs.title || 'Project');
    }
    const heroTag = $('.cs-hero-tag');
    if (heroTag) {
      heroTag.innerHTML = rich(cs.subtitle || '');
    }
    const heroMeta = $('.cs-hero-meta');
    if (heroMeta) {
      heroMeta.textContent = cs.meta || '';
    }
    const heroLive = $('.cs-hero-ctas .btn-blue');
    if (heroLive) {
      if (cs.liveUrl && cs.liveUrl !== '#') {
        heroLive.href = safeUrl(cs.liveUrl);
        heroLive.removeAttribute('data-placeholder');
        if (/^https?:/i.test(cs.liveUrl)) {
          heroLive.setAttribute('target', '_blank');
          heroLive.setAttribute('rel', 'noopener noreferrer');
        }
      } else {
        heroLive.href = '#';
        heroLive.setAttribute('data-placeholder', '');
        heroLive.removeAttribute('target');
        heroLive.removeAttribute('rel');
      }
    }

    // Hero Frame URL & tag
    // Flexible blocks: when a project provides blocks[], render them and retire the fixed legacy
    // chapters for that project. Projects without blocks keep the classic seven-chapter layout.
    const legacySections = ['design', 'interface', 'impact', 'specs'];
    const blocksSection = $('#cs-blocks');
    const customBlocks = Array.isArray(cs.blocks) && cs.blocks.length > 0;
    if (blocksSection) {
      if (customBlocks) {
        renderBlocks(cs, blocksSection);
        legacySections.forEach((sid) => {
          const sec = document.getElementById(sid);
          if (sec) sec.hidden = true;
        });
        const pillsBar = $('#cs-pills');
        if (pillsBar) pillsBar.hidden = true;
        $$('#cs-local-links a').forEach((a) => {
          if (a.dataset.nav && legacySections.includes(a.dataset.nav)) (a.closest('li') || a).hidden = true;
        });
      } else {
        blocksSection.hidden = true;
      }
    }

    const overviewChapter = cs.chapters?.overview || cs.overview || {};
    const heroFrameUrl = $('.cs-hero-media .cs-frame-url');
    if (heroFrameUrl) {
      heroFrameUrl.textContent = cs.frameUrl || overviewChapter.frameUrl || 'project.app';
    }
    const heroFrameTag = $('.cs-hero-media .cs-frame-tag');
    if (heroFrameTag && overviewChapter.tag) {
      heroFrameTag.textContent = overviewChapter.tag;
    }

    // Design chapter (#design)
    const design = cs.chapters?.design || cs.design;
    if (design) {
      const designHead = $('#design .cs-chapter-head');
      if (designHead) {
        designHead.innerHTML = `
          <p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">${esc(design.number || '02')}</span>${esc(design.eyebrow || 'Design')}</p>
          <h2 class="cs-chapter-title" id="design-title">${rich(design.title || '')}</h2>
          <p class="cs-lead">${rich(design.lead || '')}</p>
        `;
      }
      const designFrameUrl = $('#design .cs-frame-single .cs-frame-url');
      if (designFrameUrl && design.frameUrl) designFrameUrl.textContent = design.frameUrl;
      const designFrameTag = $('#design .cs-frame-single .cs-frame-tag');
      if (designFrameTag && design.tag) designFrameTag.textContent = design.tag;
      const designCaption = $('#design .cs-figure-wide .cs-caption');
      if (designCaption && design.caption) designCaption.textContent = design.caption;
    }

    // Craft chapter (#craft)
    const craft = cs.craft;
    if (craft) {
      const craftCopy = $('#craft .cs-craft-copy');
      if (craftCopy) {
        const pointsHtml = (craft.points || []).map((pt) => `<li>${esc(pt)}</li>`).join('');
        craftCopy.innerHTML = `
          <p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">${esc(craft.number || '03')}</span>${esc(craft.eyebrow || 'Craft')}</p>
          <h3 class="cs-subtitle">${rich(craft.title || '')}</h3>
          <p class="cs-body">${rich(craft.body || '')}</p>
          ${pointsHtml ? `<ul class="cs-points">${pointsHtml}</ul>` : ''}
        `;
      }
      const craftCaption = $('#craft .cs-craft-media .cs-caption');
      if (craftCaption && craft.caption) craftCaption.textContent = craft.caption;
    }

    // Interface chapter (#interface)
    const interfaceData = cs.interface;
    if (interfaceData) {
      const interfaceHead = $('#interface .cs-chapter-head');
      if (interfaceHead) {
        interfaceHead.innerHTML = `
          <p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">${esc(interfaceData.number || '04')}</span>${esc(interfaceData.eyebrow || 'Interface')}</p>
          <h2 class="cs-chapter-title" id="interface-title">${rich(interfaceData.title || '')}</h2>
        `;
      }
      const splitCopy = $('#interface .cs-split-copy');
      if (splitCopy) {
        const statsHtml = (interfaceData.stats || []).map((s) => `
          <div class="cs-stat"><span class="cs-stat-value">${esc(s.value)}</span><span class="cs-stat-label">${esc(s.label)}</span></div>
        `).join('');
        const linkHtml = interfaceData.link ? `
          <a class="link-more cs-link" ${linkAttrs(interfaceData.link.href)}>${esc(interfaceData.link.label)}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
          </a>
        ` : '';
        splitCopy.innerHTML = `
          <p class="cs-body">${rich(interfaceData.body || '')}</p>
          ${linkHtml}
          ${statsHtml ? `<div class="cs-stats">${statsHtml}</div>` : ''}
        `;
      }
      const phoneFrameUrl = $('#interface .cs-frame-phone .cs-frame-url');
      if (phoneFrameUrl && interfaceData.frameUrl) phoneFrameUrl.textContent = interfaceData.frameUrl;
      const phoneFrameTag = $('#interface .cs-frame-phone .cs-frame-tag');
      if (phoneFrameTag && interfaceData.tag) phoneFrameTag.textContent = interfaceData.tag;
    }

    // Motion chapter (#motion)
    const motion = cs.motion;
    if (motion) {
      const motionCopy = $('#motion .cs-motion-copy');
      if (motionCopy) {
        motionCopy.innerHTML = `
          <p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">${esc(motion.number || '05')}</span>${esc(motion.eyebrow || 'Motion')}</p>
          <h3 class="cs-subtitle">${rich(motion.title || '')}</h3>
          <p class="cs-body">${rich(motion.body || '')}</p>
        `;
      }
      const motionTime = $('#motion .cs-motion-time');
      if (motionTime && motion.time) motionTime.textContent = motion.time;
      const motionSteps = $('#motion .cs-motion-steps');
      if (motionSteps && motion.steps) {
        motionSteps.innerHTML = motion.steps.map((st) => `<span>${esc(st)}</span>`).join('');
      }
    }

    // Impact chapter (#impact)
    const impact = cs.impact;
    if (impact) {
      const impactSec = $('#impact .cs-container');
      if (impactSec) {
        const statsList = impact.stats || cs.stats || [];
        const statsHtml = statsList.map((s) => `
          <div class="cs-stat"><span class="cs-stat-value">${esc(s.value)}</span><span class="cs-stat-label">${esc(s.label)}</span></div>
        `).join('');
        impactSec.innerHTML = `
          <h2 id="impact-title" class="cs-visually-hidden">The result</h2>
          <p class="eyebrow cs-center"><span class="eyebrow-num" aria-hidden="true">${esc(impact.number || '06')}</span>${esc(impact.eyebrow || 'Impact')}</p>
          ${impact.quote ? `<blockquote class="cs-quote">${rich(impact.quote)}</blockquote>` : ''}
          ${impact.attribution ? `<p class="cs-attribution">${esc(impact.attribution)}</p>` : ''}
          ${statsHtml ? `<div class="cs-impact-stats">${statsHtml}</div>` : ''}
          <a class="cs-impact-link" href="#specs">See the specs
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
          </a>
        `;
      }
    }

    // Specs chapter (#specs)
    const specs = cs.specs;
    if (specs) {
      const specsHead = $('#specs .cs-chapter-head');
      if (specsHead) {
        specsHead.innerHTML = `
          <p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">${esc(specs.number || '07')}</span>${esc(specs.eyebrow || 'Specs')}</p>
          <h2 class="cs-chapter-title" id="specs-title">${rich(specs.title || 'The details.')}</h2>
        `;
      }
      const specGrid = $('#specs .cs-spec-grid');
      if (specGrid && specs.items) {
        specGrid.innerHTML = specs.items.map((sp) => `
          <div class="cs-spec"><dt>${esc(sp.label)}</dt><dd>${esc(sp.value)}</dd></div>
        `).join('');
      }
    }

    // Next project card
    const nextProject = cs.nextProject;
    const nextSec = $('#specs .cs-next');
    if (nextSec) {
      if (nextProject) {
        const nextHref = safeUrl(nextProject.href || `case-study.html?id=${encodeURIComponent(nextProject.id)}`);
        nextSec.innerHTML = `
          <p class="eyebrow">Next project</p>
          <a class="cs-next-card" href="${esc(nextHref)}">
            <span class="cs-next-text"><strong>${esc(nextProject.title)}</strong><span>${esc(nextProject.category || '')}</span></span>
            <span class="cs-next-arrow" aria-hidden="true">↗</span>
          </a>
        `;
        nextSec.hidden = false;
      } else {
        nextSec.hidden = true;
      }
    }

    // Fin section (.cs-end)
    const endLive = $('.cs-end .btn-blue');
    if (endLive) {
      if (cs.liveUrl && cs.liveUrl !== '#') {
        endLive.href = safeUrl(cs.liveUrl);
        endLive.removeAttribute('data-placeholder');
        if (/^https?:/i.test(cs.liveUrl)) {
          endLive.setAttribute('target', '_blank');
          endLive.setAttribute('rel', 'noopener noreferrer');
        }
      } else {
        endLive.href = '#';
        endLive.setAttribute('data-placeholder', '');
        endLive.removeAttribute('target');
        endLive.removeAttribute('rel');
      }
    }

    // Footer
    const footerNote = $('.footer-note');
    if (footerNote) {
      footerNote.innerHTML = `Case study for <strong>${esc(cs.title)}</strong>. <a href="index.html#contact">Get in touch</a>.`;
    }
    const footerCrumbs = $('.footer-crumbs span');
    if (footerCrumbs) {
      footerCrumbs.textContent = `${cs.title} · Case study`;
    }

    // Film dialog (#film)
    const filmTitle = $('#film-title');
    if (filmTitle) {
      filmTitle.textContent = `${cs.title} in motion.`;
    }
  }

  // Execute rendering
  if (!cs) {
    renderNotFound(id);
  } else {
    renderData(cs, id);
  }

  /* Navigation & Scroll Handling ----------------------------------------- */
  const nav = $('#nav');
  const local = $('#localnav');
  const localLinks = $$('#cs-local-links a');
  const pills = $$('.cs-pill');
  const sections = ['overview', 'blocks', 'design', 'craft', 'interface', 'motion', 'impact', 'specs']
    .map((id) => ({ id, el: document.getElementById(id) }))
    .filter((s) => s.el && !s.el.hidden && !(s.el.closest && s.el.closest('section[hidden]')));
  const pillIds = ['design', 'craft', 'motion', 'impact', 'specs'];
  const parentOf = { craft: 'design', motion: 'interface' };
  const pillsBar = $('.cs-pills');
  let shownPill = '';

  const offset = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 160;

  let ticking = false;
  const update = () => {
    const top = offset() + 4;
    let current = 'overview';
    for (const s of sections) {
      if (s.el.getBoundingClientRect().top - top <= 0) current = s.id;
      else break;
    }

    const parent = parentOf[current] || current;
    localLinks.forEach((a) => {
      if (a.dataset.nav === parent) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });

    let activePill = '';
    for (const id of pillIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top - top <= 0) activePill = id;
    }
    pills.forEach((p) => {
      if (p.dataset.pill === activePill) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });

    if (activePill !== shownPill) {
      shownPill = activePill;
      if (activePill && pillsBar && pillsBar.scrollWidth > pillsBar.clientWidth + 8) {
        const el = pills.find((p) => p.dataset.pill === activePill);
        if (el) {
          const barRect = pillsBar.getBoundingClientRect();
          const pillRect = el.getBoundingClientRect();
          const left = pillsBar.scrollLeft + pillRect.left - barRect.left - (pillsBar.clientWidth - pillRect.width) / 2;
          pillsBar.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
        }
      }
    }

    if (local && !local.hidden) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      local.style.setProperty('--cs-progress', progress.toFixed(4));
    }
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 4);
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();

  /* Reveals ------------------------------------------------------------- */
  const reveals = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  /* Hero atmosphere ----------------------------------------------------- */
  const heroCanvas = $('#cs-hero-canvas');
  if (heroCanvas && window.ParticleField) {
    const atmo = () => {
      const cs = typeof getComputedStyle === 'function'
        ? getComputedStyle($('.cs-page') || document.documentElement)
        : null;
      const read = (name) => (cs && typeof cs.getPropertyValue === 'function'
        ? String(cs.getPropertyValue(name)).trim()
        : '');
      return {
        colors: read('--atmo-colors').split(',').map((s) => s.trim()).filter(Boolean),
        lineColor: read('--atmo-line'),
        glow: read('--atmo-glow'),
        dotOpacity: parseFloat(read('--atmo-dot')),
      };
    };
    const base = atmo();
    const field = window.ParticleField(heroCanvas, {
      count: window.innerWidth <= 734 ? 36 : 88,
      colors: base.colors.length ? base.colors : ['#7ab8ff', '#a58cff', '#5ee0d0', '#ffd166'],
      dotOpacity: Number.isFinite(base.dotOpacity) ? base.dotOpacity : .9,
      lineColor: base.lineColor || 'rgba(140, 190, 255, 1)',
      lineOpacity: .09,
      linkDistance: 125,
      speed: .13,
      glow: base.glow || 'rgba(108, 182, 255, .06)',
      pointerEl: $('.cs-hero'),
    });
    document.documentElement.addEventListener?.('themechange', () => {
      const next = atmo();
      field?.setPalette?.(next);
    });
  }

  /* Interactive frames --------------------------------------------------- */
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.cs-frame').forEach((frame) => {
      let raf = 0;
      frame.addEventListener('pointermove', (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const r = frame.getBoundingClientRect();
          if (!r.width || !r.height) { raf = 0; return; }
          const px = (e.clientX - r.left) / r.width - .5;
          const py = (e.clientY - r.top) / r.height - .5;
          frame.style.setProperty('--fy', `${(px * 3.2).toFixed(2)}deg`);
          frame.style.setProperty('--fx', `${(-py * 2.2).toFixed(2)}deg`);
          frame.style.setProperty('--gx', `${(px * 100 + 50).toFixed(1)}%`);
          frame.style.setProperty('--gy', `${(py * 100 + 50).toFixed(1)}%`);
          raf = 0;
        });
      }, { passive: true });
      frame.addEventListener('pointerleave', () => {
        frame.style.setProperty('--fx', '0deg');
        frame.style.setProperty('--fy', '0deg');
        frame.style.setProperty('--gx', '50%');
        frame.style.setProperty('--gy', '50%');
      });
    });
  }

  /* Film dialog --------------------------------------------------------- */
  const dialog = $('#film');
  const openFilm = () => {
    // safeUrl first: filmUrl is data, and data must never be able to hand a script URL to window.open.
    const film = cs && cs.filmUrl && cs.filmUrl !== '#' ? safeUrl(cs.filmUrl) : '';
    if (film && film !== '#') {
      window.open(film, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  };
  $$('[data-film]').forEach((btn) => btn.addEventListener('click', openFilm));
  if (dialog) {
    dialog.addEventListener('close', () => { document.body.style.overflow = ''; });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  }

  /* Motion study pause --------------------------------------------------- */
  const motionDemo = $('.cs-motion-demo');
  const motionToggle = $('.cs-motion-toggle');
  if (motionToggle && motionDemo) {
    if (reduce) motionToggle.remove();
    else motionToggle.addEventListener('click', () => {
      const paused = motionDemo.classList.toggle('is-paused');
      motionToggle.setAttribute('aria-pressed', String(paused));
      motionToggle.setAttribute('aria-label', paused ? 'Play motion study' : 'Pause motion study');
    });
  }

  /* 3D tilt --------------------------------------------------------------- */
  /* The next-project card, and any sibling card marked data-tilt. Same pointer-led cue as the index
     page: fine pointers only, never under reduced motion. */
  const initTilt = () => {
    if (reduce || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    document.documentElement.classList.add('tilt-ready');
    const selector = '.cs-next-card, [data-tilt]';
    const tiltAxisAngle = (rxDeg, ryDeg) => {
      const d = Math.PI / 180;
      const rx = rxDeg * d;
      const ry = ryDeg * d;
      const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
      const angle = Math.acos(Math.max(-1, Math.min(1, (cy + cx + cy * cx - 1) / 2)));
      if (angle < 1e-5) return '0 0 1 0rad';
      const k = 1 / (2 * Math.sin(angle));
      return `${(sx * (cy + 1) * k).toFixed(4)} ${(sy * (cx + 1) * k).toFixed(4)} ${(-sy * sx * k).toFixed(4)} ${angle.toFixed(4)}rad`;
    };
    const setup = (el) => {
      if (el.hasAttribute('data-tilt')) return;
      el.setAttribute('data-tilt', '');
      let raf = 0;
      let px = 0;
      let py = 0;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        px = (e.clientX - r.left) / r.width - 0.5;
        py = (e.clientY - r.top) / r.height - 0.5;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          el.style.setProperty('--rot', tiltAxisAngle(-py * 3, px * 3.4));
          raf = 0;
        });
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        el.style.removeProperty('--rot');
      });
    };
    const scan = (root) => {
      if (root.nodeType !== 1) return;
      if (root.matches?.(selector)) setup(root);
      root.querySelectorAll?.(selector).forEach(setup);
    };
    scan(document.body);
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver((muts) => {
        for (const m of muts) for (const n of m.addedNodes) scan(n);
      }).observe(document.body, { childList: true, subtree: true });
    }
  };
  initTilt();

  /* Placeholder links --------------------------------------------------- */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  };

  document.addEventListener('click', (e) => {
    const ph = e.target.closest('[data-placeholder]');
    if (!ph) return;
    e.preventDefault();
    toast('Placeholder link — add the live project URL when your data is ready.');
  });
})();
