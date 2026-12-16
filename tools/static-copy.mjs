/* The words that live in the HTML, not in data.js -- and why they have to be generated anyway.

   A no-JS card, a <title> and the sharing tags cannot be rendered by JavaScript: they exist for the
   visitor whose scripts never ran, and for the crawler that does not run them. So they are written
   into the markup. That made them the one place where your name sat in a *design* file, which is
   exactly what breaks when the template owns the design: promoting the template would paste "Your
   Name" over yours.

   So the design carries holes and the content fills them. Each page holds two marked regions:

     <!-- @head:start --> ... <!-- @head:end -->        title + description + og/twitter tags
     <!-- @noscript:start --> ... <!-- @noscript:end --> the static card

   and this module is the only thing allowed to write inside them. Promote the design, and your own
   values are poured back into your own card. Change a value in data.js, regenerate, and the markup
   cannot disagree with it -- which is the drift the suites kept catching by hand. */

const MARKS = {
  head: ['<!-- @head:start -->', '<!-- @head:end -->'],
  noscript: ['<!-- @noscript:start -->', '<!-- @noscript:end -->'],
};

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Only what a page needs to say without JavaScript: who, where, what exists, how to reach you.
// The whole set the SEO suite checks, so promoting the design can never drop a tag behind.
export function headRegion(P, page) {
  const p = P.person || {};
  const m = P.meta || {};
  const title = page === 'case-study' ? `Case Study — ${p.name || 'Your Name'}` : (m.title || [p.name, p.role].filter(Boolean).join(' — ') || 'Portfolio');
  const desc = page === 'case-study'
    ? (m.caseStudyDescription || `Case study from the portfolio of ${p.name || 'a designer'}.`)
    : (m.description || (p.role ? `${p.name ? p.name + ' — ' : ''}${p.role}` : ''));
  const image = page === 'case-study'
    ? (Object.values(P.caseStudies || {})[0]?.image || m.image || '')
    : (m.image || '');
  const site = m.siteName || `${p.name || 'Portfolio'} — Portfolio`;
  const base = String(m.url || '').replace(/\/+$/, '');
  const absolute = (value) => {
    const src = String(value || '');
    return base && src && !/^(?:https?:)?\/\//i.test(src) && !src.startsWith('data:')
      ? `${base}/${src.replace(/^\/+/, '')}`
      : src;
  };
  const pageUrl = base ? `${base}/${page === 'case-study' ? 'case-study.html' : ''}` : '';
  const shareImage = absolute(image);
  // theme-color belongs to the page, not the person, so it rides in the generated block rather than
  // being left outside it -- a region that silently dropped a tag would only be noticed by the suite.
  const theme = (m.themeColor || {})[page] || (page === 'case-study' ? '#05070c' : '#fbfbfd');
  return [
    `  <title>${esc(title)}</title>`,
    `  <meta name="description" content="${esc(desc)}">`,
    `  <meta name="theme-color" content="${esc(theme)}">`,
    '  <meta property="og:type" content="' + (page === 'case-study' ? 'article' : 'website') + '">',
    `  <meta property="og:title" content="${esc(title)}">`,
    `  <meta property="og:description" content="${esc(desc)}">`,
    `  <meta property="og:image" content="${esc(shareImage)}">`,
    `  <meta property="og:url" content="${esc(pageUrl)}">`,
    `  <meta property="og:site_name" content="${esc(site)}">`,
    '  <meta name="twitter:card" content="summary_large_image">',
    `  <meta name="twitter:title" content="${esc(title)}">`,
    `  <meta name="twitter:description" content="${esc(desc)}">`,
    `  <meta name="twitter:image" content="${esc(shareImage)}">`,
    `  <link rel="canonical" href="${esc(pageUrl)}">`,
  ].join('\n');
}

/* Discovery files are generated from the target branch's own meta.url, so the real and demo
   deployments never overwrite one another's canonical origin. Only the root is listed while
   case-study routes are data-driven. */
export function discoveryFiles(P) {
  const base = String(P.meta?.url || '').replace(/\/+$/, '');
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    base ? `  <url><loc>${esc(`${base}/`)}</loc></url>` : '',
    '</urlset>',
    '',
  ].filter(Boolean).join('\n');
  return { 'sitemap.xml': sitemap };
}

const handle = (url) => String(url || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

/* The same scheme allowlist the renderers use: a data.js href must never smuggle a script URL
   into the no-JS card, which is the one place links are written straight into static HTML. */
const safeUrl = (u) => {
  const s = String(u ?? '').trim();
  if (!s) return '#';
  const scheme = s.match(/^([a-z][a-z0-9+.-]*):/i);
  return scheme && !['http', 'https', 'mailto', 'tel'].includes(scheme[1].toLowerCase()) ? '#' : s;
};

export function noscriptRegion(P, page) {
  const p = P.person || {};
  const s = P.static || {};
  const name = p.name || 'Your Name';
  const role = [p.role, p.location].filter(Boolean).join(' · ');
  const featured = (P.featured || []).map((f) => `                <li><a href="${esc(safeUrl(f.primary?.href || `case-study.html?id=${f.id}`))}" class="noscript-work-link"><strong>${esc(f.title)}</strong> — ${esc(f.subtitle || '')}</a></li>`).join('\n');
  const socials = (P.socials || []).filter((x) => x.url && !/^mailto:/.test(x.url)).map((x) => `                <li><a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener noreferrer">${esc(handle(x.url))}</a></li>`).join('\n');
  const bio = page === 'case-study'
    ? (s.caseStudyNote || 'This case study animates with JavaScript enabled. The list below is the same work, readable without it.')
    : (s.bio || [p.role, p.location].filter(Boolean).join(' — '));
  const workHeading = page === 'case-study' ? 'Selected Case Studies' : 'Selected Work';
  return [
    '    <noscript>',
    '      <div class="noscript-banner">',
    '        <div class="container">',
    '          <div class="noscript-card">',
    '            <header class="noscript-header">',
    '              <span class="noscript-badge">JavaScript Disabled · Static View</span>',
    `              <h1 class="noscript-name">${esc(name)}${page === 'case-study' ? ' — Case Study' : ''}</h1>`,
    `              <p class="noscript-role">${esc(role)}</p>`,
    '            </header>',
    '            <div class="noscript-bio">',
    `              <p>${esc(bio)}</p>`,
    '            </div>',
    (() => {
      // The card always offers the way back to the home page, published work or not.
      const back = page === 'case-study' ? '                <li><a href="index.html" class="noscript-work-link">← Back to Portfolio Overview</a></li>' : '';
      const body = featured
        ? `              <ul class="noscript-work-list">\n${featured}\n${back}\n              </ul>`
        : P.workNote
          // No published work yet: say where it is instead of going quiet on a section the card
          // used to describe. data.js owns the sentence, so the card cannot drift from it.
          ? `              <p class="noscript-contact-lead">${esc(P.workNote)}</p>${back ? `\n              <ul class="noscript-work-list">\n${back}\n              </ul>` : ''}`
          : back ? `              <ul class="noscript-work-list">\n${back}\n              </ul>` : '';
      if (!body) return '';
      return ['            <div class="noscript-section">', `              <h2 class="noscript-heading">${workHeading}</h2>`, body, '            </div>'].join('\n');
    })(),
    [
      '            <div class="noscript-section">',
      '              <h2 class="noscript-heading">Contact &amp; Profiles</h2>',
      p.email ? `              <div class="noscript-actions"><a class="btn btn-dark" href="mailto:${esc(p.email)}">Email ${esc(p.email)}</a></div>` : '',
      socials ? `              <ul class="noscript-socials">\n${socials}${p.email ? `\n                <li><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></li>` : ''}\n              </ul>` : '',
      '            </div>',
    ].join('\n'),
    '          </div>',
    '        </div>',
    '      </div>',
    '    </noscript>',
  ].filter(Boolean).join('\n');
}

/* Identity marks inside the design: the nav brand, the footer mark, the portrait plate and the
   favicon all carry your name or initials *as authored HTML*, because they have to be readable
   before any script runs. Left alone, that means a promoted page shows the template's "Your Name"
   -- which is exactly what happened once. So the design ships the element and this fills the value,
   the same way the head and no-JS regions are filled. */
export function fillIdentity(html, P) {
  const p = P.person || {};
  const name = p.name || 'Your Name';
  const ini = p.initials || String(name).split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'YN';
  return html
    .replace(/(<span class="brand-name" data-name>)[^<]*(<\/span>)/g, `$1${name}$2`)
    .replace(/(<span class="brand-mark" data-initials>)[^<]*(<\/span>)/g, `$1${ini}$2`)
    .replace(/(<a class="brand-mark" href="index.html"[^>]*data-initials>)[^<]*(<\/a>)/g, `$1${ini}$2`)
    .replace(/(%3E)[^<]{1,4}(%3C\/text%3E)/g, `$1${ini}$2`)
    .replace(/(Copyright © \d{4} )[^<]*(\. All rights reserved\.)/g, `$1${name}$2`);
}

export function inject(html, P, page) {
  let out = html;
  for (const key of ['head', 'noscript']) {
    const [open, close] = MARKS[key];
    const start = out.indexOf(open);
    const end = out.indexOf(close, start);
    if (start === -1 || end === -1) throw new Error(`${page}: missing ${open} … ${close} — this page has no generated region. Run promote-design.mjs --convert first.`);
    const body = key === 'head' ? headRegion(P, page) : noscriptRegion(P, page);
    out = out.slice(0, start + open.length) + `\n${body}\n    ` + out.slice(end);
  }
  return fillIdentity(out, P);
}

/* --convert: wrap the hand-written blocks in markers and move their prose into data.js, so a page
   that predates this module can start being generated without losing a sentence. Nothing is
   deleted here: the original markup stays between the markers until the first inject() replaces it. */
export function extract(html, page) {
  const statics = {};
  const bio = /<div class="noscript-bio">\s*<p>([\s\S]*?)<\/p>/.exec(html);
  // Keyed by page: both cards keep their prose in the same markup, and letting the case-study
  // sentence overwrite the home-page one is the bug this line exists to prevent.
  if (bio && page === 'case-study') statics.caseStudyNote = bio[1].trim();
  else if (bio) statics.bio = bio[1].trim();

  let out = html;
  const nsStart = out.indexOf('<noscript>');
  const nsEndTag = '</noscript>';
  const nsEnd = nsStart > -1 ? out.indexOf(nsEndTag, nsStart) + nsEndTag.length : -1;
  if (nsStart > -1 && nsEnd > nsStart && !out.includes(MARKS.noscript[0])) {
    out = `${out.slice(0, nsStart)}${MARKS.noscript[0]}\n${out.slice(nsStart, nsEnd)}\n    ${MARKS.noscript[1]}\n${out.slice(nsEnd)}`;
  }
  const titleAt = out.indexOf('<title>');
  // The region runs from <title> through the last twitter:image tag; theme-color sits inside it and
  // is captured into data.js first by promote-design, so repainting cannot happen by surprise.
  const twitterAt = out.lastIndexOf('<meta name="twitter:image"');
  const headEnd = twitterAt > -1 ? out.indexOf('>', twitterAt) + 1 : -1;
  if (titleAt > -1 && headEnd > titleAt && !out.includes(MARKS.head[0])) {
    out = `${out.slice(0, titleAt)}${MARKS.head[0]}\n${out.slice(titleAt, headEnd)}\n    ${MARKS.head[1]}\n${out.slice(headEnd)}`;
  }
  return { html: out, statics };
}

export { MARKS };
