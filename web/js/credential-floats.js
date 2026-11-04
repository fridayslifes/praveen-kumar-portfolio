/* Credential chips that wander over the whole site — every page, following the scroll because the
   layer is fixed. They drift around the text instead of sitting on it, and they play catch-me-if-
   you-can: reached for, a chip bolts -- a real burst, well above a drifting cursor -- and then it
   tires into a jog so a hand that keeps going still lands on it; left alone, it comes back for the
   pointer and circles just out of arm's reach. Once caught it rides along with the pointer, so a
   click actually lands. Drag one and it stays where you put it; positions are kept for the rest of
   the visit, so a chip you parked on the home page is still parked in the case study. A click either
   opens the detail beside the chip (stickers) or hands off to the page that owns the detail (badges
   with an href). Nothing here invents a credential: chips render from data.js, and an empty list
   takes the whole layer out of the page. The page paints with no stickers at all and they arrive
   one at a time; they keep their distance from each other and each owns a corner of the field; and
   the nav switches let a visitor park them as a list or take the wall away, which stops the frame
   loop rather than hiding it. */
(() => {
  const D = window.PORTFOLIO || {};
  const layer = document.getElementById('site-floats');
  if (!layer) return;

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const httpUrl = (u) => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
  const hashUrl = (u) => /^#[A-Za-z][\w:.-]*$/.test(String(u || '').trim()) ? String(u).trim() : '';
  const ASSET = /^assets\/[A-Za-z0-9._/-]+\.(?:png|jpg|jpeg|svg|webp|gif)$/;
  const AV = Number(D.assetsVersion) > 0 ? Number(D.assetsVersion) : 1;
  const assetUrl = (p) => (p ? `${p}?v=${AV}` : '');

  const read = (arr, kind) => (Array.isArray(arr) ? arr : []).map((raw) => ({
    kind,
    id: String(raw.id || ''),
    name: String(raw.name || ''),
    issuer: String(raw.issuer || ''),
    date: String(raw.date || ''),
    status: String(raw.status || ''),
    summary: String(raw.summary || ''),
    detail: String(raw.detail || ''),
    howToEarn: String(raw.howToEarn || ''),
    credentialId: String(raw.credentialId || ''),
    verifyUrl: httpUrl(raw.verifyUrl),
    href: kind === 'badge' ? hashUrl(raw.href) || httpUrl(raw.href) : '',
    img: ASSET.test(String(raw.img || '')) ? String(raw.img) : '',
    alt: String(raw.alt || ''),
    earned: raw.earned !== false,
  })).filter((e) => e.id && e.name);

  const entries = [...read(D.badges, 'badge'), ...read(D.stickers, 'sticker')];
  if (!entries.length) { layer.remove(); return; }

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false;
  /* Roaming is a visitor choice, so it persists like the theme. Switching it off also releases the
     frame loop, because a parked list has nothing left to animate. */
  const ROAM_STORE = 'credential-roam';
  let roaming = (() => {
    try { return localStorage.getItem(ROAM_STORE) !== 'off'; } catch { return true; }
  })();
  /* Whether the chips are on screen at all is the same kind of visitor choice. Hidden is not just
     transparent: the frame loop is released and the layer leaves the render tree. */
  const VIS_STORE = 'credential-visible';
  let shown = (() => {
    try { return localStorage.getItem(VIS_STORE) !== 'off'; } catch { return true; }
  })();
  /* Arrival window, read back out of the stylesheet so CSS stays the single place it is tuned.
     Nothing is on screen until this fires, so the page paints first and the stickers come after. */
  const arriveMs = () => {
    const v = getComputedStyle(layer).getPropertyValue('--chip-arrive');
    return parseFloat(v) || 420;
  };
  const staggerMs = () => {
    const v = getComputedStyle(layer).getPropertyValue('--chip-stagger');
    return parseFloat(v) || 90;
  };
  /* A visitor who left the site with the wall hidden should not see it arrive first. */
  if (!shown) layer.classList.add('is-hidden');
  const STORE = 'credential-floats';
  const PAD = 10;
  /* Catch-me-if-you-can. A chip has two moods and a gap between them, so it does not stutter on
     the edge of one radius: reached for, it bolts; left alone, it comes back for the cursor and
     holds just out of arm's reach. The bolt is a burst that bleeds off into a jog and costs
     stamina, so the one that got away is still catchable a second later -- and the walk back is
     what makes it a game rather than an escape. */
  const FLEE_RADIUS = 160;
  const FLEE_EXIT = 250;
  const DASH_SPEED = 470;
  const FLEE_SPEED = 150;
  const DASH_TIRE = 2.6;
  const STAMINA_MAX = 3;
  const STAMINA_REST = 0.7;
  const CATCH_SPEED = 175;
  const TEASE = 118;
  const FOLLOW_SPEED = 260;
  const DRIFT = 26;
  const DRAG_SLOP = 8;
  const SMOOTH = 5;
  const ESCAPE_SPEED = 130;
  const DOCK_GAP = 74;
  /* Balance. Every chip owns one open cell, chosen so the six are as far apart as the page allows,
     and drifts home only when it has strayed. Separation keeps pairs off each other; this is what
     keeps them off each other *and* spread over the whole page instead of piling in one gap. */
  const HOME_PULL = 30;
  const HOME_STRAY = 1.6;
  /* Content is a field, not a wall: a chip starts turning AVOID_RADIUS out and runs harder the
     closer it gets, so it never has to escape after landing on a sentence. */
  const AVOID_RADIUS = 150;
  const AVOID_SPEED = 260;
  /* Openness is read from a coarse free-space grid, not from the block list: a chip that only
     knows "away from the nearest block" walks into the corner and stays there, because nothing
     ever pulls it back toward the middle of an empty region. */
  const GRID_CELL = 56;
  const BIAS_EVERY = 450;
  /* Separation. Two chips that settle side by side read as one object, so each steers away from
     any neighbour inside SEP_GAP and anything actually overlapping is moved apart outright --
     steering alone still lets a cornered pair touch. Six chips is fifteen pairs, and a plain
     double loop beats a spatial grid at this count: the grid would cost a rebuild every frame to
     save comparisons that do not add up until a few hundred agents. */
  const SEP_GAP = () => SIZE() * 1.35;
  const SEP_SPEED = 90;
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const SIZE = () => (window.innerWidth <= 734 ? 46 : 58);
  /* Read once and keep. getComputedStyle inside the frame loop forces a style recalculation for
     every chip, every frame, and that is where the stutter came from. */
  let navH = 52;
  const readNav = () => { navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 52; };
  readNav();
  const navPad = () => navH + PAD;

  const saved = (() => {
    try { return JSON.parse(sessionStorage.getItem(STORE) || '{}') || {}; } catch { return {}; }
  })();

  const rand = (min, max) => min + Math.random() * (max - min);
  const now0 = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const bounds = () => ({
    w: Math.max(window.innerWidth || 0, SIZE() + PAD * 2),
    h: Math.max(window.innerHeight || 0, navPad() + SIZE() + PAD),
  });
  const clampX = (v, w, s) => Math.min(Math.max(v, PAD), Math.max(w - s - PAD, PAD));
  const clampY = (v, h, s) => Math.min(Math.max(v, navPad()), Math.max(h - s - PAD, navPad()));

  const place = (e, i) => {
    const { w, h } = bounds();
    const s = SIZE();
    const prev = saved[e.id];
    const x = Number.isFinite(prev?.x) ? prev.x : PAD + (w - s - PAD * 2) * (0.06 + 0.88 * ((i * 0.37) % 1));
    const y = Number.isFinite(prev?.y) ? prev.y : navPad() + (h - navPad() - s - PAD) * (0.05 + 0.9 * ((i * 0.61 + 0.19) % 1));
    return { x: clampX(x, w, s), y: clampY(y, h, s) };
  };

  /* Obstacles -----------------------------------------------------------
     Anything that carries meaning on screen is a region a chip slides around rather than sits on.
     Rects refresh on scroll and resize, never per frame. */
  /* Real reading matter, real panels, and the hero's own composition. The portrait and the orbit
     bubbles are not text, but a sticker parked on the face or on a section icon is a defect the
     owner sees immediately -- and worse at browser zoom, where the fixed 58px chip grows relative
     to a stage that is clamping to its minimum height. Inline links stay out: they are small,
     scattered and nested inside blocks already listed, and dodging each one threw chips straight
     into the neighbouring paragraph. */
  const OBSTACLES = 'h1, h2, h3, h4, p, blockquote, figcaption, .card, .bento-card, .badge-card,'
    + ' .tile, .mock, .quote-card, .oss-panel, .float-pop,'
    + ' .portrait, .orbit-bubble, .orbit-label, .orbit-preview, .stage-hint, .play-toggle, .dots, .btn';
  let blocks = [];
  const remeasure = () => {
    blocks = [];
    document.querySelectorAll(OBSTACLES).forEach((el) => {
      if (layer.contains(el)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) return;
      blocks.push({ x: r.left, y: r.top, w: r.width, h: r.height });
    });
    buildGrid();
    maybeAssignHomes();
  };
  let grid = null;
  const buildGrid = () => {
    const { w, h } = bounds();
    const cols = Math.max(1, Math.ceil(w / GRID_CELL));
    const rows = Math.max(1, Math.ceil(h / GRID_CELL));
    const cells = new Uint8Array(cols * rows).fill(1);
    const yTop = navPad();
    for (let i = 0; i < cols * rows; i += 1) {
      if (Math.floor(i / cols) * GRID_CELL < yTop) cells[i] = 0;   // under the header is not open space
    }
    for (let i = 0; i < blocks.length; i += 1) {
      const b = blocks[i];
      const c0 = Math.max(0, Math.floor(b.x / GRID_CELL));
      const c1 = Math.min(cols - 1, Math.floor((b.x + b.w) / GRID_CELL));
      const r0 = Math.max(0, Math.floor(b.y / GRID_CELL));
      const r1 = Math.min(rows - 1, Math.floor((b.y + b.h) / GRID_CELL));
      for (let r = r0; r <= r1; r += 1) for (let c = c0; c <= c1; c += 1) cells[r * cols + c] = 0;
    }
    grid = { cols, rows, cells };
  };

  /* Balance ---------------------------------------------------------------
     Farthest-point sampling over the open cells: take the opening farthest from the middle of the
     field, then repeatedly the open cell that maximises its distance to the nearest one already
     taken. Six picks over a few hundred cells, only when the layout actually changed -- and it is
     what makes the wall read as scattered across the page instead of gathered in one gap. */
  let homesAt = 0;
  const HOME_EVERY = 4000;
  const assignHomes = () => {
    if (!grid) return;
    const { w, h } = bounds();
    const s = SIZE();
    const open = [];
    for (let i = 0; i < grid.cells.length; i += 1) {
      if (!grid.cells[i]) continue;
      const x = (i % grid.cols) * GRID_CELL;
      const y = Math.floor(i / grid.cols) * GRID_CELL;
      if (x > w - PAD - s || y > h - PAD - s) continue;
      open.push({ x, y });
    }
    if (!open.length) return;
    const midX = w / 2;
    const midY = (navPad() + h) / 2;
    let first = 0;
    let firstD = -1;
    for (let i = 0; i < open.length; i += 1) {
      const d = Math.hypot(open[i].x - midX, open[i].y - midY);
      if (d > firstD) { firstD = d; first = i; }
    }
    const chosen = [first];
    const taken = new Set([first]);
    while (chosen.length < chips.length && chosen.length < open.length) {
      let pick = -1;
      let pickScore = -1;
      for (let i = 0; i < open.length; i += 1) {
        if (taken.has(i)) continue;
        let nearest = Infinity;
        for (let k = 0; k < chosen.length; k += 1) {
          const d = Math.hypot(open[i].x - open[chosen[k]].x, open[i].y - open[chosen[k]].y);
          if (d < nearest) nearest = d;
        }
        if (nearest > pickScore) { pickScore = nearest; pick = i; }
      }
      if (pick < 0) break;
      chosen.push(pick);
      taken.add(pick);
    }
    chips.forEach((c, i) => {
      const home = open[chosen[i % chosen.length]];
      c.homeX = home.x;
      c.homeY = home.y;
    });
  };
  /* Re-picking on every scroll frame would drag the whole wall around, so homes only move when
     they are missing or the field has genuinely been open a while. */
  const maybeAssignHomes = () => {
    const t = now0();
    if (!chips.every((c) => Number.isFinite(c.homeX)) || t - homesAt > HOME_EVERY) {
      assignHomes();
      homesAt = t;
    }
  };

  let measureTimer = 0;
  const scheduleMeasure = () => {
    clearTimeout(measureTimer);
    measureTimer = setTimeout(remeasure, 160);
  };

  /* One pass gives both answers: is the chip on top of something and which way is out, and what
     is the nearest content it has not reached yet. Walking the list twice per frame per chip was
     the other half of the frame cost. */
  const scan = (c, s) => {
    let touch = null;
    let touchArea = Infinity;
    let near = null;
    let nearGap = Infinity;
    for (let i = 0; i < blocks.length; i += 1) {
      const b = blocks[i];
      const ox = Math.min(c.x + s, b.x + b.w) - Math.max(c.x, b.x);
      const oy = Math.min(c.y + s, b.y + b.h) - Math.max(c.y, b.y);
      if (ox > 0 && oy > 0) {
        const area = ox * oy;
        if (area < touchArea) { touchArea = area; touch = { ox, oy, b }; }
        continue;
      }
      const gx = Math.max(b.x - (c.x + s), c.x - (b.x + b.w), 0);
      const gy = Math.max(b.y - (c.y + s), c.y - (b.y + b.h), 0);
      const gap = Math.hypot(gx, gy);
      if (gap < AVOID_RADIUS && gap < nearGap) { nearGap = gap; near = { gx, gy, b }; }
    }
    const out = { on: false, side: null, dir: 0, avoid: null };
    if (touch) {
      out.on = true;
      out.side = touch.ox <= touch.oy ? 'x' : 'y';
      out.dir = out.side === 'x'
        ? (c.x + s / 2 < touch.b.x + touch.b.w / 2 ? -1 : 1)
        : (c.y + s / 2 < touch.b.y + touch.b.h / 2 ? -1 : 1);
    }
    if (near) {
      /* Which way is out: if the chip already spans the block on one axis, that axis is not the
         escape -- for a wide paragraph sitting under it the horizontal gap is zero, and pushing
         sideways only slides the chip along the text it is about to land on. Otherwise take the
         nearer axis, so it rounds the corner of the block instead of cutting through it. */
      const side = near.gx === 0 ? 'y' : (near.gy === 0 ? 'x' : (near.gx <= near.gy ? 'x' : 'y'));
      out.avoid = {
        side,
        dir: side === 'x'
          ? (c.x + s / 2 < near.b.x + near.b.w / 2 ? -1 : 1)
          : (c.y + s / 2 < near.b.y + near.b.h / 2 ? -1 : 1),
        strength: (AVOID_RADIUS - nearGap) / AVOID_RADIUS,
      };
    }
    return out;
  };

  /* How far this heading travels before it hits content or leaves the field. A direction that
     runs out of the viewport scores the short distance it got, so edges stop winning. */
  /* Another chip already sitting in a cell makes it as closed as a paragraph would. Without this,
     "head for the widest opening" sends every sticker to the same opening and they pile up -- the
     first version of this steering put all seven in one corner. */
  let occ = null;
  const cellOf = (x, y) => {
    const col = Math.floor(x / GRID_CELL);
    const row = Math.floor(y / GRID_CELL);
    if (!grid || col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return -1;
    return row * grid.cols + col;
  };
  const buildOcc = () => {
    if (!grid) { occ = null; return; }
    occ = new Map();
    chips.forEach((other) => {
      const key = cellOf(other.x + SIZE() / 2, other.y + SIZE() / 2);
      if (key >= 0) occ.set(key, (occ.get(key) || 0) + 1);
    });
  };
  const clearance = (c, dx, dy) => {
    if (!grid) return 0;
    const step = GRID_CELL * 0.75;
    let x = c.x + SIZE() / 2;
    let y = c.y + SIZE() / 2;
    let d = 0;
    const mine = cellOf(x, y);
    for (let i = 0; i < 48; i += 1) {
      x += dx * step; y += dy * step; d += step;
      const col = Math.floor(x / GRID_CELL);
      const row = Math.floor(y / GRID_CELL);
      if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return d;
      const key = row * grid.cols + col;
      if (!grid.cells[key]) return d;
      if (key !== mine && (occ && occ.get(key) || 0) > 0) return d;
    }
    return d;
  };
  /* Squared run lengths summed as vectors: the widest opening dominates, but the turn is a blend
     of the good headings rather than a hard switch to one. */
  const biasHeading = (c, now) => {
    let bx = 0;
    let by = 0;
    for (let i = 0; i < DIRS.length; i += 1) {
      const [dx, dy] = DIRS[i];
      const d = clearance(c, dx, dy);
      const len = Math.hypot(dx, dy) || 1;
      bx += (dx / len) * d * d;
      by += (dy / len) * d * d;
    }
    const m = Math.hypot(bx, by);
    if (m < 1) return;
    c.biasX = bx / m;
    c.biasY = by / m;
    c.nextBias = now + BIAS_EVERY;
  };

  /* One pass over the pairs. Returns nothing; it edits velocities and, for a real overlap, the
     positions themselves. A chip under a finger is position-controlled, so it never yields. */
  const separate = (s, dt) => {
    const gap = SEP_GAP();
    for (let i = 0; i < chips.length; i += 1) {
      for (let j = i + 1; j < chips.length; j += 1) {
        const a = chips[i];
        const b = chips[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 0.01) { dx = rand(-1, 1); dy = rand(-1, 1); d = Math.hypot(dx, dy) || 1; }
        const ux = dx / d;
        const uy = dy / d;
        /* Scaled by dt so the steer is the same whether the frame took 8ms or 16ms. */
        const push = SEP_SPEED * (1 - d / gap) * dt;
        if (!a.dragging) { a.vx -= ux * push; a.vy -= uy * push; }
        if (!b.dragging) { b.vx += ux * push; b.vy += uy * push; }
        const overlap = s - d;
        if (overlap <= 0) continue;
        if (!a.dragging && !b.dragging) {
          const fix = overlap / 2 + 0.5;
          a.x -= ux * fix; a.y -= uy * fix; b.x += ux * fix; b.y += uy * fix;
        } else if (!a.dragging) {
          a.x -= ux * (overlap + 1); a.y -= uy * (overlap + 1);
        } else if (!b.dragging) {
          b.x += ux * (overlap + 1); b.y += uy * (overlap + 1);
        }
      }
    }
  };

  /* Cursor -------------------------------------------------------------- */
  const cursor = { x: -9999, y: -9999, seen: 0 };
  window.addEventListener('pointermove', (ev) => { cursor.x = ev.clientX; cursor.y = ev.clientY; cursor.seen = Date.now(); }, { passive: true });
  /* Gone is gone: without this the chips keep coming to wherever the pointer last was. */
  document.addEventListener('pointerleave', () => { cursor.seen = 0; }, { passive: true });

  const chips = entries.map((e, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'site-float';
    /* The arrival delay is this chip's place in the queue; CSS multiplies it by --chip-stagger. */
    el.style.setProperty('--chip-i', String(i));
    el.dataset.id = e.id;
    el.setAttribute('aria-haspopup', e.href ? 'false' : 'dialog');
    el.setAttribute('aria-expanded', 'false');
    el.setAttribute('aria-label', `${e.name} — ${e.kind === 'sticker' ? 'sticker' : 'credential'}, drag or activate for details`);
    /* Artwork only, flat, unnumbered. The name lives in the accessible label and the detail
       popover; nothing is drawn on top of the sticker itself. */
    el.innerHTML = `
      <span class="site-float-plate">
        ${e.img
          ? `<img src="${esc(assetUrl(e.img))}" alt="" width="${SIZE()}" height="${SIZE()}" decoding="async" draggable="false">`
          : `<span class="site-float-mono" aria-hidden="true">${esc(e.name.slice(0, 2).toUpperCase())}</span>`}
      </span>`;
    layer.appendChild(el);
    const p = place(e, i);
    const angle = rand(0, Math.PI * 2);
    return {
      e, el, x: p.x, y: p.y,
      vx: reduce ? 0 : Math.cos(angle) * DRIFT,
      vy: reduce ? 0 : Math.sin(angle) * DRIFT,
      rot: rand(-9, 9),
      vr: reduce ? 0 : rand(-4, 4),
      biasX: 0, biasY: 0, nextBias: now0() + i * 90, slot: i,
      dragging: false, caught: false, buried: false, clear: 0,
      /* The game state: which mood it is in, the dash it is spending, and the stamina behind it. */
      dash: 0, stamina: STAMINA_MAX, mood: 'chase',
      homeX: NaN, homeY: NaN,
    };
  });

  /* Flat: a translate plus a small 2D tilt. The stickers lie on the page instead of standing in
     it, so nothing here needs a vanishing point. */
  /* Dock order is drawn fresh every time the list is put away, so the stack never reads as a
     ranking -- and there are no numbers on it to say that it is one. */
  const reshuffleSlots = () => {
    const order = chips.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    chips.forEach((c, i) => { c.slot = order[i]; });
  };

  const paint = (c) => {
    c.el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0) rotate(${c.rot.toFixed(2)}deg)`;
  };
  /* Flickering at the edge of a text block looked worse than staying faded, so the flag only
     clears after several clean frames. */
  const setBuried = (c, on) => {
    c.clear = on ? 0 : (c.clear || 0) + 1;
    if (on) c.buried = true;
    else if (c.buried && c.clear > 6) c.buried = false;
    c.el.classList.toggle('is-buried', c.buried);
  };
  chips.forEach(paint);

  const persist = () => {
    const snapshot = {};
    chips.forEach((c) => { snapshot[c.e.id] = { x: Math.round(c.x), y: Math.round(c.y) }; });
    try { sessionStorage.setItem(STORE, JSON.stringify(snapshot)); } catch { /* private mode: positions just reset */ }
  };

  /* Detail popover ------------------------------------------------------ */
  const pop = document.createElement('div');
  pop.className = 'float-pop';
  pop.id = 'float-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-modal', 'false');
  pop.setAttribute('aria-labelledby', 'float-pop-title');
  pop.hidden = true;
  layer.appendChild(pop);

  let active = null;

  const rowsOf = (e) => [['Issuer', e.issuer], ['Earned', e.date], ['Status', e.status], ['Credential ID', e.credentialId]]
    .filter(([, v]) => v);

  const bodyOf = (e) => `
    <div class="float-pop-head">
      ${e.img ? `<img class="float-pop-art" src="${esc(assetUrl(e.img))}" alt="" width="56" height="56" decoding="async">` : ''}
      <div>
        <p class="float-pop-kind">${e.kind === 'sticker' ? 'Sticker' : 'Credential'}</p>
        <h3 class="float-pop-title" id="float-pop-title">${esc(e.name)}</h3>
      </div>
      <button class="float-pop-close" type="button" aria-label="Hide details">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>
      </button>
    </div>
    ${e.summary ? `<p class="float-pop-summary">${esc(e.summary)}</p>` : ''}
    ${rowsOf(e).length ? `<dl class="float-pop-rows">${rowsOf(e).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${e.detail ? `<p class="float-pop-text">${esc(e.detail)}</p>` : ''}
    ${!e.earned && e.howToEarn ? `<p class="float-pop-text"><span class="float-pop-flag">Not earned yet</span> ${esc(e.howToEarn)}</p>` : ''}
    ${e.verifyUrl ? `<a class="float-pop-link" href="${esc(e.verifyUrl)}" target="_blank" rel="noopener noreferrer">Source &amp; details</a>` : ''}`;

  const closePop = (refocus = true) => {
    if (!active) return;
    const c = active;
    active = null;
    pop.hidden = true;
    pop.innerHTML = '';
    c.el.setAttribute('aria-expanded', 'false');
    if (refocus) c.el.focus?.({ preventScroll: true });
    scheduleMeasure();
  };

  const positionPop = (c) => {
    const { w, h } = bounds();
    const s = SIZE();
    const width = Math.min(320, w - PAD * 2);
    pop.style.width = `${width}px`;
    pop.style.left = `${clampX(c.x + s / 2 - width / 2, w, width)}px`;
    pop.style.top = `${Math.min(c.y + s + PAD, Math.max(navPad(), h - 200))}px`;
  };

  const openPop = (c) => {
    const e = c.e;
    if (active === c) { closePop(); return; }
    closePop(false);
    /* A badge whose detail lives elsewhere on the page hands off instead of duplicating it. */
    if (e.href && e.href.startsWith('#')) {
      window.dispatchEvent(new CustomEvent('credential:focus', { detail: { id: e.id, href: e.href } }));
      return;
    }
    if (e.href) { window.open(e.href, '_blank', 'noopener'); return; }
    active = c;
    pop.innerHTML = bodyOf(e);
    pop.hidden = false;
    c.el.setAttribute('aria-expanded', 'true');
    positionPop(c);
    pop.querySelector('.float-pop-close')?.addEventListener('click', () => closePop());
    scheduleMeasure();
  };

  /* Drag --------------------------------------------------------------- */
  chips.forEach((c) => {
    let start = null;
    let travelled = 0;
    /* Under the cursor the chip stops dodging and rides along with it. That is what makes the
       click land: pointer and chip travel together instead of the chip slipping away. */
    c.el.addEventListener('pointerenter', () => { if (!c.dragging) c.caught = true; });
    c.el.addEventListener('pointerleave', () => { if (!c.dragging) c.caught = false; });
    c.el.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0) return;
      c.dragging = true;
      c.caught = true;
      travelled = 0;
      start = { x: ev.clientX, y: ev.clientY, cx: c.x, cy: c.y };
      c.el.classList.add('is-dragging');
      /* A pointer that is not active any more throws on capture and on release, and that throw
         would abort the handler before the tap is judged. */
      try { c.el.setPointerCapture?.(ev.pointerId); } catch { /* nothing to capture */ }
      ev.preventDefault();
    });
    c.el.addEventListener('pointermove', (ev) => {
      if (!c.dragging || !start) return;
      const { w, h } = bounds();
      const s = SIZE();
      travelled = Math.max(travelled, Math.hypot(ev.clientX - start.x, ev.clientY - start.y));
      c.x = clampX(start.cx + (ev.clientX - start.x), w, s);
      c.y = clampY(start.cy + (ev.clientY - start.y), h, s);
      paint(c);
      if (active === c) positionPop(c);
    });
    const end = (ev) => {
      if (!c.dragging) return;
      c.dragging = false;
      c.el.classList.remove('is-dragging');
      try { if (c.el.hasPointerCapture?.(ev.pointerId)) c.el.releasePointerCapture(ev.pointerId); } catch { /* already released */ }
      /* A tap is whatever the pointer did not travel with — measured in distance, not on a clock,
         so a slow deliberate click still registers as one. */
      if (travelled < DRAG_SLOP) openPop(c);
      else {
        const angle = rand(0, Math.PI * 2);
        c.vx = reduce ? 0 : Math.cos(angle) * DRIFT;
        c.vy = reduce ? 0 : Math.sin(angle) * DRIFT;
        persist();
      }
      start = null;
    };
    c.el.addEventListener('pointerup', end);
    c.el.addEventListener('pointercancel', () => { c.dragging = false; c.caught = false; c.el.classList.remove('is-dragging'); start = null; });
    c.el.addEventListener('click', (ev) => {
      /* Keyboard activation reaches click without a pointer sequence. */
      if (ev.detail === 0) openPop(c);
      else ev.preventDefault();
    });
  });

  /* Motion ------------------------------------------------------------- */
  let raf = 0;
  let last = 0;
  const step = (now) => {
    raf = requestAnimationFrame(step);
    if (document.hidden || reduce) { last = now; return; }
    let dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) return;
    /* A tab restored from the background hands over a huge dt; without this the chips teleport
       and the whole thing looks broken for a second. */
    if (dt > 0.25) dt = 1 / 60;
    dt = Math.min(dt, 0.05);
    const { w, h } = bounds();
    const s = SIZE();
    /* Held a while, not just moving: a visitor who stops to let a chip come to them is playing the
       game, and a 900ms window ended it mid-invitation. */
    const pointerLive = Date.now() - cursor.seen < 2600;
    const ease = Math.min(1, dt * SMOOTH);
    let settled = 0;
    chips.forEach((c) => {
      if (c.dragging) return;
      if (!roaming) {
        /* Docked: slide to the left edge, stack 1..N, and level out. The gap tightens when the
           list is taller than the viewport, so a long wall of stickers still fits. */
        const room = h - navPad() - SIZE() - PAD * 2;
        const gap = chips.length > 1 ? Math.min(DOCK_GAP, room / (chips.length - 1)) : DOCK_GAP;
        const tx = PAD + 6;
        const ty = navPad() + 8 + c.slot * gap;
        c.x += (tx - c.x) * Math.min(1, dt * 7);
        c.y += (ty - c.y) * Math.min(1, dt * 7);
        c.vx += (0 - c.vx) * ease; c.vy += (0 - c.vy) * ease;
        c.rot += (0 - c.rot) * ease;
        setBuried(c, false);
        paint(c);
        if (Math.abs(c.x - tx) < 0.4 && Math.abs(c.y - ty) < 0.4) settled += 1;
        return;
      }
      const cx = c.x + s / 2;
      const cy = c.y + s / 2;
      /* Unwatched, the heading is whatever opening is widest -- not the last random direction. */
      if (!c.caught && !pointerLive && now >= c.nextBias) { buildOcc(); biasHeading(c, now); }
      let tvx = c.vx;
      let tvy = c.vy;
      if (!c.caught && !pointerLive) { tvx = c.biasX * DRIFT; tvy = c.biasY * DRIFT; }
      if (c.caught && pointerLive) {
        /* Under a finger the game stops: no bolt, no come-on, and it breathes. */
        c.mood = 'chase';
        c.stamina = Math.min(STAMINA_MAX, c.stamina + dt * STAMINA_REST);
        const dx = cursor.x - cx;
        const dy = cursor.y - cy;
        const d = Math.hypot(dx, dy);
        if (d > 2) {
          const speed = Math.min(FOLLOW_SPEED, d * 4);
          tvx = (dx / d) * speed;
          tvy = (dy / d) * speed;
        } else { tvx = 0; tvy = 0; }
      } else if (pointerLive) {
        const dx = cx - cursor.x;
        const dy = cy - cursor.y;
        const d = Math.hypot(dx, dy) || 1;
        /* Reaching in flips it to flee; only pulling back past FLEE_EXIT flips it back. Without
           that gap a chip sitting on the radius would stutter between bolting and coming. */
        if (d < FLEE_RADIUS || (d < FLEE_EXIT && c.mood === 'flee')) {
          if (c.mood !== 'flee') {
            c.mood = 'flee';
            /* Fresh, it bolts; gassed, it only breaks into a jog. */
            c.dash = DASH_SPEED * (0.45 + 0.55 * (c.stamina / STAMINA_MAX));
            c.stamina = Math.max(0, c.stamina - 1);
          }
          /* The burst is the whole speed, not a fraction of it, and it decays toward the steady
             dodge pace: panic is what you see, a second of chasing is still what catches it. */
          c.dash = Math.max(FLEE_SPEED, c.dash - DASH_TIRE * 120 * dt);
          tvx = (dx / d) * c.dash;
          tvy = (dy / d) * c.dash;
        } else {
          c.mood = 'chase';
          if (d > TEASE) {
            /* It comes for the cursor, easing up as it closes so it arrives rather than collides. */
            const speed = Math.min(CATCH_SPEED, Math.max(70, (d - TEASE) * 2.4));
            tvx = -(dx / d) * speed;
            tvy = -(dy / d) * speed;
          } else {
            /* Inside arm's reach it circles the pointer instead of landing on it -- that is the
               part that reads as playing, and it keeps the text underneath readable. */
            const orbit = CATCH_SPEED * 0.45;
            tvx = (-dy / d) * orbit - (dx / d) * 30;
            tvy = (dx / d) * orbit - (dy / d) * 30;
          }
        }
        if (c.mood !== 'flee') c.stamina = Math.min(STAMINA_MAX, c.stamina + dt * STAMINA_REST);
      } else {
        c.mood = 'chase';
        c.stamina = Math.min(STAMINA_MAX, c.stamina + dt * STAMINA_REST);
      }
      const out = scan(c, s);
      if (out.avoid) {
        /* Close in, the text wins outright: adding a push to an inward velocity only slows the
           chip down, and it still arrives. */
        const push = AVOID_SPEED * out.avoid.strength;
        const assign = out.avoid.strength > 0.5;
        if (out.avoid.side === 'x') tvx = assign ? out.avoid.dir * push : tvx + out.avoid.dir * push;
        else tvy = assign ? out.avoid.dir * push : tvy + out.avoid.dir * push;
      }
      if (out.on) {
        if (out.side === 'x') tvx += out.dir * ESCAPE_SPEED;
        else tvy += out.dir * ESCAPE_SPEED;
      }
      /* Then home, and only once it has strayed: inside a couple of cells of its own opening the
         chip is free to play. The pull is what keeps six stickers spread over the whole page
         instead of settling into the single widest gap. */
      if (Number.isFinite(c.homeX)) {
        const hx = c.homeX - c.x;
        const hy = c.homeY - c.y;
        const hd = Math.hypot(hx, hy);
        if (hd > s * HOME_STRAY) {
          const pull = Math.min(HOME_PULL, HOME_PULL * hd / (s * 5));
          tvx += (hx / hd) * pull;
          tvy += (hy / hd) * pull;
        }
      }
      /* Ease toward the heading instead of assigning it: an instant sign flip is exactly the
         "jiggy" the wander used to have. A bolt is the exception -- at the wander's easing rate a
         dash spends half a second getting up to speed, which is the sluggishness this whole change
         is here to remove. It still eases back out, so it never snaps. */
      const rate = c.mood === 'flee' ? Math.min(1, dt * 14) : ease;
      c.vx += (tvx - c.vx) * rate;
      c.vy += (tvy - c.vy) * rate;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      if (c.x <= PAD) { c.x = PAD; c.vx = Math.abs(c.vx); }
      else if (c.x >= w - s - PAD) { c.x = w - s - PAD; c.vx = -Math.abs(c.vx); }
      if (c.y <= navPad()) { c.y = navPad(); c.vy = Math.abs(c.vy); }
      else if (c.y >= h - s - PAD) { c.y = h - s - PAD; c.vy = -Math.abs(c.vy); }
      if (Math.abs(c.rot) > 14) c.rot = 14 * Math.sign(c.rot);
      setBuried(c, out.on);
      paint(c);
      if (active === c) positionPop(c);
    });
    /* Then the neighbours. Separation edits velocities and, for a pair that is genuinely
       overlapping, the positions themselves, so the re-clamp and repaint below picks up both. */
    if (roaming) {
      separate(s, dt);
      chips.forEach((c) => {
        if (c.dragging) return;
        c.x = clampX(c.x, w, s);
        c.y = clampY(c.y, h, s);
        paint(c);
      });
    }
    /* Docked and everything in its slot: give the frame loop back. */
    if (!roaming && settled === chips.length) { cancelAnimationFrame(raf); raf = 0; }
  };

  const reflow = () => {
    const { w, h } = bounds();
    const s = SIZE();
    chips.forEach((c) => { c.x = clampX(c.x, w, s); c.y = clampY(c.y, h, s); paint(c); });
    if (active) positionPop(active);
  };

  window.addEventListener('scroll', scheduleMeasure, { passive: true });
  window.addEventListener('resize', () => { readNav(); reflow(); scheduleMeasure(); });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || !active) return;
    closePop();
  });
  layer.addEventListener('pointerdown', (ev) => {
    if (active && ev.target === layer) closePop(false);
  });
  window.addEventListener('pagehide', persist);
  window.addEventListener('beforeunload', persist);

  remeasure();

  /* Roaming switch ------------------------------------------------------
     Lives in the nav beside the theme toggle. Off parks every chip as a numbered list down the
     left edge and releases the frame loop entirely; on scatters them and resumes the wander. */
  const roamBtn = document.getElementById('roam-toggle');
  const startLoop = () => {
    if (reduce || raf || !shown) return;
    raf = requestAnimationFrame((t) => { last = t; step(t); });
  };
  const applyRoam = (remember) => {
    layer.classList.toggle('is-docked', !roaming);
    if (roamBtn) {
      roamBtn.setAttribute('aria-pressed', String(roaming));
      const label = roamBtn.querySelector('.roam-label');
      if (label) label.textContent = roaming ? 'Stickers roaming' : 'Stickers docked';
      roamBtn.title = roaming ? 'Dock the stickers into a list' : 'Let the stickers roam again';
    }
    if (!roaming) { closePop(false); reshuffleSlots(); }
    if (remember) {
      try { localStorage.setItem(ROAM_STORE, roaming ? 'on' : 'off'); } catch { /* choice just is not remembered */ }
    }
    if (roaming) {
      /* Scatter from wherever they were parked so resuming reads as a release, not a jump. */
      chips.forEach((c) => {
        const a = rand(0, Math.PI * 2);
        c.vx = reduce ? 0 : Math.cos(a) * DRIFT;
        c.vy = reduce ? 0 : Math.sin(a) * DRIFT;
        c.rot = rand(-9, 9);
      });
      scheduleMeasure();
      startLoop();
    } else {
      chips.forEach(paint);
    }
  };
  if (roamBtn) roamBtn.addEventListener('click', () => { roaming = !roaming; applyRoam(true); });

  /* Visibility switch ---------------------------------------------------
     Beside the roaming button. Off takes the whole wall out: the layer fades, leaves the render
     tree, loses its tab stops, and the frame loop is cancelled rather than left painting chips
     nobody can see. On brings them back the same way they first arrived -- one at a time. */
  const hideBtn = document.getElementById('stickers-toggle');
  let arriveTimer = 0;
  const endArrival = () => { clearTimeout(arriveTimer); layer.classList.remove('is-arriving'); };
  const beginArrival = () => {
    if (reduce) return;
    layer.classList.add('is-arriving');
    clearTimeout(arriveTimer);
    /* One timer for the whole sequence: it only has to outlive the last delay. */
    arriveTimer = setTimeout(endArrival, arriveMs() + staggerMs() * chips.length + 80);
  };
  const applyShown = (remember) => {
    layer.classList.toggle('is-hidden', !shown);
    if (hideBtn) {
      hideBtn.setAttribute('aria-pressed', String(shown));
      hideBtn.setAttribute('aria-label', shown ? 'Stickers shown' : 'Stickers hidden');
      hideBtn.title = shown ? 'Hide the stickers' : 'Show the stickers';
      const label = hideBtn.querySelector('.roam-label');
      if (label) label.textContent = shown ? 'Stickers shown' : 'Stickers hidden';
    }
    /* Docking a wall nobody can see is not a choice, so the button says so. */
    if (roamBtn) {
      roamBtn.disabled = !shown;
      if (!shown) roamBtn.title = 'Show the stickers to use this';
      else roamBtn.title = roaming ? 'Dock the stickers into a list' : 'Let the stickers roam again';
    }
    if (remember) {
      try { localStorage.setItem(VIS_STORE, shown ? 'on' : 'off'); } catch { /* choice just is not remembered */ }
    }
    if (!shown) {
      closePop(false);
      endArrival();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      return;
    }
    beginArrival();
    scheduleMeasure();
    startLoop();
  };
  if (hideBtn) hideBtn.addEventListener('click', () => { shown = !shown; applyShown(true); });

  applyRoam(false);
  if (shown) beginArrival(); else applyShown(false);
  if (roaming && shown) startLoop();
})();
