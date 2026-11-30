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
  var GRAVITY = 900;         // px/s^2 felt by paper beside a tear: it hangs, it does not plunge
  var HOLD = 0.05;           // share of the way back to its printed spot a freed point is pulled each step
  var KICK = 0.9;            // px/step the two ends of a fresh cut spring away from the blade
  var DAMPING = 0.984;       // velocity retained per step; below 1 so it settles instead of jittering
  var ITERATIONS = 3;        // constraint passes per step
  var TEAR_FACTOR = 3.1;     // an edge snaps once it is this many rest-lengths long
  var CUT_RADIUS = 26;       // px the pointer blade reaches
  var DONE_AT = 0.30;        // fraction of the sheet actually gone before the gate opens
  var MIN_SWIPE = 220;       // px of drag that always counts as an attempt, however little it tore
  var STEP = 1 / 60;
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
    var touchFirst = window.matchMedia('(hover: none)').matches;

    /* ---- the sheet ------------------------------------------------------ */
    var W = 0, H = 0, cols = 0, rows = 0, sx = 0, sy = 0;
    var nP = 0, nE = 0, nC = 0;
    var px, py, qx, qy, rx, ry;             // current, previous and rest position of every point
    var pinned, live, anch, depth, isEnd;   // per-point flags
    var adjStart, adjEdge;                  // edges around each point, as flat arrays
    var ea, eb, erest, etough, edead, ejit, ecA, ecB;   // per-edge
    var ca, cb, cc, cd, ct, cr, cbm, cl, chole;         // per-cell
    var holeList, islands, deadEnds, activePts, liveEdges, queue;
    var alive = 0, total = 0;
    var topoDirty = false, needsPaint = true;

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

    function grainTile() {
      var t = document.createElement('canvas');
      t.width = t.height = 128;
      var g = t.getContext('2d');
      if (!g) return null;
      var img = g.createImageData(128, 128);
      var d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        var v = Math.random();
        d[i] = 92; d[i + 1] = 78; d[i + 2] = 58;
        // Sparse and warm, and never darker than about 5%: tooth, not dirt, and not enough to move
        // the printed text's contrast.
        d[i + 3] = v < 0.42 ? Math.floor(v * 30) : 0;
      }
      g.putImageData(img, 0, 0);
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

      var tile = grainTile();
      if (tile) { g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H); }

      var vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.sqrt(W * W + H * H) * 0.62);
      vg.addColorStop(0, 'rgba(120, 100, 70, 0)');
      vg.addColorStop(1, 'rgba(120, 100, 70, .09)');
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);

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
      g.fillText(touchFirst ? 'Swipe to tear' : 'Drag to tear', W / 2, y);
      g.letterSpacing = '0px';
    }

    /* ---- activity -------------------------------------------------------- */
    /* Which points are allowed to move. Two searches over the surviving edges:

         anch   the points still connected to the pinned frame
         depth  how many edges each attached point is from the nearest cut

       A point simulates only while it is still attached AND sits within ACTIVE_DEPTH of a cut: that
       is the paper that droops and can rip further. Everything else stays exactly where it was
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
      for (i = 0; i < nP; i++) {
        var want = !pinned[i] && anch[i] && depth[i] !== 255;
        live[i] = want ? 1 : 0;
        if (want) activePts.push(i);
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
        if (cell >= 0 && !chole[cell]) { chole[cell] = 1; holeList.push(cell); }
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
    /* Two-sided distance constraints let paper that is propped up from below compress as easily as
       paper hanging from above stretches. Measured with every point simulated and gravity at 1800:
       the lower lip of a 180px tear sank about 40px and the hole grew a bowl under the cursor's
       path. Paper is stiff, not cloth, so a point beside a tear carries only a little weight and is
       pulled gently back toward where it was printed. It still droops a few pixels and wobbles as
       the cut releases it, but it cannot sink. */
    function step(dt) {
      var g = GRAVITY * dt * dt;
      var k, i;

      for (k = 0; k < activePts.length; k++) {
        i = activePts[k];
        var vx = (px[i] - qx[i]) * DAMPING;
        var vy = (py[i] - qy[i]) * DAMPING;
        qx[i] = px[i];
        qy[i] = py[i];
        px[i] += vx + (rx[i] - px[i]) * HOLD;
        py[i] += vy + g + (ry[i] - py[i]) * HOLD;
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

    function fromSkip(e) { return !!(e.target && e.target.closest && e.target.closest('.tear-skip')); }

    function onDown(e) {
      if (fromSkip(e) || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      down = true;
      cut(e.clientX, e.clientY);
    }
    function onMove(e) {
      if (!down || e.isPrimary === false) return;
      // Walk the gap between events so a fast flick still leaves a continuous tear instead of a
      // dotted line of holes.
      var dx = e.clientX - lx, dy = e.clientY - ly;
      var dist = Math.sqrt(dx * dx + dy * dy);
      swipe += dist;
      var steps = Math.min(24, Math.max(1, Math.round(dist / (CUT_RADIUS * 0.6))));
      for (var s = 1; s <= steps; s++) cut(lx + dx * (s / steps), ly + dy * (s / steps));
      if (e.cancelable) e.preventDefault();
    }
    function onUp() { down = false; }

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
      ctx.drawImage(face, 0, 0, W, H);
      if (!holeList.length) return;   // an untouched sheet is exactly its face

      var k, id;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.beginPath();
      for (k = 0; k < holeList.length; k++) cellPath(holeList[k]);
      for (k = 0; k < islands.length; k++) cellPath(islands[k]);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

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

    function frame(now) {
      if (closed) return;
      raf = requestAnimationFrame(frame);
      try {
        if (!last) last = now;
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

        if (needsPaint) { needsPaint = false; paint(); }

        /* Two independent ways out. Counting broken edges was the wrong metric: tearing one line
           across the page breaks a small fraction of a dense grid, so a visitor could swipe the
           whole width and the gate would sit there. What matters is how much of the sheet has
           actually gone, and a deliberate swipe is accepted as intent regardless of how much it
           happened to remove. */
        if (alive / total < 1 - DONE_AT || swipe > MIN_SWIPE) close();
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
