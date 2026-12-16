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
   a long lean body. Bold simple shapes, cel-flat shading in three tones, a
   thin clean outline, a soft rim light.

   The movement: a slow wave travels head to tail and grows toward the tail;
   every rise is preceded by a small dip; a second, incommensurate sway keeps
   the motion organic. The head leads; the mane, whiskers and ridge trail
   after it with a delay. The eyes follow the cursor first, then the head
   turns gently, within limits. Irregular blinking.

   Loaded as an ES module after the text. three.js is vendored (no CDN, no
   build step). The canvas is pointer-transparent so the name and quick-jumps
   stay clickable; the render loop pauses off-screen; pixel ratio is capped at
   1.5; reduced motion (or no WebGL) keeps one still composed pose over the
   token sky.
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
    accent: val('--keeper-accent', '#c6a15b'),
    eye: val('--keeper-eye', '#b4762f'),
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
   wide S across the bottom with the tail leaving the frame. Phones coil
   tighter so it never covers content. */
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
   The wave travels head to tail (phase lags with s), amplitude growing toward
   the tail so the head stays composed and the tail swings. The 2nd harmonic
   gives each rise its small preceding dip. A slower, incommensurate sway keeps
   the motion organic — no loop the eye can catch. */
function waveAt(s, t, h) {
  const amp = h * (0.006 + 0.028 * Math.pow(s, 1.35));
  const th = t * 0.42 - s * 7.2;
  const shaped = (Math.sin(th) + 0.22 * Math.sin(2 * th + 0.9)) / 1.22;
  const sway = 0.55 * Math.sin(t * 0.23 - s * 2.1 + 1.7);
  return amp * (shaped + sway);
}

/* ---- helpers ---------------------------------------------------------- */
// A small utility that builds a smooth elliptical tube along an XY-plane curve
// with a per-arc radius/width profile. Used for the body, the head and the jaw.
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

function toonRamp(THREE) {
  const data = new Uint8Array([
    148, 148, 148, 255,
    208, 208, 208, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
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
  const ramp = toonRamp(THREE);

  // Cel shading in three tones. The body carries its underbelly as vertex
  // colours (the Haku cue: a contrasting belly against the body).
  const material = new THREE.MeshToonMaterial({ color: pal.body, gradientMap: ramp, vertexColors: true });
  const flatBody = new THREE.MeshToonMaterial({ color: pal.body, gradientMap: ramp });
  const maneMat = new THREE.MeshToonMaterial({ color: pal.accent, gradientMap: ramp });
  const accentMat = new THREE.MeshToonMaterial({ color: pal.accent, gradientMap: ramp });
  const eyeMat = new THREE.MeshToonMaterial({ color: pal.eye, gradientMap: ramp });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x241a12 });
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2c2318, side: THREE.BackSide });
  const ambient = new THREE.AmbientLight(0xffffff, 0.58);
  const key = new THREE.DirectionalLight(0xfff2e2, 0.85);
  key.position.set(-0.6, 0.9, 1.2);
  const fill = new THREE.DirectionalLight(0xbfd3e6, 0.26);
  fill.position.set(0.8, -0.4, 0.9);
  const rim = new THREE.DirectionalLight(0xffffff, 0.42); // the soft rim light
  rim.position.set(0.2, 0.6, -1.5);
  scene.add(ambient, key, fill, rim);

  // -- the body: one lean tube, thin outline underneath, belly below --------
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

  // The thin clean outline: a second, slightly fatter tube drawn behind.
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
    };
  }

  function framePoint(s, t, lag = 0) {
    const p = sampleSpine(s);
    const pA = sampleSpine(s - 0.012);
    const pB = sampleSpine(s + 0.012);
    let tx = pB.x - pA.x, ty = pB.y - pA.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len; ty /= len;
    const off = waveAt(s, t - lag, m.h);
    return {
      x: p.x - ty * off, y: p.y + tx * off,
      tx, ty,
      angle: Math.atan2(ty, tx),
      r: Math.min(m.w, m.h) * 0.043 * (1 - 0.62 * smoothstep(0.55, 1, s))
        * (1 + 0.16 * (1 - smoothstep(0, 0.15, s))) // a touch more neck
        * (0.985 + 0.03 * Math.sin(t * 0.31 - s * 1.6)),
    };
  }

  // Belly: the ring vertices facing down receive the shade colour. Painted
  // against the base curve (the wave never flips the body's orientation).
  function paintBelly() {
    const body = new THREE.Color(pal.body);
    const shade = new THREE.Color(pal.shade);
    const mix = new THREE.Color();
    for (let i = 0; i < SEG; i++) {
      const s = i / (SEG - 1);
      const pA = sampleSpine(s - 0.012);
      const pB = sampleSpine(s + 0.012);
      let tx = pB.x - pA.x, ty = pB.y - pA.y;
      const l = Math.hypot(tx, ty) || 1;
      ty /= l;
      for (let j = 0; j < RAD; j++) {
        const ang = (j / RAD) * Math.PI * 2;
        const ny = -ty * Math.cos(ang); // world-ish y of the ring direction
        const belly = Math.pow(Math.max(0, 0.5 - ny * 0.5), 1.4);
        mix.copy(body).lerp(shade, Math.min(1, belly * 1.15));
        const o = (i * RAD + j) * 3;
        colors[o] = mix.r; colors[o + 1] = mix.g; colors[o + 2] = mix.b;
      }
    }
    geometry.attributes.color.needsUpdate = true;
  }

  function updateTube(t) {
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
        positions[o + 2] = Math.sin(a) * wr;
        outPositions[o] = wx + nx * wr * 1.045;
        outPositions[o + 1] = wy + ny * wr * 1.045;
        outPositions[o + 2] = Math.sin(a) * wr * 1.045;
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

    // Nostrils.
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), pupilMat);
      nostril.position.set(0.955, -0.045, 0.062 * side);
      head.add(nostril);
    }

    // Brow: the kindness of the face lives here.
    for (const side of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), flatBody);
      brow.position.set(0.34, 0.155, 0.185 * side);
      brow.scale.set(1.5, 0.5, 0.75);
      head.add(brow);
    }

    // Eyes: large, almond, with a catchlight and lids that blink irregularly.
    headParts.eyes = [];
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
      headParts.lids.push(lid);
    }

    // Fox-like ears — the Haku cue.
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

    // The mane: soft flowing hair — crown, cheeks, chin. Each lock is a thin
    // curved strand that trails the head with its own delay.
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

  /* ---- ridge, legs, tail tuft ------------------------------------------
     The mane language continues down the spine: soft hair tufts instead of
     hard fins, and a fur tuft at the tail. Small tucked legs beneath. */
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

  /* ---- the aura ---------------------------------------------------------
     Soft additive glow riding the body, a breathing halo behind the head, a
     wide luminous halo behind the name, dust motes drifting through the sky. */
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

  /* ---- cursor and blink ------------------------------------------------- */
  const pointer = { x: 0, y: 0, has: false };
  window.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) - r.width / 2) / r.height;
    pointer.y = -((e.clientY - r.top) - r.height / 2) / r.height;
    pointer.has = true;
  }, { passive: true });

  let blink = 0;
  let nextBlink = 3.2;

  function layoutAttachments(t) {
    const f0 = framePoint(0.012, t);
    const f1 = framePoint(0.06, t, 0.14);
    const [hx, hy] = toWorld(f0.x, f0.y);
    const headR = f0.r / m.h;
    head.position.set(hx + Math.cos(Math.PI - f0.angle) * headR * 1.15,
      hy + Math.sin(Math.PI - f0.angle) * headR * 1.15, 0.02);
    const baseAng = -(Math.PI - f0.angle) + (Math.PI - f1.angle);
    let turn = 0, pitch = 0;
    if (pointer.has && !REDUCED) {
      const dx = pointer.x - head.position.x, dy = pointer.y - head.position.y;
      const want = Math.atan2(dy, dx) - (-(Math.PI - f0.angle));
      turn = Math.max(-0.38, Math.min(0.38, want * 0.16));
      pitch = Math.max(-0.14, Math.min(0.14, -dy * 0.22));
    }
    head.rotation.z += (baseAng + turn - head.rotation.z) * 0.045;
    head.rotation.y += (pitch - head.rotation.y) * 0.045;
    head.scale.setScalar(headR * 3.6);

    if (!REDUCED) {
      if (t > nextBlink && blink === 0) blink = 0.0001;
      if (blink > 0) blink += 0.062;
      if (blink >= 1) { blink = 0; nextBlink = t + 3.4 + Math.random() * 3.2; }
    }
    const lidAngle = -0.92 + Math.sin(Math.min(1, blink) * Math.PI) * 1.02;
    for (const lid of headParts.lids) lid.rotation.x = lidAngle;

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
      f.mesh.position.set(x, y, 0);
      f.mesh.rotation.set(0, 0, p.angle - Math.PI / 2);
      const k = (f.r / m.h) * 2.2 * f.size;
      f.mesh.scale.set(k, k * 1.35, k * 0.14);
    }

    for (const l of limbs) {
      const p = framePoint(l.s, t, l.lag);
      const [x, y] = toWorld(p.x, p.y);
      const r = p.r / m.h;
      l.mesh.position.set(x + Math.sin(Math.PI - p.angle) * r * l.side * 1.35,
        y + Math.cos(Math.PI - p.angle) * r * l.side * 1.35, r * 1.15 * l.side);
      l.mesh.rotation.set(0, 0, p.angle - Math.PI / 2 + Math.sin(t * 0.42 - l.s * 3) * 0.12);
      l.mesh.scale.setScalar(r * 3.0);
    }

    for (const f of tailFan) {
      const p = framePoint(f.s, t, f.lag);
      const [x, y] = toWorld(p.x, p.y);
      f.mesh.position.set(x, y, 0);
      f.mesh.rotation.set(0, 0, p.angle - Math.PI / 2 + f.tilt);
      const k = (p.r / m.h) * 3.2;
      f.mesh.scale.set(k, k * 1.6, k * 0.12);
    }

    for (const g of bodyGlows) {
      const p = framePoint(g.s, t, 0.18);
      const [x, y] = toWorld(p.x, p.y);
      g.spr.position.set(x, y, -0.12);
      const k = (p.r / m.h) * (5.2 + 0.5 * Math.sin(t * 0.6 + g.s * 9));
      g.spr.scale.set(k, k, 1);
    }
    headHalo.position.set(head.position.x, head.position.y, -0.16);
    const hh = (f0.r / m.h) * 9.5 * (1 + 0.05 * Math.sin(t * 0.5));
    headHalo.scale.set(hh, hh, 1);
    const [nx, ny] = toWorld(m.anchor.x, m.anchor.y);
    nameHalo.position.set(nx, ny, -0.5);
    nameHalo.scale.set(Math.max(m.w, m.nameBox.w * 1.9) / m.h * 1.15,
      Math.max(m.w, m.nameBox.w * 1.9) / m.h * 0.62, 1);

    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] += Math.sin(t * 0.11 + dustSeed[i * 2]) * 0.00042;
      dustPos[i * 3 + 1] += dustSeed[i * 2 + 1] * 0.016;
      if (dustPos[i * 3 + 1] > 0.8) dustPos[i * 3 + 1] = -0.8;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }

  // -- loop, pause and lifecycle ------------------------------------------
  let raf = 0;
  let running = false;
  let t0 = 0;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    updateTube(t);
    layoutAttachments(t);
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
  // the mane and the aura follow here.
  new MutationObserver(() => {
    const p = readPalette();
    material.color.set(p.body);
    flatBody.color.set(p.body);
    maneMat.color.set(p.accent);
    accentMat.color.set(p.accent);
    eyeMat.color.set(p.eye);
    outlineMat.color.set(p.shade).multiplyScalar(0.35);
    paintBelly();
    for (const s of [...bodyGlows.map((g) => g.spr), headHalo, nameHalo]) s.material.color.set(p.accent);
    dust.material.color.set(p.accent);
    if (REDUCED) { updateTube(T_STILL); layoutAttachments(T_STILL); renderer.render(scene, camera); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  outlineMat.color.set(pal.shade).multiplyScalar(0.35);
  return { renderer, scene, camera, material, head };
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
