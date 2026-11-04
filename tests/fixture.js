/* Content the suites need in order to exercise the renderers.

   The owner keeps `featured[]` and `projects[]` empty on purpose — nothing about those projects is
   published yet — so a suite that wants to check tile generation, category pills, image fallbacks
   or the case-study links cannot depend on the page carrying rows. These fixtures are that
   content, and they are deliberately shape-identical to the real schema so a renderer change still
   gets caught.

   Nothing here is asserted about the live site; the live site's own contract (empty lists need the
   work note) is guarded in test-badges.js. */

const featured = () => ([
  {
    id: 'project-one',
    title: 'Fixture One',
    subtitle: 'A one-line summary.',
    eyebrow: 'Discipline · 2026',
    meta: 'Role: Fixture · Team of 3',
    theme: 'light',
    accent: 'blue',
    image: 'assets/work/project-one.jpg',
    imageAlt: 'Fixture One surface',
    primary: { label: 'Case study', href: 'case-study.html?id=project-one' },
    secondary: { label: 'Live site', href: '#' },
  },
  {
    id: 'project-two',
    title: 'Fixture Two',
    subtitle: 'What it is, in plain words.',
    eyebrow: 'Discipline · 2025',
    meta: 'Stack · Stack · Stack',
    theme: 'dark',
    accent: 'violet',
    image: 'assets/work/project-two.jpg',
    imageAlt: 'Fixture Two dark surface',
    primary: { label: 'Case study', href: 'case-study.html?id=project-two' },
    secondary: { label: 'GitHub', href: '#' },
  },
  {
    id: 'project-three',
    title: 'Fixture Three',
    subtitle: 'The problem it solved.',
    eyebrow: 'Discipline · 2025',
    meta: 'Platform · Platform · System',
    theme: 'cloud',
    accent: 'teal',
    image: 'assets/work/project-three.jpg',
    imageAlt: 'Fixture Three scene',
    primary: { label: 'Case study', href: 'case-study.html?id=project-three' },
    secondary: { label: 'Store', href: '#' },
  },
]);

/* Three rows across two categories: enough for the pill list, the live-region count and the
   sibling-deactivation check, and for one category to have more than one match. */
const projects = () => ([
  { title: 'Fixture Alpha', category: 'Research', year: '2026', accent: 'violet', image: 'assets/work/project-four.jpg', description: 'Fixture description.', tags: ['Python', 'PyTorch'], link: '#' },
  { title: 'Fixture Beta', category: 'Automation', year: '2026', accent: 'teal', image: 'assets/work/project-five.jpg', description: 'Fixture description.', tags: ['n8n'], link: '#' },
  { title: 'Fixture Gamma', category: 'Research', year: '2025', accent: 'amber', image: 'assets/work/project-six.jpg', description: 'Fixture description.', tags: ['SQL'], link: '#' },
]);

const withContent = (p) => {
  p.featured = featured();
  p.projects = projects();
  return p;
};

module.exports = { featured, projects, withContent };
