/* Earned credentials — real badges the owner supplies. Nothing is invented here: an entry with
   no image renders as a named row, and an empty list keeps the whole band out of the page. */
(() => {
  const D = window.PORTFOLIO || {};
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = (v) => esc(v).replace(/\*([^*]+)\*/g, '<span class="grad">$1</span>');

  const section = $('#credentials');
  const wall = $('#badge-wall');
  if (!section || !wall) return;

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false;
  const ASSET = /^assets\/badges\/[A-Za-z0-9._/-]+\.(?:png|jpg|jpeg|svg|webp|gif)$/;
  const AV = Number(D.assetsVersion) > 0 ? Number(D.assetsVersion) : 1;
  /* Cache-busting lives here, not in data.js: the stored path stays a plain, checkable file name. */
  const assetUrl = (p) => (p ? `${p}?v=${AV}` : '');
  const picture = (p, className, attrs) => {
    const webp = p.replace(/\.(?:png|jpe?g)$/i, '.webp');
    const source = webp !== p && ASSET.test(webp)
      ? `<source type="image/webp" srcset="${esc(assetUrl(webp))}">`
      : '';
    return `<picture class="responsive-picture">${source}<img class="${esc(className)}" src="${esc(assetUrl(p))}" ${attrs}></picture>`;
  };

  const httpUrl = (u) => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';

  const list = (D.badges || []).map((b) => ({
    id: String(b.id || ''),
    name: String(b.name || ''),
    issuer: String(b.issuer || ''),
    date: String(b.date || ''),
    status: String(b.status || ''),
    summary: String(b.summary || ''),
    detail: String(b.detail || ''),
    credentialId: String(b.credentialId || ''),
    verifyUrl: httpUrl(b.verifyUrl),
    img: ASSET.test(String(b.img || '')) ? String(b.img) : '',
    alt: String(b.alt || ''),
    earned: b.earned !== false,
  })).filter((b) => b.name);

  if (!list.length) return;

  const HEAD = (D.sections || {}).credentials || {};
  $('#credentials-head').innerHTML = `
    ${HEAD.eyebrow ? `<p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">04</span>${rich(HEAD.eyebrow)}</p>` : ''}
    ${HEAD.title ? `<h2 class="section-title" id="credentials-title">${rich(HEAD.title)}</h2>` : ''}
    ${HEAD.lead ? `<p class="section-lead">${rich(HEAD.lead)}</p>` : ''}`;

  wall.innerHTML = list.map((b, i) => `
    <li class="badge-cell">
      <button class="badge-card" type="button" data-index="${i}" aria-expanded="false" aria-controls="badge-detail">
        ${b.img
          ? picture(b.img, 'badge-art', `alt="${esc(b.alt)}" width="120" height="120" loading="lazy" decoding="async"`)
          : `<span class="badge-art badge-art-missing" aria-hidden="true">${esc(b.name.slice(0, 2).toUpperCase())}</span>`}
        <span class="badge-meta">
          <span class="badge-name">${esc(b.name)}</span>
          <span class="badge-issuer">${esc(b.issuer || '—')}</span>
          <span class="badge-date">${esc(b.date || (b.earned ? 'Earned' : 'Not earned yet'))}</span>
        </span>
      </button>
    </li>`).join('');

  const panel = $('#badge-detail');
  let openIndex = -1;

  const close = () => {
    if (!panel) return;
    panel.hidden = true;
    panel.innerHTML = '';
    const prev = wall.querySelector(`[data-index="${openIndex}"]`);
    prev?.setAttribute('aria-expanded', 'false');
    openIndex = -1;
  };

  const rows = (b) => [
    ['Issuer', b.issuer],
    ['Earned', b.date],
    ['Status', b.status],
    ['Credential ID', b.credentialId],
  ].filter(([, v]) => v);

  const render = (b) => `
    <div class="badge-detail-head">
      ${b.img ? picture(b.img, 'badge-art badge-art-lg', 'alt="" width="160" height="160" decoding="async"') : ''}
      <div>
        <h3 class="badge-detail-name" id="badge-detail-title">${esc(b.name)}</h3>
        ${b.summary ? `<p class="badge-detail-summary">${esc(b.summary)}</p>` : ''}
      </div>
      <button class="badge-detail-close" type="button" aria-label="Hide credential details">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>
      </button>
    </div>
    ${rows(b).length ? `<dl class="badge-detail-rows">${rows(b).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${b.detail ? `<p class="badge-detail-text">${esc(b.detail)}</p>` : ''}
    ${b.verifyUrl ? `<p class="badge-detail-verify"><a class="btn btn-ghost-blue btn-sm" href="${esc(b.verifyUrl)}" target="_blank" rel="noopener noreferrer">Verify this credential</a></p>` : ''}`;

  const setPanel = (i) => {
    const b = list[i];
    if (!b || !panel) return;
    close();
    openIndex = i;
    wall.querySelector(`[data-index="${i}"]`)?.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    panel.innerHTML = render(b);
    panel.querySelector('.badge-detail-close')?.addEventListener('click', () => {
      const idx = openIndex;
      close();
      wall.querySelector(`[data-index="${idx}"]`)?.focus?.();
    });
  };

  wall.addEventListener('click', (e) => {
    const card = e.target.closest?.('.badge-card');
    if (!card || !panel) return;
    const i = Number(card.dataset.index);
    const wasOpen = openIndex === i;
    if (wasOpen) { close(); return; }
    setPanel(i);
    panel.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  });

  /* A chip on the floating layer hands its detail back to this band. */
  window.addEventListener('credential:focus', (ev) => {
    const id = String(ev.detail?.id || '');
    const i = list.findIndex((b) => b.id === id);
    if (i < 0) return;
    setPanel(i);
    section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || openIndex < 0) return;
    const idx = openIndex;
    close();
    wall.querySelector(`[data-index="${idx}"]`)?.focus?.();
  });

  section.hidden = false;
  const earnedCount = list.filter((b) => b.earned).length;
  $('#badge-count').textContent = `${earnedCount} credential${earnedCount === 1 ? '' : 's'} on file`;
})();
