/* The Keeper of the Sky — the hero's living scene.

   A matte, sculpted dragon lives in the clouds behind the name: one wide S-curve across the
   stage, one loop around the name, passing behind some clouds and in front of others. This is
   not a dragon picture — the visitor has found its home.

   Everything is drawn in one 2D canvas from the theme tokens (--keeper-* in base.css, compiled
   from design/tokens.json), so the two themes are the same dragon in two weathers:
     light "Pearl Dawn" — cream clouds lit from below, porcelain body, antique gold, warm amber eyes
     dark  "Moon Ink"   — indigo clouds rimmed by moonlight, slate jade body, moon silver, quiet embers

   Motions (the brief): arrival (clouds part, head emerges, body follows ~2s), idle (a slow
   swimming wave down the spine, drifting whiskers, breathing, an occasional blink), cursor (only
   the head and eyes turn gently to follow), scroll (it rises into the clouds, leaving the tail to
   lead the eye down), theme switch (light sweeps head→tail as dawn turns to night).

   Guardrails: the scene is pointer-transparent so the quick-jumps stay clickable; phones get a
   tighter coil; reduced-motion gets one still, composed pose; the frame loop stops off-screen. */
(function () {
  'use strict';

  const canvas = document.getElementById('keeper-canvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const hero = canvas.closest('.hero');
  const nameEl = document.getElementById('hero-title');

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  /* ---- palette: the theme tokens, read live from the stylesheet ------- */
  const FALLBACK = {
    skyA: '#f6e7dc', skyB: '#bfd3e6', body: '#f4efe8', shade: '#e2d4c2',
    accent: '#c6a15b', eye: '#b4762f', cloud: '#fbf1e4', glow: '#f0d3ac',
  };
  const readPalette = () => {
    const cs = getComputedStyle(document.documentElement);
    const pick = (name, fallback) => (cs.getPropertyValue(name) || '').trim() || fallback;
    return {
      skyA: pick('--keeper-sky-a', FALLBACK.skyA), skyB: pick('--keeper-sky-b', FALLBACK.skyB),
      body: pick('--keeper-body', FALLBACK.body), shade: pick('--keeper-body-shade', FALLBACK.shade),
      accent: pick('--keeper-accent', FALLBACK.accent), eye: pick('--keeper-eye', FALLBACK.eye),
      cloud: pick('--keeper-cloud', FALLBACK.cloud), glow: pick('--keeper-cloud-glow', FALLBACK.glow),
    };
  };
  const rgb = (hex) => {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  let P = readPalette();
  let PR = { ...P };
  Object.keys(P).forEach((k) => { PR[k] = rgb(P[k]); });

  /* ---- seeded noise, so the clouds are random but never jump ---------- */
  const mulberry = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---- geometry: the spine -------------------------------------------

     Unit-space keypoints (fractions of the scene) shaped as the brief: a wide S-curve across the
     screen with one loop around the name anchor. Catmull-Rom through them, resampled to equal
     arc-length steps so the wave and the widths breathe evenly. */
  let spine = [];      // {x, y, tx, ty, s}
  let anchor = { x: 0.5, y: 0.42 };
  let nameBox = { w: 0, h: 0 };

  function measure() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    if (nameEl && nameEl.getBoundingClientRect) {
      const r = nameEl.getBoundingClientRect();
      const c = canvas.getBoundingClientRect();
      if (r.width) {
        nameBox = { w: r.width, h: r.height };
        anchor = { x: (r.left + r.width / 2 - c.left) / w, y: (r.top + r.height / 2 - c.top) / h };
      }
    }
    return { w, h };
  }

  function keypoints(w, h) {
    const compact = w <= 734;
    const coil = compact ? 0.78 : 1;
    const ax = anchor.x * w;
    const ay = anchor.y * h;
    const rx = Math.max(nameBox.w * 0.62, Math.min(w, h) * 0.17, 150) * coil;
    const ry = Math.max(nameBox.h * 1.7, rx * 0.52);
    const pts = [];
    // Head lead-in: just outside the loop, upper-left, drifting in.
    pts.push([ax - rx * 1.42, ay - ry * 0.52], [ax - rx * 1.12, ay - ry * 0.92]);
    // The loop: one full ellipse around the name, slightly open so the head overlaps its own body.
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI * (1.12 - (i / 9) * 2.16);
      pts.push([ax + Math.cos(a) * rx * 1.16, ay + Math.sin(a) * ry * 1.12]);
    }
    // The wide S: out of the loop to the right, down and back across the bottom, tail off-frame.
    pts.push([ax + rx * 1.85, ay + ry * 1.15]);
    pts.push([w * 0.90, h * 0.62], [w * 1.02, h * 0.80], [w * 0.68, h * 0.91], [w * 0.32, h * 0.85], [w * 0.12, h * 0.96], [-w * 0.12, h * 1.04]);
    return pts;
  }

  function buildSpine(w, h) {
    const k = keypoints(w, h);
    const dense = [];
    const steps = 26;
    for (let i = 0; i < k.length - 1; i++) {
      const p0 = k[Math.max(0, i - 1)], p1 = k[i], p2 = k[i + 1], p3 = k[Math.min(k.length - 1, i + 2)];
      for (let j = 0; j < steps; j++) {
        const t = j / steps, t2 = t * t, t3 = t2 * t;
        dense.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    dense.push(k[k.length - 1]);
    // Equal arc-length resample.
    const N = 150;
    const cum = [0];
    for (let i = 1; i < dense.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    }
    const total = cum[cum.length - 1] || 1;
    spine = [];
    let j = 0;
    for (let i = 0; i < N; i++) {
      const target = (i / (N - 1)) * total;
      while (j < cum.length - 2 && cum[j + 1] < target) j++;
      const span = cum[j + 1] - cum[j] || 1;
      const t = (target - cum[j]) / span;
      const x = dense[j][0] + (dense[j + 1][0] - dense[j][0]) * t;
      const y = dense[j][1] + (dense[j + 1][1] - dense[j][1]) * t;
      spine.push({ x, y, tx: 0, ty: 0, s: i / (N - 1) });
    }
    for (let i = 0; i < N; i++) {
      const a = spine[Math.max(0, i - 1)], b = spine[Math.min(N - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      spine[i].tx = (b.x - a.x) / len;
      spine[i].ty = (b.y - a.y) / len;
    }
  }

  /* ---- clouds ---------------------------------------------------------
     Two layers of soft puffs. Back clouds sit under the dragon; front clouds ride over it so the
     body passes in and out of cover. Day: cream, lit from below. Night: indigo, rimmed in silver. */
  const clouds = { back: [], front: [] };
  function buildClouds(w, h) {
    ['back', 'front'].forEach((layer, li) => {
      const rand = mulberry(1337 + li * 91);
      const n = layer === 'back' ? 9 : 6;
      clouds[layer] = [];
      for (let i = 0; i < n; i++) {
        const puffs = [];
        const spread = (0.10 + rand() * 0.10) * Math.max(w, h);
        const size = (layer === 'back' ? 0.055 : 0.075) + rand() * 0.055;
        const count = 6 + Math.floor(rand() * 4);
        for (let p = 0; p < count; p++) {
          puffs.push({ dx: (rand() * 2 - 1) * spread, dy: (rand() * 2 - 1) * spread * 0.32, r: size * (0.55 + rand() * 0.75) });
        }
        clouds[layer].push({
          x: (0.04 + rand() * 0.92) * w,
          y: (layer === 'back' ? 0.10 + rand() * 0.78 : 0.22 + rand() * 0.72) * h,
          scale: (layer === 'back' ? 1 : 1.35) * Math.max(0.8, Math.min(w, h) / 900),
          puffs, drift: rand() * Math.PI * 2, speed: 0.14 + rand() * 0.2,
        });
      }
    });
  }

  function drawCloud(c, t, pal, part) {
    const ox = Math.sin(t * 0.06 * c.speed + c.drift) * 22 - (c.x - part.w / 2) * 0.06 * (1 - part.arrival);
    const oy = Math.cos(t * 0.05 * c.speed + c.drift) * 8;
    const x = c.x + ox;
    const y = c.y + oy;
    const glow = pal.glow;
    // Under-light / moon rim pass first, then the soft body puffs.
    c.puffs.forEach((p) => {
      const px = x + p.dx * c.scale, py = y + p.dy * c.scale, r = p.r * Math.max(w0, h0) * 0.5 * c.scale;
      const g = ctx.createRadialGradient(px, py + r * 0.35, r * 0.1, px, py + r * 0.25, r * 1.15);
      g.addColorStop(0, rgba(glow, 0.34));
      g.addColorStop(1, rgba(glow, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py + r * 0.3, r * 1.1, 0, Math.PI * 2); ctx.fill();
    });
    c.puffs.forEach((p) => {
      const px = x + p.dx * c.scale, py = y + p.dy * c.scale, r = p.r * Math.max(w0, h0) * 0.5 * c.scale;
      const g = ctx.createRadialGradient(px, py - r * 0.2, r * 0.15, px, py, r);
      g.addColorStop(0, rgba(pal.cloud, 0.95));
      g.addColorStop(0.72, rgba(pal.cloud, 0.55));
      g.addColorStop(1, rgba(pal.cloud, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    });
  }

  /* ---- the dragon ------------------------------------------------------
     Body first (one matte path, shaded top to bottom, an accent crest along the spine), then the
     head: skull, snout, brow, antlers, whiskers, mane, and an eye that blinks and follows. */
  function drawDragon(t, pal) {
    const minDim = Math.min(w0, h0);
    const wave = 1.5 + Math.sin(t * 0.32) * 0.5;
    const breath = 1 + Math.sin(t * 0.55) * 0.016;
    const fade = (s) => 1 - scrollP * 0.9 * smooth((0.85 - s) / 0.85);
    const rise = (s) => scrollP * h0 * 0.34 * (0.25 + 0.75 * smooth((1 - s) / 0.9));

    const pts = spine.map((p, i) => {
      const s = p.s;
      const wobble = Math.sin(t * 0.42 - s * 7.2) * wave * minDim * 0.012 * (1 - Math.abs(s - 0.45) * 0.8);
      return {
        x: p.x + (-p.ty) * wobble,
        y: p.y + p.tx * wobble - rise(s),
        tx: p.tx, ty: p.ty, s,
      };
    });

    const widthAt = (s) => minDim * (0.047 * Math.pow(1 - s, 0.82) + 0.004) * breath;
    const visible = (s) => s <= arrival + 0.0001;

    // Body: top edge out, bottom edge back, one matte fill.
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.25 + 0.75 * fade(0.5));
    ctx.beginPath();
    const vis = [];
    for (let i = 0; i < pts.length; i++) {
      if (!visible(pts[i].s)) break;
      vis.push(pts[i]);
    }
    if (vis.length > 2) {
      for (let i = 0; i < vis.length; i++) {
        const w = widthAt(vis[i].s) / 2;
        const nx = -vis[i].ty, ny = vis[i].tx;
        if (i === 0) ctx.moveTo(vis[i].x + nx * w, vis[i].y + ny * w);
        else ctx.lineTo(vis[i].x + nx * w, vis[i].y + ny * w);
      }
      for (let i = vis.length - 1; i >= 0; i--) {
        const w = widthAt(vis[i].s) / 2;
        const nx = -vis[i].ty, ny = vis[i].tx;
        ctx.lineTo(vis[i].x - nx * w, vis[i].y - ny * w);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, anchor.y * h0 - minDim * 0.22, 0, anchor.y * h0 + minDim * 0.4);
      g.addColorStop(0, rgba(pal.body, 1));
      g.addColorStop(1, rgba(pal.shade, 1));
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();

    // Crest (accent) + ridge ticks + under-shadow, drawn along the visible spine.
    ctx.save();
    for (let i = 2; i < pts.length; i++) {
      const s = pts[i].s;
      if (!visible(s)) break;
      const a = fade(s);
      const w = widthAt(s) / 2;
      const nx = -pts[i].ty, ny = pts[i].tx;
      if (i % 2 === 0) {
        ctx.strokeStyle = rgba(pal.accent, 0.5 * a);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x + nx * w * 0.96, pts[i - 1].y + ny * w * 0.96);
        ctx.lineTo(pts[i].x + nx * w * 0.96, pts[i].y + ny * w * 0.96);
        ctx.stroke();
      }
      if (i % 11 === 0) {
        ctx.strokeStyle = rgba(pal.shade, 0.30 * a);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pts[i].x + nx * w * 0.9, pts[i].y + ny * w * 0.9);
        ctx.lineTo(pts[i].x + nx * w * 0.1, pts[i].y + ny * w * 0.1);
        ctx.stroke();
      }
      if (i % 2 === 1) {
        ctx.strokeStyle = rgba(pal.shade, 0.35 * a);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x - nx * w, pts[i - 1].y - ny * w);
        ctx.lineTo(pts[i].x - nx * w, pts[i].y - ny * w);
        ctx.stroke();
      }
    }
    ctx.restore();

    // The head.
    const head = pts[0];
    if (!head || !visible(0)) return;
    const towards = Math.atan2(pointer.y - head.y, pointer.x - head.x);
    const base = Math.atan2(head.ty, head.tx);
    let turn = towards - base;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    const angle = base + Math.max(-0.38, Math.min(0.38, turn * 0.22)) + Math.sin(t * 0.3) * 0.03;

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - scrollP * 0.55);
    ctx.translate(head.x, head.y);
    ctx.rotate(angle);
    const u = minDim / 900; // one drawing unit ≈ this many px

    // Mane: soft tufts sweeping back from the skull.
    for (let i = 0; i < 6; i++) {
      const fan = (i - 2.5) * 0.24;
      const sway = Math.sin(t * 0.5 + i) * 4 * u;
      ctx.strokeStyle = rgba(pal.shade, 0.5);
      ctx.lineWidth = (7 - i * 0.8) * u * 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * u, fan * 26 * u);
      ctx.quadraticCurveTo(-72 * u + sway, fan * 62 * u, -132 * u + sway * 2, fan * 74 * u + 18 * u);
      ctx.stroke();
    }

    // Antlers: two fine branished stems, each with a small tine.
    const antlerSway = Math.sin(t * 0.28) * 3 * u;
    [[-1, -1], [1, -1]].forEach(([side, dir], k) => {
      ctx.strokeStyle = rgba(pal.shade, 0.92);
      ctx.lineWidth = 3.4 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4 * u, side * 12 * u - 10 * u);
      ctx.quadraticCurveTo(18 * u + antlerSway, side * 34 * u - 42 * u, -6 * u + antlerSway * 2, side * 30 * u - 84 * u);
      ctx.stroke();
      ctx.lineWidth = 2.1 * u;
      ctx.beginPath();
      ctx.moveTo(12 * u + antlerSway * 0.5, side * 26 * u - 48 * u);
      ctx.quadraticCurveTo(36 * u + antlerSway, side * 30 * u - 62 * u, 30 * u + antlerSway * 2, side * 26 * u - 82 * u);
      ctx.stroke();
    });

    // Skull + snout: one quiet, sculpted wedge.
    ctx.fillStyle = rgba(pal.body, 1);
    ctx.beginPath();
    ctx.moveTo(-26 * u, -16 * u);
    ctx.quadraticCurveTo(22 * u, -30 * u, 62 * u, -12 * u);
    ctx.quadraticCurveTo(92 * u, -2 * u, 88 * u, 6 * u);
    ctx.quadraticCurveTo(70 * u, 22 * u, 30 * u, 24 * u);
    ctx.quadraticCurveTo(-14 * u, 24 * u, -26 * u, 12 * u);
    ctx.closePath();
    ctx.fill();
    // Jaw shade and brow ridge — matte depth, no gloss.
    ctx.strokeStyle = rgba(pal.shade, 0.55);
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(30 * u, 16 * u);
    ctx.quadraticCurveTo(66 * u, 12 * u, 84 * u, 5 * u);
    ctx.stroke();
    ctx.strokeStyle = rgba(pal.shade, 0.4);
    ctx.lineWidth = 2.6 * u;
    ctx.beginPath();
    ctx.moveTo(22 * u, -18 * u);
    ctx.quadraticCurveTo(44 * u, -22 * u, 56 * u, -12 * u);
    ctx.stroke();

    // Whiskers: long, drifting.
    for (let i = 0; i < 2; i++) {
      const drift = Math.sin(t * 0.5 + i * 1.7) * 10 * u;
      ctx.strokeStyle = rgba(pal.accent, 0.55);
      ctx.lineWidth = 1.2 * u;
      ctx.beginPath();
      ctx.moveTo(74 * u, (i ? 6 : 10) * u);
      ctx.quadraticCurveTo(20 * u + drift, (i ? 34 : 52) * u + drift, -70 * u + drift * 2, (i ? 44 : 74) * u + drift * 1.5);
      ctx.stroke();
    }

    // Eye: almond, iris, pupil, eyelid.
    const lookX = Math.max(-1, Math.min(1, Math.cos(towards - angle))) * 1.6 * u;
    const lookY = Math.max(-1, Math.min(1, Math.sin(towards - angle))) * 1.2 * u;
    const ex = 34 * u, ey = -4 * u;
    ctx.fillStyle = rgba(pal.body, 1);
    ctx.beginPath();
    ctx.ellipse(ex, ey, 11 * u, 7.2 * u, -0.18, 0, Math.PI * 2);
    ctx.fill();
    if (darkMode) {
      ctx.shadowColor = rgba(pal.eye, 0.55);
      ctx.shadowBlur = 10 * u;
    }
    ctx.fillStyle = rgba(pal.eye, 1);
    ctx.beginPath();
    ctx.arc(ex + lookX, ey + lookY, 5.4 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(16,12,10,0.88)';
    ctx.beginPath();
    ctx.arc(ex + lookX * 1.3, ey + lookY * 1.3, 2.2 * u, 0, Math.PI * 2);
    ctx.fill();
    // Blink: a close-and-open lid.
    const lid = Math.sin(Math.min(1, blink) * Math.PI) * 8.4 * u;
    if (lid > 0.2) {
      ctx.fillStyle = rgba(pal.body, 1);
      ctx.beginPath();
      ctx.ellipse(ex, ey - 7.4 * u + lid, 11.4 * u, 8.4 * u, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---- frame loop ------------------------------------------------------ */
  let w0 = 1, h0 = 1, t0 = 0, raf = 0, running = true;
  let arrival = 0, scrollP = 0, blink = 0, nextBlink = 3.2, darkMode = darkQuery.matches;
  const pointer = { x: 0, y: 0, has: false };
  let sweep = null; // {from, to, t}

  function resize() {
    const size = measure();
    w0 = size.w; h0 = size.h;
    if (!pointer.has) { pointer.x = w0 * 0.5; pointer.y = h0 * 0.42; }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w0 * dpr);
    canvas.height = Math.round(h0 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSpine(w0, h0);
    buildClouds(w0, h0);
    if (reduceQuery.matches) frame(0);
  }

  function paletteNow(t) {
    if (!sweep) return PR;
    const k = smooth(Math.min(1, sweep.t));
    const out = {};
    Object.keys(PR).forEach((key) => { out[key] = mix(sweep.from[key], sweep.to[key], k); });
    return out;
  }

  function frame(ms) {
    const t = t0 ? ms / 1000 : 0;
    if (!t0) t0 = ms;
    const pal = paletteNow(t);
    const part = { w: w0, arrival };
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, h0);
    sky.addColorStop(0, rgba(pal.skyA, 1));
    sky.addColorStop(1, rgba(pal.skyB, 1));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w0, h0);
    // The light source: a soft disc where the day/moon sits.
    const sun = ctx.createRadialGradient(w0 * 0.82, h0 * 0.16, 10, w0 * 0.82, h0 * 0.16, Math.max(w0, h0) * 0.5);
    sun.addColorStop(0, rgba(pal.glow, 0.5));
    sun.addColorStop(1, rgba(pal.glow, 0));
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w0, h0);

    clouds.back.forEach((c) => drawCloud(c, t, pal, part));
    drawDragon(t, pal);
    ctx.save();
    ctx.globalAlpha = 0.92;
    clouds.front.forEach((c) => drawCloud(c, t, pal, part));
    ctx.restore();
  }

  function loop(ms) {
    if (!running) return;
    const t = ms / 1000;
    if (!t0) t0 = ms;
    const dt = Math.min(0.05, t - (loop.last || t));
    loop.last = t;
    // Arrival: the clouds part and the body follows the head over ~2s.
    if (arrival < 1) arrival = Math.min(1, arrival + dt / 2);
    // Blink.
    if (t > nextBlink && blink === 0) blink = 0.0001;
    if (blink > 0) {
      blink += dt / 0.16;
      if (blink >= 1) { blink = 0; nextBlink = t + 3.4 + Math.random() * 3.2; }
    }
    if (sweep) {
      sweep.t += dt / 1.15;
      if (sweep.t >= 1) { PR = sweep.to; sweep = null; }
    }
    frame(ms);
    raf = requestAnimationFrame(loop);
  }

  /* ---- guardrails & inputs --------------------------------------------- */
  function start() {
    if (reduceQuery.matches) {
      arrival = 1;
      frame(performance.now());
      return;
    }
    if (!raf && running) raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  window.addEventListener('resize', resize);
  window.addEventListener('scroll', () => {
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    scrollP = Math.max(0, Math.min(1, -r.top / (r.height * 0.85 || 1)));
    if (reduceQuery.matches) frame(performance.now());
  }, { passive: true });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.has = true;
    if (reduceQuery.matches) frame(performance.now());
  }, { passive: true });

  // Theme switch: light sweeps along the body from head to tail as dawn turns to night.
  function onThemeChange() {
    const next = readPalette();
    const nr = {};
    Object.keys(next).forEach((k) => { nr[k] = rgb(next[k]); });
    darkMode = darkQuery.matches || document.documentElement.getAttribute('data-theme') === 'dark';
    if (reduceQuery.matches) {
      P = next; PR = nr; sweep = null;
      frame(performance.now());
      return;
    }
    sweep = { from: { ...PR }, to: nr, t: 0 };
    P = next;
    start();
  }
  new MutationObserver(onThemeChange).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  darkQuery.addEventListener('change', onThemeChange);
  reduceQuery.addEventListener('change', () => { stop(); loop.last = 0; start(); });

  if (window.IntersectionObserver && hero) {
    new IntersectionObserver((entries) => {
      running = entries[0].isIntersecting;
      if (running) { loop.last = 0; start(); } else stop();
    }, { threshold: 0.02 }).observe(hero);
  }

  resize();
  start();
})();
