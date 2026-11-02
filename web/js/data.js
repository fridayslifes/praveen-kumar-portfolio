// All portfolio content lives here. Everything below is placeholder text — replace it with your real details.
// Wrap a word in *asterisks* to give it the animated blue gradient (use it on headings/large type; keep body copy plain for AA contrast).
// Images are optional: put files in web/assets/ and reference them like "assets/me.jpg".
// Accents: "blue" | "teal" | "violet" | "amber" | "ink"
// Optional parts stay out of the page when empty: set ribbon to null to hide the banner,
// use [] for stats, experience, education, skills, tools, testimonials or socials.
// A resume file in person.resume (e.g. "assets/resume.pdf") turns on the résumé buttons.

window.PORTFOLIO = {
  meta: {
    title: "Your Name — Designer & Developer",
    description: "Portfolio of Your Name: selected work, experience, skills and contact details.",
  },

  person: {
    name: "Your Name",
    initials: "YN",
    role: "Product Designer & Developer",
    location: "Your City, Country",
    email: "hello@yourname.com",
    photo: "",
    resume: "",
    available: true,
    availability: "Available for new opportunities",
  },

  ribbon: {
    text: "Placeholder content — your real projects and details go here.",
    linkText: "Get in touch",
    href: "#contact",
  },

  hero: {
    greeting: "Hi, I’m Your Name.",
    lead: "I build",
    rotating: ["products.", "interfaces.", "experiences."],
    subtitle: "A short, one-sentence introduction about what you do, who you do it for, and what makes your work different.",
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

  stats: [
    { value: 5, suffix: "+", label: "Years of experience" },
    { value: 40, suffix: "+", label: "Projects shipped" },
    { value: 25, suffix: "", label: "Happy clients" },
    { value: 3, suffix: "", label: "Awards & features" },
  ],

  sections: {
    work: { eyebrow: "Selected work", title: "Featured projects.", lead: "A few projects I’m most proud of — what the problem was, what I did, and what changed." },
    projects: { eyebrow: "Archive", title: "More projects.", lead: "Side projects, experiments and client work." },
    experience: { eyebrow: "Career", title: "Experience.", lead: "Where I’ve worked, what I owned, and what I learned along the way." },
    skills: { eyebrow: "Skills & tools", title: "What I *bring* to the table.", lead: "The craft, the stack, and the way I work with teams." },
    about: { eyebrow: "About me" },
    testimonials: { eyebrow: "Kind words", title: "What people say." },
    contact: { eyebrow: "Contact" },
  },

  process: {
    eyebrow: "Process",
    image: "assets/work/project-one.jpg",
    imageAlt: "Project One product surface",
    url: "project-one.app",
    steps: [
      { index: "01", label: "Listen", title: "Start with the real problem.", text: "Placeholder: the research, the constraints and the one question that changes the brief." },
      { index: "02", label: "Shape", title: "Shape the system.", text: "Placeholder: flows, type, components and the quiet decisions that make the whole feel inevitable." },
      { index: "03", label: "Finish", title: "Sweat the last 5%.", text: "Placeholder: motion, edge cases and the details people feel before they see." },
    ],
    final: { eyebrow: "Next", title: "See the work.", label: "Selected projects", href: "#work" },
  },

  featured: [
    {
      title: "Project One",
      subtitle: "A one-line summary of the project and the impact it had.",
      eyebrow: "Product design · 2026",
      meta: "Role: Lead designer · Team of 6",
      theme: "light",
      accent: "blue",
      image: "assets/work/project-one.jpg",
      imageAlt: "Project One dashboard interface preview",
      primary: { label: "Case study", href: "case-study.html" },
      secondary: { label: "Live site", href: "#" },
    },
    {
      title: "Project Two",
      subtitle: "What it is, in plain words.",
      eyebrow: "Web app · 2025",
      meta: "React · TypeScript · Node.js",
      theme: "dark",
      accent: "violet",
      image: "assets/work/project-two.jpg",
      imageAlt: "Project Two dark analytics dashboard preview",
      primary: { label: "Case study", href: "#" },
      secondary: { label: "GitHub", href: "#" },
    },
    {
      title: "Project Three",
      subtitle: "The problem it solved for its users.",
      eyebrow: "Mobile app · 2025",
      meta: "iOS · Android · Design system",
      theme: "cloud",
      accent: "teal",
      image: "assets/work/project-three.jpg",
      imageAlt: "Project Three mobile app product scene",
      primary: { label: "Case study", href: "#" },
      secondary: { label: "App Store", href: "#" },
    },
  ],

  projects: [
    { title: "Project Four", category: "Branding", year: "2025", accent: "amber", image: "assets/work/project-four.jpg", description: "Two short lines about what this project is and why it matters.", tags: ["Identity", "Figma"], link: "#" },
    { title: "Project Five", category: "Open source", year: "2024", accent: "blue", image: "assets/work/project-five.jpg", description: "Two short lines about what this project is and why it matters.", tags: ["TypeScript", "CLI"], link: "#" },
    { title: "Project Six", category: "Dashboard", year: "2024", accent: "teal", image: "assets/work/project-six.jpg", description: "Two short lines about what this project is and why it matters.", tags: ["React", "Charts"], link: "#" },
    { title: "Project Seven", category: "E-commerce", year: "2023", accent: "violet", image: "assets/work/project-seven.jpg", description: "Two short lines about what this project is and why it matters.", tags: ["Next.js", "Stripe"], link: "#" },
    { title: "Project Eight", category: "Experiment", year: "2023", accent: "ink", image: "assets/work/project-eight.jpg", description: "Two short lines about what this project is and why it matters.", tags: ["WebGL", "Motion"], link: "#" },
  ],

  experience: [
    {
      role: "Senior Product Designer",
      company: "Company Name",
      location: "City",
      period: "2023 — Present",
      accent: "blue",
      summary: "One or two sentences about the team, the product and your scope.",
      points: ["A measurable achievement — e.g. improved conversion by 18%.", "Something you led, built or launched.", "A process or culture improvement you drove."],
      tags: ["Figma", "Design systems", "Research"],
    },
    {
      role: "Front-end Developer",
      company: "Company Name",
      location: "City",
      period: "2021 — 2023",
      accent: "violet",
      summary: "One or two sentences about the team, the product and your scope.",
      points: ["A measurable achievement.", "Something you led, built or launched."],
      tags: ["React", "TypeScript", "Accessibility"],
    },
    {
      role: "Design Intern",
      company: "Company Name",
      location: "City",
      period: "2020 — 2021",
      accent: "teal",
      summary: "One or two sentences about the team, the product and your scope.",
      points: ["What you learned and contributed."],
      tags: ["Prototyping", "User testing"],
    },
  ],

  education: [
    {
      role: "Degree name, Major",
      company: "University Name",
      location: "City",
      period: "2016 — 2020",
      accent: "amber",
      summary: "Relevant coursework, thesis or honours.",
      points: ["Notable project, award or club."],
      tags: ["GPA / Grade"],
    },
    {
      role: "Certification name",
      company: "Issuing organisation",
      location: "Online",
      period: "2022",
      accent: "ink",
      summary: "What the certification covers.",
      points: [],
      tags: [],
    },
  ],

  skills: [
    { title: "Product & UX design", icon: "layers", description: "From research and flows to polished, production-ready interfaces.", items: ["User research", "Wireframing", "Prototyping", "Visual design", "Design systems"] },
    { title: "Front-end", icon: "code", description: "Fast, accessible interfaces.", items: ["HTML & CSS", "JavaScript", "TypeScript", "React"] },
    { title: "Motion", icon: "sparkles", description: "Interactions that feel alive.", items: ["CSS animation", "Framer Motion", "Lottie"] },
    { title: "Back-end", icon: "database", description: "APIs and data that hold up.", items: ["Node.js", "REST", "PostgreSQL"] },
    { title: "Collaboration", icon: "users", description: "Working well with people.", items: ["Workshops", "Mentoring", "Agile"] },
  ],

  tools: ["Figma", "React", "TypeScript", "Node.js", "Next.js", "Tailwind", "Framer", "Git", "Notion", "Blender"],

  about: {
    statement: "Write two or three sentences about yourself here — what *drives* you, how you like to work, and the kind of problems you love to solve.",
    caption: "Your City · Add a photo in data.js",
    facts: [
      { label: "Based in", value: "Your City, Country" },
      { label: "Experience", value: "5+ years" },
      { label: "Education", value: "Degree, University" },
      { label: "Languages", value: "English, …" },
      { label: "Focus", value: "Product design, front-end" },
      { label: "Outside work", value: "Photography, travel" },
    ],
  },

  testimonials: [
    { quote: "A short quote from a manager, client or colleague about working with you.", name: "Person Name", role: "Title, Company" },
    { quote: "Another quote that highlights a different strength — craft, speed, ownership or kindness.", name: "Person Name", role: "Title, Company" },
    { quote: "One more quote. Keep each one to a sentence or two.", name: "Person Name", role: "Title, Company" },
  ],

  contact: {
    title: "Let’s build something *great* together.",
    subtitle: "Have a project, a role or just a question? My inbox is always open.",
  },

  socials: [
    { label: "GitHub", url: "https://github.com/", icon: "github" },
    { label: "LinkedIn", url: "https://www.linkedin.com/", icon: "linkedin" },
    { label: "X", url: "https://x.com/", icon: "x" },
    { label: "Email", url: "mailto:hello@yourname.com", icon: "mail" },
  ],
};
