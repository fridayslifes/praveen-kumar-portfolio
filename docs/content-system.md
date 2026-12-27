# The content system — what goes on the site, and how a recruiter reads it

This is the guide behind the page. It answers three questions: what belongs on the site, what a
recruiter needs to see first, and where a photo goes if you choose to add one.

## 1. The reading order (recruiter first)

The first screen answers three things in a few seconds:

1. **Who you are** — name and role direction (`person.name`, `person.role`).
2. **What you do, in one line** — the hero subtitle and the rotating lines.
3. **How to act** — the primary button (work), the secondary button (contact) and the email address.

After the hero, the page moves from proof to context:

| Order | Section | What it answers | Data key |
|---|---|---|---|
| 1 | Hero | Who, what, how to reach me | `person`, `hero`, `ribbon` |
| 2 | Work / Projects | What you have built and what changed | `workNote`, `featured`, `projects` |
| 3 | Open source / Credentials | Public proof you can verify | `person.github`, `badges`, `stickers` |
| 4 | Experience / Education | Where you worked, what you were responsible for | `experience`, `education` |
| 5 | Skills & tools | What you can use and explain | `skills`, `tools` |
| 6 | About | The honest paragraph and the facts beside it | `about`, `person.photo` |
| 7 | FAQ | The questions a recruiter asks before emailing | `faq` |
| 8 | Contact | The next step | `contact`, `socials`, `person.email` |

Sections hide themselves when their list is empty. Never add an empty band just to keep a number.

## 2. What to show — and what to leave out

- **Show evidence, not adjectives.** Name the problem, your part in it, and the result. If a
  project is still being written up, say that plainly (as `workNote` does) and invite a
  conversation.
- **Keep each sentence small.** One idea per sentence. Use plain verbs: built, cleaned,
  measured, compared, shipped. Avoid "passionate", "cutting-edge", "leveraging".
- **Do not invent numbers.** Every metric must come from work you can defend in an interview.
- **Experience:** a role, a company, a place, dates, and one honest line per role. Add `points`
  only when you can state what you actually did. Do not claim ownership you did not have.
- **Skills:** group them (languages, ML, data engineering, delivery). List only what you can
  discuss. No percentage bars.
- **References:** leave `testimonials` empty until a person gives you a quote in their own words.
  Use `references` to say where a reference comes from.

## 3. The photo question

You do **not** need a photo. For a data-science internship or early-career role, the evidence
does the hiring work. Recruiters in the US and UK often prefer no photo, and country norms
differ — follow the norm where you apply.

If you want one, keep it small and human, and put it in the **About card**, never in the hero:
the hero stays about your work, not your face.

1. Save a square or 4:5 crop, about 800px wide, to `web/assets/me/` (for example
   `web/assets/me/portrait.jpg`). Keep it under ~200 KB.
2. Set `photo: "assets/me/portrait.jpg"` in `web/js/data.js` under `person`.
3. The About card shows the photo with the caption from `about.caption`. While `photo` is empty,
   the card shows your initials instead.

The résumé follows the same logic. `person.resume` turns on download buttons when you add a PDF.
Leave it empty if the PDF contains your phone number or address and you do not want that public.

## 4. FAQ — short, true, and useful before the first email

`faq` is a list of `{ q, a }` rows on the home page, rendered as a native `<details>` accordion.
Write six answers at most, one or two sentences each, and only facts that already appear on the
page.

Good questions for a student portfolio:

- Which roles are you applying for?
- Where are you based, and can you work remotely?
- What are you studying?
- What have you worked on so far?
- Can I see your résumé?
- Are references available?

Avoid repeating the bio, adding keywords for search engines, or making promises you cannot keep.

## 5. Project pages built from different blocks

A case study does not have to use the fixed seven-chapter layout. In `web/js/data.js`, give the
project a `blocks` list and the page renders only those blocks, in that order:

```js
blocks: [
  { type: 'text', eyebrow: 'Context', title: 'A short, honest opening.', body: 'Why the work existed.' },
  { type: 'split', eyebrow: 'Approach', title: 'What I chose.', text: 'The data and the trade-off.',
    points: ['One decision per line.'], image: 'assets/work/my-chart.jpg', caption: 'What to notice.' },
  { type: 'steps', eyebrow: 'Build', title: 'How it came together.', steps: [{ title: 'Step', body: 'What happened.' }] },
  { type: 'quote', quote: 'A result in one line.', attribution: 'Where it comes from' },
  { type: 'stats', items: [{ value: '0.91', label: 'What the number means' }] },
  { type: 'callout', title: 'What I would do next.', body: 'One honest line.' },
]
```

Supported types: `text`, `split`, `media`, `quote`, `steps`, `stats`, `specs`, `callout`, `gallery`.
Every field except `type` is optional. A small project can use two blocks; a deep one can use ten.
Projects without `blocks` keep the classic chapters (`design`, `craft`, `interface`, `motion`,
`impact`, `specs`), and every one of those chapters is optional too.

Rules: never invent metrics or quotes. Write the problem, your part in it, and the result. Put the
decision and the rejected option next to each other; that is the part a hiring manager reads
closest.

## 6. Work and archive when nothing is published yet

The Work band shows a 3D case-file stack and the three questions each future write-up will answer.
The Archive band shows the three-step spine every future entry will follow. Both come from
`workNote`; remove it and both bands hide themselves cleanly. When real projects arrive in
`featured` or `projects`, the normal cards and rail take over automatically.

## 7. How the system works (where each thing lives)

- **Content:** `web/js/data.js` (`window.PORTFOLIO`). One file feeds every section on the site and
  the no-JavaScript card. Comments beside each key explain its shape.
- **Rendering:** `template/web/js/render.js` turns each key into markup. A section with no rows
  hides itself and removes its nav links.
- **Design:** `template/web/` is the design source. `node tools/promote-design.mjs` copies it to
  `web/` and refills the generated regions from `web/js/data.js` without touching your content.
- **Template data:** `tools/make-template.mjs` generates the placeholder demo data. `faq`,
  `photo`, and every other field must exist there too, or `tests/test-template-parity.js` fails.
- **Contract:** `tools/data.schema.json` names the required keys and item fields. Run
  `node tools/validate-data.mjs web/js/data.js` after editing content.
- **Photo assets:** `web/assets/me/` is reserved for your own photo and is never copied to the
  public demo.

## 8. The visual rules behind the layout

- One calm accent, generous spacing, short measures (about 60–70 characters per line), and clear
  section labels. Light mode is Pearl Dawn, dark mode is Moon Ink — the same tokens on both pages.
- Motion is feedback, never a wait: reduced-motion users get still frames and instant reveals.
  Cards use a small pointer-led 3D tilt on fine pointers only, and never under reduced motion.
- The Data Sky hero is a supporting depth cue. The headline, role, and buttons stay readable over
  it; clickable icons sit above the canvas.
