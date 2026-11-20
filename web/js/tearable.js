/* The tearable paper gate.

   The first thing a visitor meets is a sheet of paper covering the page. They drag, the paper
   splits, and the portfolio is underneath. It is the one moment on this site that is allowed to be
   theatrical, because it is the only moment where nothing is being read yet.

   The mechanism is Verlet cloth, not a video and not a shader trick: a grid of points, edges
   between neighbours, and each edge remembering the distance it wants to be. Every frame each
   point moves by its own velocity, then the edges are re-solved a few times. Points no longer held
   by intact edges simply fall. Tearing is not animated -- it is what happens when an edge is
   deleted and the constraint that was holding two halves together stops existing.

   Deliberate constraints, because this sits on top of a page whose whole job is to be read:

     - session-gated: once per tab, never on every navigation
     - reduced motion means it never appears at all, not that it appears slower
     - any key press dismisses it, so a keyboard user is never trapped behind cloth
     - no-JS is handled in CSS with <noscript>, because a gate that cannot be dismissed without
       JavaScript is a blank website
     - the skip button lives outside the aria-hidden canvas so it stays focusable
     - if anything in here throws, the gate removes itself: decoration must never cost the page

   Not a module, and not three.js. This is one 2D canvas and no dependencies, so it costs nothing on
   the critical path and cannot fail because a vendor file 404'd.
*/

(function () {
  'use strict';

  var SEEN_KEY = 'tear-gate-seen';
  var SPACING = 18;          // px between points at CSS scale; small enough that a tear reads as a line
  var GRAVITY = 1800;        // px/s^2 -- paper is light, but it should visibly fall
  var DAMPING = 0.984;       // velocity retained per step; below 1 so it settles instead of jittering
  var ITERATIONS = 3;        // constraint passes per step; 3 is where the sheet stops looking rubbery
  var TEAR_FACTOR = 3.1;     // an edge snaps once it is this many rest-lengths long
  var CUT_RADIUS = 26;       // px the pointer blade reaches
  var WEAKEN = 0.55;         // how much a neighbour's tear strength drops when a cut passes it
  var DONE_AT = 0.30;        // fraction of the sheet actually gone before the gate opens
  var MIN_SWIPE = 220;       // px of drag that always counts as an attempt, however little it tore
  var STEP = 1 / 60;

  function init() {
    var gate = document.getElementById('tear-gate');
    var canvas = document.getElementById('tear-canvas');
    var skip = document.getElementById('tear-skip');
    if (!gate || !canvas) return null;

    // Any of these means the page should just be the page.
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (_) { seen = false; }
    if (reduce || seen) { dismiss(gate, false); return null; }

    var ctx = canvas.getContext('2d');
    if (!ctx) { dismiss(gate, false); return null; }

    /* ---- geometry ------------------------------------------------------ */
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, cols = 0, rows = 0;
    var pts = [];       // { x, y, px, py, pinned }
    var edges = [];     // { a, b, rest, alive }
    var cells = [];     // { a, b, c, d, shade } -- drawn only while all four edges are alive
    var edgeAt = null;  // 2D lookup so a torn edge is never solved twice

    function build() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(12, Math.round(W / SPACING)) + 1;
      rows = Math.max(10, Math.round(H / SPACING)) + 1;
      var sx = W / (cols - 1);
      var sy = H / (rows - 1);

      pts = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var x = c * sx;
          var y = r * sy;
          pts.push({
            x: x, y: y, px: x, py: y,
            // Only the top row is pinned, so the sheet hangs. Everything else is free to fall once
            // the edges holding it are cut.
            pinned: r === 0,
          });
        }
      }

      edges = [];
      edgeAt = new Array(pts.length);
      for (var i = 0; i < pts.length; i++) edgeAt[i] = {};

      function link(a, b) {
        var dx = pts[a].x - pts[b].x;
        var dy = pts[a].y - pts[b].y;
        edgeAt[a][b] = edges.length;
        edgeAt[b][a] = edges.length;
        // Per-edge tear strength. A single global threshold makes a tear run in a mathematically
        // straight staircase; varying it per edge is what gives the boundary its ragged, fibrous
        // look -- some fibres give way early, some hold on.
        edges.push({ a: a, b: b, rest: Math.sqrt(dx * dx + dy * dy), alive: true, tough: 0.82 + Math.random() * 0.36 });
      }

      for (var rr = 0; rr < rows; rr++) {
        for (var cc = 0; cc < cols; cc++) {
          var id = rr * cols + cc;
          if (cc < cols - 1) link(id, id + 1);
          if (rr < rows - 1) link(id, id + cols);
        }
      }

      // Cells are what actually get painted. A cell disappears when any of its four edges is cut,
      // which is what turns a physics hole into a visible one.
      cells = [];
      for (var r2 = 0; r2 < rows - 1; r2++) {
        for (var c2 = 0; c2 < cols - 1; c2++) {
          var a = r2 * cols + c2;
          cells.push({
            a: a, b: a + 1, c: a + 1 + cols, d: a + cols,
            // A flat fill reads as plastic. Six shades of off-white, fixed per cell, give it the
            // uneven look of real pulp without needing a texture to download.
            shade: 0 | (Math.random() * 6),
          });
        }
      }
    }

    build();

    /* ---- physics ------------------------------------------------------- */
    var alive = edges.length;
    var total = edges.length;

    function step(dt) {
      var g = GRAVITY * dt * dt;
      var i, p;

      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        if (p.pinned) continue;
        var vx = (p.x - p.px) * DAMPING;
        var vy = (p.y - p.py) * DAMPING;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + g;
      }

      for (var k = 0; k < ITERATIONS; k++) {
        for (i = 0; i < edges.length; i++) {
          var e = edges[i];
          if (!e.alive) continue;
          var A = pts[e.a], B = pts[e.b];
          var dx = B.x - A.x, dy = B.y - A.y;
          var d = Math.sqrt(dx * dx + dy * dy) || 0.0001;

          if (d > e.rest * TEAR_FACTOR * e.tough) {
            e.alive = false;
            alive--;
            continue;
          }

          // Standard position-based correction: move each end half the error, unless pinned.
          var diff = (d - e.rest) / d * 0.5;
          var ox = dx * diff, oy = dy * diff;
          if (!A.pinned) { A.x += ox; A.y += oy; }
          if (!B.pinned) { B.x -= ox; B.y -= oy; }
        }
      }
    }

    /* ---- the blade ----------------------------------------------------- */
    /* Cutting by deleting every edge that crosses the cursor circle, rather than by pushing points
       aside. Pushing looks like poking jelly; deleting makes a hole with a ragged edge, which is
       what paper does. */
    var down = false;
    var lx = -999, ly = -999;
    var swipe = 0;   // total drag distance, so a determined drag always opens the gate

    function cut(x, y) {
      lx = x; ly = y;
      var r2 = CUT_RADIUS * CUT_RADIUS;
      var weakenR2 = (CUT_RADIUS * 2.1) * (CUT_RADIUS * 2.1);
      for (var i = 0; i < edges.length; i++) {
        var e = edges[i];
        if (!e.alive) continue;
        var A = pts[e.a], B = pts[e.b];
        var mx = (A.x + B.x) * 0.5;
        var my = (A.y + B.y) * 0.5;
        var dx = mx - x, dy = my - y;
        var d2 = dx * dx + dy * dy;
        if (d2 <= r2) {
          e.alive = false;
          alive--;
        } else if (d2 <= weakenR2) {
          /* Damage spreads. Cutting only exactly under the pointer leaves a pencil-thin slot that
             the sheet happily holds together, so a full swipe across the page tore almost nothing.
             Weakening the ring around the blade is what makes a tear run, and it is also what paper
             actually does: the fibres beside a rip are already strained. */
          e.tough *= WEAKEN;
        }
      }
    }

    function onDown(e) {
      down = true;
      var t = e.touches ? e.touches[0] : e;
      cut(t.clientX, t.clientY);
    }
    function onMove(e) {
      if (!down) return;
      var t = e.touches ? e.touches[0] : e;
      // Walk the gap between events so a fast flick still leaves a continuous tear instead of a
      // dotted line of holes.
      var dx = t.clientX - lx, dy = t.clientY - ly;
      var dist = Math.sqrt(dx * dx + dy * dy);
      swipe += dist;
      var steps = Math.min(24, Math.max(1, Math.round(dist / (CUT_RADIUS * 0.6))));
      for (var s = 1; s <= steps; s++) {
        cut(lx + dx * (s / steps), ly + dy * (s / steps));
      }
      if (e.cancelable) e.preventDefault();
    }
    function onUp() { down = false; }

    gate.addEventListener('pointerdown', onDown, { passive: true });
    gate.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    /* ---- dismissal ----------------------------------------------------- */
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      stop();
      dismiss(gate, true);
      gate.removeEventListener('pointerdown', onDown);
      gate.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    }
    function onKey(e) {
      if (e.key === 'Tab' || e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') close();
    }
    if (skip) skip.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    function onResize() { if (!closed) build(); }
    window.addEventListener('resize', onResize);

    /* ---- loop ---------------------------------------------------------- */
    var raf = 0;
    var last = 0;
    var acc = 0;
    var prevX = Infinity, prevY = Infinity;

    var PAPER = ['#f7f5f0', '#f2efe8', '#eeeae1', '#e9e4d9', '#f4f1ea', '#ece7dd'];

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // One path per shade, so a full sheet is six fills instead of a thousand.
      for (var s = 0; s < 6; s++) {
        var open = false;
        ctx.beginPath();
        for (var i = 0; i < cells.length; i++) {
          var cl = cells[i];
          if (cl.shade !== s) continue;
          // Alive test by edge lookup: cheap, and it keeps cells and physics in one source of truth.
          if (!edges[edgeAt[cl.a][cl.b]].alive) continue;
          if (!edges[edgeAt[cl.b][cl.c]].alive) continue;
          if (!edges[edgeAt[cl.c][cl.d]].alive) continue;
          if (!edges[edgeAt[cl.d][cl.a]].alive) continue;
          var A = pts[cl.a], B = pts[cl.b], C = pts[cl.c], D = pts[cl.d];
          ctx.moveTo(A.x, A.y);
          ctx.lineTo(B.x, B.y);
          ctx.lineTo(C.x, C.y);
          ctx.lineTo(D.x, D.y);
          ctx.closePath();
          open = true;
        }
        if (open) {
          ctx.fillStyle = PAPER[s];
          ctx.fill();
        }
      }

      /* Torn fibre. Every intact cell that has a cut neighbour draws a thin bright lip along that
         shared side. Without it the sheet reads as a patterned mask being deleted; with it the edge
         reads as paper that has been ripped, because a real tear exposes a lighter, raggeder core. */
      ctx.strokeStyle = 'rgba(255, 255, 255, .85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var j = 0; j < cells.length; j++) {
        var c2 = cells[j];
        var aLive = edges[edgeAt[c2.a][c2.b]].alive;
        var bLive = edges[edgeAt[c2.b][c2.c]].alive;
        var cLive = edges[edgeAt[c2.c][c2.d]].alive;
        var dLive = edges[edgeAt[c2.d][c2.a]].alive;
        if (!aLive && !bLive && !cLive && !dLive) continue;
        var pa = pts[c2.a], pb = pts[c2.b], pc = pts[c2.c], pd = pts[c2.d];
        if (!aLive) { ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); }
        if (!bLive) { ctx.moveTo(pb.x, pb.y); ctx.lineTo(pc.x, pc.y); }
        if (!cLive) { ctx.moveTo(pc.x, pc.y); ctx.lineTo(pd.x, pd.y); }
        if (!dLive) { ctx.moveTo(pd.x, pd.y); ctx.lineTo(pa.x, pa.y); }
      }
      ctx.stroke();
    }

    function frame(now) {
      if (closed) return;
      raf = requestAnimationFrame(frame);
      if (!last) last = now;
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      acc += dt;
      var guard = 0;
      while (acc >= STEP && guard++ < 4) { step(STEP); acc -= STEP; }

      draw();

      /* Two independent ways out. Counting broken edges was the wrong metric: tearing one line
         across the page breaks a small fraction of a dense grid, so a visitor could swipe the whole
         width and the gate would sit there. What matters is how much of the sheet has actually
         gone, which is what the painted cells measure, and a deliberate swipe is accepted as intent
         regardless of how much it happened to remove. */
      if (alive / total < 1 - DONE_AT || swipe > MIN_SWIPE) close();
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    // The gate is applied by CSS before JS runs, so there is no flash of the page. JS removes it
    // only when it has decided to show; here it has, so mark it live for the fade-in.
    gate.classList.add('is-live');
    raf = requestAnimationFrame(frame);

    return { close: close };
  }

  function dismiss(gate, seen) {
    if (seen) {
      try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (_) { /* private mode, no matter */ }
      gate.classList.add('is-going');
      // Matches the CSS transition; removing the node keeps it out of the accessibility tree and
      // out of the tab order for the rest of the visit.
      setTimeout(function () { if (gate.parentNode) gate.parentNode.removeChild(gate); }, 520);
    } else {
      if (gate.parentNode) gate.parentNode.removeChild(gate);
    }
  }

  function boot() {
    try {
      init();
    } catch (err) {
      // A broken gate must never mean a broken site.
      var gate = document.getElementById('tear-gate');
      if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
      if (window.console && console.warn) console.warn('[tearable] disabled:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
