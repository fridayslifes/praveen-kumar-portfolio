/* The hero stage, in three dimensions — one scene, four inheritances.

   This module used to draw a single field of drifting points. It read as depth, but it had no
   object: no geometry, no material, nothing to light. The stage looked decorated rather than
   looked at.

   What is here now fuses the four directions the design was chosen from into one scene, and all
   of them share one uniform block so they read as one material rather than four effects sharing a
   screen:

     01  a liquid chrome surface — a sphere whose vertices are pushed by fbm noise every frame,
         re-normalled from two displaced neighbours, then lit by a procedural studio. Nothing is
         textured; every highlight is arithmetic.
     02  Apple's restraint — one object, centred, holding still while the claims scroll past it.
         The studio is Apple's too: a warm overhead softbox, a cool pane stage-left, a magenta
         strip stage-right. Precise, not loud.
     03  a particle field born of that same shell — the points are seeded on the sphere's own
         radius, so when the surface loses substance on scroll the object does not become a
         different thing. It comes apart into what it was always made of.
     04  the tearable paper gate lives in tearable.js and owns its own canvas and its own layer.
         This module never touches it. The two are separate acts of the same arrival: paper first,
         then metal.

   The choreography is driven by one number — the stage's own scroll progress. The object turns,
   the field arrives inside it, the surface loses substance, the field takes the frame. That is the
   whole animation. It is not a timeline of unrelated effects.

   Design constraints, all deliberate and all unchanged:
     - no build step, so three.js is vendored under vendor/three and loaded as an ES module
     - the stage is decoration, so the canvas stays pointer-events:none and aria-hidden
     - reduced motion means no animation loop at all, not a slower one
     - a missing/failed WebGL context leaves the existing 2D field in place rather than a blank box
     - the pause button that already exists pauses this too, through the same is-paused class
     - a hero that keeps a WebGL loop alive off-screen is a battery complaint, so it stops
     - the pointer only exists where there is a real hovering pointer; a touch screen gets the scroll
       choreography and nothing else, so a finger scrolling the page never stirs the hero
     - the particles are glints in the object's own colours, composited normally rather than added,
       because the stage is a photograph of pale cloud and light added to a pale ground cannot be
       seen (the first field was additive, and at 1440 x 900 it was a few barely visible dots)
     - the particles belong to the object: a halo hugging it, its skin when it breaks up, and
       whatever the pointer lights nearby. Nothing is scattered across the card for its own sake.
*/

// stage3d.js lives in web/js/, so the engine is one level up in web/vendor/three/. Written as a
// single ../ rather than ../../ because URL resolution silently clamps at the origin root -- a
// wrong depth would still "work" in a browser and then break under any other base path.
const THREE_URL = new URL('../vendor/three/three.module.js', import.meta.url).href;

// Point count by viewport. A phone does not need the same field as a desktop, and the difference is
// visible as battery, not as beauty.
const countFor = (w) => (w <= 734 ? 900 : w <= 1200 ? 1800 : 2800);

const NOISE = /* glsl */`
  // Ashima's simplex noise, 3D. Inline rather than imported: this is the only shader that needs it,
  // and a second module would be a second request for two kilobytes of maths.
  vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v){
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
               i.z + vec4(0.0, i1.z, i2.z, 1.0))
             + i.y + vec4(0.0, i1.y, i2.y, 1.0))
             + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
  float fbm(vec3 p){
    return 0.5 * snoise(p) + 0.25 * snoise(p * 2.03) + 0.125 * snoise(p * 4.11);
  }
`;

// A local smoothstep so the choreography reads the same way the shaders do.
function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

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
  // 46° rather than 58°: a longer lens compresses the object and stops it bulging at the corners
  // of a wide stage, which is what makes it read as a photographed thing rather than a fisheye.
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
  camera.position.set(0, 0, 9.2);

  /* ---- one uniform block, shared by both halves -------------------------
     The object and the field read the same clock, the same palette and the same breakup value.
     That is what makes the turn from metal to points feel like one material changing resolution
     instead of two effects cross-fading. */
  const U = {
    uTime:    { value: 0 },
    uAmp:     { value: 0.17 },
    uStir:    { value: 0 },
    uFade:    { value: 0 },   // 0 = solid object, 1 = gone
    uOpacity: { value: 1 },
    uCool:    { value: new THREE.Color('#7fb2f0') },
    uWarm:    { value: new THREE.Color('#f4b8ff') },
    uRim:     { value: new THREE.Color('#fff6e2') },
  };

  // 112 segments rather than 192: the silhouette is smoother than the eye resolves at this size,
  // and this stage shares its frame with the portrait and the orbit bubbles.
  const geometry = new THREE.SphereGeometry(1.42, 112, 112);

  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    vertexShader: NOISE + /* glsl */`
      uniform float uTime, uAmp, uStir;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying float vDisp;

      vec3 displace(vec3 p){
        float n = fbm(p * 1.15 + vec3(0.0, 0.0, uTime * 0.13));
        // Two crossing waves on top of the noise, so the silhouette stays organic instead of
        // reading as a bumpy ball.
        n += 0.36 * sin(p.y * 2.6 + uTime * 0.75) * sin(p.x * 2.1 - uTime * 0.5);
        n += uStir * sin(p.z * 5.0 + uTime * 2.8) * 0.34;
        return p * (1.0 + n * uAmp);
      }
      // Any unit vector orthogonal to v, chosen without a branch that degenerates at the poles.
      vec3 orthogonal(vec3 v){
        return normalize(abs(v.x) > abs(v.z) ? vec3(-v.y, v.x, 0.0) : vec3(0.0, -v.z, v.y));
      }
      void main(){
        vec3 n  = normalize(position);
        vec3 t1 = orthogonal(n);
        vec3 t2 = normalize(cross(n, t1));
        /* Re-normalling from two displaced neighbours is what makes the reflections follow the
           surface. Without it the noise moves the silhouette while the lighting stays on the
           original sphere, and the whole illusion collapses into a wobbling ball. */
        float eps = 0.016;
        vec3 p0 = displace(position);
        vec3 p1 = displace(position + t1 * eps);
        vec3 p2 = displace(position + t2 * eps);
        vec3 nrm = normalize(cross(p1 - p0, p2 - p0));

        vDisp    = length(p0) - length(position);
        vNormalW = normalize(mat3(modelMatrix) * nrm);
        vec4 wp  = modelMatrix * vec4(p0, 1.0);
        vPosW    = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uCool, uWarm, uRim;
      uniform float uOpacity, uFade;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying float vDisp;

      /* The room. No environment map, no HDRI, no photograph behind this: a handful of smoothsteps
         and a colour each. Directional rather than positional, because a reflection should not know
         where the walls are -- only which way it is facing.

         The single most important term in here is the floor: this object floats a few hundred metres
         above a sunlit cloud deck, and that deck is by far the brightest thing in the scene. A
         chrome ball reflects it across its entire underside; without it the lower half of the
         object falls to near-black and the whole thing reads as a muddy blob with a pink hat. That
         is not a shading detail, it is the difference between metal and rock. */
      vec3 studio(vec3 d){
        float up    = smoothstep(0.10, 0.95,  d.y);
        /* Both of these are decreasing functions of d.y, so they are built as 1 - smoothstep over an
           ascending range. Writing them the other way round (edge0 > edge1) is undefined in GLSL and
           silently returns garbage -- which is exactly how the floor term ended up contributing
           nothing and the underside went black. */
        float down  = 1.0 - smoothstep(-0.95, -0.15, d.y);   // 0 at the horizon, 1 straight down
        float left  = smoothstep(0.0, 0.9, -d.x) * smoothstep(-0.55, 0.55, d.y);
        float right = smoothstep(0.0, 0.9,  d.x) * smoothstep(-0.65, 0.45, d.y);
        float front = smoothstep(0.35, 1.0, d.z);

        vec3 c = vec3(0.055, 0.070, 0.105);
        c += vec3(1.00, 0.96, 0.90) * up    * 1.06;   // the softbox overhead
        c += uCool * left  * 0.94;                    // the cool pane, stage-left
        c += uWarm * right * 0.80;                    // the magenta strip, stage-right
        c += vec3(0.30, 0.36, 0.52) * front * 0.28;   // a hint of the far wall
        /* The cloud deck below. Cool, bright, and fading in from the horizon -- and deliberately
           short of white. At full strength it clipped to a flat white wash with no reflected
           structure left, which reads as an overexposed blob rather than as a mirror. Keeping the
           deck just under the top of the range leaves the creases and the horizon band visible. */
        c += vec3(0.70, 0.76, 0.86) * down * 0.80;
        c += vec3(0.34, 0.40, 0.50) * (1.0 - smoothstep(-0.55, -0.05, d.y)) * 0.45;
        // Two tight speculars, because chrome is mostly the two things it can actually see.
        c += vec3(1.55) * pow(smoothstep(0.86, 1.0, d.y), 6.0);
        c += vec3(0.85) * pow(smoothstep(0.90, 1.0, abs(d.x)), 10.0) * 0.55;
        return c;
      }

      void main(){
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        vec3 R = reflect(-V, N);

        vec3 env = studio(R);

        // Fresnel: the rim is where a chrome object earns its keep, so it gets its own warm light
        // rather than being folded into the room.
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);
        env += uRim * fres * 0.52;

        /* Thin-film interference, banded by view angle and by how far this vertex was pushed. This
           is the difference between "grey metal ball" and the iridescent thing in the reference:
           the hue is a function of geometry, not a gradient painted over it.

           Kept below 1.0 gain on purpose. At 1.32 it multiplied the already-bright cloud reflection
           past white, so the whole underside clipped flat and the object lost its form. A film is a
           sheen on top of a reflection; it must not be able to brighten the reflection itself. */
        float band = fres * 2.5 + vDisp * 2.8;
        vec3 irid = 0.5 + 0.5 * cos(6.2831 * (band + vec3(0.0, 0.33, 0.67)));
        env = mix(env, env * irid, 0.26);

        // Concave regions darken. A displacement that only ever adds light reads as a balloon.
        env *= mix(0.74, 1.0, smoothstep(-0.10, 0.10, vDisp));

        /* The object does not cut out -- it loses substance. Alpha stays high through the middle,
           so the field inside is seen through the metal rather than beside it. */
        float alpha = uOpacity * (0.52 + 0.48 * clamp(dot(N, V) * 4.0, 0.0, 1.0));
        gl_FragColor = vec4(env * (1.0 + uFade * 0.14), alpha);
      }
    `,
  });

  const surface = new THREE.Mesh(geometry, surfaceMat);
  scene.add(surface);

  /* ---- the field, seeded on the object's own shell ----------------------
     Same radius as the sphere, so most of the points are inside the silhouette from the first
     frame. When the surface fades they are not a new arrival -- they are the resolution the object
     was always made of. The rest scatter into the room so the frame never ends on an empty plane. */
  const COUNT = countFor(window.innerWidth);
  const RADIUS = 1.42;
  const positions = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT);
  const sizes = new Float32Array(COUNT);
  const shell = new Float32Array(COUNT);   // 0 = on the object's skin, 1 = scattered in the room

  for (let i = 0; i < COUNT; i++) {
    const u  = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const r  = Math.sqrt(1 - u * u);
    // 62 % hug the object, 38 % drift into the room. A single uniform scatter loses the silhouette.
    const onShell = Math.random() < 0.62;
    const rad = onShell
      ? RADIUS * (0.97 + Math.random() * 0.10)
      : RADIUS * (1.18 + Math.random() * 2.6);
    // Written in unit space; the group carries the radius, so the shader's breakup multiplier is
    // proportional rather than absolute.
    const k = rad / RADIUS;
    positions[i * 3]     = Math.cos(th) * r * k;
    positions[i * 3 + 1] = u * k;
    positions[i * 3 + 2] = Math.sin(th) * r * k;
    seeds[i] = Math.random();
    sizes[i] = onShell ? 0.7 + Math.random() * 1.5 : 0.5 + Math.random() * 1.2;
    shell[i] = onShell ? 0 : 1;
  }

  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  fieldGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  fieldGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  fieldGeo.setAttribute('aShell', new THREE.BufferAttribute(shell, 1));

  const pU = {
    uTime:    { value: 0 },
    uPixel:   { value: renderer.getPixelRatio() },
    uReveal:  { value: 0 },   // 0 = not yet there, 1 = fully arrived
    uBreak:   { value: 0 },   // how far the shell has flown apart
    uOpacity: { value: 0 },
    uAmbient: { value: 0 },   // how visible the halo is before the field has arrived
    uMouse:   { value: new THREE.Vector3() },  // the pointer, in world space, on the object's own plane
    uPointer: { value: 0 },   // 0 = pointer away (or none), 1 = over the stage
    uPress:   { value: 0 },   // a click, decaying
    uReach:   { value: 1 },   // world-space radius of the pointer's influence; set from the fit
    uPush:    { value: 0 },   // world-space distance the nearest motes are moved; set from the fit
    // The glints are made of the same stuff as the object, so they borrow its studio: the cool pane
    // stage-left, the magenta strip stage-right, the warm softbox overhead.
    uTintCool: { value: new THREE.Color('#86c8ff') },
    uTintWarm: { value: new THREE.Color('#d9a2ff') },
    uTintHot:  { value: new THREE.Color('#ffd9a0') },
  };

  const fieldMat = new THREE.ShaderMaterial({
    uniforms: pU,
    transparent: true,
    depthWrite: false,
    // Normal blending, not additive. Light added to a pale cloud saturates to white and the mote is
    // gone; a glint that is composited over the picture keeps a visible edge on the cloud and still
    // glows on the blue.
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */`
      uniform float uTime, uPixel, uBreak, uPointer, uPress, uReach, uPush;
      uniform vec3 uMouse;
      attribute float aSeed, aSize, aShell;
      varying float vSeed;
      varying float vShine;
      varying float vGlow;
      varying float vReach;   // how far from the object's skin, in object radii

      void main(){
        vec3 p = position;

        // Breathing, not orbiting: each point drifts on its own phase, so the field has texture
        // even when it is holding still.
        p.x += sin(p.y * 1.6 + uTime * 0.42 + aSeed * 6.2831) * 0.030;
        p.y += cos(p.z * 1.6 + uTime * 0.38 + aSeed * 6.2831) * 0.030;
        p.z += sin(p.x * 1.6 + uTime * 0.45 + aSeed * 6.2831) * 0.030;

        /* The breakup: scattered points are pushed outward harder than skin points, so the
           object's own shape stays readable while the room fills in behind it. */
        p *= 1.0 + uBreak * mix(0.35, 1.15, aShell);

        /* The pointer parts the field. Done in world space, after the object's own rotation, so the
           push stays under the cursor however the object is turned. The falloff is squared and
           written as 1 - smoothstep(0, reach, d): smoothstep with its edges reversed is undefined
           in GLSL, and a hard-edged sphere of influence reads as a bug rather than as a touch.

           The push runs across the screen, not away from the cursor in 3D. Pushed radially, a mote
           in front of the pointer's plane just moves toward the camera and stays under the cursor,
           so the field looked untouched: the hole has to open sideways. Distance still counts in
           3D, so motes far in front of or behind the plane feel less of it. */
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vec3 d = wp.xyz - uMouse;
        float dist = length(d);
        float near = 1.0 - smoothstep(0.0, uReach, dist);
        float force = near * near * uPush * (1.0 + uPress * 2.2) * uPointer;
        vGlow = (1.0 - smoothstep(0.0, uReach * 1.4, dist)) * uPointer;
        // The floor on the divisor keeps a mote exactly behind the cursor from flipping sides.
        vec2 side = d.xy / max(length(d.xy), uReach * 0.25);
        wp.xy += side * force;
        wp.z  += sign(d.z) * force * 0.25;

        vec4 mv = viewMatrix * wp;
        gl_Position = projectionMatrix * mv;
        // Motes near the pointer swell a little, so a drag leaves a visible wake.
        gl_PointSize = aSize * uPixel * (27.0 / -mv.z) * (1.0 + vGlow * 0.55);

        // Depth cue: points further back run dimmer, which is the only reason a flat scatter of
        // dots reads as a volume rather than as glitter.
        vShine = clamp(1.25 - (-mv.z - 5.0) * 0.055, 0.28, 1.0);
        vSeed  = aSeed;
        vReach = length(position);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTintCool, uTintWarm, uTintHot;
      uniform float uOpacity, uReveal, uAmbient;
      varying float vSeed;
      varying float vShine;
      varying float vGlow;
      varying float vReach;

      void main(){
        float r = length(gl_PointCoord - vec2(0.5)) * 2.0;   // 0 at the centre, 1 at the sprite's edge
        if (r > 1.0) discard;

        /* A glint: a white-hot centre, a soft tinted body, and a faint cool edge. The tint is what
           ties it to the object; the edge is what keeps it from vanishing on white cloud, where a
           pale mote has nothing to be seen against. */
        float body = 1.0 - smoothstep(0.34, 1.0, r);
        float core = 1.0 - smoothstep(0.0, 0.46, r);
        float edge = smoothstep(0.50, 0.86, r) * (1.0 - smoothstep(0.86, 1.0, r));
        vec3 tint = mix(uTintCool, uTintWarm, smoothstep(0.0, 0.62, vSeed));
        tint = mix(tint, uTintHot, smoothstep(0.74, 1.0, vSeed) * 0.9);
        vec3 col = mix(tint, vec3(1.0), core);
        col = mix(col, vec3(0.36, 0.43, 0.62), edge * 0.55);

        /* Three things make a glint visible, and the strongest wins:
             - the field arriving: the skin first, the room a beat later, so it reads as a tide
             - the halo, the glints nearest the object, which are there before anything is scrolled
               and thin out with distance, so the object looks like it is shedding light and not
               like the card has been dusted
             - the pointer, which lights whatever it is near */
        float arrive = smoothstep(vSeed * 0.45, 1.0, uReveal);
        float halo   = uAmbient * (1.0 - smoothstep(1.15, 2.0, vReach)) * step(1.1, vReach);
        float gate = max(arrive, max(halo, vGlow));

        float a = body * gate * uOpacity * (0.45 + vShine * 0.55) * (1.0 + vGlow * 0.5);
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
      }
    `,
  });

  const field = new THREE.Points(fieldGeo, fieldMat);
  scene.add(field);

  /* ---- sizing ---------------------------------------------------------- */
  let width = 0;
  let height = 0;
  let baseZ = 9.2;
  let compact = false;

  /* The object's size is set as a fraction of the stage's own height, not in world units. The
     portrait disc in the DOM is what the metal has to frame, and that disc is sized in CSS against
     the viewport -- so a fixed world radius would be the right size on one screen and swallowed
     whole on another. Solving it from the projection keeps the ring of visible chrome around the
     portrait constant. */
  function fitObject() {
    const fovRad = (camera.fov * Math.PI) / 180;
    const worldHeight = 2 * Math.tan(fovRad / 2) * baseZ;
    const worldWidth = worldHeight * camera.aspect;
    // 0.70 of the stage height: larger than the portrait disc (which tops out at 46 % of a 500 px
    // stage) so chrome shows all the way round, small enough to leave the orbit bubbles room.
    const fraction = compact ? 0.60 : 0.70;
    const s = (fraction * worldHeight) / (2 * RADIUS);
    surface.scale.setScalar(s);
    // The field geometry is written in RADIUS units (1.0 = the object's skin), so its world scale
    // is the radius times the same fit factor -- not the fit factor alone.
    field.scale.setScalar(RADIUS * s);
    // The pointer's reach and push are fractions of the field's own radius, for the same reason the
    // object is sized from the stage: a fixed world distance would be a fingertip on one screen and
    // a fist on another.
    pU.uReach.value = RADIUS * s * 0.75;
    pU.uPush.value  = RADIUS * s * 0.30;

    /* Offset up and right, deliberately. A sphere sitting exactly behind a circular portrait is a
       donut: the portrait's own rim cuts the metal into an even ring and the eye reads a lens, not
       a mass. Shifting the mass off the disc's centre breaks that symmetry, so the portrait reads
       as something in front of a large object rather than as a hole punched through it. The amount
       is a fraction of the frame, so the relationship survives every viewport. */
    const ox = worldWidth * (compact ? 0.10 : 0.13);
    const oy = worldHeight * 0.045;
    surface.position.set(ox, oy, 0);
    field.position.set(ox, oy, 0);
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Below ~700 px of stage width the stage is a tall phone card, not a wide window: the object
    // has to come back so it does not push the portrait off the card.
    compact = width < 700;
    baseZ = compact ? 10.4 : 9.2;
    camera.position.z = baseZ;
    camera.updateProjectionMatrix();
    fitObject();
  }
  resize();

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(stage);
  else window.addEventListener('resize', resize, { passive: true });

  /* ---- pointer ---------------------------------------------------------
     Two things come from the pointer. The camera and object ease toward it (target/current), and
     the field is parted by it (aim/pU.uMouse). Both exist only where there is a real hovering
     pointer: on a touch screen there is nothing to hover with, and a finger that is scrolling the
     page must not also be stirring the hero. */
  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0, active: false };   // client coordinates; re-projected every frame
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const objectPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const aim = new THREE.Vector3();
  let presence = 0;   // eased 0 -> 1 while the pointer is over the stage
  let press = 0;      // a click, decaying
  let stir = 0;

  if (hoverQuery.matches && stage) {
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });
    stage.addEventListener('pointerleave', () => {
      target.x = 0;
      target.y = 0;
      pointer.active = false;
    }, { passive: true });
    // A press stirs the surface and shoves the field. The canvas cannot receive the event itself,
    // but the stage around it can, and the object visibly answers a click.
    stage.addEventListener('pointerdown', () => { stir = 1; press = 1; }, { passive: true });
  }

  /* The stage is a photograph and is the same in both themes, so nothing in here varies by theme.
     (The additive field it replaced did, because light added to a pale ground has to be pushed
     harder in one theme than the other. An ink mote reads the same on the same picture.) */

  /* ---- scroll ----------------------------------------------------------
     Read from the stage's own rect rather than window.scrollY so a pinned or transformed ancestor
     cannot desynchronise it. rAF-throttled because getBoundingClientRect on every scroll event is
     a layout read per event, and scroll fires far faster than frames. */
  let scrollTarget = 0;
  let scrollProgress = 0;
  let scrollRaf = 0;
  /* Where the choreography sits on the page. This used to be -top / height: zero until the stage's
     top edge reached the viewport top, and one when the whole stage had left. Measured at
     1440 x 900, counting only the part of the stage below the 52 px nav, the field had finished
     arriving with 30 % of the stage in view, the dissolve with 4 % and the scatter with none --
     the breakup was real and nobody could see it.

     Now the object holds while the stage scrolls into place (a top edge below HOLD_AT of the
     viewport height means progress 0), and the whole breakup is spread over the next TRAVEL of the
     stage's own height. Measured in a browser from 320 to 1440 wide, below the nav: the arrival is
     done with 71-77 % of the stage in view, the dissolve with 53-56 %, the scatter with 44-47 %. */
  const HOLD_AT = 0.20;
  const TRAVEL = 0.45;
  function readScroll() {
    scrollRaf = 0;
    const r = stage.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight || 1;
    const start = vh * HOLD_AT;
    const span = start + Math.max(1, r.height) * TRAVEL;
    scrollTarget = Math.min(1, Math.max(0, (start - r.top) / span));
  }
  function onScroll() {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(readScroll);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  readScroll();

  /* ---- loop ------------------------------------------------------------ */
  const isPaused = options.isPaused || (() => stage && stage.classList.contains('is-paused'));
  let raf = 0;
  let running = false;
  let visible = true;
  let elapsed = 0;
  let last = 0;
  let intro = 0;     // 0 -> 1 once, on first paint
  let breakup = 0;   // eased scroll progress
  let phase = { reveal: 0, dissolve: 0, scatter: 0 };   // the three stages of it, for state

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    // Clamp the delta: a backgrounded tab returns a huge one, which would jump the object.
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (isPaused()) return;

    elapsed += dt;

    // Ease, never set. Every moving value below chases a target, so a fast scroll or a fast
    // pointer decelerates into place instead of snapping.
    intro += (1 - intro) * Math.min(1, dt * 1.05);
    current.x += (target.x - current.x) * Math.min(1, dt * 3.2);
    current.y += (target.y - current.y) * Math.min(1, dt * 3.2);
    scrollProgress += (scrollTarget - scrollProgress) * Math.min(1, dt * 4.2);
    breakup += (scrollProgress - breakup) * Math.min(1, dt * 3.4);
    stir *= 0.965;
    press *= Math.exp(-dt * 3.2);

    U.uTime.value = elapsed;
    pU.uTime.value = elapsed;
    U.uStir.value = stir;

    /* ---- the choreography, from one number -----------------------------
       0.00 - 0.32   the object turns; the field is not there yet
       0.32 - 0.62   the field arrives inside the shell, dimly
       0.58 - 0.88   the surface loses substance, the field takes the frame
       0.82 - 1.00   the field spreads into the room as the stage leaves   */
    const reveal   = smoothstep(0.32, 0.62, breakup);
    const dissolve = smoothstep(0.58, 0.88, breakup);
    const scatter  = smoothstep(0.82, 1.00, breakup);
    phase = { reveal, dissolve, scatter };

    pU.uReveal.value  = reveal * intro;
    pU.uOpacity.value = 0.9 * intro;
    pU.uAmbient.value = 0.6 * intro;    // the halo is there before anything is scrolled
    pU.uBreak.value   = scatter;
    U.uOpacity.value  = (1 - dissolve * 0.92) * intro;
    U.uFade.value     = dissolve;

    // Amplitude grows as the object breaks: the same noise, more of it. The press pulse decays, so
    // the surface has a memory of being touched instead of a state.
    U.uAmp.value = 0.15 + Math.sin(elapsed * 0.48) * 0.042 + stir * 0.10 + dissolve * 0.14;

    /* 02: the object holds its place while the page scrolls. It turns, but it never leaves -- no
       dolly, no fly-past. What changes is its material, not its address. */
    surface.rotation.y = elapsed * 0.085 + current.x * 0.62 + breakup * 0.42;
    surface.rotation.x = Math.sin(elapsed * 0.20) * 0.085 + current.y * 0.34;
    field.rotation.y = surface.rotation.y * 0.7;
    field.rotation.x = surface.rotation.x * 0.5;

    // Camera: small parallax from the pointer, slow idle drift so a still pointer still sees life,
    // and a pull-back through the breakup so the field has room to scatter into.
    const drift = elapsed * 0.055;
    camera.position.x = current.x * 0.42 + Math.sin(drift) * 0.16;
    camera.position.y = -current.y * 0.30 + Math.cos(drift * 0.8) * 0.12;
    camera.position.z = baseZ + breakup * (compact ? 1.1 : 1.9);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    /* The pointer, projected through the camera as it is *this* frame onto the plane the object
       sits on. It is re-projected every frame from the last client position, not only when the
       pointer moves, so a page that scrolls under a still cursor still moves the push with it. The
       canvas's own rect is used because the stage's layers are transformed by the scroll-linked
       parallax, and the rect already includes that. */
    if (pointer.active) {
      const cr = canvas.getBoundingClientRect();
      if (cr.width > 0 && cr.height > 0) {
        ndc.set(((pointer.x - cr.left) / cr.width) * 2 - 1, -(((pointer.y - cr.top) / cr.height) * 2 - 1));
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(objectPlane, hit)) {
          // First contact snaps; after that the push follows with a little weight.
          if (presence < 0.02) pU.uMouse.value.copy(hit);
          aim.copy(hit);
        }
      }
    }
    presence += ((pointer.active ? 1 : 0) - presence) * Math.min(1, dt * 6);
    pU.uMouse.value.lerp(aim, 1 - Math.exp(-dt * 8));
    pU.uPointer.value = presence;
    pU.uPress.value = press;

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
    pU.uPixel.value = renderer.getPixelRatio();
    resize();
  };
  window.addEventListener('resize', onResize, { passive: true });

  start();

  return {
    start,
    stop,
    resize,
    get paused() { return isPaused(); },
    // A read-only snapshot, so a test can check the choreography against the page without reaching
    // into the loop. Plain numbers; nothing here can be written back.
    get state() {
      return {
        scroll: scrollTarget, breakup, ...phase, presence, press,
        mouse: { x: pU.uMouse.value.x, y: pU.uMouse.value.y, z: pU.uMouse.value.z },
        running,
      };
    },
    destroy() {
      stop();
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      fieldGeo.dispose();
      surfaceMat.dispose();
      fieldMat.dispose();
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
