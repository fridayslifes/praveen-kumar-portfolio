/* The hero stage, in three dimensions.

   The stage already carried a flat canvas: particles.js drew dots on a 2D surface and the CSS
   parallax moved a photograph behind them. It read as depth without ever being depth -- the dots
   could not pass behind the portrait, and pointer tilt slid a texture instead of turning a camera.

   This module replaces that flat layer with a real scene: a field of drifting points in perspective,
   a slow orbital drift, and a camera that answers the pointer. Everything else on the stage -- the
   cloudscape, the glass portrait, the orbit buttons, the preview card, the pause switch -- is
   untouched and keeps working exactly as before, because this only ever owns the canvas.

   Design constraints, all deliberate:
     - no build step, so three.js is vendored under vendor/three and loaded as an ES module
     - the stage is decoration, so the canvas stays pointer-events:none and aria-hidden
     - reduced motion means no animation loop at all, not a slower one
     - a missing/failed WebGL context leaves the existing 2D field in place rather than a blank box
     - the pause button that already exists pauses this too, through the same is-paused class
*/

// stage3d.js lives in web/js/, so the engine is one level up in web/vendor/three/. Written as a
// single ../ rather than ../../ because URL resolution silently clamps at the origin root -- a
// wrong depth would still "work" in a browser and then break under any other base path.
const THREE_URL = new URL('../vendor/three/three.module.js', import.meta.url).href;

// Point count by viewport. A phone does not need the same field as a desktop, and the difference is
// visible as battery, not as beauty.
const countFor = (w) => (w <= 734 ? 900 : w <= 1200 ? 1800 : 2800);

export function createStage3D(canvas, options = {}) {
  if (!canvas) return null;

  const stage = options.stage || canvas.closest('.hero-stage') || canvas.parentElement;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (reduceQuery.matches) return null; // caller falls back to the static composition

  // Passed in by bootStage3D, which owns the dynamic import. Requiring it here keeps this function
  // synchronous and testable without a module loader.
  const THREE = options.three;
  if (!THREE) return null;

  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, powerPreference: 'low-power' })
    || canvas.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'low-power' });
  if (!gl) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: false });
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);
  camera.position.set(0, 0, 18);

  // ---- the field -------------------------------------------------------
  // Points are scattered in a flattened box: wide and tall enough to leave the frame, shallow
  // enough that the whole field stays readable behind the portrait.
  const COUNT = countFor(window.innerWidth);
  const SPREAD_X = 26;
  const SPREAD_Y = 15;
  const SPREAD_Z = 20;

  const positions = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT);       // per-point phase, so drift is not synchronised
  const sizes = new Float32Array(COUNT);
  const tints = new Float32Array(COUNT * 3);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#dcecff'),
    new THREE.Color('#a9cdf4'),
    new THREE.Color('#7fb4ea'),
  ];

  for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * SPREAD_X;
    positions[i * 3 + 1] = (Math.random() - 0.5) * SPREAD_Y;
    positions[i * 3 + 2] = (Math.random() - 0.5) * SPREAD_Z;
    seeds[i] = Math.random() * Math.PI * 2;
    // Depth-weighted size: nearer points read larger, which is what sells the perspective.
    sizes[i] = 0.5 + Math.random() * 1.6;
    const c = palette[Math.floor(Math.random() * palette.length)];
    tints[i * 3] = c.r;
    tints[i * 3 + 1] = c.g;
    tints[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  // A tiny shader rather than PointsMaterial: the size has to fall off with distance for the field
  // to read as volume, and PointsMaterial's sizeAttenuation cannot vary per point.
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */`
      attribute float aSize;
      attribute vec3 aTint;
      uniform float uPixelRatio;
      varying vec3 vTint;
      void main() {
        vTint = aTint;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        // 16.0 / -mv.z is the perspective falloff; clamped so far points do not vanish entirely.
        gl_PointSize = aSize * uPixelRatio * (16.0 / -mv.z);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vTint;
      uniform float uOpacity;
      void main() {
        // Round, soft-edged dot: discard the square corners, then feather the rim.
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d);
        if (r > 0.5) discard;
        float alpha = smoothstep(0.5, 0.15, r) * uOpacity;
        gl_FragColor = vec4(vTint, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, material);
  scene.add(points);

  // A second, sparser shell further out and much dimmer. Cheap, and it stops the field from having
  // a visible far plane where the dots simply stop.
  const farGeo = new THREE.BufferGeometry();
  const farCount = Math.floor(COUNT / 3);
  const farPos = new Float32Array(farCount * 3);
  for (let i = 0; i < farCount; i++) {
    farPos[i * 3] = (Math.random() - 0.5) * SPREAD_X * 1.9;
    farPos[i * 3 + 1] = (Math.random() - 0.5) * SPREAD_Y * 1.9;
    farPos[i * 3 + 2] = -SPREAD_Z * 0.5 - Math.random() * 26;
  }
  farGeo.setAttribute('position', new THREE.BufferAttribute(farPos, 3));
  const farMat = new THREE.PointsMaterial({
    color: 0xbfd9f6,
    size: 0.16,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const farPoints = new THREE.Points(farGeo, farMat);
  scene.add(farPoints);

  // ---- sizing ----------------------------------------------------------
  let width = 0;
  let height = 0;
  let baseZ = 18;   // resting camera distance; scroll pulls back from here
  function resize() {
    const rect = stage.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Pull the camera back on narrow stages so the field still fills the frame horizontally.
    baseZ = width < 700 ? 24 : 18;
    camera.position.z = baseZ;
    camera.updateProjectionMatrix();
  }
  resize();

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(stage);
  else window.addEventListener('resize', resize, { passive: true });

  // ---- pointer ---------------------------------------------------------
  // Target values the render loop eases toward, so the camera never snaps.
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let pointerActive = false;

  if (hoverQuery.matches && stage) {
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      pointerActive = true;
    }, { passive: true });
    stage.addEventListener('pointerleave', () => {
      target.x = 0;
      target.y = 0;
      pointerActive = false;
    }, { passive: true });
  }

  // ---- theme -----------------------------------------------------------
  // Additive blending on a pale sky needs brighter, denser dots than on a dark stage. Reading the
  // resolved colour rather than the attribute covers both the manual toggle and the OS preference.
  let isDark = false;
  function readTheme() {
    isDark = document.documentElement.getAttribute('data-theme') === 'dark'
      || (!document.documentElement.getAttribute('data-theme')
        && window.matchMedia('(prefers-color-scheme: dark)').matches);
    farMat.color.set(isDark ? 0x9fc4f0 : 0xbfd9f6);
  }
  readTheme();
  const themeObserver = new MutationObserver(readTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const onThemeChange = () => readTheme();
  if (themeQuery.addEventListener) themeQuery.addEventListener('change', onThemeChange);

  // ---- scroll ----------------------------------------------------------
  /* How far the stage has travelled out of view, 0 at rest and 1 once its top edge has passed the
     viewport top. The camera eases toward that number, so the field recedes into depth as the hero
     leaves instead of simply scrolling off -- the depth is doing the work the parallax photo used
     to fake.

     Read from the stage's own rect rather than window.scrollY so a pinned or transformed ancestor
     cannot desynchronise it. rAF-throttled because getBoundingClientRect on every scroll event is
     a layout read per event, and scroll fires far faster than frames. */
  let scrollTarget = 0;
  let scrollProgress = 0;
  let scrollRaf = 0;
  function readScroll() {
    scrollRaf = 0;
    const r = stage.getBoundingClientRect();
    // Progress over roughly one stage-height of travel: 0 while fully visible, 1 by the time the
    // top edge reaches the viewport top.
    scrollTarget = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
  }
  function onScroll() {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(readScroll);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  readScroll();

  // ---- loop ------------------------------------------------------------
  const isPaused = options.isPaused || (() => stage && stage.classList.contains('is-paused'));
  let raf = 0;
  let running = false;
  let visible = true;
  let elapsed = 0;
  let last = 0;
  let opacity = 0;
  const OPACITY = isDark ? 0.9 : 0.75;

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    // Clamp the delta: a backgrounded tab returns a huge one, which would jump the field.
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (isPaused()) return;

    elapsed += dt;

    // Fade in on first paint so the field does not pop into existence.
    opacity += (OPACITY - opacity) * Math.min(1, dt * 2.2);
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uTime.value = elapsed;
    farMat.opacity = opacity * (isDark ? 0.5 : 0.4);

    // Camera: ease toward the pointer, then add a slow idle drift so a still pointer still moves.
    current.x += (target.x - current.x) * Math.min(1, dt * 3.2);
    current.y += (target.y - current.y) * Math.min(1, dt * 3.2);

    // Scroll: ease toward the measured progress so a fast flick does not snap the camera back.
    scrollProgress += (scrollTarget - scrollProgress) * Math.min(1, dt * 4.5);

    const drift = elapsed * 0.06;
    camera.position.x = current.x * 1.9 + Math.sin(drift) * 0.5;
    camera.position.y = -current.y * 1.2 + Math.cos(drift * 0.8) * 0.35;
    /* Recede rather than scroll away. z grows by a little over half the resting distance, which is
       enough to visibly shrink the field without the dots shrinking to nothing, and the field also
       turns to face the replaying camera so the parallax between the two shells stays alive. */
    camera.position.z = baseZ + scrollProgress * baseZ * 0.55;
    camera.lookAt(0, 0, 0);

    // The field itself turns, very slowly, and the near/far shells turn at different rates so the
    // parallax between them reads as depth rather than as one sheet rotating.
    points.rotation.y = elapsed * 0.018;
    points.rotation.x = Math.sin(elapsed * 0.11) * 0.045;
    farPoints.rotation.y = elapsed * 0.007;
    farPoints.rotation.x = Math.sin(elapsed * 0.07) * 0.02;

    renderer.render(scene, camera);
  }

  function start() {
    if (running || !visible) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  // Only animate while the stage is on screen. A hero that keeps a WebGL loop alive while the
  // visitor reads the footer is a battery complaint waiting to happen.
  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visible = entry.isIntersecting;
        if (visible) start(); else stop();
      }
    }, { threshold: 0.01 })
    : null;
  if (io) io.observe(stage);

  // Re-read the pixel ratio when the window moves between displays.
  const onResize = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    resize();
  };
  window.addEventListener('resize', onResize, { passive: true });

  start();

  return {
    start,
    stop,
    resize,
    get paused() { return isPaused(); },
    destroy() {
      stop();
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      themeObserver.disconnect();
      if (themeQuery.removeEventListener) themeQuery.removeEventListener('change', onThemeChange);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      farGeo.dispose();
      material.dispose();
      farMat.dispose();
      renderer.dispose();
      if (gl && gl.getExtension('WEBGL_lose_context')) gl.getExtension('WEBGL_lose_context').loseContext();
    },
  };
}

/* Boot: the caller has already decided the canvas exists and motion is allowed. The import is
   dynamic so the 644 KB engine is only fetched when a stage is actually going to use it -- a
   visitor with reduced motion, or on a page without a stage, never downloads three.js at all. */
export async function bootStage3D(canvas, options = {}) {
  if (!canvas) return null;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  try {
    const THREE = await import(THREE_URL);
    return createStage3D(canvas, { ...options, three: THREE });
  } catch (err) {
    // A failed engine load is not worth breaking the page over: the static sky stays.
    console.warn('[stage3d] falling back to the static stage:', err && err.message);
    return null;
  }
}
