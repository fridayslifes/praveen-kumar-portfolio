/* GENERATED — do not edit by hand. The demo content of the template.

   tools/make-template.mjs writes this from a manifest of the design, not from your site: every band
   is fed so every band is visible, and every value is a placeholder -- names, dates (20XX), metrics,
   credentials and artwork included. Nothing here claims anything about anybody.

     node tools/make-template.mjs           regenerate
     node tools/make-template.mjs --check   prove this file is what the generator writes (CI)
*/

window.PORTFOLIO = {
  "assetsVersion": 1,
  "meta": {
    "title": "Your Name — Portfolio",
    "description": "Portfolio of Your Name — projects, experience and what I build.",
    "image": "assets/sky/cloudscape.jpg",
    "url": "https://fridayslifes.github.io/praveen-kumar-portfolio/demo",
    "themeColor": {
      "index": "#fbfbfd",
      "case-study": "#05070c"
    }
  },
  "person": {
    "name": "Your Name",
    "initials": "YN",
    "role": "Your role · Your discipline",
    "location": "Your City, Your Country",
    "email": "you@example.com",
    "photo": "",
    "resume": "",
    "github": "",
    "available": true,
    "availability": "Open to new opportunities"
  },
  "static": {
    "bio": "One or two sentences on what you do and where. This is the static card a visitor sees when scripts never run, so it is written from data.js, not pasted into the HTML.",
    "caseStudyNote": "This case study animates with JavaScript enabled — walkthroughs, motion demos and the spec tabs. The list below is the same work, readable without any of it."
  },
  "ribbon": {
    "text": "What you study · where you work · what you are building right now.",
    "linkText": "Get in touch",
    "href": "#contact"
  },
  "hero": {
    "greeting": "Hi, I’m Your Name.",
    "rotating": [
      "I build things.",
      "I analyze results.",
      "I ship answers."
    ],
    "subtitle": "One sentence on what you do and where, with the two places you do it.",
    "primary": {
      "label": "View my work",
      "href": "#work"
    },
    "secondary": {
      "label": "Get in touch",
      "href": "#contact"
    },
    "stage3d": {
      "palette": {
        "cool": "#8fbde8",
        "warm": "#ffd6a3",
        "rim": "#fff7e8"
      },
      "amp": 0.032,
      "fieldDensity": 1
    },
    "orbit": [
      {
        "label": "Work",
        "href": "#work",
        "icon": "layers",
        "accent": "blue",
        "preview": {
          "tag": "Selected work",
          "line": "Recent work, end to end.",
          "thumb": "assets/work/thumbs/project-one.jpg"
        }
      },
      {
        "label": "Projects",
        "href": "#projects",
        "icon": "grid",
        "accent": "violet",
        "preview": {
          "tag": "Archive",
          "line": "Side projects and tools.",
          "thumb": "assets/work/thumbs/project-four.jpg"
        }
      },
      {
        "label": "Experience",
        "href": "#experience",
        "icon": "briefcase",
        "accent": "teal",
        "preview": {
          "tag": "Career",
          "line": "Roles, teams and scope.",
          "thumb": "assets/work/thumbs/project-two.jpg"
        }
      },
      {
        "label": "Skills",
        "href": "#skills",
        "icon": "sparkles",
        "accent": "green",
        "preview": {
          "tag": "Craft",
          "line": "The stack and the way I work.",
          "thumb": "assets/work/thumbs/project-six.jpg"
        }
      },
      {
        "label": "About",
        "href": "#about",
        "icon": "user",
        "accent": "amber",
        "preview": {
          "tag": "About",
          "line": "A little about me.",
          "thumb": "assets/work/thumbs/project-seven.jpg"
        }
      },
      {
        "label": "Quotes",
        "href": "#testimonials",
        "icon": "heart",
        "accent": "pink",
        "preview": {
          "tag": "Kind words",
          "line": "What collaborators say.",
          "thumb": "assets/work/thumbs/project-eight.jpg"
        }
      },
      {
        "label": "Contact",
        "href": "#contact",
        "icon": "mail",
        "accent": "blue",
        "preview": {
          "tag": "Contact",
          "line": "Start a conversation.",
          "thumb": "assets/work/thumbs/project-three.jpg"
        }
      }
    ]
  },
  "stats": [
    {
      "value": "12",
      "suffix": "+",
      "label": "Example metric — replace it"
    },
    {
      "value": "4",
      "suffix": "",
      "label": "Second slot, same warning"
    },
    {
      "value": "98",
      "suffix": "%",
      "label": "Third slot, put a real number here"
    },
    {
      "value": "7",
      "suffix": "yrs",
      "label": "Fourth slot"
    }
  ],
  "badges": [
    {
      "id": "example-badge-one",
      "name": "Example Credential One",
      "issuer": "Issuer Name · Programme Name",
      "img": "assets/badges/example-badge-one.png",
      "href": "#credentials",
      "alt": "Flat blue disc on a transparent square — placeholder plate drawn by the generator, not an issuer badge.",
      "date": "January 20XX",
      "status": "Trained",
      "summary": "One line the issuer would recognise, in the card’s own words.",
      "detail": "What the credential covers, why you took it, and what it let you do afterwards.",
      "credentialId": "",
      "verifyUrl": "",
      "earned": true
    },
    {
      "id": "example-badge-two",
      "name": "Example Credential Two",
      "issuer": "Issuer Name · Programme Name",
      "img": "assets/badges/example-badge-two.png",
      "href": "#credentials",
      "alt": "Flat violet disc on a transparent square — placeholder plate drawn by the generator, not an issuer badge.",
      "date": "March 20XX",
      "status": "Trained",
      "summary": "One line the issuer would recognise, in the card’s own words.",
      "detail": "What the credential covers, why you took it, and what it let you do afterwards.",
      "credentialId": "",
      "verifyUrl": "",
      "earned": true
    }
  ],
  "stickers": [
    {
      "id": "example-sticker-one",
      "name": "Example Sticker One",
      "issuer": "Issuer Name",
      "img": "assets/badges/example-sticker-one.png",
      "alt": "Flat teal disc on a transparent square — second kind of credential chip.",
      "date": "31 October 20XX",
      "status": "Earned",
      "summary": "The line the card prints. Two kinds of credential drift over the site: badges have a band row, stickers live only in the chip.",
      "detail": "",
      "credentialId": "",
      "verifyUrl": "",
      "earned": true
    },
    {
      "id": "example-sticker-two",
      "name": "Example Sticker Two",
      "issuer": "Issuer Name",
      "img": "assets/badges/example-sticker-two.png",
      "alt": "Flat amber disc on a transparent square — second kind of credential chip.",
      "date": "1 November 20XX",
      "status": "Earned",
      "summary": "The line the card prints. Two kinds of credential drift over the site: badges have a band row, stickers live only in the chip.",
      "detail": "",
      "credentialId": "",
      "verifyUrl": "",
      "earned": true
    },
    {
      "id": "example-sticker-three",
      "name": "Example Sticker Three",
      "issuer": "Issuer Name",
      "img": "assets/badges/example-sticker-three.png",
      "alt": "Flat pink disc on a transparent square — second kind of credential chip.",
      "date": "3 November 20XX",
      "status": "Earned",
      "summary": "The line the card prints. Two kinds of credential drift over the site: badges have a band row, stickers live only in the chip.",
      "detail": "",
      "credentialId": "",
      "verifyUrl": "",
      "earned": true
    },
    {
      "id": "example-sticker-four",
      "name": "Example Sticker Four",
      "issuer": "Issuer Name",
      "img": "assets/badges/example-sticker-four.png",
      "alt": "Flat green disc on a transparent square — second kind of credential chip.",
      "date": "9 November 20XX",
      "status": "Earned",
      "summary": "The line the card prints. Two kinds of credential drift over the site: badges have a band row, stickers live only in the chip.",
      "detail": "",
      "credentialId": "",
      "verifyUrl": "",
      "earned": true
    }
  ],
  "workNote": "The work is being written up now. Each entry will cover the problem, what I built and what changed. Until then, ask me and I will walk you through it.",
  "sections": {
    "work": {
      "eyebrow": "Selected work",
      "title": "Featured projects.",
      "lead": "Selected projects, written around the problem, what I did and what changed."
    },
    "projects": {
      "eyebrow": "Archive",
      "title": "More projects.",
      "lead": "Smaller builds, side experiments and client work."
    },
    "open-source": {
      "eyebrow": "Open source",
      "title": "What I *ship* in public.",
      "lead": "Straight from GitHub — the repos I keep alive, the languages I actually write, and where the commits landed this year."
    },
    "credentials": {
      "eyebrow": "Credentials",
      "title": "What I've been *certified* on.",
      "lead": "Badges and certificates I have actually earned. Tap one for the issuer, the date and the credential ID."
    },
    "experience": {
      "eyebrow": "Career",
      "title": "Experience.",
      "lead": "Where I’ve worked, what I was responsible for, and what I learned."
    },
    "skills": {
      "eyebrow": "Skills & tools",
      "title": "What I *work* with.",
      "lead": "The languages, tools and habits I use to take data from a raw file to a decision."
    },
    "about": {
      "eyebrow": "About me"
    },
    "testimonials": {
      "eyebrow": "Kind words",
      "title": "What people say."
    },
    "faq": {
      "eyebrow": "FAQ",
      "title": "Questions, *answered*.",
      "lead": "The short answers recruiters usually ask for. More detail is one email away."
    },
    "contact": {
      "eyebrow": "Contact"
    }
  },
  "process": {
    "eyebrow": "Process",
    "image": "assets/work/project-five.jpg",
    "imageAlt": "Placeholder surface for the pinned media — swap for a real project frame.",
    "url": "",
    "steps": [
      {
        "index": "01",
        "label": "Understand",
        "title": "Find the question behind the request.",
        "text": "Placeholder for the method this step covers — the decisions, the trade-offs and what you handed over at the end."
      },
      {
        "index": "02",
        "label": "Build",
        "title": "One path, kept honest.",
        "text": "Placeholder for the method this step covers — the decisions, the trade-offs and what you handed over at the end."
      },
      {
        "index": "03",
        "label": "Prove",
        "title": "Show the number, then say what it means.",
        "text": "Placeholder for the method this step covers — the decisions, the trade-offs and what you handed over at the end."
      }
    ],
    "final": {
      "eyebrow": "Next",
      "title": "See the work.",
      "label": "Selected projects",
      "href": "#work"
    }
  },
  "featured": [
    {
      "id": "project-one",
      "title": "Project One",
      "subtitle": "A one-line summary of what it is for.",
      "eyebrow": "Discipline · 20XX",
      "meta": "Role · Team size · Year",
      "theme": "light",
      "accent": "blue",
      "image": "assets/work/project-one.jpg",
      "imageAlt": "Placeholder surface for Project One.",
      "video": "assets/work/loops/project-one.mp4",
      "primary": {
        "label": "Case study",
        "href": "case-study.html?id=project-one"
      },
      "secondary": {
        "label": "Live site",
        "href": "#"
      }
    },
    {
      "id": "project-two",
      "title": "Project Two",
      "subtitle": "A one-line summary of what it is for.",
      "eyebrow": "Discipline · 20XX",
      "meta": "Role · Team size · Year",
      "theme": "dark",
      "accent": "violet",
      "image": "assets/work/project-two.jpg",
      "imageAlt": "Placeholder surface for Project Two.",
      "video": "assets/work/loops/project-two.mp4",
      "primary": {
        "label": "Case study",
        "href": "case-study.html?id=project-two"
      },
      "secondary": {
        "label": "Live site",
        "href": "#"
      }
    },
    {
      "id": "project-three",
      "title": "Project Three",
      "subtitle": "A one-line summary of what it is for.",
      "eyebrow": "Discipline · 20XX",
      "meta": "Role · Team size · Year",
      "theme": "cloud",
      "accent": "teal",
      "image": "assets/work/project-three.jpg",
      "imageAlt": "Placeholder surface for Project Three.",
      "video": "assets/work/loops/project-three.mp4",
      "primary": {
        "label": "Case study",
        "href": "case-study.html?id=project-three"
      },
      "secondary": {
        "label": "Live site",
        "href": "#"
      }
    }
  ],
  "caseStudies": {
    "project-one": {
      "id": "project-one",
      "title": "Project One",
      "subtitle": "A calmer surface for the work that matters.",
      "eyebrow": "Case study · 20X0",
      "number": "01",
      "meta": "Product design · 20XX · Lead designer · Team of 6",
      "theme": "light",
      "accent": "blue",
      "image": "assets/work/project-one.jpg",
      "liveUrl": "#",
      "filmUrl": "#",
      "frameUrl": "project-one.example",
      "tags": [
        "Product design",
        "Design system",
        "Web app"
      ],
      "highlights": [
        {
          "id": "design",
          "label": "The idea"
        },
        {
          "id": "craft",
          "label": "The craft"
        },
        {
          "id": "motion",
          "label": "In motion"
        },
        {
          "id": "impact",
          "label": "The result"
        },
        {
          "id": "specs",
          "label": "Specs"
        }
      ],
      "chapters": {
        "overview": {
          "lead": "A calmer surface for the work that matters.",
          "frameUrl": "project-one.example",
          "tag": "Hero visual · replace with your project"
        },
        "design": {
          "number": "02",
          "eyebrow": "Design",
          "title": "Every detail, considered.",
          "lead": "The brief, the constraints, and the two things you refused to do. Placeholder copy -- replace it with the decisions you actually made.",
          "frameUrl": "project-one.example/explore",
          "tag": "Exploration · replace",
          "caption": "Early exploration — swap this frame for a real project image."
        }
      },
      "craft": {
        "number": "03",
        "eyebrow": "Craft",
        "title": "Built with care.",
        "body": "What the finished thing is made of: the system, the tokens, the tests. Placeholder paragraph -- describe how the work was held to a standard.",
        "points": [
          "A token-driven system",
          "Component-level accessibility",
          "Motion with one source of truth"
        ],
        "caption": "Component study — replace with your own."
      },
      "interface": {
        "number": "04",
        "eyebrow": "Interface",
        "title": "A surface that gets out of the way.",
        "body": "The interface, described honestly: one surface, one hierarchy, no noise. Placeholder copy — structure, decisions, constraints.",
        "link": {
          "label": "Explore the system",
          "href": "#"
        },
        "frameUrl": "project-one.example",
        "tag": "Product screen · replace",
        "stats": [
          {
            "value": "42%",
            "label": "Less time per task"
          },
          {
            "value": "3×",
            "label": "Faster handoff"
          },
          {
            "value": "98",
            "label": "Usability score"
          }
        ]
      },
      "motion": {
        "number": "05",
        "eyebrow": "Motion",
        "title": "Transitions that explain themselves.",
        "body": "One motion language, used everywhere. A placeholder paragraph about timing, easing and the moments where the interface should get out of the way.",
        "time": "0.42s",
        "steps": [
          "01 Idle",
          "02 Respond",
          "03 Settle"
        ]
      },
      "stats": [
        {
          "value": "42%",
          "label": "Faster onboarding"
        },
        {
          "value": "3×",
          "label": "More daily active use"
        },
        {
          "value": "98",
          "label": "Usability score"
        }
      ],
      "impact": {
        "number": "06",
        "eyebrow": "Impact",
        "quote": "“The first thing our team opens in the morning.”",
        "attribution": "Reviewer Name · Role, Company Name",
        "stats": [
          {
            "value": "42%",
            "label": "Faster onboarding"
          },
          {
            "value": "3×",
            "label": "More daily active use"
          },
          {
            "value": "98",
            "label": "Usability score"
          }
        ]
      },
      "specs": {
        "number": "07",
        "eyebrow": "Specs",
        "title": "The details.",
        "items": [
          {
            "label": "Role",
            "value": "What you did"
          },
          {
            "label": "Timeline",
            "value": "20XX — 20XX"
          },
          {
            "label": "Team",
            "value": "N people"
          },
          {
            "label": "Platform",
            "value": "Web · iOS"
          },
          {
            "label": "Stack",
            "value": "Tool · Tool · Tool"
          },
          {
            "label": "Year",
            "value": "20XX"
          }
        ]
      },
      "nextProject": {
        "id": "project-two",
        "title": "Project Two",
        "category": "Discipline · 20XX",
        "href": "case-study.html?id=project-two"
      }
    },
    "project-two": {
      "id": "project-two",
      "title": "Project Two",
      "subtitle": "Real-time telemetry and streaming analytics.",
      "eyebrow": "Case study · 20X1",
      "number": "02",
      "meta": "Web app · 20XX · Lead architect · Team of 4",
      "theme": "dark",
      "accent": "violet",
      "image": "assets/work/project-two.jpg",
      "liveUrl": "#",
      "filmUrl": "#",
      "frameUrl": "project-two.example",
      "tags": [
        "React",
        "TypeScript",
        "Column store"
      ],
      "highlights": [
        {
          "id": "design",
          "label": "The idea"
        },
        {
          "id": "craft",
          "label": "The craft"
        },
        {
          "id": "motion",
          "label": "In motion"
        },
        {
          "id": "impact",
          "label": "The result"
        },
        {
          "id": "specs",
          "label": "Specs"
        }
      ],
      "chapters": {
        "overview": {
          "lead": "A high-throughput engine that stays readable under fire.",
          "frameUrl": "project-two.example",
          "tag": "Hero visual · replace with your project"
        },
        "design": {
          "number": "02",
          "eyebrow": "Design",
          "title": "Clarity at high velocity.",
          "lead": "The brief, the constraints, and the two things you refused to do. Placeholder copy -- replace it with the decisions you actually made.",
          "frameUrl": "project-two.example/explore",
          "tag": "Exploration · replace",
          "caption": "Early exploration — swap this frame for a real project image."
        }
      },
      "craft": {
        "number": "03",
        "eyebrow": "Craft",
        "title": "Engineered for scale.",
        "body": "What the finished thing is made of: the system, the tokens, the tests. Placeholder paragraph -- describe how the work was held to a standard.",
        "points": [
          "A token-driven system",
          "Component-level accessibility",
          "Motion with one source of truth"
        ],
        "caption": "Component study — replace with your own."
      },
      "interface": {
        "number": "04",
        "eyebrow": "Interface",
        "title": "Dark by default, focused by intent.",
        "body": "The interface, described honestly: one surface, one hierarchy, no noise. Placeholder copy — structure, decisions, constraints.",
        "link": {
          "label": "Explore the system",
          "href": "#"
        },
        "frameUrl": "project-two.example",
        "tag": "Product screen · replace",
        "stats": [
          {
            "value": "42%",
            "label": "Less time per task"
          },
          {
            "value": "3×",
            "label": "Faster handoff"
          },
          {
            "value": "98",
            "label": "Usability score"
          }
        ]
      },
      "motion": {
        "number": "05",
        "eyebrow": "Motion",
        "title": "Visualizing data in flux.",
        "body": "One motion language, used everywhere. A placeholder paragraph about timing, easing and the moments where the interface should get out of the way.",
        "time": "0.25s",
        "steps": [
          "01 Ingest",
          "02 Interpolate",
          "03 Render"
        ]
      },
      "stats": [
        {
          "value": "42%",
          "label": "Faster onboarding"
        },
        {
          "value": "3×",
          "label": "More daily active use"
        },
        {
          "value": "98",
          "label": "Usability score"
        }
      ],
      "impact": {
        "number": "06",
        "eyebrow": "Impact",
        "quote": "“The first thing our team opens in the morning.”",
        "attribution": "Reviewer Name · Role, Company Name",
        "stats": [
          {
            "value": "42%",
            "label": "Faster onboarding"
          },
          {
            "value": "3×",
            "label": "More daily active use"
          },
          {
            "value": "98",
            "label": "Usability score"
          }
        ]
      },
      "specs": {
        "number": "07",
        "eyebrow": "Specs",
        "title": "The details.",
        "items": [
          {
            "label": "Role",
            "value": "What you did"
          },
          {
            "label": "Timeline",
            "value": "20XX — 20XX"
          },
          {
            "label": "Team",
            "value": "N people"
          },
          {
            "label": "Platform",
            "value": "Web · iOS"
          },
          {
            "label": "Stack",
            "value": "Tool · Tool · Tool"
          },
          {
            "label": "Year",
            "value": "20XX"
          }
        ]
      },
      "nextProject": {
        "id": "project-three",
        "title": "Project Three",
        "category": "Discipline · 20XX",
        "href": "case-study.html?id=project-three"
      }
    },
    "project-three": {
      "id": "project-three",
      "title": "Project Three",
      "subtitle": "A cross-platform companion you can feel.",
      "eyebrow": "Case study · 20X2",
      "number": "03",
      "meta": "Mobile · 20XX · Mobile lead · Team of 5",
      "theme": "cloud",
      "accent": "teal",
      "image": "assets/work/project-three.jpg",
      "liveUrl": "#",
      "filmUrl": "#",
      "frameUrl": "project-three.example",
      "tags": [
        "iOS",
        "Android",
        "Mobile UX"
      ],
      "highlights": [
        {
          "id": "design",
          "label": "The idea"
        },
        {
          "id": "craft",
          "label": "The craft"
        },
        {
          "id": "motion",
          "label": "In motion"
        },
        {
          "id": "impact",
          "label": "The result"
        },
        {
          "id": "specs",
          "label": "Specs"
        }
      ],
      "chapters": {
        "overview": {
          "lead": "A tactile companion that answers before you finish the gesture.",
          "frameUrl": "project-three.example",
          "tag": "Hero visual · replace with your project"
        },
        "design": {
          "number": "02",
          "eyebrow": "Design",
          "title": "Thumb-driven, natural ergonomics.",
          "lead": "The brief, the constraints, and the two things you refused to do. Placeholder copy -- replace it with the decisions you actually made.",
          "frameUrl": "project-three.example/explore",
          "tag": "Exploration · replace",
          "caption": "Early exploration — swap this frame for a real project image."
        }
      },
      "craft": {
        "number": "03",
        "eyebrow": "Craft",
        "title": "Obsessive tactile refinement.",
        "body": "What the finished thing is made of: the system, the tokens, the tests. Placeholder paragraph -- describe how the work was held to a standard.",
        "points": [
          "A token-driven system",
          "Component-level accessibility",
          "Motion with one source of truth"
        ],
        "caption": "Component study — replace with your own."
      },
      "interface": {
        "number": "04",
        "eyebrow": "Interface",
        "title": "Simplicity that feels weightless.",
        "body": "The interface, described honestly: one surface, one hierarchy, no noise. Placeholder copy — structure, decisions, constraints.",
        "link": {
          "label": "Explore the system",
          "href": "#"
        },
        "frameUrl": "project-three.example",
        "tag": "Product screen · replace",
        "stats": [
          {
            "value": "42%",
            "label": "Less time per task"
          },
          {
            "value": "3×",
            "label": "Faster handoff"
          },
          {
            "value": "98",
            "label": "Usability score"
          }
        ]
      },
      "motion": {
        "number": "05",
        "eyebrow": "Motion",
        "title": "Fluidity you can feel.",
        "body": "One motion language, used everywhere. A placeholder paragraph about timing, easing and the moments where the interface should get out of the way.",
        "time": "0.32s",
        "steps": [
          "01 Touch",
          "02 Drag",
          "03 Momentum"
        ]
      },
      "stats": [
        {
          "value": "42%",
          "label": "Faster onboarding"
        },
        {
          "value": "3×",
          "label": "More daily active use"
        },
        {
          "value": "98",
          "label": "Usability score"
        }
      ],
      "impact": {
        "number": "06",
        "eyebrow": "Impact",
        "quote": "“The first thing our team opens in the morning.”",
        "attribution": "Reviewer Name · Role, Company Name",
        "stats": [
          {
            "value": "42%",
            "label": "Faster onboarding"
          },
          {
            "value": "3×",
            "label": "More daily active use"
          },
          {
            "value": "98",
            "label": "Usability score"
          }
        ]
      },
      "specs": {
        "number": "07",
        "eyebrow": "Specs",
        "title": "The details.",
        "items": [
          {
            "label": "Role",
            "value": "What you did"
          },
          {
            "label": "Timeline",
            "value": "20XX — 20XX"
          },
          {
            "label": "Team",
            "value": "N people"
          },
          {
            "label": "Platform",
            "value": "Web · iOS"
          },
          {
            "label": "Stack",
            "value": "Tool · Tool · Tool"
          },
          {
            "label": "Year",
            "value": "20XX"
          }
        ]
      },
      "nextProject": {
        "id": "project-one",
        "title": "Project One",
        "category": "Discipline · 20XX",
        "href": "case-study.html?id=project-one"
      }
    }
  },
  "projects": [
    {
      "title": "Example Alpha",
      "category": "Category One",
      "year": "20XX",
      "accent": "violet",
      "image": "assets/work/project-four.jpg",
      "description": "One line on what it does and who it does it for.",
      "tags": [
        "Skill",
        "Skill"
      ],
      "link": "#"
    },
    {
      "title": "Example Beta",
      "category": "Category Two",
      "year": "20XX",
      "accent": "teal",
      "image": "assets/work/project-five.jpg",
      "description": "One line on what it does and who it does it for.",
      "tags": [
        "Skill",
        "Skill"
      ],
      "link": "#"
    },
    {
      "title": "Example Gamma",
      "category": "Category One",
      "year": "19XX",
      "accent": "amber",
      "image": "assets/work/project-six.jpg",
      "description": "One line on what it does and who it does it for.",
      "tags": [
        "Skill",
        "Skill"
      ],
      "link": "#"
    },
    {
      "title": "Example Delta",
      "category": "Category One",
      "year": "20XX",
      "accent": "blue",
      "image": "assets/work/project-seven.jpg",
      "description": "One line on what it does and who it does it for.",
      "tags": [
        "Skill",
        "Skill"
      ],
      "link": "#"
    }
  ],
  "experience": [
    {
      "role": "Example Role",
      "company": "Company Name",
      "location": "Your City",
      "period": "Jan 20XX — Present",
      "accent": "blue",
      "summary": "One line on the team and the scope of the work.",
      "points": [
        "What you owned, stated as an outcome.",
        "A second thing you were accountable for."
      ],
      "tags": [
        "Practice",
        "Tool",
        "Domain"
      ]
    },
    {
      "role": "Second Example Role",
      "company": "Company Name",
      "location": "Remote",
      "period": "Jun 20XX — Dec 20XX",
      "accent": "violet",
      "summary": "One line on the team and the scope of the work.",
      "points": [],
      "tags": [
        "Practice",
        "Tool",
        "Domain"
      ]
    }
  ],
  "education": [
    {
      "role": "Your Degree",
      "company": "University Name",
      "location": "Your City",
      "period": "Aug 20XX — Aug 20XX",
      "accent": "blue",
      "summary": "Academic focus: the four or five subjects you would defend in an oral exam.",
      "points": [],
      "tags": [
        "Expected Aug 20XX"
      ]
    },
    {
      "role": "Your First Degree",
      "company": "University Name",
      "location": "Your City",
      "period": "Dec 20XX — Aug 20XX",
      "accent": "teal",
      "summary": "Academic focus: the four or five subjects you would defend in an oral exam.",
      "points": [],
      "tags": []
    }
  ],
  "skills": [
    {
      "title": "Core stack",
      "icon": "code",
      "description": "What you touch every day, from first sketch to shipped thing.",
      "items": [
        "Language One",
        "Language Two",
        "Notebook",
        "Query language"
      ]
    },
    {
      "title": "Modelling",
      "icon": "sparkles",
      "description": "The methods you can explain on a whiteboard without notes.",
      "items": [
        "Model family A",
        "Model family B",
        "Vision",
        "Time series"
      ]
    },
    {
      "title": "Data & geospatial",
      "icon": "database",
      "description": "Where the data comes from and what shape it arrives in.",
      "items": [
        "Array store",
        "Gridded format",
        "Vector format",
        "Pipeline tool"
      ]
    },
    {
      "title": "Delivery",
      "icon": "layers",
      "description": "How it gets built, shipped and readable afterwards.",
      "items": [
        "Container",
        "Experiment tracker",
        "Automation",
        "Version control",
        "BI tool"
      ]
    }
  ],
  "tools": [
    "Language One",
    "Query language",
    "Container",
    "Experiment tracker",
    "Automation",
    "Version control",
    "BI tool",
    "Terminal",
    "Notebook",
    "Vision tool"
  ],
  "about": {
    "statement": "One honest paragraph: what you *study*, where you work, and the part of the job you actually like. This band also shows the initials plate, which becomes your portrait the moment you set person.photo.",
    "caption": "Your City",
    "facts": [
      {
        "label": "Based in",
        "value": "Your City"
      },
      {
        "label": "Studying",
        "value": "Your Degree, University Name"
      },
      {
        "label": "Before that",
        "value": "Your First Degree"
      },
      {
        "label": "Field",
        "value": "The two or three words you would be searched for"
      },
      {
        "label": "Certified",
        "value": "Example Credential One"
      }
    ]
  },
  "testimonials": [
    {
      "quote": "What the person who supervised you would say, in their own words.",
      "name": "Reviewer One",
      "role": "Role, Company Name"
    },
    {
      "quote": "A second voice, on a different part of the work — this is what turns the rail into dots.",
      "name": "Reviewer Two",
      "role": "Role, Company Name"
    },
    {
      "quote": "A third, short enough to prove the card holds its height while it cross-fades.",
      "name": "Reviewer Three",
      "role": "Role, Company Name"
    }
  ],
  "references": "The people who can speak to my work are the teams I have worked with. Ask, and I will put you in touch — a reference should come from the person who gave it, so none are quoted here.",
  "faq": [
    {
      "q": "Which roles are you applying for?",
      "a": "One or two plain sentences naming the role family and the part of the work you want to do."
    },
    {
      "q": "Where are you based, and can you work remotely?",
      "a": "State your city and whether you have worked remotely or on hybrid teams — only what is true."
    },
    {
      "q": "What are you studying?",
      "a": "Name the degree, the institution and the dates. Add the previous degree if it helps the reader."
    },
    {
      "q": "What have you worked on so far?",
      "a": "Describe the real work in plain words. If the public write-up is not ready, say so and offer to talk it through."
    },
    {
      "q": "Can I see your résumé?",
      "a": "Say how to request it and why it is not posted publicly, if it carries private contact details."
    },
    {
      "q": "How can I get in touch?",
      "a": "Give the email address and any other route the reader should use. Keep it short."
    }
  ],
  "contact": {
    "title": "Let’s build something *great* together.",
    "subtitle": "Have a role, a project or a question about my work? Email is the fastest way to reach me."
  },
  "socials": [
    {
      "label": "GitHub",
      "url": "https://github.com/your-handle",
      "icon": "github"
    },
    {
      "label": "LinkedIn",
      "url": "https://www.linkedin.com/in/your-handle",
      "icon": "linkedin"
    },
    {
      "label": "X",
      "url": "https://x.com/your_handle",
      "icon": "x"
    },
    {
      "label": "Email",
      "url": "mailto:you@example.com",
      "icon": "mail"
    }
  ]
};
