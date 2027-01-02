/* Page 3D — thirty small, pointer- and scroll-led depth effects for the whole site.
   Progressive: nothing loads or applies unless JavaScript runs and the visitor allows motion.
   Reduced motion returns before any class, listener, observer or element is added, so the page
   stays exactly as its static HTML/CSS design. Every effect only writes CSS custom properties or
   uses the Web Animations API; no effect changes text, layout or content. */
(() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const mq = (q) => (window.matchMedia ? window.matchMedia(q) : { matches: false });
  if (mq('(prefers-reduced-motion: reduce)').matches) return;

  const root = document.documentElement;
  if (!root || !document.body) return;
  root.classList.add('fx3d');

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fine = mq('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
  const round = (v, n = 3) => Number(v).toFixed(n);
  const effects = [];
  const scrollFns = [];
  const scanFns = [];
  let rafId = 0;

  /* Shared scan: dynamically rendered cards and sections join an effect on the next frame. */
  const watchAll = (selector, setup) => {
    const seen = new WeakSet();
    const attach = (el) => {
      if (seen.has(el)) return;
      seen.add(el);
      setup(el);
    };
    const scan = (scope) => {
      if (!scope || scope.nodeType !== 1) return;
      if (scope.matches?.(selector)) attach(scope);
      scope.querySelectorAll?.(selector).forEach(attach);
    };
    scanFns.push(scan);
    scan(document.body);
  };

  const onPointer = (selector, onMove, onLeave) => {
    if (!fine) return;
    watchAll(selector, (el) => {
      el.addEventListener('pointermove', (e) => onMove(el, e), { passive: true });
      if (onLeave) el.addEventListener('pointerleave', () => onLeave(el));
    });
  };

  const animate = (el, keyframes, options) => {
    if (!el || typeof el.animate !== 'function') return null;
    try { return el.animate(keyframes, options); } catch (_) { return null; }
  };

  const whenVisible = (selector, cb) => {
    if (!('IntersectionObserver' in window)) return;
    const seen = new WeakSet();
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || seen.has(entry.target)) continue;
        seen.add(entry.target);
        cb(entry.target);
        io.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.12 });
    watchAll(selector, (el) => io.observe(el));
  };

  const define = (name, init) => {
    effects.push(name);
    try { init(); } catch (_) { /* one effect must never stop the page */ }
  };

  const runScroll = () => {
    rafId = 0;
    const vh = window.innerHeight || 1;
    for (const fn of scrollFns) {
      try { fn(vh); } catch (_) { /* ignore */ }
    }
  };
  const requestScroll = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(runScroll);
  };
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll, { passive: true });

  /* 01 — Section planes tilt and recede as they cross the viewport. */
  define('01 section-plane-depth', () => {
    const els = [];
    watchAll('.experience > .exp-layout, #skills > .bento, #about > .container, #testimonials > .container, #open-source > .oss-layout, #credentials > .badge-wall, .cs-chapter > .cs-container, .cs-impact > .cs-container', (el) => {
      el.classList.add('fx-depth');
      els.push(el);
    });
    scrollFns.push((vh) => {
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (!r.height || r.bottom < -80 || r.top > vh + 80) continue;
        const v = clamp((r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
        el.style.setProperty('--fx-rx', `${round(-v * 2.1, 2)}deg`);
        el.style.setProperty('--fx-ry', `${round(v * 1.1, 2)}deg`);
        el.style.setProperty('--fx-tz', `${round(v * -34, 1)}px`);
      }
    });
  });

  /* 02 — The hero sky shifts a few pixels against the pointer. */
  define('02 sky-pointer-pan', () => {
    onPointer('.hero', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-sky-x', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-sky-y', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-sky-x', '0');
      el.style.setProperty('--fx-sky-y', '0');
    });
  });

  /* 03 — Hero copy planes separate with pointer position on both pages. */
  define('03 hero-text-depth', () => {
    onPointer('.hero, .cs-hero', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-px', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-py', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-px', '0');
      el.style.setProperty('--fx-py', '0');
    });
  });

  /* 04 — The sky recedes deeper behind the hero as the reader leaves it. */
  define('04 sky-scroll-recede', () => {
    const els = [];
    watchAll('.data-sky', (el) => els.push(el));
    scrollFns.push((vh) => {
      for (const el of els) {
        const host = el.parentElement || el;
        const r = host.getBoundingClientRect();
        if (!r.height || r.bottom < 0 || r.top > vh) continue;
        const p = clamp(-r.top / r.height, 0, 1);
        el.style.setProperty('--fx-sky-scale', round(1 + p * 0.14));
      }
    });
  });

  /* 05 — A small 3D rail marks reading progress on the right edge. */
  define('05 scroll-progress-orb', () => {
    const rail = document.createElement('div');
    rail.className = 'fx3d-rail';
    rail.setAttribute('aria-hidden', 'true');
    const orb = document.createElement('span');
    orb.className = 'fx3d-orb';
    rail.appendChild(orb);
    document.body.appendChild(rail);
    scrollFns.push(() => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const top = window.scrollY || doc.scrollTop || 0;
      rail.style.setProperty('--fx-progress', round(clamp(top / max, 0, 1), 4));
    });
  });

  /* 06 — Each statistic turns into place from depth when first seen. */
  define('06 stats-value-pop', () => {
    whenVisible('.stats-grid .stat-value, .cs-stat-value, .cs-impact-stats .cs-stat-value', (el) => {
      const host = el.closest('.stats-grid, .cs-stats, .cs-impact-stats');
      const same = el.classList.contains('stat-value') ? '.stat-value' : '.cs-stat-value';
      const items = host ? Array.from(host.querySelectorAll(same)) : [el];
      const i = Math.max(0, items.indexOf(el));
      animate(el, [
        { transform: 'perspective(700px) rotateX(-22deg) translateY(12px) scale(.92)' },
        { transform: 'none' },
      ], { duration: 720, delay: Math.min(i, 6) * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  });

  /* 07 — Process copy slides and turns slightly against the sticky stage. The same scroll motion
     also carries the Work and Archive empty-state copy, so the effect stays alive when process
     steps are empty and the honest "case files in progress" text is the real content on screen. */
  define('07 process-copy-slide', () => {
    const els = [];
    const section = $('#process');
    if (section) els.push(section);
    watchAll('.work-empty-copy, .archive-empty-inner', (el) => els.push(el));
    scrollFns.push((vh) => {
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (!r.height || r.bottom < -100 || r.top > vh + 100) continue;
        const p = clamp((vh / 2 - (r.top + r.height / 2)) / (r.height / 2 + vh / 2), -1, 1);
        el.style.setProperty('--fx-proc', round(p));
      }
    });
  });

  /* 08 — The process glow drifts toward the pointer. */
  define('08 process-glow-drift', () => {
    onPointer('#process, .work-empty', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-px', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-py', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-px', '0');
      el.style.setProperty('--fx-py', '0');
    });
  });

  /* 09 — Featured tile copy lifts toward the pointer. The same lift runs on the real empty-state
     cards (Work plan rows and Archive steps) when no featured tiles or projects are published. */
  define('09 tile-text-pop', () => {
    onPointer('.tile, .work-empty-plan li, .archive-step', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-tx', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-ty', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-tx', '0');
      el.style.setProperty('--fx-ty', '0');
    });
  });

  /* 10 — A moving sheen sweeps across project media on hover. */
  define('10 media-shine-sweep', () => {
    watchAll('.mock, .card-media, .deck-front', (el) => {
      if (el.querySelector('.fx-shine')) return;
      const shine = document.createElement('span');
      shine.className = 'fx-shine';
      shine.setAttribute('aria-hidden', 'true');
      el.appendChild(shine);
    });
    onPointer('.tile, .rail-item, .work-empty', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      el.style.setProperty('--fx-shine', round((e.clientX - r.left) / r.width - 0.5));
    }, (el) => el.style.setProperty('--fx-shine', '0'));
  });

  /* 11 — Project card body copy floats above the card plane. */
  define('11 project-card-depth', () => {
    onPointer('.rail-item', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-cx', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-cy', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-cx', '0');
      el.style.setProperty('--fx-cy', '0');
    });
  });

  /* 12 — Filtered project cards turn in from a cube edge. */
  define('12 filter-cube-reveal', () => {
    const seen = new WeakSet();
    const turn = (media) => {
      animate(media, [
        { transform: 'perspective(900px) rotateY(-16deg) translate3d(0, 12px, 0) scale(.96)' },
        { transform: 'none' },
      ], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    whenVisible('#rail .rail-item .card-media', (media) => {
      if (seen.has(media)) return;
      seen.add(media);
      turn(media);
    });
    whenVisible('.archive-step, .work-empty-plan li', (card) => {
      if (seen.has(card)) return;
      seen.add(card);
      turn(card);
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest?.('#projects-filters .filter-pill')) return;
      setTimeout(() => {
        $$('#rail .rail-item').forEach((item) => {
          if (item.hidden || item.classList.contains('is-filtered-out') || item.classList.contains('is-hidden')) return;
          const media = item.querySelector('.card-media');
          if (!media || seen.has(media)) return;
          seen.add(media);
          turn(media);
        });
      }, 0);
    }, true);
  });

  /* 13 — Featured titles drift at a different rate from their tiles. */
  define('13 tile-title-drift', () => {
    const tiles = [];
    watchAll('.tile, .archive-step, .work-empty-plan li', (el) => tiles.push(el));
    scrollFns.push((vh) => {
      for (const el of tiles) {
        const r = el.getBoundingClientRect();
        if (!r.height || r.bottom < -40 || r.top > vh + 40) continue;
        const v = clamp((r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
        el.style.setProperty('--fx-drift', round(v));
      }
    });
  });

  /* 14 — Open-source counters roll into view. */
  define('14 oss-counter-roll', () => {
    whenVisible('.oss-counters > div', (el) => {
      const host = el.parentElement;
      const items = host ? Array.from(host.children) : [el];
      const i = Math.max(0, items.indexOf(el));
      animate(el, [
        { transform: 'perspective(600px) rotateX(-28deg) translateY(10px)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ], { duration: 560, delay: Math.min(i, 5) * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  });

  /* 15 — Repo cards catch a soft light under the pointer. */
  define('15 repo-glare-track', () => {
    onPointer('.oss-repo', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-gx', `${round(((e.clientX - r.left) / r.width) * 100, 1)}%`);
      el.style.setProperty('--fx-gy', `${round(((e.clientY - r.top) / r.height) * 100, 1)}%`);
    });
  });

  /* 16 — Badge artwork turns like a coin under the pointer. */
  define('16 badge-coin-spin', () => {
    onPointer('.badge-card', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-bx', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-by', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-bx', '0');
      el.style.setProperty('--fx-by', '0');
    });
  });

  /* 17 — Credential cells form a shallow wave as the wall passes. */
  define('17 badge-wall-wave', () => {
    const cells = [];
    watchAll('.badge-cell', (el) => cells.push(el));
    scrollFns.push((vh) => {
      for (const el of cells) {
        const r = el.getBoundingClientRect();
        if (!r.height || r.bottom < -40 || r.top > vh + 40) continue;
        el.style.setProperty('--fx-wave', round(clamp((r.top + r.height / 2 - vh / 2) / (vh / 2), -1, 1)));
      }
    });
  });

  /* 18 — Opening an experience row flips its monogram. */
  define('18 experience-logo-flip', () => {
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest?.('.acc-trigger');
      if (!trigger) return;
      const logo = trigger.querySelector('.acc-logo');
      if (!logo) return;
      animate(logo, [
        { transform: 'perspective(500px) rotateY(0deg) scale(1)' },
        { transform: 'perspective(500px) rotateY(360deg) scale(1.08)' },
        { transform: 'perspective(500px) rotateY(360deg) scale(1)' },
      ], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
    });
  });

  /* 19 — Skill icons orbit a few pixels toward the pointer. */
  define('19 skill-icon-orbit', () => {
    onPointer('.bento-card', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-ix', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-iy', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-ix', '0');
      el.style.setProperty('--fx-iy', '0');
    });
  });

  /* 20 — Skill chips lift off the card as it crosses the viewport. */
  define('20 skill-chip-levitate', () => {
    const cards = [];
    watchAll('.bento-card', (el) => cards.push(el));
    scrollFns.push((vh) => {
      for (const el of cards) {
        const r = el.getBoundingClientRect();
        if (!r.height || r.bottom < -40 || r.top > vh + 40) continue;
        const v = clamp((r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
        el.style.setProperty('--fx-chip', round(v));
      }
    });
  });

  /* 21 — The tools line tilts in depth with the pointer. */
  define('21 tools-3d-tilt', () => {
    onPointer('.tools-line', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-tx', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-ty', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-tx', '0');
      el.style.setProperty('--fx-ty', '0');
    });
  });

  /* 22 — Portrait artwork slides behind its frame with the pointer. */
  define('22 portrait-parallax', () => {
    onPointer('.about-grid', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-ax', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-ay', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-ax', '0');
      el.style.setProperty('--fx-ay', '0');
    });
  });

  /* 23 — Facts and case-study specs cascade in from depth. */
  define('23 fact-cascade', () => {
    whenVisible('.fact, .cs-spec', (el) => {
      const host = el.closest('.facts, .cs-specs, .cs-spec-grid');
      const items = host ? Array.from(host.querySelectorAll('.fact, .cs-spec')) : [el];
      const i = Math.max(0, items.indexOf(el));
      animate(el, [
        { transform: 'translate3d(0, 14px, 0) rotateX(-7deg)', opacity: 0.35 },
        { transform: 'none', opacity: 1 },
      ], { duration: 520, delay: Math.min(i, 8) * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  });

  /* 24 — Testimonial changes turn in from the side instead of snapping. */
  define('24 quote-turn-3d', () => {
    const stage = $('#quotes');
    if (!stage) return;
    let last = stage.querySelector('.quote.is-active');
    const turnIn = (el, delay = 0) => animate(el, [
      { transform: 'perspective(900px) rotateY(-18deg) translate3d(24px, 6px, 0)', opacity: 0.4 },
      { transform: 'none', opacity: 1 },
    ], { duration: 520, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    const turn = (quote) => {
      if (!quote) return;
      turnIn(quote.querySelector('blockquote'));
      animate(quote.querySelector('figcaption'), [
        { transform: 'translate3d(16px, 0, 0)', opacity: 0 },
        { transform: 'none', opacity: 1 },
      ], { duration: 480, delay: 80, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    turn(last);
    whenVisible('.quotes-note', (note) => turnIn(note));
    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(() => {
        const active = stage.querySelector('.quote.is-active');
        if (active && active !== last) {
          last = active;
          turn(active);
        }
      });
      mo.observe(stage, { subtree: true, attributes: true, attributeFilter: ['class', 'aria-hidden', 'hidden'] });
    }
  });

  /* 25 — FAQ answers unfold from a hinge at the top edge. */
  define('25 faq-fold-unfold', () => {
    document.addEventListener('toggle', (e) => {
      const item = e.target;
      if (!item || !item.matches?.('.faq-item') || !item.open) return;
      const q = item.querySelector('.faq-q-text');
      const a = item.querySelector('.faq-a');
      if (q) animate(q, [
        { transform: 'perspective(600px) rotateX(-16deg) translateY(-4px)' },
        { transform: 'none' },
      ], { duration: 360, easing: 'cubic-bezier(.16,1,.3,1)' });
      if (a) animate(a, [
        { transform: 'perspective(700px) rotateX(-8deg) translateY(-8px)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    }, true);
  });

  /* 26 — The contact glow orbits the pointer. */
  define('26 contact-glow-orbit', () => {
    onPointer('#contact', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-px', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-py', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-px', '0');
      el.style.setProperty('--fx-py', '0');
    });
  });

  /* 27 — Social icons tip in depth under the pointer. */
  define('27 social-icon-tilt', () => {
    onPointer('.social', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-sx', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-sy', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-sx', '0');
      el.style.setProperty('--fx-sy', '0');
    });
  });

  /* 28 — A soft beam follows the pointer across the footer. */
  define('28 footer-beam', () => {
    onPointer('.footer', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-fx', `${round(((e.clientX - r.left) / r.width) * 100, 1)}%`);
      el.style.setProperty('--fx-fy', `${round(((e.clientY - r.top) / r.height) * 100, 1)}%`);
    }, (el) => {
      el.style.setProperty('--fx-fx', '50%');
      el.style.setProperty('--fx-fy', '20%');
    });
  });

  /* 29 — Case-study chapter headings sit in front of their body copy. */
  define('29 cs-heading-depth', () => {
    onPointer('.cs-chapter-head', (el, e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.style.setProperty('--fx-px', round((e.clientX - r.left) / r.width - 0.5));
      el.style.setProperty('--fx-py', round((e.clientY - r.top) / r.height - 0.5));
    }, (el) => {
      el.style.setProperty('--fx-px', '0');
      el.style.setProperty('--fx-py', '0');
    });
  });

  /* 30 — The theme button icon flips over when the theme changes. */
  define('30 theme-button-flip', () => {
    const btn = $('#theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      btn.classList.remove('fx-flip');
      void btn.offsetWidth;
      btn.classList.add('fx-flip');
      setTimeout(() => btn.classList.remove('fx-flip'), 700);
    });
  });

  /* One observer wakes new content for every effect. */
  if (typeof MutationObserver !== 'undefined') {
    let scheduled = false;
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        for (const scan of scanFns) scan(document.body);
        requestScroll();
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  requestScroll();
  window.Page3D = {
    effects: effects.slice(),
    count: effects.length,
    enabled: true,
    refresh: requestScroll,
  };
})();
