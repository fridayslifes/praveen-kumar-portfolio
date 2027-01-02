(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const designTokens = getComputedStyle(document.documentElement);
  const tokenMs = (name, fallback) => {
    const raw = designTokens.getPropertyValue(name).trim();
    const value = parseFloat(raw);
    if (!Number.isFinite(value)) return fallback;
    return raw.endsWith('ms') ? value : value * 1000;
  };
  const easeOut = designTokens.getPropertyValue('--ease-out').trim() || 'cubic-bezier(.16,1,.3,1)';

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
        metaTheme.setAttribute?.('content', theme === 'dark' ? '#0b0d13' : '#fbfbfd');
      }
    };

    const current = document.documentElement.getAttribute?.('data-theme') || getPreferredTheme();
    applyTheme(current, false);

    /* Theme change is a transition, not a swap.
       ----------------------------------------------------------------
       Cutting straight from a dark page to a light one is a hard flash: every token flips in the
       same frame and the eye reads it as a glitch, especially at night. The View Transitions API
       lets the browser paint the old state, the new state, and an in-between, so the change can be
       *shown* rather than *suffered*.

       The wipe is a circle that grows from the toggle button itself -- the control the reader
       pressed is the origin of the change, which is the whole reason this reads as deliberate
       instead of decorative. Radius is solved from the button's position to the furthest viewport
       corner, so the circle always covers the screen exactly and never leaves a stale corner.

       Deliberately skipped under reduced motion (a full-screen flash is precisely what that
       preference exists to stop) and where the API is missing, the theme still changes -- the
       transition is an enhancement, never a prerequisite. */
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
      // Furthest corner from the origin, plus a small margin so no stale edge survives.
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      ) + 8;
      // One calm breath: a little longer than the UI beat so the eye can follow the edge.
      const duration = Math.max(620, tokenMs('--duration-slower', 550) + 140);

      themeTransitionRunning = true;
      /* Freeze per-element colour transitions for the length of the wipe. Without this, controls
         with their own `transition: color/background` finish halfway through the circle and the
         incoming snapshot looks patched together. */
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
          {
            duration,
            easing: easeOut,
            fill: 'both',
            pseudoElement: '::view-transition-new(root)'
          }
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

  /* Content renders when it loaded; the page chrome (nav, menu, clipboard, accordion) must
     stay alive even when data.js is missing or broken -- a content failure must not cost the
     visitor navigation. The owner switch lives in js/dev-switch.js, on every page. */
  if (window.PORTFOLIO && window.renderPortfolio) window.renderPortfolio();

  /* Nav state ------------------------------------------------------------ */
  const nav = $('#nav');
  const navLinks = $$('.nav-links a[data-section]');

  const setScrolled = () => nav.classList.toggle('is-scrolled', window.scrollY > 4);

  if ('IntersectionObserver' in window) {
    const map = { process: 'work', work: 'work', projects: 'work', 'open-source': 'work', credentials: 'work', experience: 'experience', skills: 'skills', about: 'about', testimonials: 'about', faq: 'faq', contact: 'contact' };
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
      const order = ['process', 'work', 'projects', 'open-source', 'credentials', 'experience', 'skills', 'about', 'testimonials', 'faq', 'contact'];
      const id = order.find((s) => visible.has(s));
      const target = id ? map[id] : null;
      navLinks.forEach((a) => {
        if (a.dataset.section === target) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((s) => io.observe(s));
  }

  /* Mobile menu ---------------------------------------------------------- */
  const toggle = $('.menu-toggle');
  const menu = $('#menu');
  const pageMain = $('#main');
  const pageFooter = $('#footer');
  const pageRibbon = $('#ribbon');
  const skipLink = $('.skip-link');
  let menuOpen = false;

  const setMenu = (open) => {
    const hadFocus = nav.contains(document.activeElement) || menu.contains(document.activeElement);
    menuOpen = open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    [pageMain, pageFooter, pageRibbon, skipLink].forEach((el) => { if (el) el.inert = open; });
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-open'));
    } else {
      menu.classList.remove('is-open');
      menu.hidden = true;
      if (hadFocus) toggle.focus({ preventScroll: true });
    }
  };

  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(!menuOpen));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    $$('a', nav).forEach((a) => a.addEventListener('click', () => { if (menuOpen) setMenu(false); }));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuOpen) setMenu(false);
    });
    const wide = window.matchMedia('(min-width: 834px)');
    wide.addEventListener?.('change', (e) => { if (e.matches && menuOpen) setMenu(false); });
  }

  /* Scroll reveals ------------------------------------------------------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* Project loop videos -------------------------------------------------- */
  /* The tiles carry preload="none" so a three-card work band does not fetch three megabytes of
     video on first paint. This starts a clip when its tile comes into view and stops it when the
     tile leaves, which also keeps a scrolled-past video from decoding in the background forever.
     play() is a promise that rejects if the browser blocks it (low-power mode, data saver); that is
     not an error worth surfacing, and the poster frame is already there.
     Reduced motion gets no clips at all -- a slow zoom is still motion. */
  const loopVideos = $$('.tile-video');
  if (loopVideos.length && !reduce) {
    const playSafe = (v) => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    if ('IntersectionObserver' in window) {
      const vio = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (entry.isIntersecting) {
            // Promote the deferred source once, on first visibility.
            const deferred = v.getAttribute('data-src');
            if (deferred && !v.src) { v.src = deferred; v.removeAttribute('data-src'); }
            playSafe(v);
          } else if (!v.paused) {
            v.pause();
          }
        });
      }, { threshold: 0.25 });
      loopVideos.forEach((v) => vio.observe(v));
    } else {
      loopVideos.forEach(playSafe);
    }
  }

  /* Magnetic buttons ----------------------------------------------------- */
  /* A button leans toward the cursor when it is near, then springs back. The rule for making this
     feel good rather than gimmicky is that the pull must be small and it must only apply while the
     pointer is genuinely close -- a button that lunges from across the page reads as a bug.
     The same distance is written to --pull as 0..1 so CSS can lift the shadow in step with the
     lean, which is what makes it read as depth instead of a skew. */
  const magnets = $$('.btn, .hero-ctas a, .tile-ctas a, .btn-sm');
  if (magnets.length && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const MAX_PULL = 7;      // px the button travels at full attraction
    const REACH = 90;        // px from the button edge where the pull begins
    magnets.forEach((el) => {
      let raf = 0;
      let tx = 0, ty = 0;
      const apply = () => {
        raf = 0;
        el.style.setProperty('--pull-x', `${tx.toFixed(2)}px`);
        el.style.setProperty('--pull-y', `${ty.toFixed(2)}px`);
        const mag = Math.min(1, Math.sqrt(tx * tx + ty * ty) / MAX_PULL);
        el.style.setProperty('--pull', mag.toFixed(3));
      };
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        // Distance from the rectangle, not the centre, so wide buttons are not sticky at their ends.
        const ox = Math.max(0, Math.abs(dx) - r.width / 2);
        const oy = Math.max(0, Math.abs(dy) - r.height / 2);
        const out = Math.sqrt(ox * ox + oy * oy);
        if (out > REACH) { tx = 0; ty = 0; }
        else {
          const strength = 1 - out / REACH;
          tx = (dx / (r.width / 2)) * MAX_PULL * strength;
          ty = (dy / (r.height / 2)) * MAX_PULL * strength;
        }
        if (!raf) raf = requestAnimationFrame(apply);
      }, { passive: true });
      const release = () => {
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(apply);
      };
      el.addEventListener('pointerleave', release);
      el.addEventListener('blur', release);
    });
  }

  /* Cursor spotlight ----------------------------------------------------- */
  const spots = $$('.tile, .card, .bento-card');
  if (spots.length && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const track = (e) => {
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${Math.round(e.clientX - r.left)}px`);
      el.style.setProperty('--my', `${Math.round(e.clientY - r.top)}px`);
      el.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      el.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    };
    const reset = (e) => {
      e.currentTarget.style.setProperty('--px', '0');
      e.currentTarget.style.setProperty('--py', '0');
    };
    spots.forEach((el) => {
      el.addEventListener('pointermove', track, { passive: true });
      el.addEventListener('pointerleave', reset);
    });
  }

  /* Stat counters -------------------------------------------------------- */
  const counts = $$('.count[data-to]');
  if (counts.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      counts.forEach((el) => { el.textContent = (Number(el.dataset.to) || 0).toLocaleString(); });
    } else {
      counts.forEach((el) => { el.textContent = '0'; });
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          io.unobserve(el);
          const to = Number(el.dataset.to) || 0;
          const t0 = performance.now();
          const dur = 1400;
          const step = (now) => {
            const p = clamp((now - t0) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(to * eased).toLocaleString();
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = to.toLocaleString();
          };
          requestAnimationFrame(step);
        });
      }, { threshold: 0.6 });
      counts.forEach((el) => io.observe(el));
    }
  }

  /* Hero word rotator ---------------------------------------------------- */
  const rot = $('.rotator');
  let rotatorControl = null;
  if (rot && !reduce) {
    const words = $$('.rotator-word', rot);
    if (words.length > 1) {
      let i = 0;
      let timer;
      let started = false;
      let paused = false;
      /* Reserve the widest word, not the current one. A word wider than the box overhangs it, so
         the centred line reads off-centre and, on a narrow screen, runs into the hero's clip. */
      const measure = () => {
        const widest = Math.max(...words.map((el) => el.getBoundingClientRect().width));
        rot.style.width = `${Math.ceil(widest)}px`;
      };
      const tick = () => {
        if (document.hidden) return;
        const out = words[i];
        i = (i + 1) % words.length;
        const next = words[i];
        measure();
        out.classList.remove('is-active');
        out.classList.add('is-leaving');
        setTimeout(() => out.classList.remove('is-leaving'), tokenMs('--duration-reveal', 900));
        next.classList.add('is-active');
      };
      const run = () => {
        clearInterval(timer);
        timer = null;
        if (started && !paused && !document.hidden) timer = setInterval(tick, 2600);
      };
      const start = () => {
        if (started) return;
        started = true;
        measure();
        run();
      };
      rotatorControl = {
        pause: () => { paused = true; run(); },
        resume: () => { paused = false; run(); },
      };
      document.addEventListener('visibilitychange', run);
      requestAnimationFrame(measure);
      if (document.fonts?.ready) document.fonts.ready.then(() => { measure(); start(); }).catch(start);
      else start();
      window.addEventListener('resize', measure);
    }
  }

  /* Hero stage scale ----------------------------------------------------- */
  const stage = $('#hero-stage');
  const useStage = () => stage && !reduce && window.innerWidth > 734;

  const orbitToggle = $('#orbit-toggle');
  if (orbitToggle && stage) {
    if (reduce) orbitToggle.remove();
    else orbitToggle.addEventListener('click', () => {
      const paused = stage.classList.toggle('is-paused');
      if (rotatorControl) {
        if (paused) rotatorControl.pause();
        else rotatorControl.resume();
      }
      orbitToggle.setAttribute('aria-pressed', String(paused));
      orbitToggle.setAttribute('aria-label', paused ? 'Play hero animation' : 'Pause hero animation');
    });
  }

  const scene = $('.orbit-scene');
  const skyLayer = $('.stage-sky');
  const stageCanvas = $('#stage-canvas');
  /* The stage canvas is owned by stage3d.js when WebGL and motion are both available, and by the
     original 2D particle field otherwise. Order matters: a canvas can only ever hand out one
     context type, so the 2D field must never be created first -- doing so would permanently deny
     WebGL on this canvas. The 3D boot is therefore tried first, and the 2D field is the fallback
     that runs only once the engine has definitively declined. */
  let stage3d = null;
  let stage2d = null;
  if (stageCanvas && stage && !document.querySelector('.data-sky')) {
    const start2d = () => {
      if (stage2d || stage3d || !window.ParticleField) return;
      stage2d = window.ParticleField(stageCanvas, {
        count: window.innerWidth <= 734 ? 24 : 52,
        colors: ['#ffffff', '#e8f3ff', '#c7e0f6'],
        dotOpacity: .8,
        minRadius: .6,
        maxRadius: 1.8,
        lineColor: 'rgba(255, 255, 255, 1)',
        lineOpacity: .05,
        linkDistance: 100,
        speed: .12,
        glow: 'rgba(255, 255, 255, .07)',
        pointerEl: stage,
        isPaused: () => stage.classList.contains('is-paused'),
      });
    };
    const canWebGL = (() => {
      try {
        const probe = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (probe.getContext('webgl2') || probe.getContext('webgl')));
      } catch (_) { return false; }
    })();
    if (reduce || !canWebGL) start2d();
    else {
      /* Nothing in the initial HTML references this module. The bridge, stage renderer and then
         Three.js load only when the stage is near; until then the photograph and DOM orbit are
         already usable. A blocked/failed import falls back to the lightweight 2D field. */
      let settled = false;
      const use3d = () => {
        if (settled) return;
        settled = true;
        import('./stage3d-boot.js?v=9')
          .then(({ bootStage3D }) => bootStage3D(stageCanvas, {
            stage,
            // The scene knobs are content, not engine code: data.js carries them, the engine
            // merges them over its own defaults, and a missing block changes nothing.
            scene: (window.PORTFOLIO && window.PORTFOLIO.hero && window.PORTFOLIO.hero.stage3d) || undefined,
          }))
          .then((instance) => {
            if (!instance) { start2d(); return; }
            stage3d = instance;
            stage.classList.add('has-3d');
          })
          .catch(() => start2d());
      };
      const schedule3d = () => {
        const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
        idle(use3d, { timeout: 2500 });
      };
      if ('IntersectionObserver' in window) {
        const loader = new IntersectionObserver((entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          clearTimeout(fallbackTimer);
          loader.disconnect();
          schedule3d();
        }, { rootMargin: '600px 0px' });
        const fallbackTimer = setTimeout(() => {
          loader.disconnect();
          schedule3d();
        }, 2000);
        loader.observe(stage);
      } else {
        schedule3d();
      }
    }
  }
  if (stage && scene && !reduce && window.innerWidth > 734 && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let tiltRaf;
    stage.addEventListener('pointermove', (e) => {
      if (tiltRaf) return;
      tiltRaf = requestAnimationFrame(() => {
        const r = stage.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        scene.style.setProperty('--tilt-y', `${(px * 5).toFixed(2)}deg`);
        scene.style.setProperty('--tilt-x', `${(-py * 4).toFixed(2)}deg`);
        if (skyLayer) {
          skyLayer.style.setProperty('--sky-x', `${(px * -14).toFixed(2)}px`);
          skyLayer.style.setProperty('--sky-y', `${(py * -9).toFixed(2)}px`);
        }
        tiltRaf = null;
      });
    }, { passive: true });
    stage.addEventListener('pointerleave', () => {
      scene.style.setProperty('--tilt-x', '0deg');
      scene.style.setProperty('--tilt-y', '0deg');
      if (skyLayer) {
        skyLayer.style.setProperty('--sky-x', '0px');
        skyLayer.style.setProperty('--sky-y', '0px');
      }
    });
  }

  /* Orbit preview card --------------------------------------------------- */
  const orbitList = $('#hero-orbit');
  const orbitPreview = $('#orbit-preview');
  const orbitPreviewImg = $('#orbit-preview-img');
  const orbitPreviewSource = $('#orbit-preview-source');
  const previewWebp = (src) => src.replace(/\.(?:png|jpe?g)$/i, '.webp');
  const orbitPreviewTag = $('#orbit-preview-tag');
  const orbitPreviewLine = $('#orbit-preview-line');
  let orbitPreviewApp = null;
  let orbitPreviewTimer = 0;
  const orbitPreviewOn = () => !!orbitList && !!orbitPreview && window.innerWidth > 734;

  const hideOrbitPreview = () => {
    clearTimeout(orbitPreviewTimer);
    orbitPreviewApp = null;
    if (orbitPreview) orbitPreview.classList.remove('is-open');
    if (stage) stage.classList.remove('is-previewing');
  };

  const showOrbitPreview = (app) => {
    if (!orbitPreviewOn() || !app) return;
    const src = app.dataset.previewSrc || '';
    const line = app.dataset.previewLine || '';
    if (!src && !line) return;
    clearTimeout(orbitPreviewTimer);
    if (orbitPreviewApp === app) return;
    orbitPreviewApp = app;
    orbitPreview.dataset.accent = app.dataset.previewAccent || 'blue';
    orbitPreviewTag.textContent = app.dataset.previewTag || '';
    orbitPreviewLine.textContent = line;
    if (src) {
      if (orbitPreviewSource) orbitPreviewSource.srcset = previewWebp(src);
      if (orbitPreviewImg.getAttribute('src') !== src) {
        orbitPreviewImg.classList.remove('is-loaded');
        orbitPreviewImg.onload = () => orbitPreviewImg.classList.add('is-loaded');
        orbitPreviewImg.src = src;
      }
      if (orbitPreviewImg.complete && orbitPreviewImg.naturalWidth) orbitPreviewImg.classList.add('is-loaded');
    }
    orbitPreview.classList.add('is-open');
    if (stage) stage.classList.add('is-previewing');
  };

  const scheduleOrbitPreviewHide = () => {
    clearTimeout(orbitPreviewTimer);
    orbitPreviewTimer = setTimeout(hideOrbitPreview, 90);
  };

  if (orbitList && orbitPreview) {
    orbitList.addEventListener('pointermove', (e) => {
      if (!orbitPreviewOn()) return;
      const app = e.target.closest('.orbit-app');
      if (app) showOrbitPreview(app);
      else scheduleOrbitPreviewHide();
    }, { passive: true });
    orbitList.addEventListener('pointerleave', hideOrbitPreview);
    orbitList.addEventListener('click', hideOrbitPreview);
    orbitList.addEventListener('focusin', (e) => {
      const app = e.target.closest('.orbit-app');
      if (app) showOrbitPreview(app);
    });
    orbitList.addEventListener('focusout', (e) => {
      const next = e.relatedTarget instanceof Element ? e.relatedTarget.closest('.orbit-app') : null;
      if (next) showOrbitPreview(next);
      else if (!e.relatedTarget || !orbitList.contains(e.relatedTarget)) hideOrbitPreview();
      else scheduleOrbitPreviewHide();
    });
    window.addEventListener('resize', () => { if (!orbitPreviewOn()) hideOrbitPreview(); }, { passive: true });

    let warmed = false;
    const warmOrbitPreviews = () => {
      if (warmed) return;
      warmed = true;
      $$('.orbit-app[data-preview-src]', orbitList).forEach((app) => {
        const src = app.dataset.previewSrc;
        if (src) { const img = new Image(); img.src = previewWebp(src); }
      });
    };
    orbitList.addEventListener('pointerenter', warmOrbitPreviews, { once: true });
    orbitList.addEventListener('focusin', warmOrbitPreviews, { once: true });
  }

  /* Hero orbit engine ---------------------------------------------------- */
  const orbitItems = orbitList ? $$('.orbit-item', orbitList) : [];
  if (orbitList && orbitItems.length && stage) {
    const TAU = Math.PI * 2;
    const SPEED = TAU / 78000;
    let frame = 0;
    let last = 0;
    let angle = -Math.PI / 2;
    let rx = 0;
    let ry = 0;
    let hovering = false;
    let focusWithin = false;
    let visible = true;

    const paused = () => stage.classList.contains('is-paused') || hovering || focusWithin;

    const place = () => {
      const step = TAU / orbitItems.length;
      const stageRect = stage.getBoundingClientRect();
      const stageCx = stageRect.left + stageRect.width / 2;
      const stageCy = stageRect.top + stageRect.height / 2;
      const bubbleR = (orbitItems[0].offsetWidth || 64) / 2;
      const flipLine = window.innerHeight - 40;
      orbitItems.forEach((el, i) => {
        const t = angle + i * step;
        const x = Math.cos(t) * rx;
        const y = Math.sin(t) * ry;
        const front = (Math.sin(t) + 1) / 2;
        const scale = 0.86 + front * 0.26;
        el.style.setProperty('--x', `${x.toFixed(2)}px`);
        el.style.setProperty('--y', `${y.toFixed(2)}px`);
        el.style.setProperty('--s', scale.toFixed(3));
        el.style.setProperty('--o', (0.9 + front * 0.1).toFixed(3));
        el.style.setProperty('--blur', `${((1 - front) * 0.45).toFixed(2)}px`);
        el.style.setProperty('--z', String(10 + Math.round(front * 20)));
        // Flip the hover label above the icon when it would otherwise fall below the screen.
        const itemBottom = stageCy + y + bubbleR * scale;
        if (itemBottom + 32 > flipLine) el.classList.add('is-flip');
        else el.classList.remove('is-flip');
      });
    };

    const measure = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      const portraitEl = $('#hero-portrait');
      const portraitR = portraitEl ? portraitEl.offsetWidth / 2 : 110;
      const bubbleR = orbitItems[0].offsetWidth / 2;
      const clearance = portraitR + bubbleR + 18;
      rx = Math.min(w * 0.365, 560);
      ry = Math.max(
        Math.min(h * 0.285, rx * 0.44),
        Math.min(h * 0.3, clearance)
      );
      place();
    };

    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (!visible || document.hidden) { last = now; return; }
      if (paused()) { last = now; return; }
      if (!last) last = now;
      const dt = Math.min(64, now - last);
      last = now;
      angle = (angle + dt * SPEED) % TAU;
      place();
    };

    const start = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !reduce) start();
        else stop();
      }, { threshold: 0 }).observe(stage);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (!reduce && window.innerWidth > 734) start();
    });

    orbitList.addEventListener('pointerenter', () => { hovering = true; });
    orbitList.addEventListener('pointerleave', () => { hovering = false; });
    orbitList.addEventListener('focusin', () => { focusWithin = true; });
    orbitList.addEventListener('focusout', (e) => {
      focusWithin = !!(e.relatedTarget instanceof Element && orbitList.contains(e.relatedTarget));
    });

    const clear = () => {
      stop();
      orbitItems.forEach((el) => {
        ['--x', '--y', '--s', '--o', '--blur', '--z'].forEach((p) => el.style.removeProperty(p));
        el.classList.remove('is-flip');
      });
    };

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (window.innerWidth <= 734) { clear(); return; }
        measure();
        if (!reduce) start();
      });
    }, { passive: true });

    if (window.innerWidth <= 734) clear();
    else {
      measure();
      if (!reduce) start();
    }
  }

  /* About word scrub ----------------------------------------------------- */
  const statement = $('#about-statement');
  const wordsEl = statement ? $$('.w', statement) : [];
  if (statement && reduce) wordsEl.forEach((w) => w.classList.add('is-lit'));

  /* Process story -------------------------------------------------------- */
  const processSection = $('#process');
  const processSticky = $('#process-sticky');
  const processSteps = $$('#process-steps .process-step');
  const processDots = $$('#process-foot .process-meter span');
  const processCount = $('#process-foot .process-count');
  const processFinal = $('#process-final');
  let processIndex = -1;

  /* Mirrors the (max-height: 640px) unlock in sections.css: below that the sticky box is shorter
     than the stage it has to hold, so the story must stay stacked. */
  const PIN_MIN_H = 640;
  const processOn = () => !!processSection && !processSection.hidden && processSteps.length > 1
    && !!processSticky && !reduce && window.innerWidth > 833 && window.innerHeight > PIN_MIN_H;

  function updateProcess() {
    if (!processSection || processSection.hidden || !processSteps.length) return;
    if (!processOn()) {
      processIndex = -1;
      processSection.classList.remove('is-final');
      processSection.style.removeProperty('--proc-scale');
      processSection.style.removeProperty('--proc-img');
      processSection.style.removeProperty('--proc-opacity');
      processSection.style.removeProperty('--proc-y');
      processSteps.forEach((step) => { step.classList.add('is-active'); step.removeAttribute('aria-hidden'); });
      if (processFinal) processFinal.inert = true;
      return;
    }
    const rect = processSection.getBoundingClientRect();
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 52;
    const distance = processSection.offsetHeight - processSticky.offsetHeight;
    const p = distance > 0 ? clamp((navH - rect.top) / distance) : 0;
    let scale;
    let img;
    let y;
    if (p < .55) {
      const t = p / .55;
      scale = .95 + .11 * t;
      img = 1 + .08 * t;
      y = 0;
    } else if (p < .82) {
      const t = (p - .55) / .27;
      scale = 1.06 - .06 * t;
      img = 1.08 - .06 * t;
      y = -8 * t;
    } else {
      const t = (p - .82) / .18;
      scale = 1 - .08 * t;
      img = 1.02 - .02 * t;
      y = -8 + 6 * t;
    }
    processSection.style.setProperty('--proc-scale', scale.toFixed(3));
    processSection.style.setProperty('--proc-img', img.toFixed(3));
    processSection.style.setProperty('--proc-y', `${y.toFixed(1)}px`);
    processSection.style.setProperty('--proc-opacity', (p < .82 ? 1 : Math.max(0, 1 - (p - .82) / .1)).toFixed(3));
    const idx = Math.min(processSteps.length - 1, Math.floor(p * processSteps.length));
    if (idx !== processIndex) {
      processIndex = idx;
      processSteps.forEach((step, i) => {
        const on = i === idx;
        step.classList.toggle('is-active', on);
        step.setAttribute('aria-hidden', String(!on));
      });
      processDots.forEach((dot, i) => dot.classList.toggle('on', i === idx));
      if (processCount) processCount.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(processSteps.length).padStart(2, '0')}`;
    }
    const final = p > .84;
    processSection.classList.toggle('is-final', final);
    if (processFinal) processFinal.inert = !final;
  }

  /* Scroll-driven effects ------------------------------------------------ */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const vh = window.innerHeight;
      setScrolled();

      if (useStage()) {
        const r = stage.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          const p = clamp((vh - r.top) / (vh * 0.95));
          stage.style.setProperty('--stage-scale', (0.94 + p * 0.06).toFixed(4));
        }
      }

      if (wordsEl.length && !reduce) {
        const r = statement.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          const p = clamp((vh * 0.86 - r.top) / (r.height + vh * 0.36));
          const n = Math.round(p * wordsEl.length);
          wordsEl.forEach((w, k) => w.classList.toggle('is-lit', k < n));
        }
      }

      updateProcess();

      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { if (stage) stage.style.removeProperty('--stage-scale'); onScroll(); }, { passive: true });
  onScroll();

  /* Projects rail & category filtering ----------------------------------- */
  const rail = $('#rail');
  const railNav = $('.rail-nav');
  const filtersContainer = $('#projects-filters');

  if (rail) {
    const paddles = railNav ? $$('.paddle', railNav) : [];
    const step = () => {
      const card = $('.card-item:not([hidden])', rail) || $('.card-item', rail);
      return card ? card.getBoundingClientRect().width + 20 : rail.clientWidth * 0.8;
    };
    const update = () => {
      if (!railNav) return;
      const max = rail.scrollWidth - rail.clientWidth;
      railNav.hidden = max < 8;
      if (railNav.hidden) return;
      const x = rail.scrollLeft;
      if (paddles[0]) paddles[0].disabled = x <= 4;
      if (paddles[1]) paddles[1].disabled = x >= max - 4;
    };

    /* The arc: each card is turned and pushed back by its distance from the centre of the rail, so
       the deck curves away like a fanned hand of cards.

       Skipped under reduced motion and on touch, where the transform would fight a finger already
       dragging the rail. Transforms are on the item, not on the scroller, so scroll-snap still
       resolves against the card's real box.

       While the pointer is over the rail the arc freezes. A card that keeps turning as the cursor
       travels towards it moves out from under the click just before it lands -- the same failure
       as a dimmed stat: the effect eating the interaction. Freezing costs nothing visually because
       the card under the pointer is the one nearest centre, where the arc is already flat. */
    const arcCards = $$('.rail-item', rail);
    const arcOk = !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    let arcRaf = 0;
    let arcFrozen = false;

    const applyArc = () => {
      arcRaf = 0;
      if (!arcOk || arcFrozen || !arcCards.length) return;
      const mid = rail.scrollLeft + rail.clientWidth / 2;
      /* Reach is deliberately shorter than half the rail. Measuring d against the full rail width
         spread the visible cards over only the middle ~74% of the range, so the outermost card
         topped out at 5 degrees of turn -- measured, and genuinely below the threshold where an
         eye reads a curve. It looked like a flat row because it was one in everything but intent.
         0.45 puts the rail's visible edges at roughly +/-1 again, which is where the fan lives. */
      const reach = rail.clientWidth * 0.45 || 1;
      arcCards.forEach((card) => {
        const c = card.offsetLeft + card.offsetWidth / 2;
        // -1 at the left edge of the reach, 0 at centre, +1 at the right edge
        const d = Math.max(-1, Math.min(1, (c - mid) / reach));
        /* Depth is capped at 70px against a 1200px perspective, so the furthest card renders at
           0.945 scale. That is the ceiling: past it the card's own body text would shrink enough
           to cost a word of legibility, and no effect is allowed to do that. The turn and the rise
           carry the shape; the setback only has to suggest it. */
        card.style.setProperty('--arc-y', (Math.abs(d) * 22).toFixed(2));
        card.style.setProperty('--arc-z', (-Math.abs(d) * 70).toFixed(2));
        card.style.setProperty('--arc-ry', (d * 12).toFixed(2));
      });
    };
    const queueArc = () => { if (!arcRaf) arcRaf = requestAnimationFrame(applyArc); };

    if (arcOk) {
      rail.addEventListener('scroll', queueArc, { passive: true });
      window.addEventListener('resize', queueArc, { passive: true });
      rail.addEventListener('pointerenter', () => { arcFrozen = true; }, { passive: true });
      rail.addEventListener('pointerleave', () => { arcFrozen = false; queueArc(); }, { passive: true });
      queueArc();
    }

    if (railNav && paddles.length) {
      paddles.forEach((btn) => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.dataset.dir) || 1;
          const scrollDistance = dir * step() * (window.innerWidth > 1068 ? 2 : 1);
          if (typeof rail.scrollBy === 'function') {
            rail.scrollBy({ left: scrollDistance, behavior: reduce ? 'auto' : 'smooth' });
          } else {
            rail.scrollLeft += scrollDistance;
          }
        });
      });
      rail.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
      window.addEventListener('resize', () => requestAnimationFrame(update), { passive: true });
      update();
    }

    if (filtersContainer) {
      const applyFilter = (target) => {
        const pills = $$('.filter-pill', filtersContainer);
        let btn = null;
        let filterVal = '';

        if (typeof target === 'string') {
          filterVal = target.trim();
          btn = pills.find((p) => {
            const val = (p.dataset.filter || p.dataset.category || p.textContent || '').trim();
            return val.toLowerCase() === filterVal.toLowerCase();
          });
        } else if (target && (target.nodeType || target.target)) {
          const el = target.target ? target.target : target;
          btn = el.closest ? el.closest('.filter-pill') : el;
          filterVal = (btn?.dataset.filter || btn?.dataset.category || btn?.textContent || '').trim();
        }

        if (btn) {
          pills.forEach((p) => {
            const on = p === btn;
            p.classList.toggle('is-active', on);
            p.setAttribute('aria-pressed', String(on));
          });
        }

        const isAll = !filterVal || filterVal.toLowerCase() === 'all' || filterVal === '*';
        const cards = $$('.card-item, .rail-item', rail);
        let visibleCount = 0;

        cards.forEach((card) => {
          const cat = (card.dataset.category || '').trim();
          // '|' separator: tags may contain spaces ("Machine Learning"), which a whitespace split
          // would tear into two unmatchable tokens.
          const tags = (card.dataset.tags || '').trim().toLowerCase().split('|').map((t) => t.trim()).filter(Boolean);
          const matchesCategory = cat.toLowerCase() === filterVal.toLowerCase();
          const matchesTag = tags.includes(filterVal.toLowerCase());
          const isMatch = isAll || matchesCategory || matchesTag;

          if (isMatch) visibleCount++;

          card.hidden = !isMatch;
          card.classList.toggle('is-filtered-out', !isMatch);
          card.classList.toggle('is-hidden', !isMatch);
          if (isMatch) {
            card.classList.add('is-fade-in');
          } else {
            card.classList.remove('is-fade-in');
          }
        });

        const statusEl = $('#filter-status') || document.getElementById('filter-status');
        if (statusEl) {
          statusEl.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'}`;
        }

        if (typeof rail.scrollTo === 'function') {
          rail.scrollTo({ left: 0, behavior: reduce ? 'auto' : 'smooth' });
        } else {
          rail.scrollLeft = 0;
        }

        update();
        requestAnimationFrame(update);
      };

      filtersContainer.addEventListener('click', (e) => {
        const btn = e.target.closest ? e.target.closest('.filter-pill') : null;
        if (!btn) return;
        applyFilter(btn);
      });

      window.filterProjects = applyFilter;
    }
  }

  /* Experience tabs ------------------------------------------------------ */
  const seg = $('#exp-tabs');
  if (seg && !seg.hidden) {
    const tabs = $$('[role="tab"]', seg);
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const select = (n, focus) => {
      const i = (n + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[k]) panels[k].hidden = !on;
      });
      seg.dataset.index = String(i);
      if (focus) tabs[i].focus();
      if (!reduce && panels[i]?.animate) {
        panels[i].animate(
          [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
          { duration: tokenMs('--duration-slower', 550), easing: easeOut }
        );
      }
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', (e) => {
        const index = tabs.indexOf(t);
        if (e.key === 'ArrowRight') { e.preventDefault(); select(index + 1, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); select(index - 1, true); }
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
  }

  /* Accordion ------------------------------------------------------------ */
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.acc-trigger');
    if (!trigger) return;
    const item = trigger.closest('.acc-item');
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    const open = !item.classList.contains('is-open');
    item.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    if (panel) panel.inert = !open;
  });

  /* Testimonials --------------------------------------------------------- */
  const quotesSection = $('#testimonials');
  const quotes = $$('#quotes .quote');
  const dots = $$('#dots .dot');
  const playToggle = $('#quotes-toggle');
  if (quotes.length > 1 && dots.length) {
    const MS = 7000;
    const dotnav = $('#dotnav');
    if (dotnav) dotnav.style.setProperty('--quote-ms', `${MS}ms`);

    let index = 0;
    let playing = !reduce;
    let onScreen = false;
    let timer;

    const show = (n) => {
      index = (n + quotes.length) % quotes.length;
      quotes.forEach((q, k) => {
        q.classList.toggle('is-active', k === index);
        q.setAttribute('aria-hidden', String(k !== index));
      });
      dots.forEach((d, k) => {
        if (k === index) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
    };

    const schedule = () => {
      clearTimeout(timer);
      const running = playing && onScreen && !document.hidden;
      quotesSection.classList.toggle('is-playing', running);
      if (playToggle) {
        playToggle.classList.toggle('is-paused', !playing);
        playToggle.setAttribute('aria-label', playing ? 'Pause testimonials' : 'Play testimonials');
      }
      if (!running) return;
      // restart the progress fill on the current dot
      quotesSection.classList.remove('is-playing');
      void quotesSection.offsetWidth;
      quotesSection.classList.add('is-playing');
      timer = setTimeout(() => { show(index + 1); schedule(); }, MS);
    };

    dots.forEach((d, k) => d.addEventListener('click', () => { show(k); schedule(); }));

    if (playToggle) {
      if (reduce) playToggle.hidden = true;
      else playToggle.addEventListener('click', () => {
        playing = !playing;
        show(index);
        schedule();
      });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries[0].isIntersecting;
        schedule();
      }, { threshold: 0.2 }).observe(quotesSection);
    } else {
      onScreen = true;
      schedule();
    }

    document.addEventListener('visibilitychange', schedule);
    if (reduce) quotesSection.classList.remove('is-playing');
  }

  /* Copy email ----------------------------------------------------------- */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
  };

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy-email], [data-copy]');
    if (!btn) return;
    const email = btn.dataset.copyEmail || btn.dataset.copy;
    if (!email) return;

    const labelSpan = btn.querySelector('span');
    if (!btn.dataset.originalLabel) {
      btn.dataset.originalLabel = (labelSpan ? labelSpan.textContent : btn.textContent).trim();
    }
    const originalText = btn.dataset.originalLabel;

    const markCopied = () => {
      if (labelSpan) {
        labelSpan.textContent = 'Copied!';
      } else {
        btn.textContent = 'Copied!';
      }
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        if (labelSpan) {
          labelSpan.textContent = originalText;
        } else {
          btn.textContent = originalText;
        }
        delete btn.dataset.originalLabel;
      }, 2000);
    };

    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(email);
        copied = true;
      }
    } catch (_) {
      copied = false;
    }

    if (!copied) {
      try {
        const field = document.createElement('textarea');
        field.value = email;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.append(field);
        field.select();
        copied = document.execCommand('copy');
        field.remove();
      } catch (_) {
        copied = false;
      }
    }

    if (copied) {
      toast('Email copied to clipboard!');
      markCopied();
    } else {
      toast(email);
    }
  });

  /* 3D tilt --------------------------------------------------------------- */
  /* A small, pointer-led tilt on cards. It is a depth cue, not a toy: 3 degrees at most, only on
     fine pointers, and never under reduced motion. The parent grid owns the perspective, the card
     only supplies its rotation through the individual `rotate` property so it never fights a
     reveal transform. */
  const TILT_SELECTOR = '.tile, .rail-item .card, .bento-card, .portrait-card, .work-deck, .archive-step, .oss-repo, .badge-card, .cs-next-card';
  /* The CSS `rotate` property takes one axis and one angle, so two tilt angles are combined into
     one axis-angle value here. Ry * Rx keeps the card's top edge responding to vertical travel. */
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
  const initTilt = () => {
    if (reduce || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    document.documentElement.classList.add('tilt-ready');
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
      if (root.matches?.(TILT_SELECTOR)) setup(root);
      root.querySelectorAll?.(TILT_SELECTOR).forEach(setup);
    };
    scan(document.body);
    /* Repos and badges are rendered after fetch and on filter changes, so watch for new cards. */
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver((muts) => {
        for (const m of muts) for (const n of m.addedNodes) scan(n);
      }).observe(document.body, { childList: true, subtree: true });
    }
  };
  initTilt();

  /* Placeholder links ---------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const ph = e.target.closest('a[href="#"]');
    if (!ph) return;
    e.preventDefault();
    toast('Placeholder link — add a real URL in js/data.js.');
  });
})();
