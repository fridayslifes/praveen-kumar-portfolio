// All portfolio content lives here. Everything below is placeholder text — replace it with your real details.
// Wrap a word in *asterisks* to give it the animated blue gradient (use it on headings/large type; keep body copy plain for AA contrast).
// Images are optional: put files in web/assets/ and reference them like "assets/me.jpg".
// Accents: "blue" | "teal" | "violet" | "amber" | "ink"
// Optional parts stay out of the page when empty: set ribbon to null to hide the banner,
// use [] for stats, experience, education, skills, tools, testimonials or socials.
// A resume file in person.resume (e.g. "assets/resume.pdf") turns on the résumé buttons.
//
// THE RULE THIS FILE IS BUILT AROUND: nothing here asserts anything about you until you put it
// here. Every band that needs real data ships empty, so the page keeps its full skeleton with no
// claims in it. Fill a list and its band appears; leave it and the band hides itself rather than
// showing a placeholder a visitor could read as a claim.

window.PORTFOLIO = {
  // Bump when a file in web/assets/badges/ is replaced under the same name, so a returning
  // visitor is not served the old artwork from cache. Nothing else about the URL changes.
  assetsVersion: 8,
  meta: {
    title: "Your Name — Portfolio",
    description: "Portfolio of Your Name — projects, experience and what I build.",
    image: "assets/sky/cloudscape.jpg",
    url: "",
  },

  person: {
    name: "Your Name",
    initials: "YN",
    role: "",
    location: "",
    email: "",
    // photo and resume stay empty until you decide: your portrait and your PDF both carry your
    // phone number and address, and a public page is forever. Say the word and I will wire them.
    photo: "",
    resume: "",
    // GitHub username only (e.g. "your-handle") — no URL. It switches on the open-source
    // section and fills the GitHub link in the socials. Empty keeps the section out of the page.
    github: "",
    available: false,
    // availability draws the status pill; empty removes it. Say "Open to X" only when X is true.
    availability: "",
  },

  // One line of fact across the top of the page. null hides the banner entirely.
  ribbon: null,

  hero: {
    greeting: "Hi, I’m Your Name.",
    // lead stays in ink and rotating[] swaps inside the one gradient slot after it, so every
    // entry is read as "lead + entry". Anything that does not parse after the lead belongs out
    // of this list — the verb has to fit all of them, not just the first.
    lead: "I build",
    rotating: ["things.", "models.", "answers."],
    subtitle: "One sentence on what you do and where. Edit hero.subtitle in web/js/data.js.",
    primary: { label: "View my work", href: "#work" },
    secondary: { label: "Get in touch", href: "#contact" },
    // Section shortcuts orbiting the portrait (like the iCloud sign-in animation).
    // Icons: layers, grid, briefcase, sparkles, user, heart, mail.
    // Accents: blue, violet, teal, green, amber, pink, ink. Apps for hidden sections disappear.
    // preview.thumb / tag / line power the hover/focus card at the centre of the orbit.
    orbit: [
      { label: "Work", href: "#work", icon: "layers", accent: "blue", preview: { tag: "Selected work", line: "Recent work, end to end.", thumb: "assets/work/thumbs/project-one.jpg" } },
      { label: "Projects", href: "#projects", icon: "grid", accent: "violet", preview: { tag: "Archive", line: "Side projects and tools.", thumb: "assets/work/thumbs/project-four.jpg" } },
      { label: "Experience", href: "#experience", icon: "briefcase", accent: "teal", preview: { tag: "Career", line: "Roles, teams and scope.", thumb: "assets/work/thumbs/project-two.jpg" } },
      { label: "Skills", href: "#skills", icon: "sparkles", accent: "green", preview: { tag: "Craft", line: "Design, code and motion.", thumb: "assets/work/thumbs/project-six.jpg" } },
      { label: "About", href: "#about", icon: "user", accent: "amber", preview: { tag: "About", line: "A little about me.", thumb: "assets/work/thumbs/project-seven.jpg" } },
      { label: "Quotes", href: "#testimonials", icon: "heart", accent: "pink", preview: { tag: "Kind words", line: "What collaborators say.", thumb: "assets/work/thumbs/project-eight.jpg" } },
      { label: "Contact", href: "#contact", icon: "mail", accent: "blue", preview: { tag: "Contact", line: "Start a conversation.", thumb: "assets/work/thumbs/project-three.jpg" } },
    ],
  },

  // Add rows of { value, suffix, label } and the band returns. Every figure has to be yours or
  // verifiable — a number that only sounds good is the fastest way to lose a reviewer.
  stats: [],

  // Two kinds of credential, both drift over the site as chips (web/js/credential-floats.js).
  //   badges[]   — issuer-verified credentials. They also build the #credentials band, and a chip
  //                with href hands its detail off to that band instead of repeating it.
  //   stickers[] — chips only. Their detail lives inside the chip popover, so there is no band row.
  // Nothing is invented onto either list: every entry has to mirror a card you exported yourself.
  // img must be a file in web/assets/badges/; without one the chip draws a named plate from
  // "name". earned: false labels it "not earned". Replace art under the same name and bump
  // assetsVersion above so returning visitors do not get the old file from cache.
  badges: [
    // Real credentials only. id is internal; name/issuer/date should match what the issuer printed.
    // img must be a file in web/assets/badges/ — a square canvas with the artwork filling 84-100%
    // of it, which tests/test-badges.js measures. credentialId and verifyUrl stay empty until you
    // have them — an empty verifyUrl renders no link rather than a guessed one.
    //
    // {
    //   id: "example-credential",
    //   name: "The name the certificate prints",
    //   issuer: "Issuer · Programme",
    //   img: "assets/badges/example-credential.png",
    //   href: "#credentials",
    //   alt: "What the artwork shows, in a sentence.",
    //   date: "January 2026",
    //   status: "Trained",
    //   summary: "One line the issuer would recognise.",
    //   detail: "",
    //   credentialId: "",
    //   verifyUrl: "",
    //   earned: true,
    // },
  ],
  stickers: [
    // Chips only, taken from your own achievement wall. Copy name / summary / date straight off the
    // card the app prints. The cards often show an account email, a member number or an achievement
    // number: those stay off the site — they are either your details, or a value a visitor cannot
    // verify and that differs between your own accounts.
    //
    // {
    //   id: "example-sticker",
    //   name: "Sticker name",
    //   issuer: "Who issued it",
    //   img: "assets/badges/example-sticker.png",
    //   alt: "What the die-cut artwork shows, in a sentence.",
    //   date: "31 October 2026",
    //   status: "Earned",
    //   summary: "The line the card prints.",
    //   detail: "",
    //   verifyUrl: "",
    //   earned: true,
    // },
  ],

  // Shown by the Selected work and More projects bands while both lists are empty, so the page
  // keeps its shape and its numbering instead of dropping two sections. Delete this key and both
  // bands hide entirely.
  workNote: "The work is being written up now. Each entry will cover the problem, what I built and what changed. Until then, ask me and I will walk you through it.",

  sections: {
    work: { eyebrow: "Selected work", title: "Featured projects.", lead: "A few projects I’m most proud of — what the problem was, what I did, and what changed." },
    projects: { eyebrow: "Archive", title: "More projects.", lead: "Side projects, experiments and client work." },
    'open-source': { eyebrow: "Open source", title: "What I *ship* in public.", lead: "Straight from GitHub — the repos I keep alive, the languages I actually write, and where the commits landed this year." },
    credentials: { eyebrow: "Credentials", title: "What I've been *certified* on.", lead: "Badges and certificates I have actually earned. Tap one for the issuer, the date and the credential ID." },
    experience: { eyebrow: "Career", title: "Experience.", lead: "Where I’ve worked, what I owned, and what I learned along the way." },
    skills: { eyebrow: "Skills & tools", title: "What I *bring* to the table.", lead: "The craft, the stack, and the way I work with teams." },
    about: { eyebrow: "About me" },
    testimonials: { eyebrow: "Kind words", title: "What people say." },
    contact: { eyebrow: "Contact" },
  },

  process: {
    eyebrow: "Process",
    image: "",
    imageAlt: "",
    url: "",
    // renderProcess hides the whole band while steps[] is empty, so a template never publishes a
    // method nobody claimed. Add steps only when they describe work that is on the page.
    steps: [],
    final: { eyebrow: "Next", title: "See the work.", label: "Selected projects", href: "#work" },
  },

  // Each entry is { id, title, subtitle, eyebrow, meta, theme, accent, image, imageAlt,
  // primary, secondary }; the first and last tiles go wide. Add rows and the tiles return,
  // replacing workNote.
  featured: [],

  // Shape reference for a case study. These three describe imaginary projects and every figure in
  // them is invented. Duplicate a block, replace every sentence, and delete the blocks you are not
  // publishing: case-study.html?id=<key> is reachable by URL even while featured[] is empty, so an
  // unreplaced block is a claim on your page.
  caseStudies: {
    "project-one": {
      id: "project-one",
      title: "Project One",
      subtitle: "A calmer surface for the work that matters.",
      eyebrow: "Case study · 2026",
      number: "01",
      meta: "Product design · 2026 · Lead designer · Team of 6",
      theme: "light",
      accent: "blue",
      image: "assets/work/project-one.jpg",
      liveUrl: "#",
      filmUrl: "#",
      frameUrl: "project-one.app",
      tags: ["Product design", "Design system", "Web app"],
      highlights: [
        { id: "design", label: "The idea" },
        { id: "craft", label: "The craft" },
        { id: "motion", label: "In motion" },
        { id: "impact", label: "The result" },
        { id: "specs", label: "Specs" },
      ],
      chapters: {
        overview: {
          lead: "A calmer surface for the work that matters.",
          frameUrl: "project-one.app",
          tag: "Hero visual · replace with your project",
        },
        design: {
          number: "02",
          eyebrow: "Design",
          title: "Every detail, considered.",
          lead: "The brief was simple: reduce clutter and surface actionable insight without overwhelming the user. We started with user flows, stripped out redundant views, and anchored the navigation around daily rituals.",
          frameUrl: "project-one.app/explore",
          tag: "Exploration · replace",
          caption: "Early exploration — swap this frame for a real project image.",
        },
      },
      craft: {
        number: "03",
        eyebrow: "Craft",
        title: "Built with care.",
        body: "A strict design system backed by design tokens ensured that typography, spacing, and contrast stayed uniform across desktop and mobile form factors.",
        points: [
          "A token-driven design system",
          "Component-level accessibility",
          "Motion with a single source of truth",
        ],
        caption: "Component study — replace with your own.",
      },
      interface: {
        number: "04",
        eyebrow: "Interface",
        title: "A surface that gets out of the way.",
        body: "The interface is a quiet frame for the work: one surface, one hierarchy, no noise. Placeholder copy — describe the structure, the decisions and the constraints.",
        link: { label: "Explore the system", href: "#" },
        frameUrl: "project-one.app",
        tag: "Product screen · replace",
        stats: [
          { value: "42%", label: "Less time per task" },
          { value: "3×", label: "Faster handoff" },
          { value: "98", label: "Usability score" },
        ],
      },
      motion: {
        number: "05",
        eyebrow: "Motion",
        title: "Transitions that explain themselves.",
        body: "One motion language, used everywhere. A placeholder paragraph about timing, easing and the moments where the interface should get out of the way.",
        time: "0.42s",
        steps: ["01 Idle", "02 Respond", "03 Settle"],
      },
      stats: [
        { value: "42%", label: "Faster onboarding" },
        { value: "3×", label: "More daily active use" },
        { value: "98", label: "Usability score" },
      ],
      impact: {
        number: "06",
        eyebrow: "Impact",
        quote: "“The first tool our team opens in the morning.”",
        attribution: "Person Name · Title, Company",
        stats: [
          { value: "42%", label: "Faster onboarding" },
          { value: "3×", label: "More daily active use" },
          { value: "98", label: "Usability score" },
        ],
      },
      specs: {
        number: "07",
        eyebrow: "Specs",
        title: "The details.",
        items: [
          { label: "Role", value: "Lead product designer" },
          { label: "Timeline", value: "2025 — 2026" },
          { label: "Team", value: "6 people" },
          { label: "Platform", value: "Web · iOS" },
          { label: "Stack", value: "React · TypeScript · Figma" },
          { label: "Year", value: "2026" },
        ],
      },
      nextProject: {
        id: "project-two",
        title: "Project Two",
        category: "Web app · 2025",
        href: "case-study.html?id=project-two",
      },
    },
    "project-two": {
      id: "project-two",
      title: "Project Two",
      subtitle: "Real-time telemetry and streaming analytics platform.",
      eyebrow: "Case study · 2025",
      number: "02",
      meta: "Web app · 2025 · Lead architect · Team of 4",
      theme: "dark",
      accent: "violet",
      image: "assets/work/project-two.jpg",
      liveUrl: "#",
      filmUrl: "#",
      frameUrl: "project-two.analytics.io",
      tags: ["React", "TypeScript", "Node.js", "ClickHouse"],
      highlights: [
        { id: "design", label: "The idea" },
        { id: "craft", label: "The craft" },
        { id: "motion", label: "In motion" },
        { id: "impact", label: "The result" },
        { id: "specs", label: "Specs" },
      ],
      chapters: {
        overview: {
          lead: "A high-throughput analytics engine capable of rendering millions of real-time telemetry events at 60fps.",
          frameUrl: "project-two.analytics.io",
          tag: "Telemetry visual · Live stream",
        },
        design: {
          number: "02",
          eyebrow: "Design",
          title: "Clarity at high velocity.",
          lead: "Designing for dense monitoring required ruthless prioritization. We engineered custom canvas-based time series charts with instant keyboard navigation.",
          frameUrl: "project-two.analytics.io/queries",
          tag: "Visualizer · Canvas engine",
          caption: "Telemetry query canvas — rendering sub-second metric rollups.",
        },
      },
      craft: {
        number: "03",
        eyebrow: "Craft",
        title: "Engineered for scale.",
        body: "Performance is an aesthetic. Custom WebGL shaders and streaming WebSockets keep memory consumption sub-50MB even with continuous incoming event streams.",
        points: [
          "Zero-dependency WebGL graphing pipeline",
          "Sub-10ms query-to-render roundtrip latency",
          "Strict type safety from database schema to UI components",
        ],
        caption: "Architecture breakdown — event stream to WebGL vertex buffer.",
      },
      interface: {
        number: "04",
        eyebrow: "Interface",
        title: "Dark by default, focused by intent.",
        body: "Built specifically for NOC and command-center displays where ambient lighting is low and alert fatigue is dangerous. Muted baseline palettes with high-contrast signal indicators.",
        link: { label: "View live metrics", href: "#" },
        frameUrl: "project-two.analytics.io",
        tag: "Command center · Real-time pipeline",
        stats: [
          { value: "60fps", label: "Render performance" },
          { value: "<10ms", label: "Query latency" },
          { value: "10M+", label: "Events per sec" },
        ],
      },
      motion: {
        number: "05",
        eyebrow: "Motion",
        title: "Visualizing data in flux.",
        body: "Smooth interpolation between streaming tick intervals avoids jarring layout jumps and gives operators immediate intuitive sense of rate changes.",
        time: "0.25s",
        steps: ["01 Ingest", "02 Interpolate", "03 Render"],
      },
      stats: [
        { value: "99.99%", label: "Pipeline uptime" },
        { value: "4.8×", label: "Faster incident triage" },
        { value: "65%", label: "Reduction in alert noise" },
      ],
      impact: {
        number: "06",
        eyebrow: "Impact",
        quote: "“We caught three major production regressions on launch day thanks to the instantaneous metric anomalies Project Two surfaced.”",
        attribution: "Person Name · Title, Company",
        stats: [
          { value: "99.99%", label: "Pipeline uptime" },
          { value: "4.8×", label: "Faster incident triage" },
          { value: "65%", label: "Reduction in alert noise" },
        ],
      },
      specs: {
        number: "07",
        eyebrow: "Specs",
        title: "The details.",
        items: [
          { label: "Role", value: "Lead Front-end & Systems Architect" },
          { label: "Timeline", value: "2024 — 2025" },
          { label: "Team", value: "4 people (1 Design, 3 Eng)" },
          { label: "Platform", value: "Web · Electron Desktop" },
          { label: "Stack", value: "React · TypeScript · WebGL · Node.js · ClickHouse" },
          { label: "Year", value: "2025" },
        ],
      },
      nextProject: {
        id: "project-three",
        title: "Project Three",
        category: "Mobile app · 2025",
        href: "case-study.html?id=project-three",
      },
    },
    "project-three": {
      id: "project-three",
      title: "Project Three",
      subtitle: "Next-generation cross-platform mobile companion.",
      eyebrow: "Case study · 2025",
      number: "03",
      meta: "iOS & Android · 2025 · Mobile Lead · Team of 5",
      theme: "cloud",
      accent: "teal",
      image: "assets/work/project-three.jpg",
      liveUrl: "#",
      filmUrl: "#",
      frameUrl: "project-three.mobile",
      tags: ["iOS", "Android", "Design system", "Mobile UX"],
      highlights: [
        { id: "design", label: "The idea" },
        { id: "craft", label: "The craft" },
        { id: "motion", label: "In motion" },
        { id: "impact", label: "The result" },
        { id: "specs", label: "Specs" },
      ],
      chapters: {
        overview: {
          lead: "A tactile, responsive mobile application built with native haptics, gesture navigation, and offline-first synchronization.",
          frameUrl: "project-three.mobile",
          tag: "Mobile prototype · Fluid gestures",
        },
        design: {
          number: "02",
          eyebrow: "Design",
          title: "Thumb-driven, natural ergonomics.",
          lead: "Mobile software should feel like a physical instrument. We anchored controls in the natural bottom-third reach zone, replacing multi-level menus with swipe gestures and micro-interactions.",
          frameUrl: "project-three.mobile/flows",
          tag: "Interaction model · Gesture physics",
          caption: "Gesture mechanics study — natural deceleration and snap points.",
        },
      },
      craft: {
        number: "03",
        eyebrow: "Craft",
        title: "Obsessive tactile refinement.",
        body: "Every tap generates subtle tactile haptic confirmation. We tuned spring physics curves to mirror physical momentum rather than linear robotic tweens.",
        points: [
          "Spring-physics gesture system with zero latency",
          "Offline-first SQLite local sync with automatic conflict resolution",
          "Adaptive typography scaling with full Dynamic Type support",
        ],
        caption: "Interaction study — responsive haptics and touch feedback.",
      },
      interface: {
        number: "04",
        eyebrow: "Interface",
        title: "Simplicity that feels weightless.",
        body: "Card-based sheets and dynamic background blurs provide clear spatial depth, preserving contextual orientation without disorienting fullscreen transitions.",
        link: { label: "Explore mobile patterns", href: "#" },
        frameUrl: "project-three.mobile",
        tag: "Mobile screen · Release candidate",
        stats: [
          { value: "4.9★", label: "App Store rating" },
          { value: "120Hz", label: "ProMotion animations" },
          { value: "12ms", label: "Touch responsiveness" },
        ],
      },
      motion: {
        number: "05",
        eyebrow: "Motion",
        title: "Fluidity you can feel.",
        body: "Physics-based velocity tracking matches the speed of the user's thumb, smoothly completing transitions even when interrupted mid-gesture.",
        time: "0.32s",
        steps: ["01 Touch", "02 Drag", "03 Momentum"],
      },
      stats: [
        { value: "34%", label: "Higher 30-day retention" },
        { value: "4.9★", label: "Average store rating" },
        { value: "500k+", label: "Active mobile installs" },
      ],
      impact: {
        number: "06",
        eyebrow: "Impact",
        quote: "“The smoothest mobile experience we've ever launched. Our 30-day retention jumped by 34% within two weeks.”",
        attribution: "Person Name · Title, Company",
        stats: [
          { value: "34%", label: "Higher 30-day retention" },
          { value: "4.9★", label: "Average store rating" },
          { value: "500k+", label: "Active mobile installs" },
        ],
      },
      specs: {
        number: "07",
        eyebrow: "Specs",
        title: "The details.",
        items: [
          { label: "Role", value: "Lead Mobile Designer & Engineer" },
          { label: "Timeline", value: "2024 — 2025" },
          { label: "Team", value: "5 people (2 Design, 3 Mobile Eng)" },
          { label: "Platform", value: "iOS · Android" },
          { label: "Stack", value: "SwiftUI · Kotlin Multiplatform · Figma" },
          { label: "Year", value: "2025" },
        ],
      },
      nextProject: {
        id: "project-one",
        title: "Project One",
        category: "Product design · 2026",
        href: "case-study.html?id=project-one",
      },
    },
  },

  // Emptied with featured[]. Rows of { title, category, year, accent, image, description, tags,
  // link } render as the archive rail with category pills; the pills and rail hide themselves
  // while the list is empty.
  projects: [],

  // Where and when you worked. Each row is { role, company, location, period, accent, summary,
  // points, tags }; add `points` and any product name back only when you decide they belong.
  experience: [],

  // Same shape as experience[]: { role, company, location, period, accent, summary, points, tags }.
  education: [],

  // The #skills band hides while both lists are empty. skills[] rows are
  // { title, icon, description, items }; icons: code, sparkles, database, layers, users.
  // tools[] is the one-line "and the rest of the kit" strip under the bento.
  skills: [],

  tools: [],

  about: {
    // Factual, not voice. Rewrite this in your own words — it reads as you, and no one should
    // guess at what you care about.
    statement: "One honest paragraph: what you study, where you work, and the part of the job you actually like. Edit *about.statement* in web/js/data.js.",
    caption: "Your City",
    // { label, value } rows. A fact here is something a visitor could reasonably ask you to prove.
    facts: [],
  },

  // Empty on purpose: an endorsement has to come from the person named, so nothing here is
  // authored by anyone but them. Add real quotes as objects of { quote, name, role } and the band
  // renders as cards with the dot rail and autoplay.
  testimonials: [],
  // While the list is empty the band shows this instead of disappearing, so the section numbering
  // stays contiguous and the page says where a reference actually comes from. Delete this key and
  // the whole band hides.
  references: "The people who can speak to my work are the teams I have worked with. Ask, and I will put you in touch — a reference should come from the person who gave it, so none are quoted here.",

  contact: {
    title: "Let’s build something *great* together.",
    subtitle: "Have a project, a role or just a question? My inbox is always open.",
  },

  // GitHub and X are left out rather than pointed at a bare domain. Add your GitHub username to
  // person.github above and the open-source section switches on; then add the link here too.
  // Rows are { label, url, icon }; icons: linkedin, x, mail, globe. The footer's own email and
  // location lines come from person.email / person.location, not from this list.
  socials: [],
};
