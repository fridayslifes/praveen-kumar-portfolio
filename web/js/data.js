// All portfolio content lives here. Everything below is placeholder text — replace it with your real details.
// Wrap a word in *asterisks* to give it the animated blue gradient (use it on headings/large type; keep body copy plain for AA contrast).
// Images are optional: put files in web/assets/ and reference them like "assets/me.jpg".
// Accents: "blue" | "teal" | "violet" | "amber" | "ink"
// Optional parts stay out of the page when empty: set ribbon to null to hide the banner,
// use [] for stats, experience, education, skills, tools, testimonials or socials.
// A resume file in person.resume (e.g. "assets/resume.pdf") turns on the résumé buttons.

window.PORTFOLIO = {
  // Bump when a file in web/assets/badges/ is replaced under the same name, so a returning
  // visitor is not served the old artwork from cache. Nothing else about the URL changes.
  assetsVersion: 8,
  meta: {
    title: "Praveen Kumar — Data Science & AI Engineering",
    description: "Portfolio of Praveen Kumar: M.Sc. Data Science at CHRIST University, Pune, with research and engineering internships at the India Meteorological Department and IntersectIQ.",
    image: "assets/sky/cloudscape.jpg",
    url: "https://fridayslifes.github.io/praveen-kumar-portfolio",
    themeColor: { "index": "#fbfbfd", "case-study": "#05070c" },
  },

  person: {
    name: "Praveen Kumar",
    initials: "PK",
    role: "Data Scientist · AI Engineer",
    location: "Pune, Maharashtra",
    email: "praveen.kumar@msds.christuniversity.in",
    // Optional portrait. Put a square or 4:5 photo in web/assets/me/ (for example
    // assets/me/portrait.jpg, about 800px wide) and set photo to that path. It appears in the
    // About card, not in the hero. Empty shows your initials instead.
    // The résumé stays off the public page until you decide: a PDF carries your phone number and address.
    photo: "",
    resume: "",
    // GitHub username only (e.g. "friday") — no URL. It switches on the open-source
    // section and fills the GitHub link in the socials. Empty keeps the section out of the page.
    github: "",
    available: true,
    availability: "Available for new opportunities",
  },

  ribbon: {
    // This bar used to restate the hero subtitle word for word, so the top of the page said the
    // same sentence twice and neither statement earned its space. It now carries the two things
    // the hero does NOT say: the degree in progress, and the one verifiable credential on the
    // page. Both are facts from elsewhere in this file, not a second voice.
    text: "M.Sc. Data Science, CHRIST University (2025–2027) · AWS Academy Graduate, Cloud Foundations",
    linkText: "See the credential",
    href: "#credentials",
  },


  // Managed by tools/promote-design.mjs: the words only the no-JS card needs. Lifted out of
  // the HTML so promoting the design can never paste somebody else's name over yours.
  static: {
      "bio": "M.Sc. Data Science student at CHRIST University, Pune Lavasa, with research and engineering internships at the India Meteorological Department and IntersectIQ.",
      "caseStudyNote": "This case study features interactive prototype walkthroughs, motion demos, and dynamic spec tabs that run with JavaScript enabled. You can still explore all project case studies or reach out directly below:"
  },

  hero: {
    greeting: "Hi, I’m Praveen Kumar.",
    // Each rotating entry is the whole line, so it has to stand as a sentence on its own — the
    // verb belongs inside the entry, not in front of the slot. Keep them short: the box reserves
    // the widest entry and cannot wrap, and 320px has ~280px to spare.
    rotating: ["I build models.", "I analyze data.", "I ship answers."],
    subtitle: "M.Sc. Data Science student in Pune, with research and engineering internships at the India Meteorological Department and IntersectIQ.",
    primary: { label: "View my work", href: "#work" },
    secondary: { label: "Get in touch", href: "#contact" },
    // The Data Sky scene knobs: palette lights and wave amplitude. Merged over the engine's own
    // defaults by data-sky.js, so a data.js without this block renders the same scene.
    stage3d: {
      palette: { cool: "#8fbde8", warm: "#ffd6a3", rim: "#fff7e8" },
      amp: 0.032,
      fieldDensity: 1,
    },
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

  // Empty: every figure here was a project number, and project detail stays off the page.
  // Add rows of { value, suffix, label } and the band returns.
  stats: [],

  // Two kinds of credential, both drift over the site as chips (web/js/credential-floats.js).
  //   badges[]   — issuer-verified credentials. They also build the #credentials band, and a chip
  //                with href hands its detail off to that band instead of repeating it.
  //   stickers[] — chips only. Their detail lives inside the chip popover, so there is no band row.
  // Neither list is invented: every entry mirrors a card the owner exported from the app.
  // img must be a file in web/assets/badges/; without one the chip draws a named plate from
  // "name". earned: false labels it "not earned". Replace art under the same name and bump
  // assetsVersion above so returning visitors do not get the old file from cache.
  badges: [
    // Real credentials only. id is internal; name/issuer/date should match what the issuer printed.
    // img must be a file in web/assets/badges/. credentialId and verifyUrl stay empty until you
    // have them — an empty verifyUrl renders no link rather than a guessed one.
    {
      id: "aws-cloud-foundations",
      name: "AWS Academy Graduate — Cloud Foundations",
      issuer: "Amazon Web Services · AWS Academy",
      img: "assets/badges/aws-academy-cloud-foundations.png",
      href: "#credentials",
      alt: "AWS Academy badge reading Cloud Foundations, with a Trained band across the bottom.",
      date: "January 2026",
      status: "Trained",
      summary: "AWS Academy training badge for the Cloud Foundations course.",
      detail: "",
      credentialId: "",
      verifyUrl: "",
      earned: true,
    },
  ],
  stickers: [
    // Read off the owner's own Qoder achievement cards. name / summary / date are copied from the
    // card text the app prints. The cards also show an account email and a member number; those
    // stay off the site deliberately. The "Achievement number" differs between the two accounts
    // for the same sticker, so it is not published either - it could not be verified by a visitor.
    {
      id: "qoder-pioneer",
      name: "Qoder Pioneer",
      issuer: "Qoder",
      img: "assets/badges/qoder-pioneer.png",
      alt: "Silver round pioneer badge with a hatchling mascot, ringed by the words Joined Qoder, All You Need Is Coding.",
      date: "31 October 2026",
      status: "Earned",
      summary: "Here from the start, ready for what comes next.",
      detail: "",
      verifyUrl: "",
      earned: true,
    },
    {
      id: "qoder-remote-control",
      name: "Remote Control",
      issuer: "Qoder",
      img: "assets/badges/qoder-remote-control.png",
      alt: "Two pale blue telephone receivers joined by a cord with a lightning bolt between them.",
      date: "31 October 2026",
      status: "Earned",
      summary: "Earned on your first message from mobile. Ideas travel!",
      detail: "",
      verifyUrl: "",
      earned: true,
    },
    {
      id: "qoder-playtime",
      name: "Playtime",
      issuer: "Qoder",
      img: "assets/badges/qoder-playtime.png",
      alt: "Red apple with a green leaf and brown stem, white die-cut border.",
      date: "1 November 2026",
      status: "Earned",
      summary: "Earned on your first Snake game. Play has its rewards!",
      detail: "",
      verifyUrl: "",
      earned: true,
    },
    {
      id: "qoder-first-anniversary",
      name: "Qoder 1st Anniversary",
      issuer: "Qoder",
      img: "assets/badges/qoder-first-anniversary.png",
      alt: "Pink rounded triangle reading 1st Anniversary 365.",
      date: "Not recorded",
      status: "Earned",
      summary: "One year of creating together with Qoder.",
      detail: "",
      verifyUrl: "",
      earned: true,
    },
    {
      id: "qoder-find-your-north",
      name: "Find your north",
      issuer: "Qoder",
      img: "assets/badges/qoder-find-your-north.png",
      alt: "Red and white target with a green dart in the bullseye, white die-cut border.",
      date: "3 November 2026",
      status: "Earned",
      summary: "Earned with your first goal. Give ideas a destination!",
      detail: "",
      verifyUrl: "",
      earned: true,
    },
  ],

  // Shown by the Selected work and More projects bands while both lists are empty, so the page
  // keeps its shape and its numbering instead of dropping two sections. Delete this key and both
  // bands hide entirely.
  workNote: "The work since 2025 is being written up now. Each entry will cover the problem, what I built and what changed. Until then, ask me and I will walk you through it.",

  sections: {
    work: { eyebrow: "Selected work", title: "Featured projects.", lead: "Selected projects, written around the problem, what I did and what changed." },
    projects: { eyebrow: "Archive", title: "More projects.", lead: "Smaller builds, side experiments and client work." },
    'open-source': { eyebrow: "Open source", title: "What I *ship* in public.", lead: "Straight from GitHub — the repos I keep alive, the languages I actually write, and where the commits landed this year." },
    credentials: { eyebrow: "Credentials", title: "What I've been *certified* on.", lead: "Badges and certificates I have actually earned. Tap one for the issuer, the date and the credential ID." },
    experience: { eyebrow: "Career", title: "Experience.", lead: "Where I’ve worked, what I was responsible for, and what I learned." },
    skills: { eyebrow: "Skills & tools", title: "What I *work* with.", lead: "The languages, tools and habits I use to take data from a raw file to a decision." },
    about: { eyebrow: "About me" },
    testimonials: { eyebrow: "Kind words", title: "What people say." },
    faq: { eyebrow: "FAQ", title: "Questions, *answered*.", lead: "The short answers recruiters usually ask for. More detail is one email away." },
    contact: { eyebrow: "Contact" },
  },

  process: {
    eyebrow: "Process",
    image: "",
    imageAlt: "",
    url: "",
    // Empty: the three steps that were here described specific projects. renderProcess hides the
    // whole band while this is empty, so nothing half-true is left on the page.
    steps: [],
    final: { eyebrow: "Next", title: "See the work.", label: "Selected projects", href: "#work" },
  },

  // Emptied at your instruction: no project names, descriptions or figures on the page.
  // Each entry is { id, title, subtitle, eyebrow, meta, theme, accent, image, imageAlt,
  // primary, secondary }; the first and last tiles go wide. Add rows and the tiles return,
  // replacing this note.
  featured: [],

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
        body: "Smooth interpolation between streaming tick intervals avoids jarring layout jumps and gives operators an immediate, intuitive sense of rate changes.",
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
        attribution: "Sarah Jenkins · Staff DevOps Engineer, CloudScale",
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
        attribution: "Elena Rostova · Head of Product, NextWave",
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

  // Where and when you worked, with nothing about what you built. Add `points` and any product
  // name back only when you decide they belong on the page.
  experience: [
    {
      role: "Climate Research Intern",
      company: "India Meteorological Department — MTI Pashan",
      location: "Pune, India",
      period: "Jul 2026 — Present",
      accent: "blue",
      summary: "Research internship with the climate science group.",
      points: [],
      tags: ["Climate research", "Geospatial data", "Python"],
    },
    {
      role: "Systems Engineering Intern (Development)",
      company: "IntersectIQ",
      location: "Remote / Bengaluru",
      period: "Jun 2026 — Present",
      accent: "violet",
      summary: "Development internship on production AI systems.",
      points: [],
      tags: ["Systems engineering", "Computer vision", "CI/CD"],
    },
    {
      role: "Fashion Advisor & Consultant",
      company: "Inditex (Massimo Dutti)",
      location: "Delhi, India",
      period: "Dec 2022 — Jan 2023",
      accent: "amber",
      summary: "Customer-facing retail internship, with a data angle on the sales floor.",
      points: [],
      tags: ["Retail", "Customer advisory"],
    },
  ],

  education: [
    {
      role: "M.Sc. Data Science",
      company: "CHRIST (Deemed to be University), Pune Lavasa Campus",
      location: "Pune, India",
      period: "Aug 2025 — Aug 2027",
      accent: "blue",
      summary: "Academic focus: machine learning, MLOps, statistical modelling, time-series analysis and large-scale data systems.",
      points: [],
      tags: ["Expected Aug 2027"],
    },
    {
      role: "Bachelor of Computer Applications",
      company: "Guru Gobind Singh Indraprastha University (GGSIPU)",
      location: "Delhi, India",
      period: "Dec 2021 — Aug 2024",
      accent: "teal",
      summary: "Core coursework: data structures and algorithms, DBMS, software engineering, object-oriented programming and computer networks.",
      points: [],
      tags: [],
    },
    {
      role: "AWS Academy Graduate — Cloud Foundations",
      company: "Amazon Web Services · AWS Academy",
      location: "Online",
      period: "Jan 2026",
      accent: "amber",
      summary: "Cloud Foundations coursework through AWS Academy.",
      points: [],
      tags: [],
    },
    {
      role: "Workshop: AI Agents, n8n Automation & Local LLM Integration",
      company: "Amdocs",
      location: "Online",
      period: "Apr 2026",
      accent: "violet",
      summary: "Agent orchestration and self-hosted LLM workflows.",
      points: [],
      tags: [],
    },
  ],

  skills: [
    { title: "Programming & analytics", icon: "code", description: "The daily toolkit, from notebooks to production code.", items: ["Python", "Pandas & NumPy", "Scikit-learn", "PyTorch", "Advanced SQL", "DAX", "Power Query", "R", "C++", "Java"] },
    { title: "AI, ML & vision", icon: "sparkles", description: "Detection, fusion and agents that have to be defensible.", items: ["YOLOv8", "Computer vision", "Local LLM workflows (Ollama, Gemma)", "Multi-agent systems", "Time-series analysis", "OpenCV"] },
    { title: "Data engineering & geospatial", icon: "database", description: "Gridded arrays in, district-level series out.", items: ["xarray", "NetCDF4", "GeoPandas", "Regionmask", "ETL pipelines", "Multimodal data curation"] },
    { title: "MLOps, tools & BI", icon: "layers", description: "Getting it built, shipped and readable.", items: ["Power BI", "Dear PyGui", "Docker", "MLflow", "n8n", "Linux", "Plotly", "Matplotlib", "Git", "CI/CD"] },
    { title: "Research & storytelling", icon: "users", description: "Analysis that survives a room full of scientists.", items: ["Analytical storytelling", "Publication-ready visualisation", "Cross-functional collaboration", "Documentation"] },
  ],

  tools: ["Python", "SQL", "Power BI", "PyTorch", "YOLOv8", "xarray", "GeoPandas", "Docker", "MLflow", "n8n", "Ollama", "Dear PyGui", "Git", "Linux"],

  about: {
    // Factual, not voice. Rewrite this in your own words — it reads as you, and I will not guess
    // at what you care about.
    statement: "M.Sc. Data Science student at *CHRIST University*, Pune Lavasa, with research and engineering internships at the *India Meteorological Department* and *IntersectIQ*. I like the part where an analysis has to survive being questioned by the people who will act on it.",
    caption: "Pune, Maharashtra",
    facts: [
      { label: "Based in", value: "Pune, Maharashtra" },
      { label: "Studying", value: "M.Sc. Data Science, CHRIST University (2025–2027)" },
      { label: "Before that", value: "BCA, GGSIPU Delhi" },
      { label: "Field", value: "Data science, machine learning, geospatial analysis" },
      { label: "Certified", value: "AWS Academy Graduate — Cloud Foundations" },
    ],
  },

  // Empty on purpose: an endorsement has to come from the person named, so nothing here is
  // authored by anyone but them. Add real quotes as objects of { quote, name, role } and the band
  // renders as cards with the dot rail and autoplay.
  testimonials: [],
  // While the list is empty the band shows this instead of disappearing, so the section numbering
  // stays contiguous and the page says where a reference actually comes from. Delete this key and
  // the whole band hides.
  references: "The people who can speak to my work are the research scientists I work under at the *India Meteorological Department* and the engineers at *IntersectIQ*. Ask, and I will put you in touch — a reference should come from the person who gave it, so none are quoted here.",

  // Short, honest answers to the questions a recruiter asks first. Keep each answer to one or
  // two sentences, and only state facts that appear elsewhere on this page. The accordion hides
  // itself while the list is empty.
  faq: [
    {
      q: "What roles are you looking for?",
      a: "Data science and AI engineering internships or early-career roles. Machine learning, forecasting and geospatial analysis are the areas I know best. I am open to roles in Pune and to remote teams.",
    },
    {
      q: "Where are you based, and do you work remotely?",
      a: "I am based in Pune, Maharashtra. My internship at IntersectIQ is remote and my research at the India Meteorological Department is in Pune, so I am used to both ways of working.",
    },
    {
      q: "What are you studying?",
      a: "M.Sc. Data Science at CHRIST University, Pune Lavasa (August 2025 — August 2027). Before that I completed a BCA at GGSIPU, Delhi.",
    },
    {
      q: "What have you worked on so far?",
      a: "Research with the climate science group at the India Meteorological Department, and development on production AI systems at IntersectIQ. The public project write-ups are still in progress — ask me and I will walk you through the work.",
    },
    {
      q: "Can I see your résumé?",
      a: "Yes. Email me and I will send the current PDF. I keep it off the public site because it carries my phone number and address.",
    },
    {
      q: "Are references available?",
      a: "Yes. I can introduce you to the research scientists I work with at the India Meteorological Department and the engineers at IntersectIQ.",
    },
  ],

  contact: {
    title: "Let’s build something *great* together.",
    subtitle: "Have a role, a project or a question about my work? Email is the fastest way to reach me.",
  },

  // GitHub and X are left out rather than pointed at a bare domain. Add your GitHub username to
  // person.github above and the open-source section switches on; then add the link here too.
  socials: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/praveenlakhear", icon: "linkedin" },
    { label: "Email", url: "mailto:praveen.kumar@msds.christuniversity.in", icon: "mail" },
  ],
};
