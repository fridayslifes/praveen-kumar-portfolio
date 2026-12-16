/* ============================================================================
   Keeper of the Sky — the hero's living scene (three.js)
   ----------------------------------------------------------------------------
   An old, gentle dragon lives in the sky behind the name. This is step 1 of the
   rebuild: a plain tapered tube that proves the movement. One wide S-curve
   across the hero, one loop around the name. A slow wave travels from head to
   tail and grows toward the tail; the head leads and the body follows on
   delay; every rise is preceded by a small dip. Two incommensurate
   frequencies, so the motion never mechanically loops.

   Loaded as an ES module after the text — it never blocks first paint.
   three.js is vendored (no CDN, no build step). The canvas is pointer-
   transparent so the name and quick-jumps stay clickable. The render loop
   pauses when the hero is off-screen, pixel ratio is capped at 1.5, and
   reduced motion (or no WebGL) keeps one still composed pose over the token
   sky.

   Steps to come, per the approved plan: 2 head and face · 3 cel shading and
   both themes · 4 clouds and the overlap with the name · 5 arrival, cursor
   and scroll.
   ============================================================================ */

const THREE_URL = new URL('../vendor/three/three.module.js', import.meta.url).href;

const REDUCED = typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;

const T_STILL = 6.4; // a calm phase of the wave to pose when motion is off

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const val = (name, fallback) => (cs.getPropertyValue(name) || fallback).trim();
  return {
    body: val('--keeper-body', '#f4efe8'),
    shade: val('--keeper-body-shade', '#e2d4c2'),
    skyA: val('--keeper-sky-a', '#f6e7dc'),
    skyB: val('--keeper-sky-b', '#bfd3e6'),
  };
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ---- composition -------------------------------------------------------
   The base curve is drawn in scene pixels: head lead-in from the upper left,
   one ellipse loop around the name, then a wide S across the bottom with the
   tail leaving the frame. On phones the coil tightens so it never covers
   content. The maths mirrors the approved preview exactly. */
function keypoints(w, h, anchor, nameBox) {
  const ax = anchor.x, ay = anchor.y;
  const coil = w <= 734 ? 0.78 : 1;
  const rx = Math.max(nameBox.w * 0.62, Math.min(w, h) * 0.17, 150) * coil;
  const ry = Math.max(nameBox.h * 1.7, rx * 0.52);
  const pts = [];
  pts.push([ax - rx * 1.42, ay - ry * 0.52], [ax - rx * 1.12, ay - ry * 0.92]);
  for (let i = 0; i <= 9; i++) {
    const a = Math.PI * (1.12 - (i / 9) * 2.16);
    pts.push([ax + Math.cos(a) * rx * 1.16, ay + Math.sin(a) * ry * 1.12]);
  }
  pts.push([ax + rx * 1.85, ay + ry * 1.15]);
  pts.push([w * 0.90, h * 0.62], [w * 1.02, h * 0.80], [w * 0.68, h * 0.91],
    [w * 0.32, h * 0.85], [w * 0.12, h * 0.96], [-w * 0.12, h * 1.04]);
  return pts;
}

function buildSpine(w, h, anchor, nameBox) {
  const k = keypoints(w, h, anchor, nameBox);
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
  const N = 150;
  const cum = [0];
  for (let i = 1; i < dense.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const total = cum[cum.length - 1] || 1;
  const spine = [];
  let j = 0;
  for (let i = 0; i < N; i++) {
    const target = (i / (N - 1)) * total;
    while (j < cum.length - 2 && cum[j + 1] < target) j++;
    const span = cum[j + 1] - cum[j] || 1;
    const t = (target - cum[j]) / span;
    spine.push({
      x: dense[j][0] + (dense[j + 1][0] - dense[j][0]) * t,
      y: dense[j][1] + (dense[j + 1][1] - dense[j][1]) * t,
    });
  }
  return spine;
}

/* ---- the swim -----------------------------------------------------------
   The wave: a sine that travels head to tail (phase lags with s), its
   amplitude growing toward the tail so the head stays composed and the tail
   swings. The 2nd harmonic gives each rise its small preceding dip. A second,
   slower sway at an incommensurate rate keeps the motion organic — no loop
   the eye can catch. */
function waveAt(s, t, h) {
  const amp = h * (0.006 + 0.028 * Math.pow(s, 1.35));
  const th = t * 0.42 - s * 7.2;
  const shaped = (Math.sin(th) + 0.22 * Math.sin(2 * th + 0.9)) / 1.22;
  const sway = 0.55 * Math.sin(t * 0.23 - s * 2.1 + 1.7);
  return amp * (shaped + sway);
}

export async function bootKeeperScene(canvas) {
  const host = canvas.closest('.keeper-scene') || canvas.parentElement;
  const title = document.getElementById('hero-title');
  const THREE = await import(THREE_URL);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    // No WebGL: the token sky behind the canvas is already a composed hero.
    canvas.style.display = 'none';
    return null;
  }
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.set(0, 0, (1 / 2) / Math.tan((15 * Math.PI) / 180));

  const pal = readPalette();
  const material = new THREE.MeshStandardMaterial({ color: pal.body, roughness: 0.62, metalness: 0.02 });
  const ambient = new THREE.AmbientLight(0xffffff, 0.62);
  const key = new THREE.DirectionalLight(0xfff2e2, 0.85);
  key.position.set(-0.6, 0.9, 1.2);
  const fill = new THREE.DirectionalLight(0xbfd3e6, 0.28);
  fill.position.set(0.8, -0.4, 0.9);
  scene.add(ambient, key, fill);

  // Preallocated tube geometry: SEG rings of RAD vertices, rebuilt in place.
  const SEG = 140, RAD = 10;
  const positions = new Float32Array(SEG * RAD * 3);
  const indices = [];
  for (let i = 0; i < SEG - 1; i++) {
    for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j, b = i * RAD + ((j + 1) % RAD);
      const c = (i + 1) * RAD + j, d = (i + 1) * RAD + ((j + 1) % RAD);
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const tube = new THREE.Mesh(geometry, material);
  scene.add(tube);

  // The head arrives in step 2. Until then the tube is capped by a plain ball.
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), material);
  scene.add(cap);

  let spine = [];
  let m = null;

  function measure() {
    const r = host.getBoundingClientRect();
    const t = title ? title.getBoundingClientRect()
      : { left: r.width * 0.28, top: r.height * 0.30, width: r.width * 0.44, height: r.height * 0.16 };
    m = {
      w: r.width,
      h: r.height,
      anchor: { x: t.left + t.width / 2 - r.left, y: t.top + t.height / 2 - r.top },
      nameBox: { w: t.width, h: t.height },
    };
    spine = buildSpine(m.w, m.h, m.anchor, m.nameBox);
    camera.aspect = m.w / m.h;
    camera.updateProjectionMatrix();
    renderer.setSize(m.w, m.h, false);
  }

  const toWorld = (px, py) => [(px - m.w / 2) / m.h, -(py - m.h / 2) / m.h];

  function sampleSpine(u) {
    const f = u * (spine.length - 1);
    const i = Math.min(spine.length - 2, Math.floor(f));
    const t = f - i;
    return {
      x: spine[i].x + (spine[i + 1].x - spine[i].x) * t,
      y: spine[i].y + (spine[i + 1].y - spine[i].y) * t,
    };
  }

  function updateTube(t) {
    const bodyR = Math.min(m.w, m.h) * 0.045;
    const ring = new Float32Array(3);
    for (let i = 0; i < SEG; i++) {
      const s = i / (SEG - 1);
      const p = sampleSpine(s);
      // In-plane normal from the tangent, so the wave displaces sideways.
      const pA = sampleSpine(Math.max(0, s - 0.012));
      const pB = sampleSpine(Math.min(1, s + 0.012));
      let tx = pB.x - pA.x, ty = pB.y - pA.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len; ty /= len;
      const off = waveAt(s, t, m.h);
      const cx = p.x - ty * off, cy = p.y + tx * off;
      const r = bodyR * (1 - 0.62 * smoothstep(0.55, 1, s)) * (0.985 + 0.03 * Math.sin(t * 0.31 - s * 1.6));
      const [wx, wy] = toWorld(cx, cy);
      const wr = r / m.h;
      for (let j = 0; j < RAD; j++) {
        const a = (j / RAD) * Math.PI * 2;
        const nx = -ty * Math.cos(a), ny = tx * Math.cos(a);
        ring[0] = wx + nx * wr;
        ring[1] = wy + ny * wr;
        ring[2] = Math.sin(a) * wr;
        const o = (i * RAD + j) * 3;
        positions[o] = ring[0];
        positions[o + 1] = ring[1];
        positions[o + 2] = ring[2];
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    const head = sampleSpine(0);
    const [hx, hy] = toWorld(head.x - ty0() * waveAt(0, t, m.h), head.y + tx0() * waveAt(0, t, m.h));
    cap.position.set(hx, hy, 0);
    cap.scale.setScalar((bodyR * 1.28) / m.h);
    // tiny helpers that reuse the first segment's tangent for the head ball
    function tx0() { const a = sampleSpine(0), b = sampleSpine(0.012); const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return (b.x - a.x) / l; }
    function ty0() { const a = sampleSpine(0), b = sampleSpine(0.012); const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return (b.y - a.y) / l; }
  }

  // -- loop, pause and lifecycle ------------------------------------------
  let raf = 0;
  let running = false;
  let t0 = 0;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = now;
    updateTube((now - t0) / 1000);
    renderer.render(scene, camera);
  }

  function start() {
    if (running || REDUCED) return;
    running = true;
    t0 = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  measure();
  if (REDUCED) {
    updateTube(T_STILL);
    renderer.render(scene, camera);
  } else {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) start();
      else stop();
    }, { threshold: 0 });
    io.observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  let resizeQueued = false;
  window.addEventListener('resize', () => {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      measure();
      if (REDUCED) { updateTube(T_STILL); renderer.render(scene, camera); }
    });
  });

  // Theme change: the token sky repaints itself (CSS), the body follows here.
  new MutationObserver(() => {
    const p = readPalette();
    material.color.set(p.body);
    if (REDUCED) { updateTube(T_STILL); renderer.render(scene, camera); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return { renderer, scene, camera, material };
}

// Auto-boot when the hero is on the page; safe to import without a DOM.
if (typeof document !== 'undefined' && typeof requestAnimationFrame === 'function') {
  const c = document.getElementById('keeper-canvas');
  if (c) {
    const ready = () => { bootKeeperScene(c); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
    else ready();
  }
}
