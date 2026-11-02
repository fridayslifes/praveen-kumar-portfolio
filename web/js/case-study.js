(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nav = $('#nav');
  const local = $('#localnav');
  const localLinks = $$('#cs-local-links a');
  const pills = $$('.cs-pill');
  const sections = ['overview', 'design', 'craft', 'interface', 'motion', 'impact', 'specs']
    .map((id) => ({ id, el: document.getElementById(id) }))
    .filter((s) => s.el);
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

    if (local) {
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
    window.ParticleField(heroCanvas, {
      count: window.innerWidth <= 734 ? 36 : 88,
      colors: ['#7ab8ff', '#a58cff', '#5ee0d0', '#ffd166'],
      dotOpacity: .9,
      lineColor: 'rgba(140, 190, 255, 1)',
      lineOpacity: .09,
      linkDistance: 125,
      speed: .13,
      glow: 'rgba(108, 182, 255, .06)',
      pointerEl: $('.cs-hero'),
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
