(() => {
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const TAU = Math.PI * 2;

  function createField(canvas, options = {}) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const opts = {
      count: 52,
      colors: ['#3186ff'],
      minRadius: .7,
      maxRadius: 2.1,
      dotOpacity: .75,
      lineColor: 'rgba(49, 134, 255, 1)',
      lineOpacity: .09,
      linkDistance: 110,
      speed: .18,
      glow: 'rgba(49, 134, 255, .05)',
      pointerEl: canvas.parentElement,
      isPaused: () => false,
      ...options,
    };

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rand = (a, b) => a + Math.random() * (b - a);
    let width = 0;
    let height = 0;
    let particles = [];
    let pointer = null;
    let visible = true;
    let frame = 0;
    let last = 0;
    let reduce = reduceQuery.matches;

    const makeParticle = () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: rand(-opts.speed, opts.speed),
      vy: rand(-opts.speed, opts.speed),
      r: rand(opts.minRadius, opts.maxRadius),
      c: opts.colors[Math.floor(Math.random() * opts.colors.length)],
      k: rand(.35, .9),
      a: 0,
    });

    const reseedAlpha = () => { for (const p of particles) p.a = p.k * opts.dotOpacity; };

    const seed = () => { particles = Array.from({ length: opts.count }, makeParticle); reseedAlpha(); };

    function draw(dt) {
      ctx.clearRect(0, 0, width, height);

      if (pointer) {
        const radius = Math.min(width, height) * .5;
        const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
        g.addColorStop(0, opts.glow);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      const repel = Math.min(150, Math.min(width, height) * .32);
      const repel2 = repel * repel;
      const maxSpeed = opts.speed * 4.2 + .18;

      for (const p of particles) {
        if (dt) {
          if (pointer) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > .01 && d2 < repel2) {
              const d = Math.sqrt(d2);
              const force = (1 - d / repel) * .055;
              p.vx += (dx / d) * force;
              p.vy += (dy / d) * force;
            }
          }
          p.vx *= .994;
          p.vy *= .994;
          const speed = Math.hypot(p.vx, p.vy);
          if (speed > maxSpeed) {
            p.vx = (p.vx / speed) * maxSpeed;
            p.vy = (p.vy / speed) * maxSpeed;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < -6) p.x = width + 6;
          else if (p.x > width + 6) p.x = -6;
          if (p.y < -6) p.y = height + 6;
          else if (p.y > height + 6) p.y = -6;
        }
      }

      if (opts.lineOpacity > 0) {
        const link2 = opts.linkDistance * opts.linkDistance;
        for (let i = 0; i < particles.length; i += 1) {
          const a = particles[i];
          for (let j = i + 1; j < particles.length; j += 1) {
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > link2 || d2 < .01) continue;
            const d = Math.sqrt(d2);
            ctx.globalAlpha = (1 - d / opts.linkDistance) * opts.lineOpacity;
            ctx.strokeStyle = opts.lineColor;
            ctx.lineWidth = .65;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
        if (p.r > 1.7) {
          ctx.globalAlpha = p.a * .22;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.6, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) { last = now; return; }
      if (opts.isPaused()) { last = now; return; }
      const dt = last ? Math.min(2.4, (now - last) / 16.667) : 1;
      last = now;
      draw(dt);
    }

    function start() {
      if (reduce || frame || !visible) return;
      last = 0;
      frame = requestAnimationFrame(loop);
    }

    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.round(canvas.clientWidth || rect.width);
      const h = Math.round(canvas.clientHeight || rect.height);
      if (!w || !h) return;
      if (w === width && h === height) return;
      width = w;
      height = h;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      draw(0);
    }

    const onMove = (e) => {
      if (reduce) return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      pointer = {
        x: (e.clientX - r.left) * (width / r.width),
        y: (e.clientY - r.top) * (height / r.height),
      };
    };
    const onLeave = () => { pointer = null; };

    const target = opts.pointerEl || canvas.parentElement;
    if (target && hoverQuery.matches) {
      target.addEventListener('pointermove', onMove, { passive: true });
      target.addEventListener('pointerleave', onLeave);
    }

    if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(canvas);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) { if (!reduce) start(); }
        else stop();
      }, { threshold: 0 }).observe(canvas);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (visible && !reduce) start();
    });

    reduceQuery.addEventListener?.('change', (e) => {
      reduce = e.matches;
      if (reduce) { stop(); draw(0); }
      else start();
    });

    resize();
    if (reduce) draw(0);
    else start();

    const setPalette = (patch = {}) => {
      if (Array.isArray(patch.colors) && patch.colors.length) {
        opts.colors = patch.colors;
        particles.forEach((p, i) => { p.c = opts.colors[i % opts.colors.length]; });
      }
      if (patch.lineColor) opts.lineColor = patch.lineColor;
      if (patch.glow) opts.glow = patch.glow;
      if (typeof patch.lineOpacity === 'number') opts.lineOpacity = patch.lineOpacity;
      if (typeof patch.dotOpacity === 'number') { opts.dotOpacity = patch.dotOpacity; reseedAlpha(); }
      if (reduce) draw(0);
    };

    return { resize, start, stop, setPalette };
  }

  window.ParticleField = createField;
})();
