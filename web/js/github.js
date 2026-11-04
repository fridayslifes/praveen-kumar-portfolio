/* Open-source band — live GitHub data, gated on person.github.
   Only api.github.com is contacted; everything is computed in the visitor's browser. */
(() => {
  const D = window.PORTFOLIO || {};
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = (v) => esc(v).replace(/\*([^*]+)\*/g, '<span class="grad">$1</span>');

  const section = $('#open-source');
  if (!section) return;

  const login = window.GITHUB_LOGIN || '';
  if (!login) return;

  const API = 'https://api.github.com';
  const PROFILE = `https://github.com/${encodeURIComponent(login)}`;
  const CACHE_KEY = `oss:v2:${login.toLowerCase()}`;
  const MAX_AGE = 10 * 60 * 1000;
  const LANG_ORDER = ['TypeScript', 'JavaScript', 'Python', 'Rust', 'Go', 'Swift', 'Kotlin', 'HTML', 'CSS', 'Java', 'C', 'C++', 'Ruby', 'PHP', 'Shell', 'Vue'];

  const readCache = () => {
    try {
      const hit = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      return hit && Date.now() - hit.t < MAX_AGE ? hit.data : null;
    } catch (_) { return null; }
  };
  const writeCache = (data) => {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), data })); } catch (_) {}
  };

  const get = async (path) => {
    const res = await fetch(`${API}${path}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!res.ok) {
      const err = new Error(`GitHub replied ${res.status}.`);
      err.userFacing = true;
      throw err;
    }
    return res.json();
  };

  const num = (n) => {
    const v = Number(n) || 0;
    return v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(v);
  };
  const ago = (iso) => {
    const then = new Date(iso).getTime();
    if (!Number.isFinite(then)) return '';
    const days = Math.floor((Date.now() - then) / 864e5);
    if (days < 1) return 'today';
    if (days < 31) return `${days}d ago`;
    if (days < 365) return `${Math.floor(days / 30)}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
  };
  const trustHost = (url, hosts) => {
    try { return hosts.includes(new URL(url).hostname); } catch (_) { return false; }
  };

  const shape = (profile, repos, events) => ({
    profile: {
      login: profile.login || login,
      name: profile.name || profile.login || login,
      bio: profile.bio || '',
      location: profile.location || '',
      followers: profile.followers || 0,
      repos: profile.public_repos || 0,
      avatar: trustHost(profile.avatar_url || '', ['avatars.githubusercontent.com', 'github.com']) ? profile.avatar_url : '',
      since: new Date(profile.created_at || '').getFullYear() || null,
    },
    repos: repos
      .filter((r) => !r.archived && !r.fork)
      .sort((a, b) => (b.stargazers_count - a.stargazers_count) || (new Date(b.pushed_at) - new Date(a.pushed_at)))
      .slice(0, 6)
      .map((r) => ({
        name: r.name,
        desc: r.description || '',
        url: trustHost(r.html_url || '', ['github.com']) ? r.html_url : PROFILE,
        lang: r.language || '',
        stars: r.stargazers_count || 0,
        forks: r.forks_count || 0,
        pushed: r.pushed_at || '',
      })),
    volume: repos.reduce((acc, r) => {
      const bytes = Number(r.size) || 0;
      if (r.language) acc[r.language] = (acc[r.language] || 0) + bytes;
      return acc;
    }, {}),
    stars: repos.reduce((s, r) => s + (r.stargazers_count || 0), 0),
    maintained: repos.filter((r) => r.open_issues_count > 0).length,
    events: (() => {
      const seen = new Set();
      return events
        .filter((e) => e && e.id && !seen.has(e.id) && seen.add(e.id))
        .map((e) => ({ type: e.type, day: String(e.created_at || '').slice(0, 10) }))
        .filter((e) => e.day);
    })(),
  });

  /* Render --------------------------------------------------------------- */

  const ICON = {
    repo: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2.5A1.5 1.5 0 0 1 3.5 1h1A.5.5 0 0 1 5 1.5V2a.5.5 0 0 1-.5.5h-1a.5.5 0 0 0 0 1h1.7A1.5 1.5 0 0 1 6.7 5v8.5a.5.5 0 0 1-.5.5H3a2 2 0 0 1-1-3.7V2.5Z"/><path d="M9.3 1.5a.5.5 0 0 1 .5-.5h1A1.5 1.5 0 0 1 13 2.5v8.8a2 2 0 0 1-1 3.7H8.8a.5.5 0 0 1-.5-.5V5a1.5 1.5 0 0 0-1.5-1.5H5.3a.5.5 0 0 1 0-1h1.5A2.5 2.5 0 0 1 9.3 5v9h2.2a.5.5 0 0 0 0-1H11V2.5a.5.5 0 0 0-.5-.5h-.4a.5.5 0 0 1-.5-.5Z"/></svg>',
    star: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m8 1.6 2 4.1 4.5.6-3.3 3.2.8 4.5L8 11.8l-4 2.2.8-4.5L1.5 6.3l4.5-.6 2-4.1Z"/></svg>',
    fork: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2a1.7 1.7 0 1 0-1 1.55v6.5a1.7 1.7 0 1 0 1 0V7.6h2a2.5 2.5 0 0 0 2.5-2.5V4.7a1.7 1.7 0 1 0-1 0v.4a1.5 1.5 0 0 1-1.5 1.5H5V4.75a1.7 1.7 0 0 0 0-1.55Zm6 0a.7.7 0 1 1-1.4 0 .7.7 0 0 1 1.4 0ZM4.5 12.8a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Zm6 0a.7.7 0 1 1 0 1.4.7.7 0 0 1 0-1.4Z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  };

  const renderProfile = (d) => {
    const p = d.profile;
    const counters = [
      ['Public repos', num(p.repos)],
      ['Stars earned', num(d.stars)],
      ['Followers', num(p.followers)],
      ['On GitHub', p.since ? String(p.since) : '—'],
    ];
    $('#oss-profile').innerHTML = `
      <div class="oss-id">
        ${p.avatar
          ? `<img class="oss-avatar" src="${esc(p.avatar)}" alt="" width="72" height="72" loading="lazy" decoding="async">`
          : `<span class="oss-avatar oss-avatar-fallback" aria-hidden="true">${esc((p.login || '?').slice(0, 2).toUpperCase())}</span>`}
        <div class="oss-id-text">
          <p class="oss-handle">@${esc(p.login)}</p>
          <h3 class="oss-person">${esc(p.name)}</h3>
          ${p.bio ? `<p class="oss-bio">${esc(p.bio)}</p>` : ''}
          ${p.location ? `<p class="oss-where">${esc(p.location)}</p>` : ''}
        </div>
      </div>
      <dl class="oss-counters">${counters.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      <div class="oss-langs">
        <h4 class="oss-h">Languages by code volume</h4>
        ${langBar(d.volume)}
      </div>
      <a class="btn btn-blue btn-sm oss-cta" href="${esc(PROFILE)}" target="_blank" rel="noopener noreferrer">See everything on GitHub<span class="sr-only">: ${esc(p.login)} on GitHub</span>${ICON.arrow}</a>`;
  };

  const langBar = (volume) => {
    const rows = Object.entries(volume)
      .map(([name, bytes]) => [name, Number(bytes) || 0])
      .filter(([, bytes]) => bytes > 0)
      .sort((a, b) => b[1] - a[1]);
    const total = rows.reduce((s, [, bytes]) => s + bytes, 0);
    if (!total) return '<p class="oss-empty-note">No language metadata on the public repos yet.</p>';
    const top = rows.slice(0, 6);
    const rest = rows.slice(6).reduce((s, [, bytes]) => s + bytes, 0);
    const segs = rest > 0 ? [...top, ['Other', rest]] : top;
    const share = (bytes) => (bytes / total) * 100;
    const pct = (bytes) => (share(bytes) < 1 ? '‹1%' : `${Math.round(share(bytes))}%`);
    return `
      <div class="oss-bar" role="img" aria-label="${esc(segs.map(([n, b]) => `${n} ${pct(b)}`).join(', '))}">
        ${segs.map(([n, b]) => `<span class="oss-seg" data-lang="${esc(n)}" style="flex:${share(b).toFixed(2)} 0 0"></span>`).join('')}
      </div>
      <ul class="oss-legend">${segs.map(([n, b]) => `<li><i class="oss-dot" data-lang="${esc(n)}" aria-hidden="true"></i>${esc(n)}<b>${pct(b)}</b></li>`).join('')}</ul>`;
  };

  const renderActivity = (d) => {
    const counts = new Map();
    const byType = { PushEvent: 0, PullRequestEvent: 0, PullRequestReviewEvent: 0, IssuesEvent: 0, IssueCommentEvent: 0, CreateEvent: 0, DeleteEvent: 0 };
    d.events.forEach((e) => {
      counts.set(e.day, (counts.get(e.day) || 0) + 1);
      if (byType[e.type] !== undefined) byType[e.type] += 1;
    });
    const peak = Math.max(1, ...counts.values());
    const level = (n) => (n === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((n / peak) * 4))));

    const days = [];
    const cursor = new Date();
    cursor.setHours(12, 0, 0, 0);
    const span = 91;
    for (let i = span - 1; i >= 0; i -= 1) {
      const dt = new Date(cursor);
      dt.setDate(cursor.getDate() - i);
      days.push(dt);
    }
    const start = new Date(days[0]);
    start.setDate(days[0].getDate() - ((days[0].getDay() + 6) % 7));
    const weeks = [];
    const walk = new Date(start);
    while (walk <= days[days.length - 1]) {
      const week = [];
      for (let i = 0; i < 7; i += 1) { week.push(new Date(walk)); walk.setDate(walk.getDate() + 1); }
      weeks.push(week);
    }
    const key = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const total = d.events.length;

    $('#oss-activity').innerHTML = `
      <h4 class="oss-h">Public activity</h4>
      <p class="oss-sub"><b>${total}</b> event${total === 1 ? '' : 's'} in the last 90 days</p>
      <div class="oss-heat" aria-hidden="true">
        ${weeks.map((week) => `<span class="oss-heat-col">${week.map((dt) => {
          const n = counts.get(key(dt)) || 0;
          const future = dt > days[days.length - 1];
          return `<i class="oss-cell" data-lvl="${future ? 'out' : level(n)}" title="${esc(key(dt))}: ${n}"></i>`;
        }).join('')}</span>`).join('')}
      </div>
      <ul class="oss-heat-types">
        <li>${ICON.star}<span>${byType.PushEvent + byType.CreateEvent}</span> commits</li>
        <li>${ICON.fork}<span>${byType.PullRequestEvent}</span> pull requests</li>
        <li>${ICON.repo}<span>${byType.IssuesEvent}</span> issues</li>
      </ul>
      <p class="oss-note">GitHub only exposes the most recent public events (about 100 of them), so darker cells mean more activity, not an exact contribution count.</p>`;

    $('#oss-status').textContent = `${total} public GitHub events for ${d.profile.login} in the last 90 days, ${num(d.stars)} stars across ${d.repos.length} featured repositories.`;
  };

  const renderRepos = (d) => {
    const list = $('#oss-repos');
    if (!d.repos.length) {
      list.innerHTML = '<li class="oss-none">No public standalone repositories yet — forked work and gists still live on the profile.</li>';
      return;
    }
    list.innerHTML = d.repos.map((r) => `
      <li>
        <a class="oss-repo" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
          <span class="oss-repo-top">${ICON.repo}<h4>${esc(r.name)}</h4></span>
          ${r.desc ? `<p class="oss-repo-desc">${esc(r.desc)}</p>` : '<p class="oss-repo-desc">No description yet.</p>'}
          <span class="oss-repo-meta">
            ${r.lang ? `<span class="oss-langline"><i class="oss-dot" data-lang="${esc(r.lang)}" aria-hidden="true"></i>${esc(r.lang)}</span>` : ''}
            <span class="oss-metric">${ICON.star}${num(r.stars)}<span class="sr-only"> stars</span></span>
            <span class="oss-metric">${ICON.fork}${num(r.forks)}<span class="sr-only"> forks</span></span>
            <span class="oss-metric">Updated ${esc(ago(r.pushed))}</span>
          </span>
        </a>
      </li>`).join('');
  };

  const skeleton = () => {
    section.hidden = false;
    const cells = (n, cls) => `<div class="oss-panel ${cls}" aria-hidden="true">${Array.from({ length: n }, () => '<span class="oss-sk"></span>').join('')}</div>`;
    $('#oss-profile').innerHTML = cells(4, 'oss-profile');
    $('#oss-activity').innerHTML = cells(3, 'oss-activity');
    $('#oss-repos').innerHTML = Array.from({ length: 3 }, () => '<li><div class="oss-repo oss-sk-card" aria-hidden="true"><span class="oss-sk"></span><span class="oss-sk"></span></div></li>').join('');
    $('#oss-status').textContent = 'Loading GitHub activity.';
  };

  const fail = (err) => {
    section.hidden = false;
    const reason = err && err.userFacing ? String(err.message) : 'GitHub did not answer in time.';
    $('#oss-profile').innerHTML = `
      <div class="oss-error">
        <h3 class="oss-person">GitHub data didn’t load</h3>
        <p class="oss-bio">${esc(reason)} — the API is rate limited to 60 requests an hour per visitor, so a refresh later usually fixes it.</p>
        <div class="oss-error-actions">
          <button class="btn btn-ghost-blue btn-sm" type="button" id="oss-retry">Try again</button>
          <a class="btn btn-blue btn-sm" href="${esc(PROFILE)}" target="_blank" rel="noopener noreferrer">Open ${esc(login)} on GitHub${ICON.arrow}</a>
        </div>
      </div>`;
    $('#oss-activity').innerHTML = '';
    $('#oss-repos').innerHTML = '';
    $('#oss-status').textContent = 'GitHub data failed to load. The profile link still works.';
    $('#oss-retry')?.addEventListener('click', boot);
  };

  let headDone = false;
  const paintHead = () => {
    if (headDone) return;
    headDone = true;
    const s = (D.sections || {})['open-source'] || {};
    $('#open-source-head').innerHTML = `
      ${s.eyebrow ? `<p class="eyebrow"><span class="eyebrow-num" aria-hidden="true">03</span>${rich(s.eyebrow)}</p>` : ''}
      ${s.title ? `<h2 class="section-title" id="open-source-title">${rich(s.title)}</h2>` : ''}
      ${s.lead ? `<p class="section-lead">${rich(s.lead)}</p>` : ''}`;
  };

  const boot = async () => {
    paintHead();
    const cached = readCache();
    if (cached) { paint(cached); return; }
    skeleton();
    try {
      const [profile, repos, events] = await Promise.all([
        get(`/users/${encodeURIComponent(login)}`),
        get(`/users/${encodeURIComponent(login)}/repos?per_page=100&sort=pushed`),
        get(`/users/${encodeURIComponent(login)}/events?per_page=100`),
      ]);
      if (!Array.isArray(repos) || !Array.isArray(events) || !profile || !profile.login) {
        const err = new Error('GitHub replied with data this page does not recognise.');
        err.userFacing = true;
        throw err;
      }
      const data = shape(profile, repos, events);
      writeCache(data);
      paint(data);
    } catch (err) {
      fail(err);
    }
  };

  const paint = (d) => {
    section.hidden = false;
    renderProfile(d);
    renderActivity(d);
    renderRepos(d);
  };

  boot();
})();
