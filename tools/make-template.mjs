/* tools/make-skeleton.mjs is retired: the template no longer borrows its shape from your site.

   It used to. Row counts, list lengths and which bands appeared were all read from main, so when
   you emptied featured[] and projects[] -- deliberately, because that work is not published -- the
   template quietly lost the archive, the tiles, the stats band and the process story too. A template
   that is a diff of somebody's content is not a template.

   This one is a manifest: every designed feature declares how many rows it needs to be visible, and
   the generator supplies them. Your site can be as empty as you like.

     node tools/make-template.mjs          write template/web/js/data.js, plates and regions
     node tools/make-template.mjs --check  exit 1 if the committed template is not what this
                                           generator would write (CI runs this; nobody hand-edits)
*/

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { inject, discoveryFiles } from './static-copy.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const TDIR = path.join(ROOT, 'template', 'web');
const CHECK = process.argv.includes('--check');
const N = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const rows = (n) => Array.from({ length: n }, (_, i) => i);

// What each feature needs in order to be seen at all. Kept next to the guard's manifest in
// tools/feature-guard.mjs -- if you add a band there, it has to be fed here.
const COUNTS = {
  stats: 4, badges: 2, stickers: 4, featured: 3, projects: 4, experience: 2, education: 2,
  skills: 4, tools: 10, testimonials: 3, faq: 6, facts: 5, steps: 3, orbit: 7, socials: 4,
};

const CASES = ['one', 'two', 'three'];

const data = {
  assetsVersion: 1,
  meta: {
    title: 'Your Name — Portfolio',
    description: 'Portfolio of Your Name — projects, experience and what I build.',
    image: 'assets/sky/cloudscape.jpg',
    url: 'https://fridayslifes.github.io/praveen-kumar-portfolio/demo',
    themeColor: { index: '#fbfbfd', 'case-study': '#05070c' },
  },
  person: {
    name: 'Your Name',
    initials: 'YN',
    role: 'Your role · Your discipline',
    location: 'Your City, Your Country',
    email: 'you@example.com',
    photo: '',
    resume: '',
    // The GitHub band is the one feature a template cannot fake: any username here would fetch
    // somebody else's repositories and print them as yours. Set it and the band appears.
    github: '',
    available: true,
    availability: 'Open to new opportunities',
  },
  // The words the no-JS card and the sharing tags need. Generated into the markup by
  // tools/static-copy.mjs, so a page's HTML can never disagree with its own data.js.
  static: {
    bio: 'One or two sentences on what you do and where. This is the static card a visitor sees when scripts never run, so it is written from data.js, not pasted into the HTML.',
    caseStudyNote: 'This case study animates with JavaScript enabled — walkthroughs, motion demos and the spec tabs. The list below is the same work, readable without any of it.',
  },
  ribbon: { text: 'What you study · where you work · what you are building right now.', linkText: 'Get in touch', href: '#contact' },
  hero: {
    greeting: 'Hi, I’m Your Name.',
    rotating: ['I build things.', 'I analyze results.', 'I ship answers.'],
    subtitle: 'One sentence on what you do and where, with the two places you do it.',
    primary: { label: 'View my work', href: '#work' },
    secondary: { label: 'Get in touch', href: '#contact' },
    // The Data Sky scene knobs: palette lights and wave amplitude. Merged over the engine's own
    // defaults by data-sky.js, so a data.js without this block renders the same scene.
    stage3d: {
      palette: { cool: '#8fbde8', warm: '#ffd6a3', rim: '#fff7e8' },
      amp: 0.032,
      fieldDensity: 1,
    },
    orbit: [
      { label: 'Work', href: '#work', icon: 'layers', accent: 'blue', preview: { tag: 'Selected work', line: 'Recent work, end to end.', thumb: 'assets/work/thumbs/project-one.jpg' } },
      { label: 'Projects', href: '#projects', icon: 'grid', accent: 'violet', preview: { tag: 'Archive', line: 'Side projects and tools.', thumb: 'assets/work/thumbs/project-four.jpg' } },
      { label: 'Experience', href: '#experience', icon: 'briefcase', accent: 'teal', preview: { tag: 'Career', line: 'Roles, teams and scope.', thumb: 'assets/work/thumbs/project-two.jpg' } },
      { label: 'Skills', href: '#skills', icon: 'sparkles', accent: 'green', preview: { tag: 'Craft', line: 'The stack and the way I work.', thumb: 'assets/work/thumbs/project-six.jpg' } },
      { label: 'About', href: '#about', icon: 'user', accent: 'amber', preview: { tag: 'About', line: 'A little about me.', thumb: 'assets/work/thumbs/project-seven.jpg' } },
      { label: 'Quotes', href: '#testimonials', icon: 'heart', accent: 'pink', preview: { tag: 'Kind words', line: 'What collaborators say.', thumb: 'assets/work/thumbs/project-eight.jpg' } },
      { label: 'Contact', href: '#contact', icon: 'mail', accent: 'blue', preview: { tag: 'Contact', line: 'Start a conversation.', thumb: 'assets/work/thumbs/project-three.jpg' } },
    ].slice(0, COUNTS.orbit),
  },
  stats: rows(COUNTS.stats).map((i) => ({
    value: ['12', '4', '98', '7'][i],
    suffix: ['+', '', '%', 'yrs'][i],
    label: ['Example metric — replace it', 'Second slot, same warning', 'Third slot, put a real number here', 'Fourth slot'][i],
  })),
  badges: rows(COUNTS.badges).map((i) => ({
    id: `example-badge-${N[i].toLowerCase()}`,
    name: `Example Credential ${N[i]}`,
    issuer: 'Issuer Name · Programme Name',
    img: `assets/badges/example-badge-${N[i].toLowerCase()}.png`,
    href: '#credentials',
    alt: `Flat ${['blue', 'violet'][i]} disc on a transparent square — placeholder plate drawn by the generator, not an issuer badge.`,
    date: ['January 20XX', 'March 20XX'][i],
    status: 'Trained',
    summary: 'One line the issuer would recognise, in the card’s own words.',
    detail: 'What the credential covers, why you took it, and what it let you do afterwards.',
    credentialId: '',
    verifyUrl: '',
    earned: true,
  })),
  stickers: rows(COUNTS.stickers).map((i) => ({
    id: `example-sticker-${N[i].toLowerCase()}`,
    name: `Example Sticker ${N[i]}`,
    issuer: 'Issuer Name',
    img: `assets/badges/example-sticker-${N[i].toLowerCase()}.png`,
    alt: `Flat ${['teal', 'amber', 'pink', 'green'][i]} disc on a transparent square — second kind of credential chip.`,
    date: ['31 October 20XX', '1 November 20XX', '3 November 20XX', '9 November 20XX'][i],
    status: 'Earned',
    summary: 'The line the card prints. Two kinds of credential drift over the site: badges have a band row, stickers live only in the chip.',
    detail: '',
    credentialId: '',
    verifyUrl: '',
    earned: true,
  })),
  workNote: 'The work is being written up now. Each entry will cover the problem, what I built and what changed. Until then, ask me and I will walk you through it.',
  sections: {
    work: { eyebrow: 'Selected work', title: 'Featured projects.', lead: 'Selected projects, written around the problem, what I did and what changed.' },
    projects: { eyebrow: 'Archive', title: 'More projects.', lead: 'Smaller builds, side experiments and client work.' },
    'open-source': { eyebrow: 'Open source', title: 'What I *ship* in public.', lead: 'Straight from GitHub — the repos I keep alive, the languages I actually write, and where the commits landed this year.' },
    credentials: { eyebrow: 'Credentials', title: "What I've been *certified* on.", lead: 'Badges and certificates I have actually earned. Tap one for the issuer, the date and the credential ID.' },
    experience: { eyebrow: 'Career', title: 'Experience.', lead: 'Where I’ve worked, what I was responsible for, and what I learned.' },
    skills: { eyebrow: 'Skills & tools', title: 'What I *work* with.', lead: 'The languages, tools and habits I use to take data from a raw file to a decision.' },
    about: { eyebrow: 'About me' },
    testimonials: { eyebrow: 'Kind words', title: 'What people say.' },
    faq: { eyebrow: 'FAQ', title: 'Questions, *answered*.', lead: 'The short answers recruiters usually ask for. More detail is one email away.' },
    contact: { eyebrow: 'Contact' },
  },
  process: {
    eyebrow: 'Process',
    image: 'assets/work/project-five.jpg',
    imageAlt: 'Placeholder surface for the pinned media — swap for a real project frame.',
    // No url means no url in the browser chrome: a made-up domain is a claim, not a placeholder.
    url: '',
    steps: rows(COUNTS.steps).map((i) => ({
      index: `0${i + 1}`,
      label: ['Understand', 'Build', 'Prove'][i],
      title: ['Find the question behind the request.', 'One path, kept honest.', 'Show the number, then say what it means.'][i],
      text: 'Placeholder for the method this step covers — the decisions, the trade-offs and what you handed over at the end.',
    })),
    final: { eyebrow: 'Next', title: 'See the work.', label: 'Selected projects', href: '#work' },
  },
  featured: rows(COUNTS.featured).map((i) => ({
    id: `project-${CASES[i % 3]}`,
    title: `Project ${N[i % 3]}`,
    subtitle: 'A one-line summary of what it is for.',
    eyebrow: 'Discipline · 20XX',
    meta: 'Role · Team size · Year',
    theme: ['light', 'dark', 'cloud'][i % 3],
    accent: ['blue', 'violet', 'teal'][i % 3],
    image: `assets/work/project-${CASES[i % 3]}.jpg`,
    imageAlt: `Placeholder surface for Project ${N[i % 3]}.`,
    video: `assets/work/loops/project-${CASES[i % 3]}.mp4`,
    primary: { label: 'Case study', href: `case-study.html?id=project-${CASES[i % 3]}` },
    secondary: { label: 'Live site', href: '#' },
  })),
  // The case-study page is the richest renderer in the design -- seven chapters, browser chrome,
  // stat cards, a quote, a spec table, a next-project chain -- so all three ids carry every
  // chapter. The prose describes imaginary projects; it is shape, not a claim.
  caseStudies: Object.fromEntries(CASES.map((key, i) => {
    const next = CASES[(i + 1) % CASES.length];
    return [`project-${key}`, {
      id: `project-${key}`,
      title: `Project ${N[i]}`,
      subtitle: ['A calmer surface for the work that matters.', 'Real-time telemetry and streaming analytics.', 'A cross-platform companion you can feel.'][i],
      eyebrow: `Case study · 20X${i}`,
      number: `0${i + 1}`,
      meta: ['Product design · 20XX · Lead designer · Team of 6', 'Web app · 20XX · Lead architect · Team of 4', 'Mobile · 20XX · Mobile lead · Team of 5'][i],
      theme: ['light', 'dark', 'cloud'][i],
      accent: ['blue', 'violet', 'teal'][i],
      image: `assets/work/project-${key}.jpg`,
      liveUrl: '#',
      filmUrl: '#',
      frameUrl: `project-${key}.example`,
      tags: [['Product design', 'Design system', 'Web app'], ['React', 'TypeScript', 'Column store'], ['iOS', 'Android', 'Mobile UX']][i],
      highlights: [
        { id: 'design', label: 'The idea' },
        { id: 'craft', label: 'The craft' },
        { id: 'motion', label: 'In motion' },
        { id: 'impact', label: 'The result' },
        { id: 'specs', label: 'Specs' },
      ],
      chapters: {
        overview: { lead: ['A calmer surface for the work that matters.', 'A high-throughput engine that stays readable under fire.', 'A tactile companion that answers before you finish the gesture.'][i], frameUrl: `project-${key}.example`, tag: 'Hero visual · replace with your project' },
        design: {
          number: '02',
          eyebrow: 'Design',
          title: ['Every detail, considered.', 'Clarity at high velocity.', 'Thumb-driven, natural ergonomics.'][i],
          lead: 'The brief, the constraints, and the two things you refused to do. Placeholder copy -- replace it with the decisions you actually made.',
          frameUrl: `project-${key}.example/explore`,
          tag: 'Exploration · replace',
          caption: 'Early exploration — swap this frame for a real project image.',
        },
      },
      craft: {
        number: '03',
        eyebrow: 'Craft',
        title: ['Built with care.', 'Engineered for scale.', 'Obsessive tactile refinement.'][i],
        body: 'What the finished thing is made of: the system, the tokens, the tests. Placeholder paragraph -- describe how the work was held to a standard.',
        points: ['A token-driven system', 'Component-level accessibility', 'Motion with one source of truth'],
        caption: 'Component study — replace with your own.',
      },
      interface: {
        number: '04',
        eyebrow: 'Interface',
        title: ['A surface that gets out of the way.', 'Dark by default, focused by intent.', 'Simplicity that feels weightless.'][i],
        body: 'The interface, described honestly: one surface, one hierarchy, no noise. Placeholder copy — structure, decisions, constraints.',
        link: { label: 'Explore the system', href: '#' },
        frameUrl: `project-${key}.example`,
        tag: 'Product screen · replace',
        stats: [
          { value: '42%', label: 'Less time per task' },
          { value: '3×', label: 'Faster handoff' },
          { value: '98', label: 'Usability score' },
        ],
      },
      motion: {
        number: '05',
        eyebrow: 'Motion',
        title: ['Transitions that explain themselves.', 'Visualizing data in flux.', 'Fluidity you can feel.'][i],
        body: 'One motion language, used everywhere. A placeholder paragraph about timing, easing and the moments where the interface should get out of the way.',
        time: ['0.42s', '0.25s', '0.32s'][i],
        steps: [['01 Idle', '02 Respond', '03 Settle'], ['01 Ingest', '02 Interpolate', '03 Render'], ['01 Touch', '02 Drag', '03 Momentum']][i],
      },
      stats: [
        { value: '42%', label: 'Faster onboarding' },
        { value: '3×', label: 'More daily active use' },
        { value: '98', label: 'Usability score' },
      ],
      impact: {
        number: '06',
        eyebrow: 'Impact',
        quote: '“The first thing our team opens in the morning.”',
        attribution: 'Reviewer Name · Role, Company Name',
        stats: [
          { value: '42%', label: 'Faster onboarding' },
          { value: '3×', label: 'More daily active use' },
          { value: '98', label: 'Usability score' },
        ],
      },
      specs: {
        number: '07',
        eyebrow: 'Specs',
        title: 'The details.',
        items: [
          { label: 'Role', value: 'What you did' },
          { label: 'Timeline', value: '20XX — 20XX' },
          { label: 'Team', value: 'N people' },
          { label: 'Platform', value: 'Web · iOS' },
          { label: 'Stack', value: 'Tool · Tool · Tool' },
          { label: 'Year', value: '20XX' },
        ],
      },
      nextProject: { id: `project-${next}`, title: `Project ${N[(i + 1) % CASES.length]}`, category: 'Discipline · 20XX', href: `case-study.html?id=project-${next}` },
    }];
  })),
  projects: rows(COUNTS.projects).map((i) => ({
    title: `Example ${['Alpha', 'Beta', 'Gamma', 'Delta'][i]}`,
    // Two categories, one holding two rows: that is the least the pills, the filtered count and the
    // live region can be seen doing.
    category: i === 1 ? 'Category Two' : 'Category One',
    year: ['20XX', '20XX', '19XX'][i % 3],
    accent: ['violet', 'teal', 'amber', 'blue'][i],
    image: `assets/work/project-${['four', 'five', 'six', 'seven'][i]}.jpg`,
    description: 'One line on what it does and who it does it for.',
    tags: ['Skill', 'Skill'],
    link: '#',
  })),
  experience: rows(COUNTS.experience).map((i) => ({
    role: i ? 'Second Example Role' : 'Example Role',
    company: 'Company Name',
    location: ['Your City', 'Remote'][i],
    // 20XX, never a plausible year: the first pass used real-looking dates and one of them turned
    // out to be the owner's actual degree window, which the leak rule then had to refuse.
    period: ['Jan 20XX — Present', 'Jun 20XX — Dec 20XX'][i],
    accent: ['blue', 'violet'][i],
    summary: 'One line on the team and the scope of the work.',
    points: i ? [] : ['What you owned, stated as an outcome.', 'A second thing you were accountable for.'],
    tags: ['Practice', 'Tool', 'Domain'],
  })),
  education: rows(COUNTS.education).map((i) => ({
    role: i ? 'Your First Degree' : 'Your Degree',
    company: 'University Name',
    location: 'Your City',
    period: ['Aug 20XX — Aug 20XX', 'Dec 20XX — Aug 20XX'][i],
    accent: ['blue', 'teal'][i],
    summary: 'Academic focus: the four or five subjects you would defend in an oral exam.',
    points: [],
    tags: [i ? '' : 'Expected Aug 20XX'].filter(Boolean),
  })),
  skills: rows(COUNTS.skills).map((i) => ({
    title: ['Core stack', 'Modelling', 'Data & geospatial', 'Delivery'][i],
    icon: ['code', 'sparkles', 'database', 'layers'][i],
    description: ['What you touch every day, from first sketch to shipped thing.', 'The methods you can explain on a whiteboard without notes.', 'Where the data comes from and what shape it arrives in.', 'How it gets built, shipped and readable afterwards.'][i],
    items: [['Language One', 'Language Two', 'Notebook', 'Query language'], ['Model family A', 'Model family B', 'Vision', 'Time series'], ['Array store', 'Gridded format', 'Vector format', 'Pipeline tool'], ['Container', 'Experiment tracker', 'Automation', 'Version control', 'BI tool']][i],
  })),
  tools: rows(COUNTS.tools).map((i) => ['Language One', 'Query language', 'Container', 'Experiment tracker', 'Automation', 'Version control', 'BI tool', 'Terminal', 'Notebook', 'Vision tool'][i]),
  about: {
    statement: 'One honest paragraph: what you *study*, where you work, and the part of the job you actually like. This band also shows the initials plate, which becomes your portrait the moment you set person.photo.',
    caption: 'Your City',
    facts: rows(COUNTS.facts).map((i) => ({
      label: ['Based in', 'Studying', 'Before that', 'Field', 'Certified'][i],
      value: ['Your City', 'Your Degree, University Name', 'Your First Degree', 'The two or three words you would be searched for', 'Example Credential One'][i],
    })),
  },
  testimonials: rows(COUNTS.testimonials).map((i) => ({
    quote: ['What the person who supervised you would say, in their own words.', 'A second voice, on a different part of the work — this is what turns the rail into dots.', 'A third, short enough to prove the card holds its height while it cross-fades.'][i],
    name: `Reviewer ${N[i]}`,
    role: 'Role, Company Name',
  })),
  references: 'The people who can speak to my work are the teams I have worked with. Ask, and I will put you in touch — a reference should come from the person who gave it, so none are quoted here.',
  faq: rows(COUNTS.faq).map((i) => ({
    q: ['Which roles are you applying for?', 'Where are you based, and can you work remotely?', 'What are you studying?', 'What have you worked on so far?', 'Can I see your résumé?', 'How can I get in touch?'][i],
    a: [
      'One or two plain sentences naming the role family and the part of the work you want to do.',
      'State your city and whether you have worked remotely or on hybrid teams — only what is true.',
      'Name the degree, the institution and the dates. Add the previous degree if it helps the reader.',
      'Describe the real work in plain words. If the public write-up is not ready, say so and offer to talk it through.',
      'Say how to request it and why it is not posted publicly, if it carries private contact details.',
      'Give the email address and any other route the reader should use. Keep it short.',
    ][i],
  })),
  contact: { title: 'Let’s build something *great* together.', subtitle: 'Have a role, a project or a question about my work? Email is the fastest way to reach me.' },
  // Every glyph the footer can draw, so the row shows the design at full width. A handle turns a
  // demo into a link; the guard fails if a row names art render.js cannot draw.
  socials: [
    { label: 'GitHub', url: 'https://github.com/your-handle', icon: 'github' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/your-handle', icon: 'linkedin' },
    { label: 'X', url: 'https://x.com/your_handle', icon: 'x' },
    { label: 'Email', url: 'mailto:you@example.com', icon: 'mail' },
  ],
};

const PLATE = { S: 512, R: 235 };
const TINTS = [[49, 134, 255], [140, 98, 255], [0, 169, 187], [232, 150, 38], [214, 88, 150], [86, 178, 120]];
const crcTable = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (type, body) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(body.length);
  const sum = Buffer.alloc(4); sum.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'latin1'), body])));
  return Buffer.concat([len, Buffer.from(type, 'latin1'), body, sum]);
};
function plate(rgb) {
  const raw = Buffer.alloc(PLATE.S * (PLATE.S * 4 + 1));
  let p = 0;
  for (let y = 0; y < PLATE.S; y++) {
    raw[p++] = 0;
    for (let x = 0; x < PLATE.S; x++) {
      const d = Math.hypot(x - (PLATE.S - 1) / 2, y - (PLATE.S - 1) / 2);
      if (d > PLATE.R) { raw[p] = raw[p + 1] = raw[p + 2] = raw[p + 3] = 0; p += 4; continue; }
      const f = d < PLATE.R * 0.62 ? 1.18 : d > PLATE.R * 0.86 ? 0.78 : 1;
      raw[p] = Math.min(255, Math.round(rgb[0] * f));
      raw[p + 1] = Math.min(255, Math.round(rgb[1] * f));
      raw[p + 2] = Math.min(255, Math.round(rgb[2] * f));
      raw[p + 3] = 255;
      p += 4;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(PLATE.S, 0); ihdr.writeUInt32BE(PLATE.S, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const HEADER = `/* GENERATED — do not edit by hand. The demo content of the template.

   tools/make-template.mjs writes this from a manifest of the design, not from your site: every band
   is fed so every band is visible, and every value is a placeholder -- names, dates (20XX), metrics,
   credentials and artwork included. Nothing here claims anything about anybody.

     node tools/make-template.mjs           regenerate
     node tools/make-template.mjs --check   prove this file is what the generator writes (CI)
*/

`;

const files = new Map();
files.set(path.join(TDIR, 'js', 'data.js'), `${HEADER}window.PORTFOLIO = ${JSON.stringify(data, null, 2)};\n`);
for (const [rel, content] of Object.entries(discoveryFiles(data))) files.set(path.join(TDIR, rel), content);
[...data.badges, ...data.stickers].forEach((row, i) => files.set(path.join(TDIR, row.img), plate(TINTS[i % TINTS.length])));

// The regions the design carries as holes: filled from the data, never written by hand.
for (const [page, file] of [['index', 'index.html'], ['case-study', 'case-study.html']]) {
  const src = files.has(path.join(TDIR, file)) ? files.get(path.join(TDIR, file)) : fs.readFileSync(path.join(TDIR, file), 'utf8');
  files.set(path.join(TDIR, file), inject(src, data, page));
}

if (CHECK) {
  const stale = [];
  for (const [file, content] of files) {
    const onDisk = fs.existsSync(file) ? fs.readFileSync(file) : null;
    if (!onDisk || !onDisk.equals(Buffer.from(content))) stale.push(path.relative(ROOT, file));
    // Bytes are not enough: on macOS's case-insensitive filesystem, existsSync('example-badge-one.png')
    // happily finds example-badge-One.png, so a capitalised name passes every byte check here and then
    // 404s on the case-sensitive server the template is actually published to. Ask the directory for
    // the exact spelling instead.
    const dir = path.dirname(file);
    if (fs.existsSync(dir) && !fs.readdirSync(dir).includes(path.basename(file))) {
      stale.push(`${path.relative(ROOT, file)} (wrong case on disk)`);
    }
  }
  if (stale.length) { console.error(`template is not what the generator writes:\n  ${stale.join('\n  ')}\n\nRun: node tools/make-template.mjs`); process.exit(1); }
  console.log(`template is up to date (${files.size} files).`);
  process.exit(0);
}

for (const [file, content] of files) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Delete any differently-cased twin first. On a case-insensitive filesystem a write to
  // example-badge-one.png reuses the inode of example-badge-One.png and keeps the old spelling, so
  // the file would stay unservable on a case-sensitive host no matter how often this runs.
  const dir = path.dirname(file);
  const base = path.basename(file);
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      if (f !== base && f.toLowerCase() === base.toLowerCase()) fs.rmSync(path.join(dir, f));
    }
  }
  fs.writeFileSync(file, content);
}
fs.rmSync(path.join(TDIR, '.DS_Store'), { force: true });
fs.rmSync(path.join(TDIR, 'assets', '.DS_Store'), { force: true });
const dir = path.join(TDIR, 'assets', 'badges');
for (const f of fs.readdirSync(dir)) if (!f.startsWith('example-')) fs.rmSync(path.join(dir, f));

console.log(`wrote ${files.size} files to ${path.relative(ROOT, TDIR)} — ${data.badges.length} badges, ${data.stickers.length} stickers, ${data.featured.length} tiles, ${data.projects.length} archive rows, ${data.testimonials.length} quotes.`);
