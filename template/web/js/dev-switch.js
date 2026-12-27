/* Hidden real/demo switch -- the owner's way to compare the two published sites, invisible to
   visitors. Revealed with ?dev or ?dev=1, Shift+D, or 5 quick clicks on the footer copyright;
   ?dev=0 hides it again and clears the stored state. Persists in localStorage. Lives here, in its
   own file, because both pages need it and neither loads the other page's scripts.

   The 5-click listener is delegated on document on purpose: the footer is rendered after this
   script runs (and re-rendered by render.js on the index), so binding to the copyright element
   itself would be lost the moment the footer's HTML is replaced. The copyright <p> carries
   .footer-copy on both pages. */
(() => {
  const KEY = 'portfolio:dev';
  const sw = document.querySelector('#dev-view-switch');
  if (!sw) return;
  const inDemo = /(^|\/)demo(\/|$)/.test((window.location && window.location.pathname) || '');
  const params = (typeof URLSearchParams !== 'undefined') ? new URLSearchParams((window.location && window.location.search) || '') : { get: () => null };
  if (params.get('dev') === '0') { try { localStorage.removeItem(KEY); } catch (_) {} }
  // Bare ?dev counts as well as ?dev=1: the bare form is what the handoff documents.
  const wantsDev = params.get('dev') === '1' || params.get('dev') === '';
  let stored = false;
  try { stored = localStorage.getItem(KEY) === '1'; } catch (_) {}
  if (wantsDev) { try { localStorage.setItem(KEY, '1'); } catch (_) {} }

  const reveal = () => {
    document.documentElement.setAttribute('data-dev', '1');
    sw.hidden = false;
  };
  if (wantsDev || stored) reveal();

  // Shift+D toggles reveal (outside editable fields).
  document.addEventListener('keydown', (e) => {
    if (!e.shiftKey || e.key !== 'D') return;
    const tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
    e.preventDefault();
    const on = document.documentElement.hasAttribute('data-dev');
    if (on) {
      document.documentElement.removeAttribute('data-dev');
      sw.hidden = true;
      try { localStorage.removeItem(KEY); } catch (_) {}
    } else {
      try { localStorage.setItem(KEY, '1'); } catch (_) {}
      reveal();
    }
  });

  // 5 quick clicks on the footer copyright reveal it (owner gesture, no visible hint).
  let taps = 0;
  let tapTimer = 0;
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('.footer-copy') : null;
    if (!t) return;
    taps += 1;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { taps = 0; }, 1200);
    if (taps >= 5) {
      taps = 0;
      try { localStorage.setItem(KEY, '1'); } catch (_) {}
      reveal();
    }
  });

  // Configure target based on where we are.
  document.documentElement.setAttribute('data-view-mode', inDemo ? 'demo' : 'real');
  const pathName = (window.location && window.location.pathname) || '';
  const page = pathName.split('/').pop() || 'index.html';
  const suffix = page.includes('case-study') ? 'case-study.html' + ((window.location && window.location.search) || '') : '';
  if (inDemo) {
    sw.href = '../' + suffix;
    sw.textContent = 'View real';
    sw.setAttribute('aria-label', 'View real site');
    sw.title = 'View real site';
  } else {
    sw.href = 'demo/' + suffix;
    sw.textContent = 'View demo';
    sw.setAttribute('aria-label', 'View demo site');
    sw.title = 'View demo site';
  }
})();
