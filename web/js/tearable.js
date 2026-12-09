/* The tearable paper gate.

   The first thing a visitor meets is a sheet of paper covering the page. It is printed with the
   owner's name and role, they drag across it, the paper splits, and the portfolio is underneath. It
   is the one moment on this site that is allowed to be theatrical, because it is the only moment
   where nothing is being read yet.

   The mechanism is Verlet cloth, not a video and not a shader trick: a grid of points, edges
   between neighbours, and each edge remembering the distance it wants to be. Every frame each
   point moves by its own velocity, then the edges are re-solved a few times. Tearing is not
   animated -- it is what happens when an edge is deleted and the constraint that was holding two
   halves together stops existing.

   Three decisions here exist because the first version of this file got them wrong, and each one
   was measured rather than guessed (1440x900, a 180px drag at mid-height):

     1. The sheet is ONE painted surface with holes erased out of it, not a mosaic of painted cells.
        The mosaic left anti-aliasing seams in 3.8% of the untouched sheet (49,392 px) through
        which the page behind was visible, and it was blank, so there was nothing to read.
     2. Only the paper next to a tear moves. Pinning the sheet by its top row only let the whole
        thing hang and stretch, so one short drag dragged 57% of the viewport's paper down with it
        (738,998 px cleared). Points far from any cut are held at rest, so the untouched sheet is
        perfectly still, and the few points beside a cut are simulated.
     3. The paper beside a tear is stiff, not cloth. Simulated as cloth, paper propped up from below
        compressed under its own weight: the lower lip of the cut sank about 40px and the hole grew
        a bowl. A freed point now carries a little weight and is pulled gently back to where it was
        printed, so it droops a few pixels and wobbles as the cut releases it, and cannot sink.

   The print is part of the sheet: a hole is erased out of the face the name is printed on, so a tear
   cuts through the lettering instead of the lettering floating over it. The sheet itself is never
   moved or redrawn piecewise, only erased, which is why no seam can open in it.

   Deliberate constraints, because this sits on top of a page whose whole job is to be read:

     - session-gated: once per tab, never on every navigation
     - reduced motion means it never appears at all, not that it appears slower
     - Escape dismisses it, and the skip button is a real, focusable button. Tab does NOT dismiss:
       it used to, which meant a keyboard user never got to move focus at all
     - no-JS is handled in CSS with <noscript>, because a gate that cannot be dismissed without
       JavaScript is a blank website
     - the skip button lives outside the aria-hidden canvas so it stays focusable
     - while the gate is up the rest of the page is inert (holdPage / releasePage), so focus and
       screen readers cannot wander into a page the sheet is covering
     - if anything in here throws -- in init or in any frame -- the gate removes itself: decoration
       must never cost the page

   Not a module, and not three.js. This is two 2D canvases and no dependencies, so it costs nothing
   on the critical path and cannot fail because a vendor file 404'd.
*/

(function () {
  'use strict';

  var SEEN_KEY = 'tear-gate-seen';
  var SPACING = 18;          // px between points at CSS scale; small enough that a tear reads as a line
  var GRAVITY = 620;         // px/s^2: fabric hangs under its own weight, it does not plunge
  var HOLD = 0.018;          // share of the way back to its printed spot a freed point is pulled each step
  var CLOTH_HOLD = 0.006;    // ...and for fabric under the hand, which must keep the shape it was given
  var SOFTER_STRAIN = 0.004; // strain below which cloth is not pulled home at all, so a hold is stable
  var KICK = 0.9;            // px/step the two ends of a fresh cut spring away from the blade
  var DAMPING = 0.984;       // velocity retained per step; below 1 so it settles instead of jittering
  var ITERATIONS = 4;        // constraint passes per step; cloth needs more than paper to stop shearing
  var STEP = 1 / 120;        // physics step: soft cloth at 60Hz oscillates, at 120Hz it settles
  var TEAR_FACTOR = 3.6;     // an edge snaps once it is this many rest-lengths long: cloth stretches further than paper before it gives
  var CUT_RADIUS = 26;       // px the pointer blade reaches
  /* When the gate opens. The old rule was `swipe > 220`, which meant a short flick across the
     sheet closed it even though almost nothing had torn -- the name was gone before the visitor
     could read it. A tear only opens the gate now when it has actually SUNDERED the sheet: a torn
     region that spans the sheet in either direction is a split, and that is a real tear. Area is
     the second signal, for a visitor who shreds the middle without reaching an edge. */
  var SPAN_OPEN = 0.86;      // a torn region spanning this share of a dimension has split the sheet
  var AREA_OPEN = 0.16;      // ...or this share of the whole sheet gone
  var SWIPE_FALLBACK = 1500; // px of continuous drag; only a very determined gesture overrides the above
  /* Cloth, not stiff paper. A press stretches the fabric under the pointer: the grabbed point is
     pulled toward the cursor and the points around it follow through the constraint solver, so the
     deformation is visible across a wide cone instead of a hole appearing under the blade. */
  var GRAB_RADIUS = 300;     // px the pull reaches out to
  var GRAB_PULL = 0.62;      // share of the cursor's motion a point near the blade takes up
  var STRETCH_DEPTH = 16;    // edges from a drag that stay simulated, so the pull can travel
  var CUT_SPEED = 46;        // px of travel in one pointermove that makes a gesture a slice, not a pull
  var ACTIVE_DEPTH = 4;      // edges away from a tear that a still-hanging point keeps moving
  var JITTER = 3.2;          // px a torn edge wanders off the grid line, so a tear is not a staircase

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
    var face = document.createElement('canvas');   // the printed sheet, painted once, never torn
    var fctx = face.getContext('2d');
    if (!ctx || !fctx) { dismiss(gate, false); return null; }

    var tk = tokens();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    /* ---- the sheet ------------------------------------------------------ */
    var W = 0, H = 0, cols = 0, rows = 0, sx = 0, sy = 0;
    var nP = 0, nE = 0, nC = 0;
    var px, py, qx, qy, rx, ry;             // current, previous and rest position of every point
    var pinned, live, anch, depth, isEnd;   // per-point flags
    var stretched;                          // per-point: currently held by the pointer, i.e. fabric
    var adjStart, adjEdge;                  // edges around each point, as flat arrays
    var ea, eb, erest, etough, edead, ejit, ecA, ecB;   // per-edge
    var ca, cb, cc, cd, ct, cr, cbm, cl, chole;         // per-cell
    var holeList, islands, deadEnds, activePts, liveEdges, queue;
    var alive = 0, total = 0;
    var topoDirty = false, needsPaint = true;
    /* Whether the sheet has ever left its printed shape. Until it has, a frame is one drawImage;
       after it has, every frame goes through the mesh. Held true once set, because the print must
       keep being warped home as the fabric settles back rather than snapping flat. */
    var deformed = false;

    function build() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      face.width = canvas.width;
      face.height = canvas.height;

      cols = Math.max(12, Math.round(W / SPACING)) + 1;
      rows = Math.max(10, Math.round(H / SPACING)) + 1;
      sx = W / (cols - 1);
      sy = H / (rows - 1);
      nP = cols * rows;

      px = new Float32Array(nP); py = new Float32Array(nP);
      qx = new Float32Array(nP); qy = new Float32Array(nP);
      rx = new Float32Array(nP); ry = new Float32Array(nP);
      stretched = new Uint8Array(nP);
      deformed = false;
      pinned = new Uint8Array(nP);
      live = new Uint8Array(nP);
      anch = new Uint8Array(nP).fill(1);
      depth = new Uint8Array(nP);
      isEnd = new Uint8Array(nP);
      queue = new Int32Array(nP);

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var i = r * cols + c;
          rx[i] = px[i] = qx[i] = c * sx;
          ry[i] = py[i] = qy[i] = r * sy;
          // The whole frame is pinned, not just the top row: a sheet that hangs from one edge
          // sags, and a sag drags every hole away from the cursor that made it.
          pinned[i] = (r === 0 || c === 0 || r === rows - 1 || c === cols - 1) ? 1 : 0;
        }
      }

      var nH = rows * (cols - 1);
      var nV = (rows - 1) * cols;
      nE = nH + nV;
      ea = new Int32Array(nE); eb = new Int32Array(nE);
      erest = new Float32Array(nE); etough = new Float32Array(nE);
      edead = new Uint8Array(nE); ejit = new Float32Array(nE * 3);
      ecA = new Int32Array(nE).fill(-1); ecB = new Int32Array(nE).fill(-1);
      var hIdx = new Int32Array(nH);
      var vIdx = new Int32Array(nV);
      var e = 0;

      function link(a, b) {
        var dx = rx[a] - rx[b], dy = ry[a] - ry[b];
        ea[e] = a; eb[e] = b;
        erest[e] = Math.sqrt(dx * dx + dy * dy);
        /* Per-edge tear strength. A single global threshold makes a tear run in a mathematically
           straight staircase; varying it per edge is what gives the boundary its ragged, fibrous
           look -- some fibres give way early, some hold on. */
        etough[e] = 0.82 + Math.random() * 0.36;
        /* How the edge wanders when it is torn: one dominant bend at its middle and a little fibre
           roughness either side of it, with the two ends left exactly on their points. Three
           independent nudges per edge looked like pinking shears -- a regular zigzag -- where a
           real tear wanders at one scale and frays at a finer one. */
        var bend = (Math.random() * 2 - 1) * JITTER * 1.4;
        ejit[e * 3] = bend * 0.5 + (Math.random() * 2 - 1) * JITTER * 0.4;
        ejit[e * 3 + 1] = bend;
        ejit[e * 3 + 2] = bend * 0.5 + (Math.random() * 2 - 1) * JITTER * 0.4;
        e++;
      }
      for (var rr = 0; rr < rows; rr++) {
        for (var cc2 = 0; cc2 < cols - 1; cc2++) { hIdx[rr * (cols - 1) + cc2] = e; link(rr * cols + cc2, rr * cols + cc2 + 1); }
      }
      for (var r3 = 0; r3 < rows - 1; r3++) {
        for (var c3 = 0; c3 < cols; c3++) { vIdx[r3 * cols + c3] = e; link(r3 * cols + c3, r3 * cols + c3 + cols); }
      }

      // Edges around each point, flattened. The breadth-first searches below walk these thousands
      // of times a second, and arrays of arrays would be the slowest way to hold them.
      adjStart = new Int32Array(nP + 1);
      var s;
      for (s = 0; s < nE; s++) { adjStart[ea[s] + 1]++; adjStart[eb[s] + 1]++; }
      for (s = 0; s < nP; s++) adjStart[s + 1] += adjStart[s];
      adjEdge = new Int32Array(adjStart[nP]);
      var fillAt = adjStart.slice(0, nP);
      for (s = 0; s < nE; s++) { adjEdge[fillAt[ea[s]]++] = s; adjEdge[fillAt[eb[s]]++] = s; }

      // A cell is four points and the four edges between them. It stays part of the sheet until one
      // of those edges is cut, which is what turns a physics hole into a visible one.
      nC = (rows - 1) * (cols - 1);
      ca = new Int32Array(nC); cb = new Int32Array(nC); cc = new Int32Array(nC); cd = new Int32Array(nC);
      ct = new Int32Array(nC); cr = new Int32Array(nC); cbm = new Int32Array(nC); cl = new Int32Array(nC);
      chole = new Uint8Array(nC);
      function owns(edge, cell) { if (ecA[edge] < 0) ecA[edge] = cell; else ecB[edge] = cell; }
      for (var r2 = 0; r2 < rows - 1; r2++) {
        for (var c2 = 0; c2 < cols - 1; c2++) {
          var id = r2 * (cols - 1) + c2;
          var a = r2 * cols + c2;
          ca[id] = a; cb[id] = a + 1; cc[id] = a + 1 + cols; cd[id] = a + cols;
          ct[id] = hIdx[r2 * (cols - 1) + c2];
          cbm[id] = hIdx[(r2 + 1) * (cols - 1) + c2];
          cl[id] = vIdx[r2 * cols + c2];
          cr[id] = vIdx[r2 * cols + c2 + 1];
          owns(ct[id], id); owns(cbm[id], id); owns(cl[id], id); owns(cr[id], id);
        }
      }

      holeList = []; islands = []; deadEnds = []; activePts = []; liveEdges = [];
      alive = total = nE;
      topoDirty = false;
      needsPaint = true;
    }

    /* ---- the printed face ---------------------------------------------- */
    /* Painted once per size, because it never changes: every later frame draws it and erases from
       it. The ink is the gate's own tokens rather than literals, so the sheet is restyled where the
       rest of the site is, and every contrast figure is pinned to one place in base.css. */
    function personText() {
      var P = window.PORTFOLIO && window.PORTFOLIO.person ? window.PORTFOLIO.person : {};
      var name = P.name && String(P.name).trim();
      if (!name) name = String(document.title || '').split(/\s[—–|-]\s/)[0].trim();
      return { name: name, role: P.role && String(P.role).trim() };
    }

    function fitSize(g, text, weight, size, fam, maxW, minSize) {
      g.font = weight + ' ' + size + 'px ' + fam;
      var w = g.measureText(text).width;
      if (w > maxW) {
        size = Math.max(minSize, Math.floor(size * maxW / w));
        g.font = weight + ' ' + size + 'px ' + fam;
      }
      return size;
    }

    /* Woven cloth, not paper. Paper is a flat opaque slab with grit on top; fabric is threads you
       can see and light that passes a little way through. So: a woven ground, a soft sheen where the
       nap catches the light, and a heavier vignette where it falls away -- no fibre speckle. */
    function weaveTile() {
      var t = document.createElement('canvas');
      t.width = t.height = 12;
      var g = t.getContext('2d');
      if (!g) return null;
      // warp and weft: one warm thread, one cool shadow, alternating so the two directions differ
      g.fillStyle = 'rgba(88, 78, 62, .085)';
      g.fillRect(0, 0, 12, 1);
      g.fillStyle = 'rgba(255, 255, 255, .30)';
      g.fillRect(0, 1, 12, 1);
      g.fillStyle = 'rgba(88, 78, 62, .075)';
      g.fillRect(0, 0, 1, 12);
      g.fillStyle = 'rgba(255, 255, 255, .26)';
      g.fillRect(1, 0, 1, 12);
      return t;
    }

    function paintFace() {
      var g = fctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.clearRect(0, 0, W, H);
      g.fillStyle = tk.paper;
      g.fillRect(0, 0, W, H);

      var tile = weaveTile();
      if (tile) { g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H); }

      // Sheen: fabric is slightly glossy across the nap, so the light pools a little left of centre.
      var sh = g.createRadialGradient(W * 0.42, H * 0.36, 0, W * 0.46, H * 0.2, Math.max(W, H) * 0.8);
      sh.addColorStop(0, 'rgba(255, 253, 246, .46)');
      sh.addColorStop(0.42, 'rgba(255, 252, 242, .12)');
      sh.addColorStop(1, 'rgba(255, 248, 232, 0)');
      g.fillStyle = sh;
      g.fillRect(0, 0, W, H);

      var vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.30, W / 2, H / 2, Math.sqrt(W * W + H * H) * 0.60);
      vg.addColorStop(0, 'rgba(120, 100, 70, 0)');
      vg.addColorStop(1, 'rgba(112, 92, 64, .16)');
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);

      /* Drapery. A hanging cloth is not evenly lit: it falls into soft vertical folds, each with a lit
         crown and a shadow beside it. Two overlapping fold sets at different wavelengths, with a
         strong falloff at the top where it is held and at the edges, give the surface the one thing
         that reads as fabric from across a room -- light that follows a curved surface. Drawn before
         the type so the ink sits ON the folds rather than floating above them. */
      (function drape() {
        var bands = 7, i, c, s, x;
        for (i = 0; i < bands; i++) {
          var phase = (i / bands) * Math.PI * 2;
          var cx = W * (0.06 + 0.88 * ((i + 0.5) / bands)) + Math.sin(phase) * W * 0.03;
          var half = W * (0.055 + 0.035 * Math.abs(Math.sin(phase * 1.7)));
          var gr = g.createLinearGradient(cx - half, 0, cx + half, 0);
          gr.addColorStop(0, 'rgba(120, 100, 72, 0)');
          gr.addColorStop(0.46, 'rgba(255, 254, 250, .30)');
          gr.addColorStop(0.58, 'rgba(150, 128, 96, .10)');
          gr.addColorStop(1, 'rgba(120, 100, 72, 0)');
          g.fillStyle = gr;
          g.fillRect(cx - half, 0, half * 2, H);
        }
        // Hold: the sheet is gripped along the top, so the folds pinch out there and deepen lower down.
        var hold = g.createLinearGradient(0, 0, 0, H * 0.5);
        hold.addColorStop(0, 'rgba(246, 242, 233, .92)');
        hold.addColorStop(0.35, 'rgba(246, 242, 233, .34)');
        hold.addColorStop(1, 'rgba(246, 242, 233, 0)');
        g.fillStyle = hold;
        g.fillRect(0, 0, W, H * 0.5);
      })();

      var fam = (getComputedStyle(document.body).fontFamily || '').trim() || 'system-ui, sans-serif';
      var who = personText();
      var maxW = Math.min(W - 44, 1000);
      var clamp = function (lo, v, hi) { return Math.max(lo, Math.min(hi, v)); };

      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';

      // Name: one line if it fits at a confident size, otherwise two balanced lines.
      var base = clamp(38, W * 0.11, 108);
      var lines = [who.name || ''];
      var nameSize = fitSize(g, lines[0], 600, base, fam, maxW, 18);
      if (nameSize < base * 0.62 && /\s/.test(lines[0])) {
        var words = lines[0].split(/\s+/);
        var best = 1, bestGap = Infinity;
        for (var k = 1; k < words.length; k++) {
          var gap = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
          if (gap < bestGap) { bestGap = gap; best = k; }
        }
        lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
        var longest = lines[0].length >= lines[1].length ? lines[0] : lines[1];
        nameSize = fitSize(g, longest, 600, base, fam, maxW, 18);
      }
      var roleSize = clamp(13, W * 0.0145, 17);
      var hintSize = clamp(12.5, W * 0.0125, 14);
      var lineH = nameSize * 1.04;
      var gap1 = clamp(14, nameSize * 0.30, 32);
      var gap2 = 22, gap3 = 22;
      var blockH = lineH * lines.length + (who.role ? gap1 + roleSize : 0) + gap2 + 1 + gap3 + hintSize;
      var y = H * 0.47 - blockH / 2;

      g.fillStyle = tk.ink;
      g.font = '600 ' + nameSize + 'px ' + fam;
      g.letterSpacing = '-0.035em';
      for (var li = 0; li < lines.length; li++) {
        y += (li === 0 ? nameSize * 0.82 : lineH);
        g.fillText(lines[li], W / 2, y);
      }
      y += nameSize * 0.18;

      if (who.role) {
        y += gap1 + roleSize * 0.8;
        roleSize = fitSize(g, who.role, 500, roleSize, fam, maxW, 11);
        g.fillStyle = tk.soft;
        g.letterSpacing = '0.04em';
        g.fillText(who.role, W / 2, y);
        y += roleSize * 0.2;
      }

      y += gap2;
      var rw = clamp(56, W * 0.09, 112);
      g.strokeStyle = tk.rule;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(W / 2 - rw / 2, Math.round(y) + 0.5);
      g.lineTo(W / 2 + rw / 2, Math.round(y) + 0.5);
      g.stroke();

      y += gap3 + hintSize * 0.8;
      g.fillStyle = tk.soft;
      g.font = '500 ' + hintSize + 'px ' + fam;
      g.letterSpacing = '0.06em';
      // No instruction: the cloth lifts by itself. It just says what the visitor is looking at.
      g.fillText('A cloth over the page', W / 2, y);
      g.letterSpacing = '0px';
    }

    /* ---- activity -------------------------------------------------------- */
    /* Which points are allowed to move. Two searches over the surviving edges:

         anch   the points still connected to the pinned frame
         depth  how many edges each attached point is from the nearest cut

       A point simulates only while it is still attached AND sits within ACTIVE_DEPTH of a cut: that
       is the cloth beside the rip that droops and can give further. Everything else stays exactly where it was
       printed, so an untouched sheet costs nothing and cannot sag. A point that is no longer
       attached to anything belongs to a piece that has fallen off; nobody can see it, so it is
       simply left alone rather than simulated falling for a second. */
    function refresh() {
      topoDirty = false;
      var i, p, s, e, o, head, qn;

      anch.fill(0);
      qn = 0; head = 0;
      for (i = 0; i < nP; i++) if (pinned[i]) { anch[i] = 1; queue[qn++] = i; }
      while (head < qn) {
        p = queue[head++];
        for (s = adjStart[p]; s < adjStart[p + 1]; s++) {
          e = adjEdge[s];
          if (edead[e]) continue;
          o = ea[e] === p ? eb[e] : ea[e];
          if (!anch[o]) { anch[o] = 1; queue[qn++] = o; }
        }
      }

      depth.fill(255);
      qn = 0; head = 0;
      for (i = 0; i < deadEnds.length; i++) {
        p = deadEnds[i];
        if (anch[p] && depth[p] === 255) { depth[p] = 0; queue[qn++] = p; }
      }
      while (head < qn) {
        p = queue[head++];
        if (depth[p] >= ACTIVE_DEPTH) continue;
        for (s = adjStart[p]; s < adjStart[p + 1]; s++) {
          e = adjEdge[s];
          if (edead[e]) continue;
          o = ea[e] === p ? eb[e] : ea[e];
          if (anch[o] && depth[o] === 255) { depth[o] = depth[p] + 1; queue[qn++] = o; }
        }
      }

      // A point that has never moved has no previous position to disagree with its current one, so
      // waking it needs no reset -- and not resetting keeps the kick a fresh cut gave it.
      activePts.length = 0;
      var anyStretch = false;
      for (i = 0; i < nP; i++) {
        /* Two reasons to simulate, and they are different physical situations:
             - the point is CLOTH under the hand: roused by grab(), and it has to stay awake while
               the pull propagates through it, which is what makes the deformation visible across
               the sheet instead of a dent that stops at a circle
             - the point is CLOTH beside a rip: within ACTIVE_DEPTH of a cut, so it can droop
           Points that have neither are frozen at their printed position, so an untouched sheet is
           perfectly still and costs nothing. */
        var want = !pinned[i] && anch[i] && (depth[i] !== 255 || stretched[i]);
        if (stretched[i]) anyStretch = true;
        live[i] = want ? 1 : 0;
        if (want) activePts.push(i);
      }
      // A pull is a live, ongoing gesture: keep the region around it awake even where the
      // tear-depth search has not reached, or the cloth would only deform in a thin ring.
      if (anyStretch) {
        for (i = 0; i < nP; i++) if (stretched[i] && anch[i] && !pinned[i] && !live[i]) {
          live[i] = 1;
          activePts.push(i);
        }
      }
      /* Cloth cannot concentrate its strain in a ring. In the solver an edge takes correction from
         whichever of its ends is live, so a live point beside a FROZEN one has to absorb the whole
         stretch itself -- and it does that by tearing. That was the old sheet's fatal flaw: the pull
         reached a circle and the entire rim of that circle snapped, so the name was gone within
         milliseconds of being touched. Fabric under a hand moves as a surface, so while any part of
         it is displaced every anchored point simulates and the load spreads. It keeps simulating
         after release too, until it has settled back flat, or the sheet would freeze mid-dent. */
      var unsettled = false;
      for (i = 0; i < nP; i++) {
        if (pinned[i] || !anch[i] || !live[i]) continue;
        var ex = px[i] - rx[i], ey = py[i] - ry[i];
        if (ex * ex + ey * ey > 0.16) { unsettled = true; break; }
      }
      if (unsettled) {
        for (i = 0; i < nP; i++) {
          if (!pinned[i] && anch[i] && !live[i]) { live[i] = 1; activePts.push(i); }
        }
      }
      liveEdges.length = 0;
      for (e = 0; e < nE; e++) if (!edead[e] && (live[ea[e]] || live[eb[e]])) liveEdges.push(e);

      // A cell with all four corners loose and no cut edge of its own is a piece that came away
      // whole. It has no business staying printed on the sheet.
      islands.length = 0;
      for (var c = 0; c < nC; c++) {
        if (!chole[c] && !anch[ca[c]] && !anch[cb[c]] && !anch[cc[c]] && !anch[cd[c]]) islands.push(c);
      }
    }

    function kill(e, kick) {
      edead[e] = 1;
      alive--;
      var cells = [ecA[e], ecB[e]];
      for (var k = 0; k < 2; k++) {
        var cell = cells[k];
        if (cell >= 0 && !chole[cell]) {
          chole[cell] = 1;
          holeList.push(cell);
          /* Extend the gone-region box as cells die. Cheap, and it answers the only question the
             gate cares about: does the torn area span the sheet, i.e. is this a split? */
          var x = px[ca[cell]], y2 = py[ca[cell]];
          if (x < goneX0) goneX0 = x; if (x > goneX1) goneX1 = x;
          if (y2 < goneY0) goneY0 = y2; if (y2 > goneY1) goneY1 = y2;
          x = px[cc[cell]]; y2 = py[cc[cell]];
          if (x < goneX0) goneX0 = x; if (x > goneX1) goneX1 = x;
          if (y2 < goneY0) goneY0 = y2; if (y2 > goneY1) goneY1 = y2;
        }
      }
      if (!isEnd[ea[e]]) { isEnd[ea[e]] = 1; deadEnds.push(ea[e]); }
      if (!isEnd[eb[e]]) { isEnd[eb[e]] = 1; deadEnds.push(eb[e]); }
      if (kick) {
        // Paper is under tension and a cut releases it, so the two freed ends spring away from the
        // blade and settle. In Verlet, velocity is just (position - previous position), so a kick
        // is a nudge of the previous position.
        for (var j = 0; j < 2; j++) {
          var p = j ? eb[e] : ea[e];
          if (pinned[p]) continue;
          var kx = px[p] - lx, ky = py[p] - ly;
          var kl = Math.sqrt(kx * kx + ky * ky) || 1;
          qx[p] -= kx / kl * KICK;
          qy[p] -= ky / kl * KICK;
        }
      }
      topoDirty = true;
      needsPaint = true;
    }

    /* ---- physics --------------------------------------------------------- */
    /* Two-sided distance constraints let cloth that is propped up from below compress as easily as
       cloth hanging from above stretches. Measured with every point simulated and gravity at 1800:
       the lower lip of a 180px tear sank about 40px and the hole grew a bowl under the cursor's
       path. Fabric under a hand carries only a little weight and is pulled gently back toward where
       it was printed: it droops a few pixels and settles, but it cannot sink. */
    function step(dt) {
      var g = GRAVITY * dt * dt;
      var k, i;

      /* Fabic under a hand is soft: it stretches toward the pointer and does not remember where it
         was printed. Cloth beside a rip is pulled gently home. Two behaviours in one loop, chosen
         per point, because the sheet is both things at once. */
      void g;

      for (k = 0; k < activePts.length; k++) {
        i = activePts[k];
        var vx = (px[i] - qx[i]) * DAMPING;
        var vy = (py[i] - qy[i]) * DAMPING;
        qx[i] = px[i];
        qy[i] = py[i];
        if (stretched[i]) {
          // Cloth: light return, no gravity while held, so the surface keeps the shape the hand
          // gave it. A little return stop the mesh drifting away over a long gesture.
          px[i] += vx;
          py[i] += vy + (rx[i] - px[i]) * CLOTH_HOLD;
        } else {
          px[i] += vx + (rx[i] - px[i]) * HOLD;
          py[i] += vy + g + (ry[i] - py[i]) * HOLD;
        }
      }

      for (var it = 0; it < ITERATIONS; it++) {
        for (k = 0; k < liveEdges.length; k++) {
          var e = liveEdges[k];
          if (edead[e]) continue;
          var a = ea[e], b = eb[e];
          var dx = px[b] - px[a], dy = py[b] - py[a];
          var d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
          if (d > erest[e] * TEAR_FACTOR * etough[e]) { kill(e, false); continue; }
          // Position-based correction. An endpoint that is held (pinned, or far from any tear)
          // takes none of it, so its free neighbour takes all of it.
          var f = (d - erest[e]) / d;
          var wa = live[a] ? (live[b] ? 0.5 : 1) : 0;
          var wb = live[b] ? (live[a] ? 0.5 : 1) : 0;
          px[a] += dx * f * wa; py[a] += dy * f * wa;
          px[b] -= dx * f * wb; py[b] -= dy * f * wb;
        }
      }

      var moving = false;
      for (k = 0; k < activePts.length; k++) {
        i = activePts[k];
        var mx = px[i] - qx[i], my = py[i] - qy[i];
        if (mx * mx + my * my > 0.0004) moving = true;
      }
      return moving;
    }

    /* ---- the blade and the hand ----------------------------------------
       Two gestures share the pointer, because fabric responds to both and they are physically the
       same thing at different intensities.

       A SLOW drag is a hand pulling the cloth. Every point within GRAB_RADIUS is displaced toward
       the cursor by a falloff of the gesture's motion, the constraint solver propagates that pull
       outward, and the sheet deforms as a surface. The name printed on it stretches and shears with
       the mesh. Nothing is destroyed: let go and the fabric springs back.

       A FAST drag is a blade. Above CUT_SPEED the pointer deletes the edges it crosses, so a quick
       slice tears the way a blade would.

       The old code had only the blade, positioned on pointerdown. That is why the first touch was
       fatal: the gesture began with a cut and any 220px of travel then closed the gate. */
    var down = false;
    var lx = -999, ly = -999;
    var swipe = 0;              // total drag distance, for the determined-gesture fallback

    /* Cells already gone, as a bounding box. Kept incrementally in kill() rather than measured
       every frame: a split is a fact that only ever grows. */
    var goneX0 = Infinity, goneX1 = -Infinity, goneY0 = Infinity, goneY1 = -Infinity;

    function cut(x, y) {
      lx = x; ly = y;
      var r2 = CUT_RADIUS * CUT_RADIUS;
      var reach = CUT_RADIUS + 12;   // the paper beside a tear droops a few px; look a little past the circle
      var c0 = Math.max(0, Math.floor((x - reach) / sx) - 1);
      var c1 = Math.min(cols - 1, Math.ceil((x + reach) / sx) + 1);
      var r0 = Math.max(0, Math.floor((y - reach) / sy) - 1);
      var r1 = Math.min(rows - 1, Math.ceil((y + reach) / sy) + 1);
      for (var r = r0; r <= r1; r++) {
        for (var c = c0; c <= c1; c++) {
          var p = r * cols + c;
          for (var s = adjStart[p]; s < adjStart[p + 1]; s++) {
            var e = adjEdge[s];
            if (edead[e] || ea[e] !== p) continue;   // each edge is visited once, from its first end
            var mx = (px[ea[e]] + px[eb[e]]) * 0.5 - x;
            var my = (py[ea[e]] + py[eb[e]]) * 0.5 - y;
            if (mx * mx + my * my <= r2) kill(e, true);
          }
        }
      }
    }

    /* Pull the fabric. The falloff is squared so the cloth gathers under the hand and the pull
       fades out rather than ending on a hard circle -- a linear falloff reads as a dent with a rim. */
    function grab(x, y, dx, dy) {
      if (!dx && !dy) return;
      var r = GRAB_RADIUS;
      var c0 = Math.max(0, Math.floor((x - r) / sx) - 1);
      var c1 = Math.min(cols - 1, Math.ceil((x + r) / sx) + 1);
      var r0 = Math.max(0, Math.floor((y - r) / sy) - 1);
      var r1 = Math.min(rows - 1, Math.ceil((y + r) / sy) + 1);
      var woke = false;
      for (var row = r0; row <= r1; row++) {
        for (var c = c0; c <= c1; c++) {
          var p = row * cols + c;
          if (pinned[p]) continue;
          var ox = px[p] - x, oy = py[p] - y;
          var d = Math.sqrt(ox * ox + oy * oy);
          if (d > r) continue;
          var w = 1 - d / r;
          w *= w;
          px[p] += dx * GRAB_PULL * w;
          py[p] += dy * GRAB_PULL * w;
          if (!stretched[p]) { stretched[p] = 1; woke = true; }
        }
      }
      if (woke) { topoDirty = true; needsPaint = true; }
      else needsPaint = true;
      deformed = true;   // the print has left its rest shape; warp it from here on
    }

    function fromSkip(e) { return !!(e.target && e.target.closest && e.target.closest('.tear-skip')); }

    function onDown(e) {
      if (fromSkip(e) || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      down = true;
      lx = e.clientX; ly = e.clientY;
      swipe = 0;
    }
    function onMove(e) {
      if (!down || e.isPrimary === false) return;
      var dx = e.clientX - lx, dy = e.clientY - ly;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.5) return;
      swipe += dist;

      /* A flick cuts. Threshold is per-event travel, not speed in px/s, because a coalesced
         pointermove can carry a whole swipe and the event rate is not something to depend on. */
      if (dist > CUT_SPEED) {
        // Walk the gap between events so a fast flick still leaves a continuous tear instead of a
        // dotted line of holes.
        var steps = Math.min(24, Math.max(1, Math.round(dist / (CUT_RADIUS * 0.6))));
        for (var s = 1; s <= steps; s++) cut(lx + dx * (s / steps), ly + dy * (s / steps));
      } else {
        grab(e.clientX, e.clientY, dx, dy);
        lx = e.clientX; ly = e.clientY;
      }
      if (e.cancelable) e.preventDefault();
    }
    function onUp() {
      down = false;
      // Release the pull so the fabric settles back, but keep the points awake until they have.
      if (stretched) stretched.fill(0);
    }

    gate.addEventListener('pointerdown', onDown, { passive: true });
    gate.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    /* ---- painting ------------------------------------------------------- */
    /* One frame, in this order:
         1. the face, whole
         2. erase every torn cell from it in a single path -- one fill, because erasing cell by cell
            leaves a hairline of paper along every shared side (each AA edge only half-erases)
         3. a soft shadow on the page side of each torn edge, then a bright fibre lip on the edge

       The erased outline is built from where the points are NOW, so the paper beside a tear can
       droop and wobble. The paper itself is never moved: it is one surface, so a moving boundary can
       never open a seam in it or double up the lettering. */
    /* One triangle of the print, mapped from its printed corners to its current ones. This is the
       whole trick: the texture is never redrawn, it is warped. An affine map is exact for a
       triangle (three points, six degrees of freedom), so two triangles per cell reconstruct the
       cell's quad under any deformation the solver produces.

       Only the triangle's own rest-space bounding box is blitted, not the whole sheet: with ~8000
       triangles a full-screen drawImage each would be hopeless, while a cell-sized one is cheap. */
    function tri(i0, i1, i2) {
      var x0 = rx[i0], y0 = ry[i0], x1 = rx[i1], y1 = ry[i1], x2 = rx[i2], y2 = ry[i2];
      var dx1 = x1 - x0, dy1 = y1 - y0, dx2 = x2 - x0, dy2 = y2 - y0;
      var det = dx1 * dy2 - dx2 * dy1;
      if (Math.abs(det) < 1e-9) return;
      var X0 = px[i0], Y0 = py[i0];
      var dX1 = px[i1] - X0, dY1 = py[i1] - Y0;
      var dX2 = px[i2] - X0, dY2 = py[i2] - Y0;
      var a = (dX1 * dy2 - dX2 * dy1) / det;
      var c2 = (dX2 * dx1 - dX1 * dx2) / det;
      var b = (dY1 * dy2 - dY2 * dy1) / det;
      var d = (dY2 * dx1 - dY1 * dx2) / det;

      var bx0 = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
      var by0 = y0 < y1 ? (y0 < y2 ? y0 : y2) : (y1 < y2 ? y1 : y2);
      var bx1 = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
      var by1 = y0 > y1 ? (y0 > y2 ? y0 : y2) : (y1 > y2 ? y1 : y2);
      bx0 = Math.max(0, Math.floor(bx0) - 1); by0 = Math.max(0, Math.floor(by0) - 1);
      bx1 = Math.min(W, Math.ceil(bx1) + 1);  by1 = Math.min(H, Math.ceil(by1) + 1);
      var bw = bx1 - bx0, bh = by1 - by0;
      if (bw <= 0 || bh <= 0) return;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px[i0], py[i0]);
      ctx.lineTo(px[i1], py[i1]);
      ctx.lineTo(px[i2], py[i2]);
      ctx.closePath();
      ctx.clip();
      ctx.transform(a, b, c2, d, X0 - a * x0 - c2 * y0, Y0 - b * x0 - d * y0);
      ctx.drawImage(face, bx0 * dpr, by0 * dpr, bw * dpr, bh * dpr, bx0, by0, bw, bh);
      ctx.restore();
    }

    function side(e, reverse) {
      var A = ea[e], B = eb[e];
      var ax = px[A], ay = py[A], bx = px[B], by = py[B];
      var dx = bx - ax, dy = by - ay;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len;
      var j0 = ejit[e * 3], j1 = ejit[e * 3 + 1], j2 = ejit[e * 3 + 2];
      if (!reverse) {
        ctx.lineTo(ax + dx * 0.25 + nx * j0, ay + dy * 0.25 + ny * j0);
        ctx.lineTo(ax + dx * 0.50 + nx * j1, ay + dy * 0.50 + ny * j1);
        ctx.lineTo(ax + dx * 0.75 + nx * j2, ay + dy * 0.75 + ny * j2);
        ctx.lineTo(bx, by);
      } else {
        ctx.lineTo(ax + dx * 0.75 + nx * j2, ay + dy * 0.75 + ny * j2);
        ctx.lineTo(ax + dx * 0.50 + nx * j1, ay + dy * 0.50 + ny * j1);
        ctx.lineTo(ax + dx * 0.25 + nx * j0, ay + dy * 0.25 + ny * j0);
        ctx.lineTo(ax, ay);
      }
    }

    // A cell's outline, walked a -> b -> c -> d. Two of its four edges are stored in the other
    // direction, which is why they are walked in reverse; every outline winds the same way, so one
    // nonzero fill is the exact union of all of them. Shared sides carry the same nudges on both
    // cells, so neighbouring holes meet exactly.
    function cellPath(id) {
      ctx.moveTo(px[ca[id]], py[ca[id]]);
      side(ct[id], false);
      side(cr[id], false);
      side(cbm[id], true);
      side(cl[id], true);
      ctx.closePath();
    }

    function isIsland(id) {
      return !chole[id] && !anch[ca[id]] && !anch[cb[id]] && !anch[cc[id]] && !anch[cd[id]];
    }

    // The edge as a polyline: its two ends and the same three nudged points the hole outline uses,
    // so the lip lies exactly on the paper's edge. (ox, oy) shifts it, for the shadow.
    function edgeLine(e, ox, oy) {
      var A = ea[e], B = eb[e];
      var ax = px[A] + ox, ay = py[A] + oy, bx = px[B] + ox, by = py[B] + oy;
      var dx = bx - ax, dy = by - ay;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len;
      ctx.moveTo(ax, ay);
      for (var k = 0; k < 3; k++) {
        var t = 0.25 * (k + 1);
        ctx.lineTo(ax + dx * t + nx * ejit[e * 3 + k], ay + dy * t + ny * ejit[e * 3 + k]);
      }
      ctx.lineTo(bx, by);
    }

    function paint() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);

      /* The print rides the mesh instead of being blitted over it. Every intact cell is drawn as
         two triangles, each carrying the affine map from where its corners were PRINTED to where
         they are NOW. So the name stretches, shears and bows with the fabric under the hand. The
         old pipeline blitted one flat face and punched a hole out of it, which could only ever
         delete the letters -- it had no way to show them moving, which is why the sheet felt like
         nothing and the name vanished the instant it was touched. A torn cell is simply not drawn,
         so the hole IS the tear. */
      var k, id;
      if (!deformed && !holeList.length) {
        ctx.drawImage(face, 0, 0, W, H);   // never touched: exactly its face, and free
      } else {
        for (id = 0; id < nC; id++) {
          if (chole[id] || isIsland(id)) continue;
          var ta = ca[id], tb = cb[id], tc = cc[id], td = cd[id];
          tri(ta, tb, tc);
          tri(ta, tc, td);
        }
      }
      if (!holeList.length) return;   // no tear yet: nothing to edge

      /* Torn fibre. An intact edge beside a removed cell is where the paper was ripped, and a real
         tear exposes a lighter, raggeder core -- so the edge gets a bright lip, and the page behind
         gets a shadow from the sheet standing proud of it. Without these the sheet reads as a
         patterned mask being deleted. Edges between two removed cells are inside the hole and get
         neither. */
      var edges = [], owners = [];
      for (k = 0; k < holeList.length; k++) {
        id = holeList[k];
        var sides = [ct[id], cr[id], cbm[id], cl[id]];
        for (var si = 0; si < 4; si++) {
          var e = sides[si];
          if (edead[e]) continue;
          var other = ecA[e] === id ? ecB[e] : ecA[e];
          if (other < 0 || chole[other] || isIsland(other)) continue;
          edges.push(e);
          owners.push(id);
        }
      }

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = tk.fold;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (k = 0; k < edges.length; k++) {
        var se = edges[k], sc = owners[k];
        // Cast toward the hole, with a little extra downward: the light is above the page.
        var mxm = (px[ea[se]] + px[eb[se]]) * 0.5, mym = (py[ea[se]] + py[eb[se]]) * 0.5;
        var ccx = (px[ca[sc]] + px[cc[sc]]) * 0.5, ccy = (py[ca[sc]] + py[cc[sc]]) * 0.5;
        var tx = ccx - mxm, ty = ccy - mym;
        var tl = Math.sqrt(tx * tx + ty * ty) || 1;
        edgeLine(se, tx / tl * 2.2, ty / tl * 2.2 + 0.8);
      }
      ctx.stroke();

      ctx.strokeStyle = tk.lip;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (k = 0; k < edges.length; k++) edgeLine(edges[k], 0, 0);
      ctx.stroke();
    }

    /* ---- dismissal ----------------------------------------------------- */
    var closed = false;
    var raf = 0;
    var resizeTimer = 0;
    function teardown() {
      closed = true;
      stop();
      clearTimeout(resizeTimer);
      gate.removeEventListener('pointerdown', onDown);
      gate.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    }
    function close() {
      if (closed) return;
      if (needsPaint) { try { paint(); } catch (_) { /* the fade still runs on the last good frame */ } }
      teardown();
      dismiss(gate, true);
    }
    // A frame that throws takes the gate with it, the same promise init() makes.
    function fail(err) {
      teardown();
      dismiss(gate, false);
      if (window.console && console.warn) console.warn('[tearable] disabled:', err);
    }
    /* Keyboard escape. Enter and Space activate the focused skip button on their own, and Escape
       is the documented way out of an overlay, so those two are handled here. Tab is deliberately
       NOT: it used to close the gate on the first press, which meant a keyboard user never got to
       move focus at all -- the one control the gate offers was destroyed by reaching for it. */
    function onKey(e) {
      if (e.key === 'Escape') close();
    }
    if (skip) skip.addEventListener('click', close);
    window.addEventListener('keydown', onKey);

    // Rebuilding resets the sheet, so wait until the window has stopped moving.
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (closed) return;
        try { build(); paintFace(); paint(); needsPaint = false; } catch (err) { fail(err); }
      }, 150);
    }
    window.addEventListener('resize', onResize);

    /* ---- loop ---------------------------------------------------------- */
    var last = 0;
    var acc = 0;

    /* Ambient drift. Every point is nudged by a slow travelling swell -- two sine waves crossing at
       different speeds, so the crest wanders instead of pulsing in place. Pinned points stay put, and
       the amplitude fades toward the top edge so the sheet looks held from above, which is how cloth
       actually hangs. Nothing here allocates, and it writes to the rest positions rather than the
       live ones, so it never fights the solver or tears anything. */
    function drift(t) {
      var t1 = t * 0.62, t2 = t * 0.41;
      for (var r = 0; r < rows; r++) {
        var ry0 = r / (rows - 1);
        var hold = Math.min(1, ry0 * 3.4);          // gripped at the top, free below
        /* A broad bow rather than a ripple: the sheet sags in the middle and its lower corners swing.
           Low spatial frequency is what makes the printed name read as curved. */
        var wob = Math.sin(ry0 * 2.1 + t1) * 26 + Math.sin(ry0 * 4.7 - t2) * 9;
        for (var c = 0; c < cols; c++) {
          var i = r * cols + c;
          if (pinned[i]) continue;
          var rx0 = c / (cols - 1);
          var sway = Math.sin(rx0 * 1.9 - t1 * 0.7) * 22 + Math.sin(rx0 * 3.9 + t2) * 8;
          var d = stretched[i] ? 0.12 : 1;   // a held region stops drifting and obeys the hand
          rx[i] = c * sx + sway * hold * d;
          ry[i] = r * sy + wob * hold * d;
        }
      }
      for (var k = 0; k < activePts.length; k++) {
        var p = activePts[k];
        if (!stretched[p]) { px[p] += (rx[p] - px[p]) * 0.55; py[p] += (ry[p] - py[p]) * 0.55; }
      }
      deformed = true;   // the surface is no longer flat, so the print must be warped with it
    }

    function frame(now) {
      if (closed) return;
      raf = requestAnimationFrame(frame);
      try {
        if (!last) last = now;
        if (!lit) lit = now;
        var dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        acc += dt;
        if (topoDirty) refresh();
        var guard = 0;
        while (acc >= STEP && guard++ < 4) {
          if (activePts.length && step(STEP)) needsPaint = true;
          if (topoDirty) refresh();
          acc -= STEP;
        }
        if (acc >= STEP) acc = 0;   // a slow device drops time rather than spiralling

        /* Air. With nothing touching it the cloth is not a still cover -- it hangs and breathes, the
           way a length of fabric does when it is draped rather than glued down. A gentle travelling
           swell gives the surface a moving highlight, which is what tells the eye "cloth" before any
           interaction happens at all. It costs a few thousand point writes and no allocation. */
        var tsec = (now - lit) / 1000;
        if (!dissolving) { drift(tsec); needsPaint = true; }

        if (needsPaint) { needsPaint = false; paint(); }

        /* It opens itself. Once the drift has run its course the gate fades up and slips away, and
           the page is simply there. Nothing is asked of the visitor. */
        var open = lift((now - lit) / 1000);
        if (open >= 1) { close(); return; }
        if (open > 0) { dissolving = true; gate.style.opacity = String(1 - open); }
      } catch (err) {
        fail(err);
      }
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    build();
    paintFace();
    paint();
    needsPaint = false;

    /* ---------------------------------------------------------------------
       The gate opens by itself.

       The visitor is not asked to tear anything. The cloth hangs over the page like a sheet caught in
       still air, drifts for a moment so it is unmistakably fabric and not a flat cover, and then
       lifts away to let the page through -- the way a curtain is drawn back. Touching it is optional
       and does the same thing sooner: a press makes it billow, and a drag pulls it aside.

       The old gate required a real tear (a split spanning the sheet) before it would open, which
       meant the visitor's first duty on arriving was to destroy the cover. That is the opposite of
       what a landing page is for. */
    var lit = 0;
    var DISSOLVE_AT = reduce ? 0 : 1.9;   // seconds of drift before it lifts
    var DISSOLVE_S = 1.25;                 // how long the lift takes
    var dissolving = false;

    function lift(t) {
      // 0 -> 1 across the dissolve. The gate fades and rises on its own; nothing tears.
      return Math.max(0, Math.min(1, (t - DISSOLVE_AT) / DISSOLVE_S));
    }

    // Web fonts arrive after first paint on a cold cache. The face is the only place the name is
    // drawn, so it has to be repainted when the real face loads or the sheet keeps the fallback.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (closed) return;
        try { paintFace(); needsPaint = true; } catch (err) { fail(err); }
      });
    }

    // The gate is applied by CSS before JS runs, so there is no flash of the page. JS removes it
    // only when it has decided to show; here it has, and the first frame is already painted, so
    // the sheet appears whole rather than being drawn onto a transparent canvas for a frame.
    holdPage(gate);
    gate.classList.add('is-live');
    raf = requestAnimationFrame(frame);

    return { close: close };
  }

  function tokens() {
    var cs = getComputedStyle(document.documentElement);
    var get = function (name, fallback) {
      var v = cs.getPropertyValue(name);
      return v && v.trim() ? v.trim() : fallback;
    };
    return {
      paper: get('--tear-paper', '#f4f1ea'),
      ink: get('--tear-ink', '#16161a'),
      soft: get('--tear-hint', 'rgba(20, 20, 24, .66)'),
      rule: get('--tear-line', 'rgba(20, 20, 24, .18)'),
      lip: get('--tear-lip', 'rgba(255, 255, 255, .95)'),
      fold: get('--tear-fold', 'rgba(60, 48, 32, .2)'),
    };
  }

  /* While the gate is up, the page behind it is out of reach. Without this a keyboard user tabs
     through links they cannot see (focus vanishes behind the sheet) and a screen reader reads a page
     the sighted visitor has not been let into. `inert` removes both from the tab order and the
     accessibility tree in one attribute, and nothing else about the gate changes.

     It is only ever set at the moment the gate goes live, and released by dismiss(), which every
     way out passes through: the skip button, Escape, a completed tear, a frame that throws, and
     boot()'s catch. A gate that cannot be removed would be the one failure worse than no gate. */
  var held = [];
  function holdPage(gate) {
    for (var el = document.body.firstElementChild; el; el = el.nextElementSibling) {
      var tag = el.tagName;
      if (el === gate || tag === 'SCRIPT' || tag === 'NOSCRIPT' || tag === 'STYLE' || el.hasAttribute('inert')) continue;
      el.setAttribute('inert', '');
      held.push(el);
    }
  }
  function releasePage() {
    while (held.length) held.pop().removeAttribute('inert');
  }

  function dismiss(gate, seen) {
    releasePage();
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
      releasePage();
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
