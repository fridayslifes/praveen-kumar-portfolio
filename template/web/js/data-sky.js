/* ============================================================================
   The Data Sky — the hero's living scene (three.js)
   ----------------------------------------------------------------------------
   An abstract, data-themed sky behind the name. No character, no story: a
   calm field of data points flowing like a slow wave, a constellation graph
   looping around the name, and a softly lit faceted core at the centre. It
   reads as a studio plate, not a picture — depth, light and one slow camera.

   THE DESIGN LANGUAGE (Pearl Dawn by day, Moon Ink by night):
     - Pearl Dawn: warm cream sky, porcelain core, antique gold wires, amber
       sparks, cream clouds lit from below.
     - Moon Ink: indigo sky, slate-jade core, moon-silver wires, quiet ember
       sparks, indigo clouds rimmed by moonlight.
   Every colour is read live from the --hero-* theme tokens (design/tokens.json
   -> tools/tokens.mjs -> base.css), so a theme switch repaints the scene.

   LIGHT: a warm key light, a cool fill light and a soft rim light shape the
   core; a CSS light shaft (volumetric beam) and vignette frame the hero.

   CAMERA: a calm four-shot sequence directed with GSAP (vendored, no CDN):
     01 Establishing — wide frame, soft key light, slow drift (long hold)
     02 Slow push-in — a gentle parallax move toward the signal
     03 Lateral track — a small side move that shows depth and rim light
     04 Return — settle back to the wide frame
   There are no cuts, no flashes and no speed ramps. The sequence loops.

   GUARDRAILS: pointer-transparent canvas; pixel ratio capped at 1.5; the loop
   pauses off-screen and in hidden tabs; reduced motion (or no WebGL) keeps one
   still composed pose over the token sky, with no GSAP request.
   ============================================================================ */

const THREE_URL = new URL('../vendor/three/three.module.js', import.meta.url).href;
const GSAP_URL = new URL('../vendor/gsap/gsap-core.js', import.meta.url).href;

const REDUCED = typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;

const T_STILL = 7.5; // a calm, off-centre frame used when motion is reduced
const BASE_FOV = 36;

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const val = (name, fallback) => (cs.getPropertyValue(name) || fallback).trim();
  return {
    skyA: val('--hero-sky-a', '#f6e7dc'),
    skyB: val('--hero-sky-b', '#bfd3e6'),
    core: val('--hero-core', '#f4efe8'),
    coreShade: val('--hero-core-shade', '#e2d4c2'),
    accent: val('--hero-accent', '#c6a15b'),
    spark: val('--hero-spark', '#b4762f'),
    cloud: val('--hero-cloud', '#fbf1e4'),
    cloudGlow: val('--hero-cloud-glow', '#f0d3ac'),
  };
}

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/* Seeded random, so the constellation is composed once and never jumps. */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGlowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeStarTexture(THREE) {
  /* A soft four-point lens glint: bright core, thin rays, no cartoon sparkle. */
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 1, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.14, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.34, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  const hRay = g.createLinearGradient(2, 64, 126, 64);
  hRay.addColorStop(0, 'rgba(255,255,255,0)');
  hRay.addColorStop(0.5, 'rgba(255,255,255,0.9)');
  hRay.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hRay;
  g.fillRect(2, 62.6, 124, 2.8);
  const vRay = g.createLinearGradient(64, 6, 64, 122);
  vRay.addColorStop(0, 'rgba(255,255,255,0)');
  vRay.addColorStop(0.5, 'rgba(255,255,255,0.72)');
  vRay.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = vRay;
  g.fillRect(62.7, 6, 2.6, 116);
  return new THREE.CanvasTexture(c);
}

function makePuffTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const puff = (x, y, r) => {
    const grad = g.createRadialGradient(x, y, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.88)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.4)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  puff(128, 138, 96);
  puff(86, 118, 66);
  puff(170, 116, 72);
  puff(120, 92, 58);
  puff(196, 146, 44);
  return new THREE.CanvasTexture(c);
}

const FLOW_VERT = /* glsl */`
  uniform float uTime;
  uniform float uAmp;
  uniform float uPixel;
  attribute float aSeed;
  varying float vFade;
  varying float vSeed;
  void main() {
    vec3 p = position;
    // The data wave: two slow travelling swells over the grid, so the field
    // moves like a calm sea of points rather than a drifting sheet.
    float wave = sin(p.x * 2.2 + uTime * 0.33 + p.z * 1.4) * 0.055
               + sin(p.x * 4.1 - uTime * 0.21 + p.z * 2.6) * 0.022
               + sin(p.z * 3.0 + uTime * 0.17) * 0.030;
    p.y += wave * uAmp;
    vSeed = aSeed;
    vFade = smoothstep(2.6, 0.88, length(p.xz * vec2(1.0, 1.35)));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.0 + aSeed * 3.2) * uPixel * (1.7 / max(0.2, -mv.z));
  }
`;

const FLOW_FRAG = /* glsl */`
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying float vFade;
  varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float alpha = smoothstep(0.5, 0.08, d) * vFade * uOpacity;
    vec3 col = mix(uColorA, uColorB, clamp(vSeed * 1.4, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
  }
`;

export async function bootDataSky(canvas) {
  const host = canvas.closest('.data-sky') || canvas.parentElement;
  const title = document.getElementById('hero-title');
  const slate = document.getElementById('sky-shot');

  let THREE;
  try {
    THREE = await import(THREE_URL);
  } catch (e) {
    // three.js unavailable — the token sky behind the canvas is the fallback.
    canvas.style.display = 'none';
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    // No WebGL: hide the canvas so the composed CSS sky shows through.
    canvas.style.display = 'none';
    return null;
  }
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 20);
  const BASE_Z = (1 / 2) / Math.tan((BASE_FOV * Math.PI) / 360);
  camera.position.set(0, 0, BASE_Z);

  const pal = readPalette();
  const col = (hex) => new THREE.Color(hex);

  /* ---- light: key, fill, rim (the three lights every shot is graded by) -- */
  const ambient = new THREE.AmbientLight(col(pal.skyA), 0.55);
  const key = new THREE.DirectionalLight(0xfff2e2, 0.95); // warm key light
  key.position.set(-0.9, 1.1, 1.4);
  const fill = new THREE.DirectionalLight(col(pal.skyB), 0.38); // cool fill light
  fill.position.set(0.9, -0.5, 1.0);
  const rim = new THREE.DirectionalLight(col(pal.accent), 0.7); // soft rim light
  rim.position.set(0.3, 0.6, -1.6);
  scene.add(ambient, key, fill, rim);

  const glowTex = makeGlowTexture(THREE);
  const puffTex = makePuffTexture(THREE);
  const starTex = makeStarTexture(THREE);
  const compact = (window.innerWidth || 1280) <= 734;

  /* ---- the scene's live layout: viewport size and the name's anchor ------ */
  let W = 1;
  let H = 1;
  let anchor = { x: 0, y: 0.12 };
  let nameBox = { w: 0, h: 0 };

  function measure() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    if (title && title.getBoundingClientRect) {
      const t = title.getBoundingClientRect();
      nameBox = { w: t.width, h: t.height };
      anchor = {
        x: (t.left + t.width / 2 - r.left - W / 2) / H,
        y: -(t.top + t.height / 2 - r.top - H / 2) / H,
      };
    }
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
  }

  const HALF_W = () => (W / H) / 2;

  /* ---- the core: one faceted object lit by key, fill and rim ------------- */
  const coreGroup = new THREE.Group();
  const coreGeo = new THREE.IcosahedronGeometry(0.24, 1);
  const coreMat = new THREE.MeshStandardMaterial({
    color: col(pal.core), roughness: 0.42, metalness: 0.22,
    flatShading: true, transparent: true, opacity: 0.94,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(coreGeo),
    new THREE.LineBasicMaterial({ color: col(pal.accent), transparent: true, opacity: 0.72 }),
  );
  const coreHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: col(pal.cloudGlow), transparent: true, opacity: 0.5, depthWrite: false,
  }));
  coreHalo.scale.set(1.45, 1.45, 1);
  coreGroup.add(coreHalo, core, edges);

  /* ---- studio set: two slow orbital rings and a soft floor glow ---------- */
  const rings = [];
  [
    { r: 0.44, tilt: [1.22, 0.28, 0.18], spin: 0.05, opacity: 0.32 },
    { r: 0.66, tilt: [1.38, -0.36, -0.42], spin: -0.034, opacity: 0.2 },
  ].forEach((spec) => {
    const pts = [];
    const SEG = 144;
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * spec.r, 0, Math.sin(a) * spec.r));
    }
    const ring = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: col(pal.accent), transparent: true, opacity: spec.opacity,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    ring.rotation.set(spec.tilt[0], spec.tilt[1], spec.tilt[2]);
    ring.userData.spin = spec.spin;
    rings.push(ring);
    coreGroup.add(ring);
  });
  const floorGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: col(pal.accent), transparent: true, opacity: 0.2,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  floorGlow.scale.set(1.9, 0.46, 1);
  floorGlow.position.set(0, -0.4, -0.5);
  scene.add(floorGlow);

  /* Backlight aperture: a large, slow-breathing bloom far behind the core. It gives the set a
     lit backdrop (studio cyclorama) so the core and graph sit in air, not on flat black. */
  const aperture = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: col(pal.cloudGlow), transparent: true, opacity: 0.1,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  aperture.scale.set(4.4, 3.2, 1);
  aperture.position.set(0, 0, -1.25);
  scene.add(aperture);

  /* Light beads: three small bright bodies riding the orbital rings. Their speed stays slow, but
     they give the eye a travelling highlight that makes the rings read as three-dimensional. */
  const beads = [];
  [
    { r: 0.44, tilt: [1.22, 0.28, 0.18], speed: 0.16, size: 0.105 },
    { r: 0.66, tilt: [1.38, -0.36, -0.42], speed: -0.11, size: 0.09 },
    { r: 0.86, tilt: [1.05, 0.62, -0.28], speed: 0.07, size: 0.075 },
  ].forEach((spec, i) => {
    const pivot = new THREE.Group();
    pivot.rotation.set(spec.tilt[0], spec.tilt[1], spec.tilt[2]);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: col(i % 2 ? pal.accent : pal.core), transparent: true, opacity: 0.82,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    spr.position.set(spec.r, 0, 0);
    pivot.add(spr);
    coreGroup.add(pivot);
    beads.push({ spr, pivot, speed: spec.speed, baseY: spec.tilt[1], base: spec.size, ph: i * 2.2 });
  });

  /* ---- the flow field: a sea of data points across the whole hero -------- */
  const COLS = compact ? 46 : 88;
  const ROWS = compact ? 16 : 28;
  const FLOW_N = COLS * ROWS;
  const flowPos = new Float32Array(FLOW_N * 3);
  const flowSeed = new Float32Array(FLOW_N);
  const frand = mulberry(1771);
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const k = j * COLS + i;
      flowPos[k * 3] = (i / (COLS - 1) - 0.5) * 3.2;
      flowPos[k * 3 + 1] = -0.12 + (frand() - 0.5) * 0.05;
      flowPos[k * 3 + 2] = (j / (ROWS - 1) - 0.5) * 2.0 - 0.3;
      flowSeed[k] = frand();
    }
  }
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute('position', new THREE.BufferAttribute(flowPos, 3));
  flowGeo.setAttribute('aSeed', new THREE.BufferAttribute(flowSeed, 1));
  const flowMat = new THREE.ShaderMaterial({
    vertexShader: FLOW_VERT,
    fragmentShader: FLOW_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAmp: { value: 0.9 },
      uPixel: { value: renderer.getPixelRatio() },
      uColorA: { value: col(pal.accent) },
      uColorB: { value: col(pal.core) },
      uOpacity: { value: 0.55 },
    },
  });
  const flow = new THREE.Points(flowGeo, flowMat);
  scene.add(flow);

  /* ---- the constellation: a graph that loops around the name ------------ */
  const NODES = compact ? 30 : 54;
  const graphPos = new Float32Array(NODES * 3);
  const graphHome = [];
  const graphSeed = [];
  const nodes = [];
  const graphGeo = new THREE.BufferGeometry();
  graphGeo.setAttribute('position', new THREE.BufferAttribute(graphPos, 3));
  const nodeMat = new THREE.PointsMaterial({
    map: glowTex, color: col(pal.accent), size: 0.075, sizeAttenuation: true,
    transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const nodeCloud = new THREE.Points(graphGeo, nodeMat);
  scene.add(nodeCloud);

  const MAX_EDGES = 260;
  const edgePos = new Float32Array(MAX_EDGES * 2 * 3);
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  const edgeMat = new THREE.LineBasicMaterial({
    color: col(pal.accent), transparent: true, opacity: 0.28, depthWrite: false,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  scene.add(edgeLines);

  /* Bright hubs on a few constellation nodes: soft beacons that give the graph a near/far read. */
  const hubs = [];
  for (let i = 0; i < (compact ? 4 : 7); i++) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: col(i % 2 ? pal.core : pal.accent), transparent: true, opacity: 0.55,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    scene.add(spr);
    hubs.push({ spr, base: 0.13 + (i % 3) * 0.06, ph: i * 1.7, home: null });
  }

  /* Far glints: a handful of four-point light catches deep in the field. They fade in and out
     on their own slow clocks, adding a lens-like depth cue without becoming a star field. */
  const glints = [];
  const glrnd = mulberry(707);
  for (let i = 0; i < (compact ? 5 : 9); i++) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: starTex, color: col(i % 3 === 0 ? pal.spark : pal.core), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    spr.position.set((glrnd() - 0.5) * 2.9, (glrnd() - 0.5) * 1.12, -1.28 + glrnd() * 0.5);
    scene.add(spr);
    glints.push({ spr, s: 0.1 + glrnd() * 0.13, ph: glrnd() * Math.PI * 2, sp: 0.3 + glrnd() * 0.4 });
  }

  function layoutConstellation() {
    const g = mulberry(4242);
    const hw = HALF_W();
    const rx = Math.max(nameBox.w / H * 0.66, 0.36);
    const ry = Math.max(nameBox.h / H * 1.5, 0.2);
    graphHome.length = 0;
    graphSeed.length = 0;
    for (let i = 0; i < NODES; i++) {
      let x;
      let y;
      let z;
      if (i < NODES * 0.55) {
        // A loose ring around the heading: the graph hugs the name.
        const a = g() * Math.PI * 2;
        const r = 1.0 + g() * 0.42;
        x = anchor.x + Math.cos(a) * rx * r;
        y = anchor.y + Math.sin(a) * ry * r;
        z = -0.16 - g() * 0.42;
      } else {
        // The wider field: nodes spread across the whole hero for depth.
        const a = g() * Math.PI * 2;
        const r = 0.5 + g() * 0.62;
        x = Math.cos(a) * hw * r * 1.25;
        y = Math.sin(a) * 0.5 * r * 0.86 + 0.02;
        z = -0.2 - g() * 0.75;
      }
      graphHome.push({ x, y, z });
      graphSeed.push({ ph: g() * Math.PI * 2, sp: 0.14 + g() * 0.22, am: 0.018 + g() * 0.03 });
    }
    hubs.forEach((hub, k) => {
      hub.home = graphHome[Math.min(NODES - 1, Math.floor(((k + 1) * NODES) / (hubs.length + 1)))];
    });
  }

  /* ---- clouds: Pearl Dawn cream by day, indigo-rimmed by night ---------- */
  const CLOUDS = compact ? 7 : 11;
  const clouds = [];
  const crnd = mulberry(909);
  for (let i = 0; i < CLOUDS; i++) {
    const mat = new THREE.SpriteMaterial({
      map: puffTex,
      color: col(i % 3 === 0 ? pal.cloudGlow : pal.cloud),
      transparent: true,
      opacity: 0.16 + crnd() * 0.14,
      depthWrite: false,
    });
    const spr = new THREE.Sprite(mat);
    const s = 0.65 + crnd() * 0.85;
    spr.scale.set(s * 1.5, s, 1);
    spr.position.set((crnd() - 0.5) * 3.2, -0.34 + crnd() * 0.78, -1.5 + crnd() * 1.05);
    scene.add(spr);
    clouds.push({ spr, baseY: spr.position.y, speed: (0.004 + crnd() * 0.008) * (i % 2 ? 1 : -1), bob: crnd() * 6 });
  }

  /* ---- light washes: wide soft blooms that give the far sky depth -------- */
  const washes = [];
  for (let i = 0; i < 3; i++) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: col([pal.cloudGlow, pal.skyB, pal.accent][i]),
      transparent: true, opacity: 0.08 + i * 0.02, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    spr.scale.set(2.3 + i * 0.55, 1.25 + i * 0.3, 1);
    spr.position.set([-0.85, 0.8, 0.1][i], [0.16, -0.2, 0.04][i], -1.72 - i * 0.16);
    scene.add(spr);
    washes.push({ spr, x: spr.position.x, ph: i * 2.1 });
  }

  /* ---- sparks: quiet signals drifting upward ---------------------------- */
  const SPARKS = compact ? 46 : 86;
  const sparkPos = new Float32Array(SPARKS * 3);
  const sparkSeed = [];
  const srnd = mulberry(313);
  for (let i = 0; i < SPARKS; i++) {
    sparkPos[i * 3] = (srnd() - 0.5) * 3.1;
    sparkPos[i * 3 + 1] = (srnd() - 0.5) * 1.1;
    sparkPos[i * 3 + 2] = -0.9 + srnd() * 1.1;
    sparkSeed.push({ v: 0.008 + srnd() * 0.014, ph: srnd() * 6.28 });
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    map: glowTex, color: col(pal.spark), size: 0.028, sizeAttenuation: true,
    transparent: true, opacity: 0.55, depthWrite: false,
  }));
  scene.add(sparks);

  /* ---- update one frame of the living scene ----------------------------- */
  function updateScene(t, dt) {
    flowMat.uniforms.uTime.value = t;

    // Theme colours glide to their new values instead of snapping when the page theme changes.
    tweenPalette(dt);

    // Core: a slow turn, a breathing halo.
    coreGroup.position.set(anchor.x, anchor.y, -0.46);
    core.rotation.y = t * 0.12;
    core.rotation.x = 0.35 + Math.sin(t * 0.16) * 0.14;
    edges.rotation.copy(core.rotation);
    const pulse = 1 + 0.045 * Math.sin(t * 0.45);
    coreHalo.scale.set(1.45 * pulse, 1.45 * pulse, 1);
    coreHalo.material.opacity = 0.44 + 0.08 * Math.sin(t * 0.45 + 0.6);

    // Studio rings precess slowly; the floor glow and far washes breathe with the light.
    for (const ring of rings) ring.rotation.y += ring.userData.spin * dt;
    for (const b of beads) {
      b.pivot.rotation.y = b.baseY + t * b.speed;
      const tw = 1 + 0.18 * Math.sin(t * 0.85 + b.ph);
      b.spr.scale.set(b.base * tw, b.base * tw, 1);
      b.spr.material.opacity = 0.72 + 0.2 * Math.sin(t * 0.85 + b.ph);
    }
    floorGlow.position.set(anchor.x, anchor.y - 0.42, -0.5);
    floorGlow.material.opacity = 0.17 + 0.04 * Math.sin(t * 0.32);
    for (const w of washes) w.spr.position.x = w.x + Math.sin(t * 0.07 + w.ph) * 0.09;
    // Backlight aperture breathes behind the whole set.
    const ap = 1 + 0.06 * Math.sin(t * 0.19);
    aperture.position.set(anchor.x * 0.6, anchor.y * 0.6 + 0.02, -1.25);
    aperture.scale.set(4.4 * ap, 3.2 * ap, 1);
    aperture.material.opacity = 0.085 + 0.025 * Math.sin(t * 0.24);
    // The key light sweeps gently across the set; the rim light breathes.
    key.position.x = -0.9 + Math.sin(t * 0.11) * 0.5;
    key.position.y = 1.1 + Math.cos(t * 0.09) * 0.16;
    rim.intensity = 0.68 + 0.1 * Math.sin(t * 0.23);

    // Graph hubs pulse softly on their constellation nodes.
    for (const hub of hubs) {
      if (!hub.home) continue;
      hub.spr.position.set(hub.home.x, hub.home.y, hub.home.z);
      const tw = 1 + 0.24 * Math.sin(t * 0.55 + hub.ph);
      hub.spr.scale.set(hub.base * tw * 2.2, hub.base * tw * 2.2, 1);
      hub.spr.material.opacity = 0.46 + 0.16 * Math.sin(t * 0.55 + hub.ph);
    }

    // Glints wake and sleep slowly in the far field.
    for (const g of glints) {
      const k = Math.pow(Math.max(0, Math.sin(t * g.sp + g.ph)), 3);
      g.spr.material.opacity = 0.06 + k * 0.5;
      g.spr.material.rotation = g.ph + t * 0.04;
      g.spr.scale.set(g.s * (0.7 + k * 0.65), g.s * (0.7 + k * 0.65), 1);
    }

    // Graph nodes drift on small orbits; edges join the near pairs.
    let e = 0;
    for (let i = 0; i < NODES; i++) {
      const h = graphHome[i];
      const s = graphSeed[i];
      const x = h.x + Math.sin(t * s.sp + s.ph) * s.am;
      const y = h.y + Math.cos(t * s.sp * 0.8 + s.ph * 1.6) * s.am;
      const z = h.z + Math.sin(t * s.sp * 0.6 + s.ph) * s.am * 0.8;
      graphPos[i * 3] = x;
      graphPos[i * 3 + 1] = y;
      graphPos[i * 3 + 2] = z;
      nodes.push(x, y, z);
    }
    graphGeo.attributes.position.needsUpdate = true;
    for (let i = 0; i < NODES && e < MAX_EDGES; i++) {
      for (let j = i + 1; j < NODES && e < MAX_EDGES; j++) {
        const dx = nodes[i * 3] - nodes[j * 3];
        const dy = nodes[i * 3 + 1] - nodes[j * 3 + 1];
        const dz = nodes[i * 3 + 2] - nodes[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < 0.16) {
          edgePos[e * 6] = nodes[i * 3];
          edgePos[e * 6 + 1] = nodes[i * 3 + 1];
          edgePos[e * 6 + 2] = nodes[i * 3 + 2];
          edgePos[e * 6 + 3] = nodes[j * 3];
          edgePos[e * 6 + 4] = nodes[j * 3 + 1];
          edgePos[e * 6 + 5] = nodes[j * 3 + 2];
          e += 1;
        }
      }
    }
    nodes.length = 0;
    edgeGeo.setDrawRange(0, e * 2);
    edgeGeo.attributes.position.needsUpdate = true;
    // Wires and points breathe together, like a live signal.
    edgeMat.opacity = 0.24 + 0.06 * Math.sin(t * 0.37);
    nodeMat.opacity = 0.82 + 0.12 * Math.sin(t * 0.6);
    flowMat.uniforms.uOpacity.value = 0.5 + 0.07 * Math.sin(t * 0.25);

    // Clouds drift sideways and bob; sparks rise and wrap.
    for (const c of clouds) {
      c.spr.position.x += c.speed * dt * 60 * 0.016;
      if (c.spr.position.x > 1.9) c.spr.position.x = -1.9;
      if (c.spr.position.x < -1.9) c.spr.position.x = 1.9;
      c.spr.position.y = c.baseY + Math.sin(t * 0.12 + c.bob) * 0.014;
    }
    for (let i = 0; i < SPARKS; i++) {
      sparkPos[i * 3 + 1] += sparkSeed[i].v * dt;
      sparkPos[i * 3] += Math.sin(t * 0.2 + sparkSeed[i].ph) * 0.0006;
      if (sparkPos[i * 3 + 1] > 0.62) sparkPos[i * 3 + 1] = -0.62;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    // The name keeps a quiet halo of depth behind it.
    ambient.intensity = 0.55 + 0.04 * Math.sin(t * 0.3);
  }

  /* ---- the calm camera sequence ----------------------------------------- */
  const camState = { x: 0, y: 0, z: BASE_Z, fov: BASE_FOV, roll: 0, tx: 0, ty: 0 };
  const cam = { x: 0, y: 0, z: BASE_Z, fov: BASE_FOV, roll: 0 };
  const pointer = { x: 0, y: 0, has: false };
  let scrollK = 0;

  const SHOTS = [
    { id: 'establishing', label: '01 · Establishing — wide frame, soft key light',
      move: { x: 0.07, y: 0.02, z: BASE_Z - 0.02, fov: BASE_FOV + 0.6, roll: -0.004, tx: 0.02, ty: 0.025 }, duration: 9.5, hold: 0.6 },
    { id: 'push-in', label: '02 · Slow push-in — parallax on the signal',
      move: { x: -0.05, y: -0.015, z: BASE_Z - 0.42, fov: 30.5, roll: 0.01, tx: anchor.x * 0.4, ty: anchor.y * 0.36 }, duration: 4.2, hold: 1.4 },
    { id: 'track', label: '03 · Lateral track — rim light, depth',
      move: { x: -0.24, y: 0.03, z: BASE_Z - 0.24, fov: 33.5, roll: -0.012, tx: -0.05, ty: 0.0 }, duration: 4.6, hold: 1.4 },
    { id: 'return', label: '04 · Return — settle back to the wide frame',
      move: { x: 0.0, y: 0.0, z: BASE_Z, fov: BASE_FOV, roll: 0.0, tx: 0.0, ty: 0.0 }, duration: 4.2, hold: 2.2 },
  ];

  function renderStill() {
    updateScene(T_STILL, 0);
    cam.x = 0.04; cam.y = 0; cam.z = BASE_Z; cam.fov = BASE_FOV; cam.roll = 0;
    camera.position.set(cam.x, cam.y, cam.z);
    camera.fov = BASE_FOV;
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, 0);
    camera.rotateZ(0);
    renderer.render(scene, camera);
  }

  /* Repaint from the live theme tokens when data-theme flips (toggle or system change).
     Every material colour has a goal; the render loop glides each one toward its goal over about
     a second, so the scene follows the page's theme wipe instead of flicking to the new grade. */
  const paletteTargets = [];
  const bindColor = (live, pick) => {
    const goal = new THREE.Color(pick(pal));
    live.copy(goal);
    paletteTargets.push({ live, goal, pick });
  };
  bindColor(ambient.color, (p) => p.skyA);
  bindColor(fill.color, (p) => p.skyB);
  bindColor(rim.color, (p) => p.accent);
  bindColor(coreMat.color, (p) => p.core);
  bindColor(edges.material.color, (p) => p.accent);
  bindColor(coreHalo.material.color, (p) => p.cloudGlow);
  bindColor(aperture.material.color, (p) => p.cloudGlow);
  bindColor(flowMat.uniforms.uColorA.value, (p) => p.accent);
  bindColor(flowMat.uniforms.uColorB.value, (p) => p.core);
  bindColor(nodeMat.color, (p) => p.accent);
  bindColor(edgeMat.color, (p) => p.accent);
  clouds.forEach((c, i) => bindColor(c.spr.material.color, (p) => (i % 3 === 0 ? p.cloudGlow : p.cloud)));
  bindColor(sparks.material.color, (p) => p.spark);
  rings.forEach((ring) => bindColor(ring.material.color, (p) => p.accent));
  bindColor(floorGlow.material.color, (p) => p.accent);
  washes.forEach((w, i) => bindColor(w.spr.material.color, (p) => [p.cloudGlow, p.skyB, p.accent][i]));
  hubs.forEach((h, i) => bindColor(h.spr.material.color, (p) => (i % 2 ? p.core : p.accent)));
  beads.forEach((b, i) => bindColor(b.spr.material.color, (p) => (i % 2 ? p.accent : p.core)));
  glints.forEach((g, i) => bindColor(g.spr.material.color, (p) => (i % 3 === 0 ? p.spark : p.core)));

  function applyPalette() {
    const p = readPalette();
    for (const entry of paletteTargets) {
      entry.goal.set(entry.pick(p));
      if (REDUCED) entry.live.copy(entry.goal);
    }
  }

  function tweenPalette(dt) {
    if (dt <= 0) return;
    const k = 1 - Math.exp(-dt * 2.6);
    for (const entry of paletteTargets) entry.live.lerp(entry.goal, k);
  }

  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      applyPalette();
      if (REDUCED) renderStill();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  measure();
  layoutConstellation();

  if (REDUCED) {
    renderStill();
    const still = { running: false, shot: 'still', shotLabel: 'Still frame', reduced: true, shots: [] };
    if (typeof window !== 'undefined') window.__dataSky = still;
    return { reduced: true };
  }

  let gsap = null;
  try { ({ gsap } = await import(GSAP_URL)); } catch (e) { gsap = null; }
  let shotTimer = null;
  let camTween = null;
  let shotIndex = 0;

  function setSlate(text) {
    if (slate && slate.textContent !== text) slate.textContent = text;
  }

  function playShot(i) {
    shotIndex = i % SHOTS.length;
    const shot = SHOTS[shotIndex];
    setSlate(shot.label);
    const next = () => playShot(shotIndex + 1);
    if (!gsap) { Object.assign(camState, shot.move); return; }
    if (camTween && camTween.kill) camTween.kill();
    camTween = gsap.to(camState, {
      ...shot.move,
      duration: shot.duration,
      ease: 'sine.inOut',
      onComplete: () => {
        if (shotTimer && shotTimer.kill) shotTimer.kill();
        shotTimer = gsap.delayedCall(shot.hold, next);
      },
    });
  }

  function applyCamera(dt) {
    const k = 1 - Math.pow(0.001, dt); // frame-rate independent smoothing
    const tx = camState.x + (pointer.has ? pointer.x * 0.06 : 0);
    const ty = camState.y + (pointer.has ? -pointer.y * 0.035 : 0) - scrollK * 0.1;
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
    cam.z += (camState.z - cam.z) * k;
    cam.fov += (camState.fov - cam.fov) * k;
    cam.roll += (camState.roll - cam.roll) * k;
    // A small handheld float keeps the frame alive between shots without reading as motion.
    camera.position.set(
      cam.x + Math.sin(t * 0.17) * 0.012,
      cam.y + Math.cos(t * 0.13) * 0.008,
      cam.z
    );
    if (Math.abs(camera.fov - cam.fov) > 0.001) {
      camera.fov = cam.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(camState.tx, camState.ty, 0);
    camera.rotateZ(cam.roll);
  }

  /* ---- input, loop and lifecycle ---------------------------------------- */
  let raf = 0;
  let running = false;
  let onScreen = true;
  let last = 0;
  let t = 0;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    updateScene(t + 4, dt);
    applyCamera(dt);
    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  window.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
    pointer.y = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    pointer.has = true;
  }, { passive: true });

  const readScroll = () => {
    const r = host.getBoundingClientRect();
    scrollK = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
  };
  window.addEventListener('scroll', readScroll, { passive: true });
  readScroll();

  window.addEventListener('resize', () => {
    measure();
    layoutConstellation();
    readScroll();
    if (!running) renderStill();
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (onScreen) start();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      if (onScreen) start(); else stop();
    }, { threshold: 0.01 }).observe(host);
  }

  const state = {
    get running() { return running; },
    get shot() { return SHOTS[shotIndex].id; },
    get shotLabel() { return SHOTS[shotIndex].label; },
    get reduced() { return REDUCED; },
    shots: SHOTS.map((s) => ({ id: s.id, label: s.label })),
  };
  if (typeof window !== 'undefined') window.__dataSky = state;

  playShot(0);
  start();
  return state;
}

/* Boot when the page has its canvas. Guarded so a Node import stays inert. */
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const canvas = document.getElementById('data-sky-canvas');
  if (canvas) {
    bootDataSky(canvas).catch(() => { canvas.style.display = 'none'; });
  }
}
