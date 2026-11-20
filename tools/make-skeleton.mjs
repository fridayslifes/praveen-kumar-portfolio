/* Generate the skeleton from main. One master, one derived copy -- nobody hand-edits the template.

     node tools/make-skeleton.mjs --out <worktree-of-skeleton-branch> [--from <ref>]

   Shape comes from main: every key, and the number of rows in every list. Values come from the demo
   table below, so nothing about the owner crosses over. A list that main leaves empty still gets
   filled here, because the skeleton's job is to show that the band exists -- an empty band teaches
   nobody that it was designed.

   Do not edit the output by hand: re-run this after any change to main, then run the suites. */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { load, inventory, gaps, FEATURES } from './feature-guard.mjs';

const FEATURE_COUNT = FEATURES.length;

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=').slice(1).join('=') : dflt;
};
const OUT = path.resolve(opt('out', ''));
if (!OUT || !fs.existsSync(path.join(OUT, 'web', 'index.html'))) {
  console.error('usage: make-skeleton.mjs --out <skeleton worktree> [--from=main]\n--out must point at a checkout that has web/index.html.');
  process.exit(2);
}
const FROM = opt('from', 'main');
const master = load(FROM).P;

// Count rules: keep main's row count, but never fewer than what makes the feature read as designed
// (a rail needs two rows to look like a rail, a quote carousel needs three for the dot rail).
const MIN = { stats: 3, featured: 3, projects: 3, experience: 2, education: 2, skills: 4, tools: 8, testimonials: 3, orbit: 5, socials: 4, 'badges': 1, stickers: 3, 'process.steps': 3, 'about.facts': 4 };
const rows = (list, key) => Array.from({ length: Math.max((list || []).length, MIN[key] || 1) }, (_, i) => i);
const N = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

const person = {
  name: 'Your Name',
  initials: 'YN',
  role: 'Your role · Your discipline',
  location: 'Your City, Your Country',
  email: 'you@example.com',
  photo: master.person?.photo ? 'assets/me.jpg' : '',
  resume: master.person?.resume ? 'assets/resume.pdf' : '',
  // A GitHub band can only be demoed against a live account: any username here would fetch someone
  // else's repositories and print them as yours. Set person.github and the band appears.
  github: '',
  available: true,
  availability: 'Open to new opportunities',
};

const hero = {
  greeting: 'Hi, I’m Your Name.',
  rotating: ['I build things.', 'I analyze results.', 'I ship answers.'],
  subtitle: 'One sentence on what you do and where, with the two places you do it.',
  primary: { label: 'View my work', href: '#work' },
  secondary: { label: 'Get in touch', href: '#contact' },
  orbit: (master.hero?.orbit || []).slice(0, 7),
};

const stats = rows(master.stats, 'stats').map((i) => ({
  value: ['12', '4', '98', '7'][i % 4],
  suffix: ['+', '', '%', 'yrs'][i % 4],
  label: ['Example metric — replace it', 'Second slot, same warning', 'Third slot, put a real number here', 'Fourth slot'][i % 4],
}));


/* Credential art cannot be inherited: an issuer's badge is evidence about a person. So the skeleton
   ships flat plates it draws itself -- square canvas, hard-edged disc at 92% of it, which is what
   tests/test-badges.js measures, and identical geometry across every plate so the fill spread is 0. */
const PLATE_S = 512;
const PLATE_R = 235;
const TINTS = [[49, 134, 255], [140, 98, 255], [0, 169, 187], [232, 150, 38], [214, 88, 150], [86, 178, 120], [120, 130, 160]];
const crcTable = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
};
function plate(rgb) {
  const raw = Buffer.alloc(PLATE_S * (PLATE_S * 4 + 1));
  let p = 0;
  for (let y = 0; y < PLATE_S; y++) {
    raw[p++] = 0;
    for (let x = 0; x < PLATE_S; x++) {
      const d = Math.hypot(x - (PLATE_S - 1) / 2, y - (PLATE_S - 1) / 2);
      if (d > PLATE_R) { raw[p] = raw[p + 1] = raw[p + 2] = raw[p + 3] = 0; p += 4; continue; }
      const f = d < PLATE_R * 0.62 ? 1.18 : d > PLATE_R * 0.86 ? 0.78 : 1;
      raw[p] = Math.min(255, Math.round(rgb[0] * f));
      raw[p + 1] = Math.min(255, Math.round(rgb[1] * f));
      raw[p + 2] = Math.min(255, Math.round(rgb[2] * f));
      raw[p + 3] = 255;
      p += 4;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(PLATE_S, 0);
  ihdr.writeUInt32BE(PLATE_S, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const credential = (kind, i, n) => ({
  id: `example-${kind}-${n.toLowerCase()}`,
  name: `${kind === 'badge' ? 'Example Credential' : 'Example Sticker'} ${N[i]}`.trim(),
  issuer: 'Issuer Name · Programme Name',
  img: `assets/badges/example-${kind}-${n.toLowerCase()}.png`,
  href: kind === 'badge' ? '#credentials' : undefined,
  alt: `Flat ${['blue', 'violet', 'teal', 'amber', 'pink', 'green', 'grey'][i % 7]} disc on a transparent square — placeholder plate drawn by the generator, not an issuer badge.`,
  date: ['January 20XX', '31 October 20XX', '1 November 20XX', '3 November 20XX'][i % 4],
  status: 'Earned',
  summary: 'One line the issuer would recognise, in the card’s own words.',
  detail: kind === 'badge' ? 'What the credential covers, why you took it, and what it let you do afterwards.' : '',
  credentialId: '',
  verifyUrl: '',
  earned: true,
});

const badges = rows(master.badges, 'badges').map((i) => credential('badge', i, N[i]));
const stickers = rows(master.stickers, 'stickers').map((i) => credential('sticker', i, N[i]));

// Tiles link into case studies, so the demo can never have more tiles than the master has case
// studies to land on -- a fourth tile would point at a page that does not exist.
const CASE_KEYS = Object.keys(master.caseStudies || {});
const featured = Array.from({ length: Math.min(Math.max((master.featured || []).length, MIN.featured), Math.max(CASE_KEYS.length, 1)) }, (_, i) => {
  const key = CASE_KEYS[i % CASE_KEYS.length] || 'project-one';
  return {
    id: key,
    title: `Project ${N[i % 3]}`,
    subtitle: 'A one-line summary of what it is for.',
    eyebrow: 'Discipline · 2026',
    meta: 'Role · Team size · Year',
    theme: ['light', 'dark', 'cloud'][i % 3],
    accent: ['blue', 'violet', 'teal'][i % 3],
    image: `assets/work/${key}.jpg`,
    imageAlt: `Placeholder surface for Project ${N[i % 3]}.`,
    // Same looping clip the template band uses. Emitted here as well because the skeleton is
    // generated from main, not from the template -- a tile that silently lost its video would
    // still pass every other test.
    video: `assets/work/loops/project-${['one', 'two', 'three'][i % 3]}.mp4`,
    primary: { label: 'Case study', href: `case-study.html?id=${key}` },
    secondary: { label: 'Live site', href: '#' },
  };
});

// Two categories, one of them holding two rows: that is the minimum the pills, the filtered count
// and the live region need before any of it is visible.
const projects = rows(master.projects, 'projects').map((i) => ({
  title: `Example ${['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'][i % 5]}`,
  category: `Category ${i % 3 === 1 ? 'Two' : 'One'}`,
  year: ['2026', '2026', '2025'][i % 3],
  accent: ['violet', 'teal', 'amber', 'blue'][i % 4],
  image: `assets/work/project-${['four', 'five', 'six', 'seven', 'eight'][i % 5]}.jpg`,
  description: 'One line on what it does and who it does it for.',
  tags: ['Skill', 'Skill'],
  link: '#',
}));

const timeline = (kind, i) => ({
  role: kind === 'work' ? (i ? 'Second Example Role' : 'Example Role') : (i ? 'Your First Degree' : 'Your Degree'),
  company: 'Company Name',
  location: ['Your City', 'Remote'][i % 2],
  // 20XX, not a real year: the first version of this file used plausible dates and one of them
  // turned out to be the owner's actual M.Sc. window, which the leak check then refused.
  period: kind === 'work' ? ['Jan 20XX — Present', 'Jun 20XX — Dec 20XX'][i % 2] : ['Aug 20XX — Aug 20XX', 'Dec 20XX — Aug 20XX'][i % 2],
  accent: ['blue', 'violet', 'teal', 'amber'][i % 4],
  summary: 'One line on the team and the scope of the work.',
  points: i === 0 ? ['What you owned, stated as an outcome.', 'A second thing you were accountable for.'] : [],
  tags: ['Practice', 'Tool', 'Domain'],
});

const skills = rows(master.skills, 'skills').map((i) => ({
  title: ['Core stack', 'Modelling', 'Data & geospatial', 'Delivery'][i % 4],
  icon: ['code', 'sparkles', 'database', 'layers'][i % 4],
  description: 'What this group is for, in one line a stranger would understand.',
  items: [['Language One', 'Language Two', 'Notebook', 'Query language'], ['Model family A', 'Model family B', 'Vision', 'Time series'], ['Array store', 'Gridded format', 'Vector format', 'Pipeline tool'], ['Container', 'Experiment tracker', 'Automation', 'Version control', 'BI tool']][i % 4],
}));

const tools = rows(master.tools, 'tools').map((i) => ['Language One', 'Query language', 'Container', 'Experiment tracker', 'Automation', 'Version control', 'BI tool', 'Terminal', 'Notebook', 'Vision tool', 'Task runner', 'Spreadsheet'][i % 12]);

const skeleton = {
  _generated: true,
  assetsVersion: Number(master.assetsVersion) || 1,
  meta: {
    title: 'Your Name — Portfolio',
    description: 'Portfolio of Your Name — projects, experience and what I build.',
    image: master.meta?.image || 'assets/sky/cloudscape.jpg',
    url: '',
    // Design, not content: the light/dark surface colours the two pages paint themselves with.
    // Hardcoded rather than read from main, because a template that inherits somebody's brand
    // colour is claiming a palette it has no business owning.
    themeColor: { index: '#fbfbfd', 'case-study': '#05070c' },
  },
  // The words only the no-JS card needs. Declared here so the schema matches main's, even though
  // this skeleton's pages still carry their prose inline; the field is what a later migration to
  // generated regions reads from, and a missing key would fail parity before anyone noticed.
  static: {
    bio: 'One or two sentences on what you do and where. This is the static card a visitor sees when scripts never run, so it is written from data.js, not pasted into the HTML.',
    caseStudyNote: 'This case study animates with JavaScript enabled — walkthroughs, motion demos and the spec tabs. The list below is the same work, readable without any of it.',
  },
  person,
  ribbon: { text: 'What you study · where you work · what you are building right now.', linkText: 'Get in touch', href: '#contact' },
  hero,
  stats,
  badges,
  stickers,
  workNote: 'The work is being written up now. Each entry will cover the problem, what I built and what changed. Until then, ask me and I will walk you through it.',
  sections: {
    ...(master.sections || {}),
    about: { ...(master.sections?.about || {}), eyebrow: 'About me' },
  },
  process: {
    eyebrow: 'Process',
    image: 'assets/work/project-five.jpg',
    imageAlt: 'Placeholder surface for the pinned media — swap for a real project frame.',
    // No url means no url in the browser chrome: a made-up domain is a claim, not a placeholder.
    url: '',
    steps: rows(master.process?.steps, 'process.steps').map((i) => ({
      index: String(i + 1).padStart(2, '0'),
      label: ['Understand', 'Build', 'Prove'][i % 3],
      title: ['Find the question behind the request.', 'One path, kept honest.', 'Show the number, then say what it means.'][i % 3],
      text: 'Placeholder for the method this step covers — the decisions, the trade-offs and what you handed over at the end.',
    })),
    final: { eyebrow: 'Next', title: 'See the work.', label: 'Selected projects', href: '#work' },
  },
  featured,
  caseStudies: Object.fromEntries(Object.entries(master.caseStudies || {}).map(([k, cs]) => [k, {
    ...cs,
    impact: { ...cs.impact, attribution: 'Reviewer Name · Role, Company Name' },
    nextProject: cs.nextProject,
  }])),
  projects,
  experience: rows(master.experience, 'experience').map((i) => timeline('work', i)),
  education: rows(master.education, 'education').map((i) => timeline('study', i)),
  skills,
  tools,
  about: {
    statement: 'One honest paragraph: what you *study*, where you work, and the part of the job you actually like. This band also shows the initials plate, which becomes your portrait the moment you set person.photo.',
    caption: 'Your City',
    facts: rows(master.about?.facts, 'about.facts').map((i) => ({
      label: ['Based in', 'Studying', 'Before that', 'Field', 'Certified', 'Languages'][i % 6],
      value: ['Your City', 'Your Degree, University Name', 'Your First Degree', 'The two or three words you would be searched for', 'Example Credential', 'English, Hindi'][i % 6],
    })),
  },
  testimonials: rows(master.testimonials, 'testimonials').map((i) => ({
    quote: ['What the person who supervised you would say, in their own words.', 'A second voice, on a different part of the work — this is what turns the rail into dots.', 'A third, short enough to prove the card holds its height while it cross-fades.'][i % 3],
    name: `Reviewer ${N[i] || 'One'}`,
    role: 'Role, Company Name',
  })),
  references: 'The people who can speak to my work are the teams I have worked with. Ask, and I will put you in touch — a reference should come from the person who gave it, so none are quoted here.',
  contact: { ...(master.contact || {}), title: 'Let’s build something *great* together.', subtitle: 'Have a project, a role or just a question? My inbox is always open.' },
  // Every glyph the footer can draw, so the row shows the design's full width. Add a handle and it
  // becomes a real link; leave it blank and the guard still knows the slot was designed.
  socials: [
    { label: 'GitHub', url: 'https://github.com/your-handle', icon: 'github' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/your-handle', icon: 'linkedin' },
    { label: 'X', url: 'https://x.com/your_handle', icon: 'x' },
    { label: 'Email', url: 'mailto:you@example.com', icon: 'mail' },
  ],
};

delete skeleton._generated;

const HEADER = `/* GENERATED — do not edit. window.PORTFOLIO for the skeleton branch.

   Made from main by tools/make-skeleton.mjs: main owns the design, this file only proves every band
   of it renders. Shape and row counts are main's; every value is placeholder text and the badge
   artwork is a flat plate the generator drew, so nothing here claims anything about anybody.

   Regenerate after any change to main, then run ./tests/run.sh:
     node tools/make-skeleton.mjs --out $(realpath .)
*/

`;

const out = `${HEADER}window.PORTFOLIO = ${JSON.stringify(skeleton, null, 2)};\n`;
fs.writeFileSync(path.join(OUT, 'web', 'js', 'data.js'), out);

const artDir = path.join(OUT, 'web', 'assets', 'badges');
fs.rmSync(artDir, { recursive: true, force: true });
fs.mkdirSync(artDir, { recursive: true });
[...badges, ...stickers].forEach((row, i) => {
  fs.writeFileSync(path.join(OUT, 'web', row.img), plate(TINTS[i % TINTS.length]));
});

const check = inventory(load(FROM));
const made = inventory({ ref: 'skeleton', P: skeleton, src: out, html: fs.readFileSync(path.join(OUT, 'web', 'index.html'), 'utf8'), render: fs.readFileSync(path.join(OUT, 'web', 'js', 'render.js'), 'utf8') });
const missing = Object.values(check.features).filter((f) => f.shows && !made.features[f.id]?.shows);
const unfed = gaps({ ref: 'skeleton', P: skeleton, src: out, html: '', render: fs.readFileSync(path.join(OUT, 'web', 'js', 'render.js'), 'utf8') });

console.log(`wrote ${path.relative(OUT, path.join(OUT, 'web', 'js', 'data.js'))} + ${badges.length + stickers.length} plates to ${OUT}`);
console.log(`main features on: ${Object.values(check.features).filter((f) => f.shows).length}/${FEATURE_COUNT} · skeleton on: ${Object.values(made.features).filter((f) => f.shows).length}/${FEATURE_COUNT}`);
console.log(`footer icons — main: ${check.socials.join(', ')} · skeleton: ${made.socials.join(', ')}`);
if (missing.length) console.error(`REGRESSION: ${missing.map((m) => m.id).join(', ')} show on main but not in the skeleton.`);
if (unfed.length) console.log(`still not demoed:\n  ${unfed.join('\n  ')}`);
process.exit(missing.length ? 1 : 0);
