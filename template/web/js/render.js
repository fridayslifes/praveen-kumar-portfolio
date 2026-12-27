(() => {
  const D = window.PORTFOLIO || {};
  const $ = (s, r = document) => r.querySelector(s);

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
  /* Local JPEG/PNG assets keep their original URL as the fallback. The WebP siblings are static
     files, so no build step or runtime service is needed; widths let the browser avoid downloading
     a 1400px image for a 380px archive card. */
  const picture = (url, attrs, widths = [], sizes = '') => {
    const src = safeUrl(url);
    const match = /^(assets\/.+)\.(?:png|jpe?g)$/i.exec(src);
    let source = '';
    if (match) {
      const srcset = widths.length
        ? widths.map((w) => `${match[1]}-${w}.webp ${w}w`).join(', ')
        : `${match[1]}.webp`;
      source = `<source type="image/webp" srcset="${esc(srcset)}"${sizes ? ` sizes="${esc(sizes)}"` : ''}>`;
    }
    return `<picture class="responsive-picture">${source}<img ${attrs} src="${esc(src)}"></picture>`;
  };
  const ACCENTS = ['blue', 'teal', 'violet', 'amber', 'ink'];
  const githubLogin = (() => {
    const v = String((D.person || {}).github || '').trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/+$/, '');
    return /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/.test(v) ? v : '';
  })();
  window.GITHUB_LOGIN = githubLogin;
  const socialUrl = (s) => (s.icon === 'github' && githubLogin ? `https://github.com/${githubLogin}` : s.url);
  const APP_ACCENTS = ['blue', 'violet', 'teal', 'green', 'amber', 'pink', 'ink'];
  const accent = (a) => `var(--accent-${ACCENTS.includes(a) ? a : 'blue'})`;
  const accentChip = (a) => `var(--chip-accent-${ACCENTS.includes(a) ? a : 'blue'})`;
  // First letters of the first two words, skipping any word that opens with punctuation:
  // an organisation whose second word opens with "(" was rendering as the initials "C(".
  const initialsOf = (s) => String(s || '?').split(/\s+/).map((w) => (w.match(/[\p{L}\p{N}]/u) || [])[0]).filter(Boolean).slice(0, 2).map((c) => c.toUpperCase()).join('') || '?';
  const chips = (items) => (items || []).length ? `<ul class="chips">${items.map((t) => `<li class="chip">${esc(t)}</li>`).join('')}</ul>` : '';

  const svg = (paths, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${paths}</svg>`;
  const ICONS = {
    chevronRight: svg('<path d="m9 6 6 6-6 6"/>'),
    chevronDown: svg('<path d="m6 9 6 6 6-6"/>'),
    download: svg('<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>'),
    copy: svg('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>'),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'),
    layers: svg('<path d="M12 3 2.5 8 12 13l9.5-5L12 3Z"/><path d="m2.5 16 9.5 5 9.5-5"/><path d="m2.5 12 9.5 5 9.5-5"/>'),
    code: svg('<path d="m8 6-6 6 6 6"/><path d="m16 6 6 6-6 6"/><path d="m13.5 4-3 16"/>'),
    sparkles: svg('<path d="M12 3.5 13.9 9l5.6 2-5.6 2L12 18.5 10.1 13 4.5 11l5.6-2L12 3.5Z"/><path d="M19 3v3M17.5 4.5h3"/>'),
    database: svg('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V5.5"/><path d="M4.5 12v6.5c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8V12"/>'),
    users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.8c1.8.7 3 2.5 3.5 5.2"/>'),
    user: svg('<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.9-3.4 3.5-5.2 7-5.2s6.1 1.8 7 5.2"/>'),
    grid: svg('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
    briefcase: svg('<rect x="3" y="7.5" width="18" height="12" rx="3"/><path d="M8.5 7.5V6a2.5 2.5 0 0 1 2.5-2.5h2A2.5 2.5 0 0 1 15.5 6v1.5"/><path d="M3 12.5h18"/>'),
    heart: svg('<path d="M12 20.2s-7.4-4.4-7.4-9.7A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.4 3.4c0 5.3-7.4 9.7-7.4 9.7Z"/>'),
    chart: svg('<path d="M4 20V11"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M21.5 20h-19"/>'),
  };
  const SOCIAL = {
    github: svg('<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/>', '0 0 16 16'),
    linkedin: svg('<path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>'),
    x: svg('<path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93zm-1.29 19.49h2.04L6.49 3.24H4.3l13.31 17.4z"/>'),
    mail: '<svg class="stroke" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    globe: '<svg class="stroke" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/></svg>',
  };

  const sec = (key) => (D.sections || {})[key] || {};
  const SECTION_NUM = { work: '01', projects: '02', 'open-source': '03', credentials: '04', experience: '05', skills: '06', about: '07', testimonials: '08', faq: '09', contact: '10' };
  const numSpan = (key) => (SECTION_NUM[key] ? `<span class="eyebrow-num" aria-hidden="true">${SECTION_NUM[key]}</span>` : '');
  const eyebrow = (key, text) => (text ? `<p class="eyebrow">${numSpan(key)}${rich(text)}</p>` : '');
  const head = (key, id) => {
    const s = sec(key);
    return `${eyebrow(key, s.eyebrow)}${s.title ? `<h2 class="section-title" id="${id}">${rich(s.title)}</h2>` : ''}${s.lead ? `<p class="section-lead">${rich(s.lead)}</p>` : ''}`;
  };
  const hideSection = (id, navKey) => {
    $(`#${id}`).hidden = true;
    document.querySelectorAll(`a[href="#${navKey || id}"]`).forEach((a) => a.closest('li')?.remove());
  };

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

  function renderMeta(p) {
    const m = D.meta || {};
    const title = m.title || [p.name, p.role].filter(Boolean).join(' — ') || 'Portfolio';
    document.title = title;

    const desc = m.description || (p.role ? `${p.name ? p.name + ' — ' : ''}${p.role}` : '');
    if (desc) {
      setMeta('name', 'description', desc);
    }

    let image = m.image || 'assets/sky/cloudscape.jpg';
    if (m.url && !/^(?:https?:)?\/\//i.test(image) && !image.startsWith('data:')) {
      const baseUrl = m.url.replace(/\/+$/, '');
      const relPath = image.replace(/^\/+/, '');
      image = `${baseUrl}/${relPath}`;
    }
    const siteName = m.siteName || (p.name ? `${p.name} — Portfolio` : 'Portfolio');
    const url = m.url || (typeof window !== 'undefined' && window.location && window.location.href && window.location.href !== 'about:blank' ? window.location.href : '');

    // Open Graph
    setMeta('property', 'og:type', m.type || 'website');
    setMeta('property', 'og:title', title);
    if (desc) setMeta('property', 'og:description', desc);
    setMeta('property', 'og:image', image);
    setMeta('property', 'og:url', url);
    setCanonical(m.url ? `${m.url.replace(/\/+$/, '')}/` : url);
    setMeta('property', 'og:site_name', siteName);

    // Twitter Card
    setMeta('name', 'twitter:card', m.twitterCard || 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    if (desc) setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', image);

    const ini = esc(p.initials || initialsOf(p.name));
    const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0057b8"/><stop offset="1" stop-color="#3f6be0"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="32" y="42" font-family="Helvetica,Arial,sans-serif" font-size="${ini.length > 2 ? 20 : 28}" font-weight="700" fill="#fff" text-anchor="middle">${ini}</text></svg>`;
    const fav = $('#favicon');
    if (fav) fav.href = `data:image/svg+xml,${encodeURIComponent(icon)}`;
    document.querySelectorAll('[data-initials]').forEach((el) => { el.textContent = p.initials || initialsOf(p.name); });
    document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = p.name || ''; });
  }

  function renderRibbon() {
    const r = D.ribbon;
    if (!r || !r.text) return;
    const el = $('#ribbon');
    el.innerHTML = `${rich(r.text)}${r.linkText ? ` <a class="link-more" ${linkAttrs(r.href)}>${esc(r.linkText)}${ICONS.chevronRight}</a>` : ''}`;
    el.hidden = false;
  }

  function renderHero(p) {
    const h = D.hero || {};
    const status = $('#hero-status');
    if (p.availability) {
      status.classList.toggle('is-available', !!p.available);
      status.innerHTML = `<span class="status-dot" aria-hidden="true"></span>${esc(p.availability)}`;
    } else status.remove();

    const words = (h.rotating || []).filter(Boolean);
    const rot = words.length
      ? `<span class="rotator" aria-hidden="true">${words.map((w, i) => `<span class="rotator-word grad${i === 0 ? ' is-active' : ''}">${esc(w)}</span>`).join('')}</span><span class="sr-only">${esc(words[0])}</span>`
      : '';
    // An empty lead must not leave a stray space before the rotator: the hero line turns into a
    // grid under 734px, where a text run becomes its own row and a blank row shifts the phrase.
    const lead = h.lead ? `${esc(h.lead)} ` : '';
    // A name is never split across two lines. The greeting is longer than the column at display size,
    // and the browser's own balancing left the surname alone on a line ("Hi, I'm First / Last").
    // Binding the last two words with a no-break space makes the break fall before the name instead.
    // It works on the markup string, not the DOM, so it cannot touch an attribute or a tag.
    const bindTail = (html) => html.replace(/\s+(?=[^\s<>]+(?:<[^>]*>|\s)*$)/, '\u00A0');
    $('#hero-title').innerHTML = `<span class="line">${bindTail(rich(h.greeting || p.name))}</span>${lead || rot ? `<span class="line">${lead}${rot}</span>` : ''}`;
    $('#hero-sub').innerHTML = rich(h.subtitle);
    $('#hero-ctas').innerHTML = [
      h.primary && `<a class="btn btn-dark" ${linkAttrs(h.primary.href)}>${esc(h.primary.label)}</a>`,
      h.secondary && `<a class="btn btn-outline" ${linkAttrs(h.secondary.href)}>${esc(h.secondary.label)}</a>`,
    ].filter(Boolean).join('');

    const portrait = $('#hero-portrait');
    if (p.photo) portrait.innerHTML = `<img src="${esc(safeUrl(p.photo))}" alt="Portrait of ${esc(p.name)}" width="472" height="472">`;
    else { portrait.textContent = p.initials || initialsOf(p.name); portrait.setAttribute('aria-hidden', 'true'); }
  }

  function renderOrbit() {
    const list = $('#hero-orbit');
    if (!list) return;
    const items = (D.hero?.orbit || []).filter((a) => {
      if (!/^#[\w-]+$/.test(a.href || '')) return true;
      const target = document.querySelector(a.href);
      return target && !target.hidden;
    });
    if (!items.length) {
      list.remove();
      $('#orbit-toggle')?.remove();
      return;
    }
    const step = 360 / items.length;
    list.innerHTML = items.map((a, i) => {
      const pv = a.preview || {};
      const tone = APP_ACCENTS.includes(a.accent) ? a.accent : 'blue';
      const name = pv.line ? `${a.label}: ${pv.line}` : a.label;
      return `<li class="orbit-item" style="--a:${(-90 + i * step).toFixed(2)}deg;--i:${i}">
      <div class="orbit-inner">
        <a class="orbit-app" ${linkAttrs(a.href)} aria-label="${esc(name)}" data-accent="${tone}"
          data-preview-tag="${esc(pv.tag || '')}"
          data-preview-line="${esc(pv.line || '')}"
          data-preview-src="${pv.thumb ? esc(safeUrl(pv.thumb)) : ''}"
          data-preview-accent="${tone}">
          <span class="orbit-bubble" data-accent="${tone}" aria-hidden="true">${ICONS[a.icon] || ICONS.layers}</span>
          <span class="orbit-label">${esc(a.label)}</span>
        </a>
      </div>
    </li>`;
    }).join('');
    list.classList.add('is-live');
  }

  function renderStats() {
    const list = D.stats || [];
    if (!list.length) { $('.stats').hidden = true; return; }
    /* One row shape feeds both render paths below: the <stat-band> Lit element (light DOM, update
       forced synchronous so app.js's count-up sees .count[data-to] right away) and the plain
       innerHTML fallback for when the element never defined. The rows carry raw text — the Lit
       template escapes on its own, the fallback goes through esc(). */
    const rows = list.map((s, i) => {
      const n = Number(s.value) || 0;
      return { n, display: n.toLocaleString(), suffix: s.suffix || '', label: s.label || '', delay: i * 0.08 };
    });
    const host = $('#stats');
    if (host && window.customElements && window.customElements.get('stat-band')) {
      host.stats = rows;
      host.performUpdate?.(); // synchronous: the count-up starts in the same tick
      return;
    }
    host.innerHTML = rows.map((r) => `<div class="stat reveal" style="--delay:${r.delay}s"><span class="stat-value"><span class="count" data-to="${r.n}">${r.display}</span><span class="stat-suffix">${esc(r.suffix)}</span></span><span class="stat-label">${esc(r.label)}</span></div>`).join('');
  }

  function renderProcess() {
    const d = D.process;
    const section = $('#process');
    if (!section) return;
    if (!d || !(d.steps || []).length) { section.hidden = true; return; }
    const steps = d.steps;
    $('#process-eyebrow').innerHTML = `${esc(d.eyebrow || 'Process')}<span class="process-eyebrow-line" aria-hidden="true"></span>`;
    $('#process-steps').innerHTML = steps.map((s, i) => `<article class="process-step${i === 0 ? ' is-active' : ''}" data-step="${i}">
      <p class="process-label"><span>${esc(s.index || String(i + 1).padStart(2, '0'))}</span>${esc(s.label || '')}</p>
      <h3 class="process-heading">${rich(s.title || '')}</h3>
      <p class="process-text">${rich(s.text || '')}</p>
    </article>`).join('');
    $('#process-foot').innerHTML = `<div class="process-meter" aria-hidden="true">${steps.map((s, i) => `<span class="${i === 0 ? 'on' : ''}"></span>`).join('')}</div><span class="process-count">01 / ${String(steps.length).padStart(2, '0')}</span>`;
    const media = d.image
      ? picture(d.image, `alt="${esc(d.imageAlt || 'Product surface')}" width="1400" height="875" loading="lazy" decoding="async"`, [700, 1400], '(max-width: 734px) calc(100vw - 40px), 560px')
      : '';
    /* No url in data.js means no url in the chrome: a made-up domain is a claim, not a placeholder. */
    const urlBit = d.url ? `<span class="process-url">${esc(d.url)}</span>` : '';
    $('#process-frame').innerHTML = `<div class="process-bar" aria-hidden="true"><i></i><i></i><i></i>${urlBit}<span class="process-pill">Preview</span></div><div class="process-media">${media}</div>`;
    const f = d.final || {};
    const finalEl = $('#process-final');
    finalEl.innerHTML = `<div class="process-final-card"><p class="eyebrow">${esc(f.eyebrow || 'Next')}</p><p class="process-final-title">${rich(f.title || 'See the work.')}</p><a class="btn btn-dark" href="${esc(safeUrl(f.href || '#work'))}">${esc(f.label || 'Selected projects')}${ICONS.chevronRight}</a></div>`;
    finalEl.inert = true;
  }

  function renderFeatured() {
    const list = D.featured || [];
    if (!list.length) {
      /* No tiles, and no invented ones either. With a work note the band keeps its heading and
         says the write-ups are coming, so the page does not silently lose a section and a number. */
      if (!D.workNote) { hideSection('work'); return; }
      $('#work').classList.add('is-no-work');
      $('#work-head').innerHTML = head('work', 'work-title');
      /* The first case files are still being written. Show the shape of the work that is coming:
         a small 3D case-file stack + the three questions every write-up will answer. Honest
         about being empty, useful before it fills in. */
      $('#featured').innerHTML = `<div class="work-empty reveal">
        <div class="work-empty-stage" aria-hidden="true">
          <div class="work-deck" data-tilt>
            <span class="work-deck-glow"></span>
            <span class="work-deck-orbit orbit-a"></span>
            <span class="work-deck-orbit orbit-b"></span>
            <span class="work-deck-card deck-back"></span>
            <span class="work-deck-card deck-mid"></span>
            <span class="work-deck-card deck-front">
              <i class="deck-kicker"></i>
              <i class="deck-title"></i>
              <i class="deck-bar"></i>
              <i class="deck-bar short"></i>
              <span class="deck-chart"><i></i><i></i><i></i><i></i></span>
            </span>
          </div>
        </div>
        <div class="work-empty-copy">
          <p class="work-empty-kicker"><span class="work-empty-dot"></span>Case files in progress</p>
          <p class="band-note">${rich(D.workNote)}</p>
          <ol class="work-empty-plan">
            <li><span class="plan-num" aria-hidden="true">01</span><div><strong>The problem</strong><span>Why it mattered, and who it was for.</span></div></li>
            <li><span class="plan-num" aria-hidden="true">02</span><div><strong>What I built</strong><span>The data, the model and the choices I made.</span></div></li>
            <li><span class="plan-num" aria-hidden="true">03</span><div><strong>What changed</strong><span>The result in plain numbers, and what I learned.</span></div></li>
          </ol>
          <div class="work-empty-actions">
            <a class="btn btn-dark btn-sm" href="#contact">Ask for a walkthrough</a>
            <a class="btn btn-outline btn-sm" href="#experience">See my experience</a>
          </div>
        </div>
      </div>`;
      return;
    }
    $('#work').classList.remove('is-no-work');
    $('#work-head').innerHTML = head('work', 'work-title');
    $('#featured').innerHTML = list.map((t, i) => {
      const wide = i === 0 || (i === list.length - 1 && (list.length - 1) % 2 === 1);
      const theme = t.theme === 'dark' ? ' theme-dark' : t.theme === 'cloud' ? ' tile-cloud' : '';
      const tone = ACCENTS.includes(t.accent) ? t.accent : 'blue';
      /* A video where one exists, the still otherwise. The still is the poster AND the fallback, so
         the tile is never empty and a browser that refuses to decode the file still shows the work.
         The source sits in data-src rather than src on purpose: with src present even preload="none"
         fetches container metadata on some browsers, and a three-tile band should cost zero video
         bytes until it is on screen. app.js promotes data-src to src inside its observer. */
      const media = t.video
        ? `<video class="tile-video" data-src="${esc(safeUrl(t.video))}" poster="${esc(safeUrl(t.image))}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video><span class="sr-only">${esc(t.imageAlt || `${t.title} preview`)}</span>`
        : t.image
        ? picture(t.image, `alt="${esc(t.imageAlt || `${t.title} screenshot`)}" width="1400" height="875" loading="lazy" decoding="async"`, [700, 1400], '(max-width: 734px) calc(100vw - 40px), 1200px')
        : `<div class="mock-body" aria-hidden="true"><span></span><span></span><span></span><span></span><small class="mock-label">Screenshot goes here</small></div><span class="sr-only">Placeholder screenshot for ${esc(t.title)}</span>`;
      /* An authored primary.href always wins. The renderer only synthesizes the case-study link
         when data left it empty or '#' -- silently rewriting a real href (a tile whose case study
         lives at another id, or one without an id) used to redirect readers to the wrong page. */
      const primaryHref = (t.primary && t.primary.href && t.primary.href !== '#')
        ? t.primary.href
        : `case-study.html?id=${encodeURIComponent(t.id || 'project-one')}`;
      const ctas = [
        t.primary && `<a class="btn btn-blue btn-sm" ${linkAttrs(primaryHref)}>${esc(t.primary.label)}<span class="sr-only">: ${esc(t.title)}</span></a>`,
        t.secondary && `<a class="btn btn-ghost-blue btn-sm" ${linkAttrs(t.secondary.href)}>${esc(t.secondary.label)}<span class="sr-only">: ${esc(t.title)}</span></a>`,
      ].filter(Boolean).join('');
      return `<article class="tile reveal${wide ? ' is-wide' : ''}${theme}" data-accent="${tone}" style="--accent:${accent(t.accent)};--delay:${wide ? 0 : (i % 2) * 0.1}s">
        ${t.eyebrow ? `<p class="tile-eyebrow">${esc(t.eyebrow)}</p>` : ''}
        <h3 class="tile-title">${rich(t.title)}</h3>
        ${t.subtitle ? `<p class="tile-sub">${rich(t.subtitle)}</p>` : ''}
        ${t.meta ? `<p class="tile-meta">${esc(t.meta)}</p>` : ''}
        ${ctas ? `<div class="tile-ctas">${ctas}</div>` : ''}
        <div class="tile-media"><div class="mock"><div class="mock-bar" aria-hidden="true"><i></i><i></i><i></i></div>${media}</div></div>
      </article>`;
    }).join('');
  }

  function renderProjects() {
    const list = D.projects || [];
    if (!list.length) {
      if (!D.workNote) { hideSection('projects'); return; }
      /* The pills, the rail and the paddles all have nothing to act on, so they go and the note
         sits under the heading instead. */
      $('#projects').classList.add('is-no-work');
      /* The archive carries its own short lede below; do not repeat the Work note here. */
      $('#projects-head').innerHTML = head('projects', 'projects-title');
      $('#projects-filters').hidden = true;
      $('#rail').hidden = true;
      /* The archive stays empty for now, but its reading pattern is set: every future entry will
         answer the same three things, in whatever form the project needs. */
      const archive = $('#archive-empty');
      if (archive) {
        archive.hidden = false;
        archive.innerHTML = `<div class="archive-empty-inner reveal">
          <p class="archive-empty-lede">Each archive entry follows one simple spine. The form changes with the project.</p>
          <ol class="archive-steps">
            <li class="archive-step" data-tilt><span class="archive-step-num" aria-hidden="true">01</span><h3>The question</h3><p>What we needed to know, and why it was hard.</p></li>
            <li class="archive-step" data-tilt><span class="archive-step-num" aria-hidden="true">02</span><h3>The build</h3><p>The data, the approach, and the one choice that shaped it.</p></li>
            <li class="archive-step" data-tilt><span class="archive-step-num" aria-hidden="true">03</span><h3>The proof</h3><p>What changed, what I measured, and what I would do next.</p></li>
          </ol>
          <p class="archive-empty-note">Nothing is public here yet. <a href="#contact">Ask me</a> and I will walk you through recent work.</p>
        </div>`;
      }
      return;
    }
    $('#projects').classList.remove('is-no-work');
    const archive = $('#archive-empty');
    if (archive) { archive.hidden = true; archive.innerHTML = ''; }
    $('#projects-head').innerHTML = head('projects', 'projects-title');

    // Extract unique categories starting with 'All'
    const rawCategories = list.map((p) => (p.category || '').trim()).filter(Boolean);
    const categories = ['All', ...Array.from(new Set(rawCategories))];

    // Render filter pills into #projects-filters
    const filtersEl = $('#projects-filters');
    if (filtersEl) {
      if (categories.length > 1) {
        filtersEl.innerHTML = `<div class="filter-pills">${categories.map((cat, i) => {
          const active = i === 0;
          return `<button type="button" class="filter-pill${active ? ' is-active' : ''}" data-filter="${esc(cat)}" data-category="${esc(cat)}" aria-pressed="${active ? 'true' : 'false'}">${esc(cat)}</button>`;
        }).join('')}</div>`;
        filtersEl.hidden = false;
      } else {
        filtersEl.innerHTML = '';
        filtersEl.hidden = true;
      }
    }

    // Render rail cards with data-category and data-tags
    $('#rail').innerHTML = list.map((p, i) => {
      const media = p.image
        ? picture(p.image, 'alt="" width="1400" height="875" loading="lazy" decoding="async"', [700, 1400], '(max-width: 734px) 82vw, 380px')
        : `<span class="card-initial" aria-hidden="true">${esc((p.title || '?').trim().charAt(0))}</span>`;
      return `<li class="card-item rail-item reveal" data-category="${esc(p.category || '')}" data-tags="${esc((p.tags || []).join('|'))}" style="--delay:${Math.min(i, 3) * 0.08}s"><article class="card">
        <div class="card-media" style="--accent:${accent(p.accent)}"><div class="card-parallax">${media}</div></div>
        <div class="card-body">
          <p class="card-eyebrow">${esc([p.category, p.year].filter(Boolean).join(' · '))}</p>
          <h3 class="card-title">${rich(p.title)}</h3>
          <p class="card-text">${rich(p.description)}</p>
          ${chips(p.tags)}
          <a class="link-more card-link" ${linkAttrs(p.link)}>View project<span class="sr-only">: ${esc(p.title)}</span>${ICONS.chevronRight}</a>
        </div>
      </article></li>`;
    }).join('');
  }

  const accItems = (list, prefix) => list.map((e, i) => {
    const id = `${prefix}-${i}`;
    const open = i === 0;
    return `<li class="acc-item${open ? ' is-open' : ''}" style="--i:${i}">
      <h3><button class="acc-trigger" type="button" id="${id}-btn" aria-expanded="${open}" aria-controls="${id}-panel">
        <span class="acc-logo" aria-hidden="true" style="--accent:${accent(e.accent)};--accent-chip:${accentChip(e.accent)}">${esc(initialsOf(e.company))}</span>
        <span class="acc-main"><span class="acc-title">${esc(e.role)}</span><span class="acc-sub">${esc([e.company, e.location].filter(Boolean).join(' · '))}</span></span>
        <span class="acc-period">${esc(e.period)}</span>
        <span class="acc-icon" aria-hidden="true">${ICONS.chevronDown}</span>
      </button></h3>
      <div class="acc-panel" id="${id}-panel" role="region" aria-labelledby="${id}-btn"${open ? '' : ' inert'}>
        <div class="acc-panel-inner"><div class="acc-content">
          ${e.summary ? `<p>${rich(e.summary)}</p>` : ''}
          ${(e.points || []).length ? `<ul class="acc-points">${e.points.map((pt) => `<li>${rich(pt)}</li>`).join('')}</ul>` : ''}
          ${chips(e.tags)}
        </div></div>
      </div>
    </li>`;
  }).join('');

  function renderExperience(p) {
    const work = D.experience || [];
    const edu = D.education || [];
    if (!work.length && !edu.length) { hideSection('experience'); return; }
    const h = $('#experience-head');
    h.className = 'section-head';
    h.innerHTML = head('experience', 'experience-title');
    $('#exp-work').innerHTML = accItems(work, 'work');
    $('#exp-edu').innerHTML = accItems(edu, 'edu');
    if (!work.length || !edu.length) {
      $('#exp-tabs').hidden = true;
      if (!work.length) { $('#panel-work').hidden = true; $('#panel-edu').hidden = false; }
    }
    $('#exp-resume').innerHTML = p.resume
      ? `<a class="btn btn-dark" href="${esc(safeUrl(p.resume))}" download>${ICONS.download}Download résumé</a>`
      : `<a class="link-more" href="#contact">Ask me for a résumé${ICONS.chevronRight}</a>`;
  }

  function renderSkills() {
    const list = D.skills || [];
    const tools = D.tools || [];
    if (!list.length && !tools.length) { hideSection('skills'); return; }
    $('#skills-head').innerHTML = head('skills', 'skills-title');
    const n = list.length;
    const r = n % 3;
    $('#bento').innerHTML = list.map((s, i) => {
      const span = (r === 2 && i === 0) || (r === 1 && n > 1 && (i === 0 || i === n - 1));
      return `<article class="bento-card reveal${span ? ' is-span' : ''}" style="--delay:${(i % 3) * 0.08}s">
        <span class="bento-icon" aria-hidden="true">${ICONS[s.icon] || ICONS.sparkles}</span>
        <h3 class="bento-title">${rich(s.title)}</h3>
        ${s.description ? `<p class="bento-text">${rich(s.description)}</p>` : ''}
        ${chips(s.items)}
      </article>`;
    }).join('');
    if (!tools.length) { $('#tools-line').hidden = true; return; }
    $('#tools-line').innerHTML = `<span class="tools-label">Tools</span><span class="tools-list">${tools.map((t) => esc(t)).join('&nbsp;<i aria-hidden="true">·</i> ')}</span>`;
  }

  function renderAbout(p) {
    const a = D.about || {};
    $('#about-head').innerHTML = `<h2 class="eyebrow" id="about-title">${numSpan('about')}${esc(sec('about').eyebrow || 'About me')}</h2>`;
    let inEm = false;
    $('#about-statement').innerHTML = String(a.statement || '').split(/\s+/).filter(Boolean).map((tok) => {
      let t = tok;
      let em = inEm;
      if (t.startsWith('*')) { em = true; inEm = true; t = t.slice(1); }
      if (t.includes('*')) { t = t.replace(/\*/g, ''); inEm = false; }
      return `<span class="w${em ? ' em' : ''}">${esc(t)}</span>`;
    }).join(' ');

    const photo = $('#about-photo');
    const initials = `<span class="portrait-initials" aria-hidden="true">${esc(p.initials || initialsOf(p.name))}</span>`;
    const caption = a.caption ? `<figcaption>${esc(a.caption)}</figcaption>` : '';
    // The initials sit underneath the photo. If the photo path is wrong or the file is missing,
    // the image removes itself and the card falls back to initials instead of a broken icon.
    photo.innerHTML = p.photo
      ? `${initials}<img src="${esc(safeUrl(p.photo))}" alt="Portrait of ${esc(p.name)}" loading="lazy" decoding="async" onerror="this.remove()">${caption}`
      : `${initials}${caption}`;

    $('#facts').innerHTML = (a.facts || []).map((f) => `<div class="fact"><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('');
    $('#about-ctas').innerHTML = [
      p.resume && `<a class="btn btn-dark" href="${esc(safeUrl(p.resume))}" download>${ICONS.download}Download résumé</a>`,
      `<a class="btn ${p.resume ? 'btn-outline' : 'btn-dark'}" href="#contact">Get in touch</a>`,
    ].filter(Boolean).join('');
  }

  function renderQuotes() {
    const list = D.testimonials || [];
    if (!list.length) {
      /* An empty list never gets filled with invented voices. With a references note the band
         states where a reference comes from; without one it leaves the page entirely. */
      if (!D.references) { hideSection('testimonials'); return; }
      $('#testimonials-head').innerHTML = head('testimonials', 'testimonials-title');
      $('#quotes').innerHTML = `<p class="quotes-note">${rich(D.references)}</p>`;
      $('#dotnav').hidden = true;
      return;
    }
    $('#testimonials-head').innerHTML = head('testimonials', 'testimonials-title');
    $('#quotes').innerHTML = list.map((q, i) => `<figure class="quote${i === 0 ? ' is-active' : ''}" id="quote-${i}"${i ? ' aria-hidden="true"' : ''}>
      <blockquote><p>“${rich(q.quote)}”</p></blockquote>
      <figcaption><span class="quote-name">${esc(q.name)}</span><span class="quote-role">${esc(q.role)}</span></figcaption>
    </figure>`).join('');
    if (list.length < 2) { $('#dotnav').hidden = true; return; }
    $('#dots').innerHTML = list.map((q, i) => `<button class="dot" type="button" aria-label="Show testimonial ${i + 1} of ${list.length}" aria-controls="quote-${i}"${i === 0 ? ' aria-current="true"' : ''}><span class="dot-pill"></span></button>`).join('');
  }

  function renderFaq() {
    const section = $('#faq');
    if (!section) return;
    const list = D.faq || [];
    if (!list.length) { hideSection('faq'); return; }
    $('#faq-head').innerHTML = head('faq', 'faq-title');
    $('#faq-list').innerHTML = list.map((item, i) => `<details class="faq-item" name="faq"${i === 0 ? ' open' : ''}>
      <summary class="faq-q"><span class="faq-q-text">${rich(item.q)}</span><span class="faq-mark" aria-hidden="true"></span></summary>
      <div class="faq-a"><p>${rich(item.a)}</p></div>
    </details>`).join('');
  }

  function renderContact(p) {
    const c = D.contact || {};
    $('#contact-eyebrow').innerHTML = `${numSpan('contact')}${rich(sec('contact').eyebrow || 'Contact')}`;
    $('#contact-title').innerHTML = rich(c.title || 'Get in touch.');
    $('#contact-sub').innerHTML = rich(c.subtitle);
    $('#contact-ctas').innerHTML = p.email
      ? `<a class="btn btn-dark" href="mailto:${esc(p.email)}">${ICONS.mail}Say hello</a><button class="btn btn-outline" id="copy-email-btn" type="button" data-copy-email="${esc(p.email)}" data-copy="${esc(p.email)}">${ICONS.copy || ''} <span>Copy email</span></button>`
      : '';
    $('#socials').innerHTML = (D.socials || []).map((s) => `<li><a class="social" ${linkAttrs(socialUrl(s))} aria-label="${esc(s.label)}">${SOCIAL[s.icon] || SOCIAL.globe}</a></li>`).join('');
  }

  function renderFooter(p) {
          const navItems = [['#work', 'Work'], ['#projects', 'Projects'], ['#open-source', 'Open source'], ['#credentials', 'Credentials'], ['#experience', 'Experience'], ['#skills', 'Skills'], ['#about', 'About'], ['#faq', 'FAQ'], ['#contact', 'Contact']]
      .filter(([href]) => { const s = $(href); return s && !s.hidden; });
    const li = (inner) => `<li>${inner}</li>`;
    const cols = [
      ['Explore', navItems.map(([href, label]) => li(`<a href="${href}">${label}</a>`))],
      ['Featured work', (D.featured || []).map((f) => li(`<a href="#work">${esc(f.title)}</a>`))],
      ['Connect', (D.socials || []).map((s) => li(`<a ${linkAttrs(socialUrl(s))}>${esc(s.label)}</a>`))],
      ['Contact', [
        p.email && li(`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`),
        p.location && li(esc(p.location)),
        p.resume && li(`<a href="${esc(safeUrl(p.resume))}" download>Résumé</a>`),
      ].filter(Boolean)],
    ].filter(([, items]) => items.length);

    $('#footer').innerHTML = `<div class="container">
      <p class="footer-note">${esc((D.footer && D.footer.note) || `Designed and built by ${p.name || 'me'}.`)}</p>
      <div class="footer-crumbs"><a class="brand-mark" href="#top" aria-label="Back to top">${esc(p.initials || initialsOf(p.name))}</a>${ICONS.chevronRight}<span>Portfolio</span></div>
      <div class="footer-cols">${cols.map(([title, items]) => `<div><h3>${title}</h3><ul>${items.join('')}</ul></div>`).join('')}</div>
      <div class="footer-legal"><p class="footer-copy">Copyright © ${new Date().getFullYear()} ${esc(p.name)}. All rights reserved.</p><a href="#top">Back to top</a></div>
    </div>`;
  }

  window.renderProjects = renderProjects;
  window.renderPortfolio = () => {
    const p = D.person || {};
    renderMeta(p);
    renderRibbon();
    renderHero(p);
    renderStats();
    renderProcess();
    renderFeatured();
    renderProjects();
    renderExperience(p);
    renderSkills();
    renderAbout(p);
    renderQuotes();
    renderFaq();
    renderContact(p);
    renderOrbit();
    renderFooter(p);
  };
})();
