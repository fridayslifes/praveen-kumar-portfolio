/* ============================================================================
   Keeper of the Sky — the hero's living scene (three.js)
   ----------------------------------------------------------------------------
   An old, gentle dragon lives in the sky behind the name. It swims the way a
   whale moves through deep water — or the way an eastern dragon soars the way
   a serpent swims.

   THE DESIGN LANGUAGE (from how anime and manga actually draw these creatures
   — Haku in Spirited Away above all): a canine, kind face studied from dog
   skulls, never a reptile; a soft mane of flowing hair down the crown, cheeks,
   chin and spine; small elegant antlers with one tine; very long tendril
   whiskers; fox-like ears; a contrasting underbelly; a fur tuft at the tail;
   a long lean body. Bold simple shapes, cel shading in three strong tones, a
   thin clean outline, a soft rim light.

   DEPTH: the curve weaves in z — the head drifts near, the loop coils, the
   tail dives away — and cloud layers sit at different depths, so the body
   passes behind some clouds and in front of others. The camera parallaxes
   gently with the cursor. That is what makes it read as a place in 3D.

   ALIVE: the wave travels head to tail and grows toward the tail with its
   small preceding dip; a slow pulse of extra life travels down the body every
   so often; the ribcage breathes; the eyes track the cursor before the head
   turns; idle glances look around on their own; ears flick; the lids blink
   irregularly, sometimes twice.

   Loaded as an ES module after the text. three.js is vendored (no CDN, no
   build step). The canvas is pointer-transparent so the name and quick-jumps
   stay clickable; the render loop pauses off-screen; pixel ratio is capped at
   1.5; reduced motion (or no WebGL) keeps one still composed pose over the
   token sky.
   ============================================================================ */

const THREE_URL = new URL('../vendor/three/three.module.js', import.meta.url).href;
const GSAP_URL = new URL('../vendor/gsap/gsap-core.js', import.meta.url).href;

const REDUCED = typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;

const T_STILL = 6.4; // a calm phase of the wave to pose when motion is off

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const val = (name, fallback) => (cs.getPropertyValue(name) || fallback).trim();
  return {
    body: val('--keeper-body', '#f4efe8'),
    shade: val('--keeper-body-shade', '#e2d4c2'),
    accent: val('--keeper-accent', '#c6a15b'),
    eye: val('--keeper-eye', '#b4762f'),
    cloud: val('--keeper-cloud', '#fbf1e4'),
    cloudGlow: val('--keeper-cloud-glow', '#f0d3ac'),
    skyA: val('--keeper-sky-a', '#f6e7dc'),
    skyB: val('--keeper-sky-b', '#bfd3e6'),
  };
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ---- composition -------------------------------------------------------
   Head lead-in from the upper left, one ellipse loop around the name, then a
   wide S across the bottom with the tail leaving the frame. The keypoints
   carry z: the head drifts near the camera, the loop coils through depth, the
   tail dives away — the 3D weave. Phones coil tighter. */
function keypoints(w, h, anchor, nameBox) {
  const ax = anchor.x, ay = anchor.y;
  const coil = w <= 734 ? 0.78 : 1;
  const rx = Math.max(nameBox.w * 0.62, Math.min(w, h) * 0.17, 150) * coil;
  const ry = Math.max(nameBox.h * 1.7, rx * 0.52);
  const pts = [];
  pts.push([ax - rx * 1.42, ay - ry * 0.52, 0.16], [ax - rx * 1.12, ay - ry * 0.92, 0.12]);
  for (let i = 0; i <= 9; i++) {
    const a = Math.PI * (1.12 - (i / 9) * 2.16);
    pts.push([ax + Math.cos(a) * rx * 1.16, ay + Math.sin(a) * ry * 1.12,
      0.08 * Math.cos(a + 0.6) - 0.02]);
  }
  pts.push([ax + rx * 1.85, ay + ry * 1.15, -0.10]);
  pts.push([w * 0.90, h * 0.62, -0.18], [w * 1.02, h * 0.80, -0.30], [w * 0.68, h * 0.91, -0.38],
    [w * 0.32, h * 0.85, -0.30], [w * 0.12, h * 0.96, -0.18], [-w * 0.12, h * 1.04, -0.10]);
  return pts;
}

function buildSpine(w, h, anchor, nameBox) {
  const k = keypoints(w, h, anchor, nameBox);
  const dense = [];
  const steps = 26;
  const cr = (arr, i, j, comp) => {
    const p0 = arr[Math.max(0, i - 1)][comp], p1 = arr[i][comp], p2 = arr[i + 1][comp], p3 = arr[Math.min(arr.length - 1, i + 2)][comp];
    const t = j / steps, t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  };
  for (let i = 0; i < k.length - 1; i++) {
    for (let j = 0; j < steps; j++) {
      dense.push([cr(k, i, j, 0), cr(k, i, j, 1), cr(k, i, j, 2)]);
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
      z: dense[j][2] + (dense[j + 1][2] - dense[j][2]) * t,
    });
  }
  return spine;
}

/* ---- the swim -----------------------------------------------------------
   The wave travels head to tail (phase lags with s), amplitude growing toward
   the tail so the head stays composed and the tail swings. The 2nd harmonic
   gives each rise its small preceding dip. A slower, incommensurate sway keeps
   the motion organic. And every so often a slow pulse of extra life travels
   down the whole body — the whale's breath through the spine. */
function waveAt(s, t, h) {
  const amp = h * (0.006 + 0.028 * Math.pow(s, 1.35));
  const th = t * 0.42 - s * 7.2;
  const shaped = (Math.sin(th) + 0.22 * Math.sin(2 * th + 0.9)) / 1.22;
  const sway = 0.55 * Math.sin(t * 0.23 - s * 2.1 + 1.7);
  const pulsePos = ((t * 0.11) % 1) * 1.5 - 0.25;
  const pulse = 0.55 * Math.exp(-Math.pow((s - pulsePos) * 4.2, 2));
  return amp * (shaped + sway + pulse);
}

/* ---- the sakuga layer ---------------------------------------------------
   The quality goal is One Piece fight animation, and its grammar is known:
   long holds punctuated by rapid flurries; smear ghosts and speed lines on
   separate layers instead of redrawing everything; impact frames that flash
   for a split second; auras pulsing on their own timing cycle; animated
   zoom-ins where the camera pushes in while the figure keeps moving.

   MO carries the motion state; tW is the wave's own clock, which speeds up
   during a flurry. The keeper is gentle — the flurry is a joyful display for
   the guest, never an attack. */
const MO = {
  speed: 1, speedT: 1,
  amp: 1, ampT: 1,
  smear: 0, smearT: 0,
  trail: 0.25, trailT: 0.25,
  lines: 0, linesT: 0,
};
let tW = 0;

/* ---- helpers ---------------------------------------------------------- */
function ellipticalTube(THREE, points, profile, radSeg = 12, smooth = 22) {
  const dense = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    for (let j = 0; j < smooth; j++) {
      const t = j / smooth, t2 = t * t, t3 = t2 * t;
      dense.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  dense.push(points[points.length - 1]);
  const seg = dense.length;
  const positions = new Float32Array(seg * radSeg * 3);
  const indices = [];
  for (let i = 0; i < seg; i++) {
    const u = i / (seg - 1);
    const a = dense[Math.max(0, i - 1)], b = dense[Math.min(seg - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    const [rx, ry] = profile(u);
    for (let j = 0; j < radSeg; j++) {
      const ang = (j / radSeg) * Math.PI * 2;
      const o = (i * radSeg + j) * 3;
      positions[o] = dense[i][0] - ty * Math.cos(ang) * rx;
      positions[o + 1] = dense[i][1] + tx * Math.cos(ang) * rx;
      positions[o + 2] = Math.sin(ang) * ry;
    }
  }
  for (let i = 0; i < seg - 1; i++) {
    for (let j = 0; j < radSeg; j++) {
      const a = i * radSeg + j, b = i * radSeg + ((j + 1) % radSeg);
      const c = (i + 1) * radSeg + j, d = (i + 1) * radSeg + ((j + 1) % radSeg);
      indices.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// The cel ramp: three strong tones (occlusion, shade, light).
function toonRamp(THREE) {
  const data = new Uint8Array([
    118, 118, 118, 255,
    196, 196, 196, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function makePuffTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const puff = (x, y, r) => {
    const grad = g.createRadialGradient(x, y, r * 0.12, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.52)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  puff(128, 150, 78);
  puff(78, 132, 56);
  puff(180, 130, 58);
  puff(110, 98, 52);
  puff(158, 102, 48);
  puff(128, 128, 92);
  return new THREE.CanvasTexture(c);
}

export async function bootKeeperScene(canvas) {
  const host = canvas.closest('.keeper-scene') || canvas.parentElement;
  const title = document.getElementById('hero-title');
  let THREE;
  try {
    THREE = await import(THREE_URL);
  } catch (e) {
    // three.js unavailable — same graceful sky as no WebGL.
    canvas.style.display = 'none';
    return null;
  }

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
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
  camera.position.set(0, 0, (1 / 2) / Math.tan((19 * Math.PI) / 180));

  const pal = readPalette();
  const ramp = toonRamp(THREE);

  // Cel shading in three strong tones. The body carries its underbelly and
  // its shadow side as vertex colours (the Haku cue + real volume).
  const material = new THREE.MeshToonMaterial({ color: pal.body, gradientMap: ramp, vertexColors: true });
  const flatBody = new THREE.MeshToonMaterial({ color: pal.body, gradientMap: ramp });
  const maneMat = new THREE.MeshToonMaterial({ color: pal.accent, gradientMap: ramp });
  const accentMat = new THREE.MeshToonMaterial({ color: pal.accent, gradientMap: ramp });
  const eyeMat = new THREE.MeshToonMaterial({ color: pal.eye, gradientMap: ramp });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x241a12 });
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2c2318, side: THREE.BackSide });
  const ambient = new THREE.AmbientLight(0xffffff, 0.52);
  const key = new THREE.DirectionalLight(0xfff2e2, 0.9);
  key.position.set(-0.6, 0.9, 1.2);
  const fill = new THREE.DirectionalLight(0xbfd3e6, 0.22);
  fill.position.set(0.8, -0.4, 0.9);
  const rim = new THREE.DirectionalLight(0xffffff, 0.62); // the soft rim light
  rim.position.set(0.2, 0.6, -1.5);
  scene.add(ambient, key, fill, rim);

  /* ---- the directed camera ----------------------------------------------
     Shots are directed with GSAP — the vendored animation library, its first
     real job in this scene. Hard cuts between angles inside a flurry, animated
     zoom-ins within each cut (the Sakuga U.T.), and a reset to wide before the
     finishing beat. The shot list lives in docs/shot-direction.md. */
  const BASE_Z = (1 / 2) / Math.tan((19 * Math.PI) / 180);
  const camState = { x: 0, y: 0, z: BASE_Z, fov: 38, roll: 0, tx: 0, ty: 0 };
  let gsap = null;
  try { ({ gsap } = await import(GSAP_URL)); } catch (e) { gsap = null; }
  let camTween = null;
  const camTimers = [];
  function clearShot() {
    if (camTween && camTween.kill) camTween.kill();
    camTween = null;
    while (camTimers.length) {
      const c = camTimers.pop();
      if (c && c.kill) c.kill();
    }
  }
  function cutTo(shot) { // the hard cut
    if (!gsap) { Object.assign(camState, shot); return; }
    gsap.set(camState, shot);
  }
  function moveShot(to) { // the animated zoom-in inside a shot
    if (!gsap) { Object.assign(camState, to); return; }
    if (camTween && camTween.kill) camTween.kill();
    camTween = gsap.to(camState, to);
  }
  function later(delay, fn) {
    if (!gsap) return;
    camTimers.push(gsap.delayedCall(delay, fn));
  }

  // -- the body: one lean tube, thin outline underneath, belly and shade ----
  const SEG = 140, RAD = 12;
  const positions = new Float32Array(SEG * RAD * 3);
  const colors = new Float32Array(SEG * RAD * 3);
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
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  scene.add(new THREE.Mesh(geometry, material));

  const outPositions = new Float32Array(SEG * RAD * 3);
  const outGeometry = new THREE.BufferGeometry();
  outGeometry.setAttribute('position', new THREE.BufferAttribute(outPositions, 3));
  outGeometry.setIndex(indices);
  scene.add(new THREE.Mesh(outGeometry, outlineMat));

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
    paintBelly();
  }

  const toWorld = (px, py) => [(px - m.w / 2) / m.h, -(py - m.h / 2) / m.h];

  function sampleSpine(u) {
    const f = Math.min(1, Math.max(0, u)) * (spine.length - 1);
    const i = Math.min(spine.length - 2, Math.floor(f));
    const t = f - i;
    return {
      x: spine[i].x + (spine[i + 1].x - spine[i].x) * t,
      y: spine[i].y + (spine[i + 1].y - spine[i].y) * t,
      z: spine[i].z + (spine[i + 1].z - spine[i].z) * t,
    };
  }

  function framePoint(s, t, lag = 0) {
    const p = sampleSpine(s);
    const pA = sampleSpine(s - 0.012);
    const pB = sampleSpine(s + 0.012);
    let tx = pB.x - pA.x, ty = pB.y - pA.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    // The wave runs on its own clock (tW) so a flurry can speed it up; the
    // smear stretches the silhouette along its velocity, Gatling-gust style.
    const off = waveAt(s, tW - lag, m.h) * MO.amp;
    const vel = (waveAt(s, tW - lag + 0.02, m.h) - waveAt(s, tW - lag, m.h)) / 0.02;
    const smear = vel * 0.012 * MO.smear;
    return {
      x: p.x - ty * off + tx * smear, y: p.y + tx * off + ty * smear,
      z: p.z + off / m.h * 0.55,
      tx, ty,
      angle: Math.atan2(ty, tx),
      r: Math.min(m.w, m.h) * 0.043 * (1 - 0.62 * smoothstep(0.55, 1, s))
        * (1 + 0.16 * (1 - smoothstep(0, 0.15, s)))
        * (0.985 + 0.03 * Math.sin(t * 0.31 - s * 1.6)),
    };
  }

  // Three tones painted into the body: light on top, shade on the shadow side
  // of the key light, and the pale belly below. Painted against the base curve.
  function paintBelly() {
    const body = new THREE.Color(pal.body);
    const shade = new THREE.Color(pal.shade);
    const mix = new THREE.Color();
    const lightY = 0.72, lightX = -0.55; // matches the key light's direction
    for (let i = 0; i < SEG; i++) {
      const s = i / (SEG - 1);
      const pA = sampleSpine(s - 0.012);
      const pB = sampleSpine(s + 0.012);
      let tx = pB.x - pA.x, ty = pB.y - pA.y;
      const l = Math.hypot(tx, ty) || 1;
      tx /= l; ty /= l;
      for (let j = 0; j < RAD; j++) {
        const ang = (j / RAD) * Math.PI * 2;
        const nx = -ty * Math.cos(ang), ny = tx * Math.cos(ang);
        const belly = Math.pow(Math.max(0, 0.5 - ny * 0.5), 1.4);
        const shadow = Math.max(0, -(nx * lightX + ny * lightY)) * 0.55;
        mix.copy(body).lerp(shade, Math.min(1, belly * 1.15 + shadow));
        const o = (i * RAD + j) * 3;
        colors[o] = mix.r; colors[o + 1] = mix.g; colors[o + 2] = mix.b;
      }
    }
    geometry.attributes.color.needsUpdate = true;
  }

  function updateTube(t) {
    if (REDUCED) tW = T_STILL;
    for (let i = 0; i < SEG; i++) {
      const s = i / (SEG - 1);
      const f = framePoint(s, t);
      const [wx, wy] = toWorld(f.x, f.y);
      const wr = f.r / m.h;
      for (let j = 0; j < RAD; j++) {
        const a = (j / RAD) * Math.PI * 2;
        const nx = -f.ty * Math.cos(a), ny = f.tx * Math.cos(a);
        const o = (i * RAD + j) * 3;
        positions[o] = wx + nx * wr;
        positions[o + 1] = wy + ny * wr;
        positions[o + 2] = f.z + Math.sin(a) * wr;
        outPositions[o] = wx + nx * wr * 1.045;
        outPositions[o + 1] = wy + ny * wr * 1.045;
        outPositions[o + 2] = f.z + Math.sin(a) * wr * 1.045;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    outGeometry.attributes.position.needsUpdate = true;
  }

  /* ---- the head ---------------------------------------------------------
     A canine face — the Ghibli lesson: they studied dog skulls for the jaw.
     Smooth flowing forms (no primitive seams): one elliptical skull-and-snout
     tube, a smaller jaw tube beneath, brow, big readable eyes with lids and a
     catchlight, fox-like ears, small elegant antlers, very long whiskers. */
  const head = new THREE.Group();
  const headParts = {};
  {
    const skullGeo = ellipticalTube(THREE, [
      [-0.62, 0.06], [-0.30, 0.16], [0.06, 0.13], [0.42, 0.02], [0.74, -0.05], [1.02, -0.075],
    ], (u) => {
      const r = 0.30 - 0.185 * smoothstep(0.28, 1, u);
      return [r, r * (0.92 - 0.12 * smoothstep(0.5, 1, u))];
    });
    const skull = new THREE.Mesh(skullGeo, flatBody);
    const skullOutline = new THREE.Mesh(skullGeo, outlineMat);
    skullOutline.scale.setScalar(1.045);
    head.add(skullOutline, skull);

    const jawGeo = ellipticalTube(THREE, [
      [0.02, -0.14], [0.38, -0.185], [0.72, -0.15], [0.92, -0.10],
    ], (u) => [0.155 - 0.085 * u, 0.13 - 0.06 * u], 10, 14);
    const jaw = new THREE.Mesh(jawGeo, flatBody);
    jaw.position.y = -0.015;
    head.add(jaw);

    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), pupilMat);
      nostril.position.set(0.955, -0.045, 0.062 * side);
      head.add(nostril);
    }

    for (const side of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), flatBody);
      brow.position.set(0.34, 0.155, 0.185 * side);
      brow.scale.set(1.5, 0.5, 0.75);
      head.add(brow);
    }

    // Eyes: large, almond, with catchlights; the pupils track the guest.
    headParts.eyes = [];
    headParts.pupils = [];
    headParts.lids = [];
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), eyeMat);
      eye.position.set(0.375, 0.055, 0.205 * side);
      eye.scale.set(1.18, 1, 0.9);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), pupilMat);
      pupil.position.set(0.075, 0.012, 0.012 * side);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.position.set(0.105, 0.062, 0.045 * side);
      eye.add(pupil, glint);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.128, 16, 12), flatBody);
      lid.position.copy(eye.position);
      lid.rotation.x = -0.92;
      lid.scale.set(1.18, 1, 0.9);
      head.add(eye, lid);
      headParts.eyes.push(eye);
      headParts.pupils.push(pupil);
      headParts.lids.push(lid);
    }

    // Fox-like ears — the Haku cue.
    headParts.ears = [];
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.30, 8), flatBody);
      ear.position.set(-0.12, 0.36, 0.20 * side);
      ear.rotation.set(-0.35 * side, 0, -0.45);
      ear.scale.set(1, 1, 0.45);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), maneMat);
      inner.position.copy(ear.position);
      inner.rotation.copy(ear.rotation);
      inner.position.y += 0.015;
      inner.scale.set(1, 1, 0.3);
      head.add(ear, inner);
      headParts.ears.push(ear);
    }

    // Antlers: small, elegant, one tine — "not yet fully pronged out".
    headParts.antlers = [];
    for (const side of [-1, 1]) {
      const antler = new THREE.Group();
      const main = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, 0.30, 0.13 * side),
        new THREE.Vector3(-0.22, 0.47, 0.21 * side),
        new THREE.Vector3(-0.50, 0.56, 0.30 * side),
        new THREE.Vector3(-0.74, 0.55, 0.38 * side),
      ]);
      antler.add(new THREE.Mesh(new THREE.TubeGeometry(main, 16, 0.020, 7), accentMat));
      const tine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, 0.47, 0.21 * side),
        new THREE.Vector3(-0.30, 0.62, 0.12 * side),
        new THREE.Vector3(-0.36, 0.72, 0.05 * side),
      ]);
      antler.add(new THREE.Mesh(new THREE.TubeGeometry(tine, 8, 0.013, 6), accentMat));
      head.add(antler);
      headParts.antlers.push(antler);
    }

    // Whiskers: very long tendril barbels, drifting.
    headParts.whiskers = [];
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.88, -0.055, 0.085 * side),
        new THREE.Vector3(1.24, -0.20, 0.34 * side),
        new THREE.Vector3(1.44, -0.02, 0.72 * side),
        new THREE.Vector3(1.34, 0.28, 1.08 * side),
      ]);
      const whisker = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.0095, 6), accentMat);
      head.add(whisker);
      headParts.whiskers.push(whisker);
    }

    // The mane: soft flowing hair — crown, cheeks, chin.
    headParts.mane = [];
    const locks = [
      [0.10, 0.30, 0, -1.15, 0.62], [0.00, 0.34, 0.11, -1.30, 0.72], [0.00, 0.34, -0.11, -1.30, 0.72],
      [-0.16, 0.27, 0.19, -1.55, 0.80], [-0.16, 0.27, -0.19, -1.55, 0.80],
      [-0.30, 0.16, 0.24, -1.85, 0.72], [-0.30, 0.16, -0.24, -1.85, 0.72],
      [0.30, -0.16, 0.16, -1.25, 0.52], [0.30, -0.16, -0.16, -1.25, 0.52],
      [-0.18, -0.16, 0, -1.9, 0.66],
    ];
    for (const [x, y, z, dir, len] of locks) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(x + Math.cos(dir) * len * 0.45, y + Math.sin(dir) * len * 0.45, z * 1.35),
        new THREE.Vector3(x + Math.cos(dir) * len, y + Math.sin(dir) * len, z * 1.7),
      ]);
      const lock = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.030, 6), maneMat);
      lock.scale.set(1, 1, 0.6);
      head.add(lock);
      headParts.mane.push(lock);
    }
  }
  scene.add(head);

  /* ---- ridge, legs, tail tuft ------------------------------------------ */
  const fins = [];
  for (let i = 0; i < 11; i++) {
    const s = 0.11 + (i / 10) * 0.81;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.30, 1, 5), maneMat);
    fin.scale.set(1, 1, 0.14);
    fins.push({ mesh: fin, s, lag: 0.22 + i * 0.055, size: 1 - 0.55 * smoothstep(0.5, 1, s) });
    scene.add(fin);
  }

  const limbs = [];
  for (const [s, side] of [[0.13, 1], [0.13, -1], [0.60, 1], [0.60, -1]]) {
    const leg = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.28, 8), flatBody);
    upper.position.y = -0.14;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), flatBody);
    foot.position.y = -0.29;
    leg.add(upper, foot);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.085, 6), accentMat);
      claw.position.set(0.052, -0.315, 0.03 * c);
      claw.rotation.z = -Math.PI / 2 + 0.5;
      leg.add(claw);
    }
    limbs.push({ mesh: leg, s, side, lag: 0.34 + s * 0.3 });
    scene.add(leg);
  }

  const tailFan = [];
  for (const [s, tilt] of [[0.955, 0.5], [0.955, -0.5], [0.985, 0.16], [0.985, -0.16], [1.0, 0]]) {
    const strand = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.15, 5), maneMat);
    strand.scale.set(1, 1, 0.12);
    tailFan.push({ mesh: strand, s, tilt, lag: 0.9 });
    scene.add(strand);
  }

  /* ---- clouds at depths -------------------------------------------------
     Three layers of soft matte puffs at different z: the body passes behind
     some clouds and in front of others. This is where the 3D lives. */
  const puffTex = makePuffTexture(THREE);
  const clouds = [];
  {
    const rand = (() => { let s = 77712; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
    const layers = [
      { z: -0.55, n: 6, scale: 0.62, opacity: 0.62, speed: 0.0075 },
      { z: -0.12, n: 5, scale: 0.42, opacity: 0.78, speed: 0.012 },
      { z: 0.38, n: 3, scale: 0.30, opacity: 0.9, speed: 0.019 },
    ];
    for (const layer of layers) {
      for (let i = 0; i < layer.n; i++) {
        const mat = new THREE.SpriteMaterial({
          map: puffTex, color: pal.cloud, transparent: true,
          opacity: layer.opacity, depthWrite: false,
        });
        const spr = new THREE.Sprite(mat);
        const x = (rand() * 2 - 1) * 1.5;
        const y = -0.62 + rand() * 1.24;
        spr.position.set(x, y, layer.z);
        const k = layer.scale * (0.72 + rand() * 0.55);
        spr.scale.set(k * 1.9, k, 1);
        clouds.push({ spr, speed: layer.speed * (0.7 + rand() * 0.6), bob: rand() * Math.PI * 2, baseY: y, x0: x });
        scene.add(spr);
      }
    }
  }

  /* ---- the aura --------------------------------------------------------- */
  function makeGlowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }
  const glowTex = makeGlowTexture();
  const glowMat = (op) => new THREE.SpriteMaterial({
    map: glowTex, color: pal.accent, transparent: true, opacity: op,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const bodyGlows = [];
  for (const s of [0.06, 0.24, 0.46, 0.68, 0.88]) {
    const spr = new THREE.Sprite(glowMat(0.13));
    bodyGlows.push({ spr, s });
    scene.add(spr);
  }
  const headHalo = new THREE.Sprite(glowMat(0.20));
  scene.add(headHalo);
  const nameHalo = new THREE.Sprite(glowMat(0.14));
  scene.add(nameHalo);

  const DUST = 130;
  const dustPos = new Float32Array(DUST * 3);
  const dustSeed = new Float32Array(DUST * 2);
  {
    const rand = (() => { let s = 20261216; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] = (rand() * 2 - 1) * 1.4;
      dustPos[i * 3 + 1] = (rand() * 2 - 1) * 0.75;
      dustPos[i * 3 + 2] = -0.35 + rand() * 0.85;
      dustSeed[i * 2] = rand() * Math.PI * 2;
      dustSeed[i * 2 + 1] = 0.008 + rand() * 0.016;
    }
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    size: 0.011, map: glowTex, color: pal.accent, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  scene.add(dust);

  /* ---- sakuga FX pools --------------------------------------------------
     Ghost afterimages (three delayed copies of the body), speed lines on
     their own layer, haki-style aura bolts on their own timing cycle, and
     the impact frame's shock ring and full-screen flash. */
  const GHOSTS = 3;
  const ghostMats = [];
  const ghostGeo = [];
  const ghostPos = [];
  for (let g = 0; g < GHOSTS; g++) {
    const arr = new Float32Array(SEG * RAD * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      color: pal.accent, transparent: true, opacity: 0.05,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    scene.add(new THREE.Mesh(geo, mat));
    ghostMats.push(mat);
    ghostGeo.push(geo);
    ghostPos.push(arr);
  }
  function updateGhosts() {
    for (let g = 0; g < GHOSTS; g++) {
      const lag = 0.055 * (g + 1);
      const arr = ghostPos[g];
      for (let i = 0; i < SEG; i++) {
        const s = i / (SEG - 1);
        const f = framePoint(s, 0, lag);
        const [wx, wy] = toWorld(f.x, f.y);
        const wr = (f.r / m.h) * (1.02 + g * 0.02);
        for (let j = 0; j < RAD; j++) {
          const a = (j / RAD) * Math.PI * 2;
          const o = (i * RAD + j) * 3;
          arr[o] = wx - f.ty * Math.cos(a) * wr;
          arr[o + 1] = wy + f.tx * Math.cos(a) * wr;
          arr[o + 2] = f.z + Math.sin(a) * wr;
        }
      }
      ghostGeo[g].attributes.position.needsUpdate = true;
      ghostMats[g].opacity = 0.035 + MO.trail * (0.24 - g * 0.06);
    }
  }

  // Speed lines: streaks along the motion, on their own layer.
  const LINES = 48;
  const linePos = new Float32Array(LINES * 6);
  const lineSeeds = new Float32Array(LINES * 2);
  {
    const rand = (() => { let s = 424242; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
    for (let i = 0; i < LINES; i++) {
      lineSeeds[i * 2] = rand();           // s along the body
      lineSeeds[i * 2 + 1] = 0.5 + rand(); // length factor
    }
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  scene.add(new THREE.LineSegments(lineGeo, lineMat));
  function updateSpeedLines() {
    lineMat.opacity = MO.lines * 0.42;
    if (MO.lines < 0.02) return;
    for (let i = 0; i < LINES; i++) {
      const s = lineSeeds[i * 2];
      const f = framePoint(s, 0);
      const [x, y] = toWorld(f.x, f.y);
      const len = (0.05 + 0.09 * lineSeeds[i * 2 + 1]) * MO.lines;
      const o = i * 6;
      linePos[o] = x - f.tx * len;
      linePos[o + 1] = y - f.ty * len;
      linePos[o + 2] = f.z - 0.05;
      linePos[o + 3] = x + f.tx * len * 0.35;
      linePos[o + 4] = y + f.ty * len * 0.35;
      linePos[o + 5] = f.z - 0.05;
    }
    lineGeo.attributes.position.needsUpdate = true;
  }

  // Aura bolts: haki-style lightning on its own timing cycle.
  const BOLTS = 16, BOLT_SEGS = 5;
  const boltPos = new Float32Array(BOLTS * BOLT_SEGS * 2 * 3);
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPos, 3));
  const boltMat = new THREE.LineBasicMaterial({
    color: pal.accent, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  scene.add(new THREE.LineSegments(boltGeo, boltMat));
  const bolts = Array.from({ length: BOLTS }, () => ({ born: -1, s: 0, side: 1, seed: 0 }));
  function spawnBolt(t) {
    const b = bolts.find((x) => t - x.born > 0.14);
    if (!b) return;
    b.born = t;
    b.s = 0.08 + Math.random() * 0.86;
    b.side = Math.random() < 0.5 ? -1 : 1;
    b.seed = Math.random() * 100;
  }
  function updateBolts(t) {
    for (let i = 0; i < BOLTS; i++) {
      const b = bolts[i];
      const age = t - b.born;
      const live = b.born > 0 && age < 0.14;
      for (let j = 0; j < BOLT_SEGS; j++) {
        const o = (i * BOLT_SEGS + j) * 6;
        if (!live) {
          for (let k = 0; k < 6; k++) boltPos[o + k] = 0;
          continue;
        }
        const f = framePoint(b.s, 0);
        const [x, y] = toWorld(f.x, f.y);
        const t0 = j / BOLT_SEGS, t1 = (j + 1) / BOLT_SEGS;
        const zig = (u) => (Math.sin(b.seed + u * 19) * 0.5 + b.side) * (0.02 + u * 0.075);
        boltPos[o] = x - f.ty * zig(t0);
        boltPos[o + 1] = y + f.tx * zig(t0);
        boltPos[o + 2] = f.z + 0.02;
        boltPos[o + 3] = x - f.ty * zig(t1);
        boltPos[o + 4] = y + f.tx * zig(t1);
        boltPos[o + 5] = f.z + 0.02;
      }
    }
    boltGeo.attributes.position.needsUpdate = true;
    boltMat.opacity = 0.85 * Math.min(1, MO.trail * 1.6);
  }

  // The impact frame: a shock ring and a full-screen flash.
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), shockMat);
  shockRing.visible = false;
  scene.add(shockRing);
  const flash = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 200),
    new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, depthTest: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  flash.position.z = 0.8;
  scene.add(flash);
  let shockLife = 0;
  function triggerImpact() {
    shockLife = 1;
    const f0 = framePoint(0.02, 0);
    const [x, y] = toWorld(f0.x, f0.y);
    shockRing.position.set(x, y, f0.z + 0.05);
    flash.material.opacity = 0.5;
    dustKick = 7;
  }
  function updateImpact(dt) {
    if (shockLife > 0) {
      shockLife = Math.max(0, shockLife - dt * 1.9);
      shockRing.visible = true;
      const k = 1 - shockLife;
      shockRing.scale.setScalar(0.12 + k * 1.35);
      shockMat.opacity = shockLife * 0.75;
    } else {
      shockRing.visible = false;
    }
    flash.material.opacity *= Math.pow(0.02, dt); // fast fade after the flash
  }

  /* ---- cursor, glances, blink ------------------------------------------ */
  const pointer = { x: 0, y: 0, has: false };
  window.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) - r.width / 2) / r.height;
    pointer.y = -((e.clientY - r.top) - r.height / 2) / r.height;
    pointer.has = true;
  }, { passive: true });

  let blink = 0;
  let nextBlink = 3.2;
  let doubleBlink = false;
  // Idle glances: when the guest is still, the keeper looks around on its own.
  let glance = { x: 0, y: 0, until: 3.5, at: 0 };
  let earFlick = { side: 0, until: 6.5 };

  function layoutAttachments(t) {
    const f0 = framePoint(0.012, t);
    const f1 = framePoint(0.06, t, 0.14);
    const [hx, hy] = toWorld(f0.x, f0.y);
    const headR = f0.r / m.h;
    head.position.set(hx + Math.cos(Math.PI - f0.angle) * headR * 1.15,
      hy + Math.sin(Math.PI - f0.angle) * headR * 1.15, f0.z + 0.02);
    const baseAng = -(Math.PI - f0.angle) + (Math.PI - f1.angle);

    // Glances: gentle self-directed looks, incommensurate with everything else.
    if (!REDUCED && t > glance.until) {
      glance = {
        x: (Math.random() * 2 - 1) * 0.10,
        y: (Math.random() * 2 - 1) * 0.06,
        until: t + 2.2 + Math.random() * 3.4,
        at: t,
      };
    }
    const gEase = glance.at ? smoothstep(0, 1.4, t - glance.at) * smoothstep(0, 1.2, glance.until - t) : 0;

    let turn = glance.x * gEase, pitch = glance.y * gEase;
    if (pointer.has && !REDUCED) {
      const dx = pointer.x - head.position.x, dy = pointer.y - head.position.y;
      const want = Math.atan2(dy, dx) - (-(Math.PI - f0.angle));
      turn += Math.max(-0.38, Math.min(0.38, want * 0.16));
      pitch += Math.max(-0.14, Math.min(0.14, -dy * 0.22));
    }
    head.rotation.z += (baseAng + turn - head.rotation.z) * 0.045;
    head.rotation.y += (pitch - head.rotation.y) * 0.045;
    const breathe = 1 + 0.012 * Math.sin(t * 0.31);
    head.scale.setScalar(headR * 3.6 * breathe);

    // Blink: close and open, irregular, sometimes twice.
    if (!REDUCED) {
      if (t > nextBlink && blink === 0) blink = 0.0001;
      if (blink > 0) blink += 0.062;
      if (blink >= 1) {
        blink = 0;
        if (doubleBlink) { doubleBlink = false; nextBlink = t + 0.32; }
        else {
          doubleBlink = Math.random() < 0.3;
          nextBlink = t + 3.4 + Math.random() * 3.2;
        }
      }
    }
    const lidAngle = -0.92 + Math.sin(Math.min(1, blink) * Math.PI) * 1.02;
    for (const lid of headParts.lids) lid.rotation.x = lidAngle;

    // Pupils track the guest before the head turns.
    if (pointer.has && !REDUCED) {
      const ex = Math.max(-0.028, Math.min(0.028, (pointer.x - head.position.x) * 0.02));
      const ey = Math.max(-0.02, Math.min(0.02, (pointer.y - head.position.y) * 0.02));
      for (const pupil of headParts.pupils) {
        pupil.position.x += (0.075 + ex - pupil.position.x) * 0.08;
        pupil.position.y += (0.012 + ey - pupil.position.y) * 0.08;
      }
    }

    // Ear flicks — small, occasional, alive.
    if (!REDUCED && t > earFlick.until) {
      earFlick = { side: Math.random() < 0.5 ? -1 : 1, until: t + 6 + Math.random() * 5 };
    }
    headParts.ears.forEach((ear, i) => {
      const side = i === 0 ? -1 : 1;
      const flick = side === earFlick.side ? Math.max(0, Math.sin((earFlick.until - t) * 9)) * 0.22 : 0;
      ear.rotation.z = -0.45 + Math.sin(t * 0.5 - i * 1.9) * 0.07 - flick;
    });

    headParts.whiskers.forEach((w, i) => {
      w.rotation.x = Math.sin(t * 0.33 - i * 1.7) * 0.10 + turn * 0.5;
    });
    headParts.mane.forEach((tuft, i) => {
      tuft.rotation.x = Math.sin(t * 0.5 - i * 0.7) * 0.12;
      tuft.rotation.z = Math.sin(t * 0.38 - i * 0.5) * 0.10;
    });

    for (const f of fins) {
      const p = framePoint(f.s, t, f.lag);
      const [x, y] = toWorld(p.x, p.y);
      f.mesh.position.set(x, y, p.z);
      f.mesh.rotation.set(0, 0, p.angle - Math.PI / 2);
      const k = (f.r / m.h) * 2.2 * f.size;
      f.mesh.scale.set(k, k * 1.35, k * 0.14);
    }

    for (const l of limbs) {
      const p = framePoint(l.s, t, l.lag);
      const [x, y] = toWorld(p.x, p.y);
      const r = p.r / m.h;
      l.mesh.position.set(x + Math.sin(Math.PI - p.angle) * r * l.side * 1.35,
        y + Math.cos(Math.PI - p.angle) * r * l.side * 1.35, p.z + r * 1.15 * l.side);
      l.mesh.rotation.set(0, 0, p.angle - Math.PI / 2 + Math.sin(t * 0.42 - l.s * 3) * 0.12);
      l.mesh.scale.setScalar(r * 3.0);
    }

    for (const f of tailFan) {
      const p = framePoint(f.s, t, f.lag);
      const [x, y] = toWorld(p.x, p.y);
      f.mesh.position.set(x, y, p.z);
      f.mesh.rotation.set(0, 0, p.angle - Math.PI / 2 + f.tilt);
      const k = (p.r / m.h) * 3.2;
      f.mesh.scale.set(k, k * 1.6, k * 0.12);
    }

    for (const g of bodyGlows) {
      const p = framePoint(g.s, t, 0.18);
      const [x, y] = toWorld(p.x, p.y);
      g.spr.position.set(x, y, p.z - 0.12);
      const k = (p.r / m.h) * (5.2 + 0.5 * Math.sin(t * 0.6 + g.s * 9));
      g.spr.scale.set(k, k, 1);
    }
    headHalo.position.set(head.position.x, head.position.y, head.position.z - 0.16);
    const hh = (f0.r / m.h) * 9.5 * (1 + 0.05 * Math.sin(t * 0.5));
    headHalo.scale.set(hh * (1 + MO.smear * 0.85), hh, 1); // the smear streak
    const [nx, ny] = toWorld(m.anchor.x, m.anchor.y);
    nameHalo.position.set(nx, ny, -0.5);
    nameHalo.scale.set(Math.max(m.w, m.nameBox.w * 1.9) / m.h * 1.15,
      Math.max(m.w, m.nameBox.w * 1.9) / m.h * 0.62, 1);

    // Clouds drift; near clouds pass in front of the body.
    for (const c of clouds) {
      c.spr.position.x += c.speed * 0.016;
      if (c.spr.position.x > 1.8) c.spr.position.x = -1.8;
      c.spr.position.y = c.baseY + Math.sin(t * 0.12 + c.bob) * 0.012;
    }

    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] += Math.sin(t * 0.11 + dustSeed[i * 2]) * 0.00042;
      dustPos[i * 3 + 1] += dustSeed[i * 2 + 1] * 0.016 * dustKick;
      if (dustPos[i * 3 + 1] > 0.8) dustPos[i * 3 + 1] = -0.8;
    }
    dustGeo.attributes.position.needsUpdate = true;

    // Camera: the directed shot (GSAP) plus gentle parallax and its shake.
    const shakeAmp = shake * shake * 0.012;
    camera.position.x += (camState.x + (pointer.has ? pointer.x * 0.05 : 0) + (Math.random() * 2 - 1) * shakeAmp - camera.position.x) * 0.09;
    camera.position.y += (camState.y + (pointer.has ? pointer.y * 0.035 : 0) + (Math.random() * 2 - 1) * shakeAmp - camera.position.y) * 0.09;
    camera.position.z += (camState.z - camera.position.z) * 0.09;
    camera.fov += (camState.fov - camera.fov) * 0.1;
    camera.updateProjectionMatrix();
    camera.lookAt(camState.tx, camState.ty, 0);
    camera.rotateZ(camState.roll);
  }

  // -- loop, pause and lifecycle ------------------------------------------
  // The sakuga tempo: long holds punctuated by rapid flurries. Calm is the
  // limited-animation baseline; the flurry is the "on ones" moment.
  const S = { phase: 'calm', t: 0, next: 15 };
  let dustKick = 1;
  let shake = 0;
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('burst')) S.next = 1.2;
  if (typeof window !== 'undefined') window.__keeperBurst = () => { S.next = 0; };

  function stepSakuga(t, dt) {
    S.t += dt;
    switch (S.phase) {
      case 'calm':
        MO.speedT = 1; MO.ampT = 1; MO.smearT = 0; MO.trailT = 0.25; MO.linesT = 0;
        if (t > S.next) {
          S.phase = 'windup'; S.t = 0;
          clearShot();
          moveShot({ z: BASE_Z - 0.10, duration: 0.6, ease: 'power2.in' }); // shot 2: the Look
        }
        break;
      case 'windup': // anticipation — the breath before the burst
        MO.ampT = 0.72; MO.speedT = 0.72; MO.trailT = 0.4;
        if (Math.random() < dt * 5) spawnBolt(t);
        if (S.t > 0.6) {
          S.phase = 'flurry'; S.t = 0;
          clearShot();
          // shot 3: low-angle pass — cut low, look up, the body sweeps overhead.
          cutTo({ x: 0, y: -0.30, z: BASE_Z - 0.18, fov: 42, roll: 0.07, tx: -0.1, ty: 0.12 });
          moveShot({ y: -0.22, z: BASE_Z - 0.26, duration: 0.8, ease: 'none' });
          // shot 4: tracking shot — hard cut, lateral track with the body.
          later(0.8, () => {
            cutTo({ x: -0.26, y: 0.05, z: BASE_Z - 0.12, fov: 38, roll: -0.05, tx: 0.16, ty: 0 });
            moveShot({ x: 0.22, duration: 0.75, ease: 'none' });
          });
          // shot 5: head close — hard cut, push in on the face, narrow FOV.
          later(1.55, () => {
            cutTo({ x: 0.08, y: -0.02, z: BASE_Z - 0.42, fov: 30, roll: 0.02, tx: -0.22, ty: 0.16 });
            moveShot({ z: BASE_Z - 0.52, duration: 0.75, ease: 'none' });
          });
        }
        break;
      case 'flurry': // rapid flurries — smears, speed lines, aura bolts
        MO.speedT = 2.15; MO.ampT = 1.9; MO.smearT = 1; MO.trailT = 1; MO.linesT = 1;
        if (Math.random() < dt * 14) spawnBolt(t);
        shake = Math.max(shake, 0.5);
        if (S.t > 2.3) {
          S.phase = 'impact'; S.t = 0; triggerImpact();
          clearShot();
          cutTo({ x: 0, y: 0.02, z: BASE_Z + 0.14, fov: 41, roll: 0, tx: 0, ty: 0 }); // shot 6: the beat, wide
        }
        break;
      case 'impact': // the impact frame — a split second of pure beat
        MO.speedT = 1.7; MO.ampT = 1.5; MO.smearT = 0.6; MO.trailT = 0.85; MO.linesT = 0.65;
        shake = 1;
        if (S.t > 0.14) {
          S.phase = 'settle'; S.t = 0;
          clearShot();
          // shot 7: come home — ease back to the establishing shot.
          moveShot({ x: 0, y: 0, z: BASE_Z, fov: 38, roll: 0, tx: 0, ty: 0, duration: 1.5, ease: 'power2.out' });
        }
        break;
      case 'settle': { // follow-through — ease back to the long hold
        const k = smoothstep(0, 1.5, S.t);
        MO.speedT = 1.7 - 0.7 * k; MO.ampT = 1.5 - 0.5 * k;
        MO.smearT = 0.6 * (1 - k); MO.trailT = 0.85 - 0.6 * k; MO.linesT = 0.65 * (1 - k);
        if (S.t > 1.5) { S.phase = 'calm'; S.t = 0; S.next = t + 11 + Math.random() * 7; }
        break;
      }
    }
    // Smooth tempo changes — the body never teleports between speeds.
    for (const k of ['speed', 'amp', 'smear', 'trail', 'lines']) {
      MO[k] += (MO[k + 'T'] - MO[k]) * Math.min(1, dt * 6);
    }
    tW += dt * MO.speed * 0.75;
    shake = Math.max(0, shake - dt * 3.2);
    dustKick += (1 - dustKick) * Math.min(1, dt * 2.4);
  }

  let raf = 0;
  let running = false;
  let t0 = 0;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    const dt = Math.min(0.05, t - (frame.last || t));
    frame.last = t;
    stepSakuga(t, dt);
    updateTube(t);
    layoutAttachments(t);
    updateGhosts();
    updateSpeedLines();
    updateBolts(t);
    updateImpact(dt);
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
  head.rotation.set(0, 0, 0);
  if (REDUCED) {
    for (const gm of ghostMats) gm.opacity = 0;
    lineMat.opacity = 0;
    boltMat.opacity = 0;
    updateTube(T_STILL);
    layoutAttachments(T_STILL);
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
      if (REDUCED) { updateTube(T_STILL); layoutAttachments(T_STILL); renderer.render(scene, camera); }
    });
  });

  // Theme change: the token sky repaints itself (CSS); the body, the belly,
  // the clouds, the mane and the aura follow here.
  new MutationObserver(() => {
    const p = readPalette();
    material.color.set(p.body);
    flatBody.color.set(p.body);
    maneMat.color.set(p.accent);
    accentMat.color.set(p.accent);
    eyeMat.color.set(p.eye);
    outlineMat.color.set(p.shade).multiplyScalar(0.35);
    for (const c of clouds) c.spr.material.color.set(p.cloud);
    paintBelly();
    for (const s of [...bodyGlows.map((g) => g.spr), headHalo, nameHalo]) s.material.color.set(p.accent);
    dust.material.color.set(p.accent);
    if (REDUCED) { updateTube(T_STILL); layoutAttachments(T_STILL); renderer.render(scene, camera); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  outlineMat.color.set(pal.shade).multiplyScalar(0.35);
  return { renderer, scene, camera, material, head };
}

// Auto-boot when the hero is on the page; safe to import without a DOM.
// (?burst=1 starts a flurry early; window.__keeperBurst() triggers one live —
//  the verification hooks for the sakuga layer.)
if (typeof document !== 'undefined' && typeof requestAnimationFrame === 'function') {
  const c = document.getElementById('keeper-canvas');
  if (c) {
    const ready = () => { bootKeeperScene(c); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
    else ready();
  }
}
