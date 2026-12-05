---
name: alen.is
description: Alen Yohannan's personal site. Two people share it, and each has a light and a dark palette.
colors:
    alen-dark-background: 'hsl(150 14% 5%)'
    alen-dark-foreground: 'hsl(140 14% 90%)'
    alen-dark-card: 'hsl(150 12% 8%)'
    alen-dark-muted: 'hsl(150 9% 12%)'
    alen-dark-muted-foreground: 'hsl(145 8% 61%)'
    alen-dark-accent: 'hsl(144 72% 60%)'
    alen-dark-border: 'hsl(150 10% 16%)'
    alen-dark-destructive: 'hsl(0 76% 62%)'
    alen-light-background: 'hsl(90 16% 95%)'
    alen-light-foreground: 'hsl(160 24% 9%)'
    alen-light-card: 'hsl(90 14% 91%)'
    alen-light-muted: 'hsl(90 10% 87%)'
    alen-light-muted-foreground: 'hsl(155 8% 33%)'
    alen-light-accent: 'hsl(150 80% 26%)'
    alen-light-border: 'hsl(90 10% 80%)'
    alen-light-destructive: 'hsl(0 72% 46%)'
    ban-light-background: 'hsl(30 3% 83%)'
    ban-light-foreground: 'hsl(0 0% 8%)'
    ban-light-card: 'hsl(30 3% 79%)'
    ban-light-muted: 'hsl(30 3% 76%)'
    ban-light-muted-foreground: 'hsl(0 0% 30%)'
    ban-light-accent: 'hsl(356 80% 40%)'
    ban-light-signal: 'hsl(32 92% 31%)'
    ban-light-border: 'hsl(0 0% 66%)'
    ban-light-paper: 'hsl(46 38% 96%)'
    ban-light-ink: 'hsl(20 10% 9%)'
    ban-dark-background: 'hsl(0 0% 7%)'
    ban-dark-foreground: 'hsl(40 12% 88%)'
    ban-dark-card: 'hsl(0 0% 10%)'
    ban-dark-muted: 'hsl(0 0% 13%)'
    ban-dark-muted-foreground: 'hsl(0 0% 62%)'
    ban-dark-accent: 'hsl(356 86% 60%)'
    ban-dark-signal: 'hsl(40 95% 56%)'
    ban-dark-border: 'hsl(0 0% 19%)'
    ban-dark-paper: 'hsl(42 26% 87%)'
    ban-dark-ink: 'hsl(20 10% 9%)'
typography:
    display:
        fontFamily: 'Unbounded'
        fontWeight: 600
        letterSpacing: '-0.03em'
        lineHeight: 1.04
    body:
        fontFamily: 'Atkinson Hyperlegible Next'
        fontSize: '1rem'
        lineHeight: 1.6
    data:
        fontFamily: 'Martian Mono'
        fontStretch: '75%'
        fontSize: '0.75rem'
    ban-display:
        fontFamily: 'Archivo'
        fontWeight: 850
        fontStretch: '62%'
    ban-body:
        fontFamily: 'Archivo'
rounded:
    alen: '0.25rem'
    ban: '0'
components:
    nav:
        backgroundColor: '{colors.alen-dark-background}'
        height: '3.25rem'
    section-heading:
        typography: '{typography.display}'
        fontSize: '1.0625rem'
    original:
        textColor: '{colors.alen-dark-muted-foreground}'
        litColor: '{colors.alen-dark-accent}'
        glyphSize: '0.78rem'
    row:
        borderColor: '{colors.alen-dark-border}'
    ban-sheet:
        backgroundColor: '{colors.ban-light-paper}'
        textColor: '{colors.ban-light-ink}'
---

# Design System: alen.is

## Overview

**Creative north star: "The original."**

Alen says he is a person and is plainly an alien. So every page on his site is
a translation, and what he wrote first, in his own script, is printed beside
the English. That is the whole idea, and it is visible on a settled page with
nothing moving: a flat, sharp, nearly empty page with a column of small drawn
glyphs hanging in the margin, and one matte saucer.

This replaced the "bioluminescent" look of November 2026 (plankton, radial
lights, glow, Bricolage Grotesque), which Alen rejected on 5 December 2026 as
"soulless" and "generic and sloppy". What he missed from the older site was
that it was minimal but had things going on. The lesson taken from that: the
personality has to be there **at rest**, in the structure of the page, not in
an entrance animation or an ambient layer.

**Ban**, the second person, did not build a site. He pasted his over Alen's
and is proud of it. His pages are Alen's same layouts with the colour let out,
and on top of them what he stuck on: sheets of paper, label tape, a line of
marker, one burst of spray paint and a wheel clamp on the saucer.

Three rules explain most decisions:

1. **Alien at rest.** If a screenshot of a page with nothing moving does not
   show who made it, the page is not done.
2. **One of each.** One green. One saucer. One script. One surprise per page.
3. **Flat.** Nothing glows, nothing is blurred, nothing floats that is not
   actually floating (a dialog, a menu, a toast).

## Colors

Four palettes, same role names, all in the first block of
`src/app/globals.css`. Components name a role and never a colour.

### Alen

- **Ground**: near-black with a little green in it (dark), pale grey-green
  (light). Neutrals are tinted toward the accent, never pure grey.
- **Accent**: one green, hue about 144 to 150. Bright in the dark
  (`144 72% 60%`), deep enough to be text on the light ground (`150 80% 26%`).
- **Signal** (`--signal`): things happening right now (the current job, a track
  that is playing). For Alen it is the accent.
- **His script** (`--orig-rest`, `--orig-read`, `--orig-lit`): muted and faint
  before it is read, a little stronger after, the accent while it is beside
  what is being read.

### Ban

- **Ground**: Alen's page with the colour gone. Concrete grey (light), toner
  black (dark). No hue.
- **Accent**: red (`356`). **Signal**: hazard amber, only on things that warn
  or are live: the clamp, the ticket, the current job.
- **Paper** (`--paper`, `--ink`, `--paper-back`, and in `styles/ban.css`
  `--paper-accent`, `--paper-line`, `--signal-fill`): what he pasted on. Paper
  is the only warm thing on his page.
- **Under** (`--under-bg`, `--under-accent`): Alen's colours, shown only under
  a peeled corner.

### Named rules

- **One green.** Alen has one hue. No yellow, orange, blue, brand colours or
  rainbow states, including in data (languages on `/coding`, tech on
  `/building`, streaks on `/listening` are all the one green or no colour).
  Pictures are pictures: a game cover, the flag on `/bi` and the cat keep
  their own colours.
- **Green means his, or live.** Links, his script under the lamp, the saucer,
  the active nav item, a playing track.
- **Never red on green** at full strength, except inside a peel.
- **State is never colour alone.** Earned or not, live or not, in use or not:
  say it in a word or a mark as well.
- Body text is at least 4.5:1 in all four palettes.

## Typography

| Role    | Alen                       | Ban                      | Class                                  |
| ------- | -------------------------- | ------------------------ | -------------------------------------- |
| Display | Unbounded 600              | Archivo 850 at 62% width | `text-display`, `font-display`         |
| Reading | Atkinson Hyperlegible Next | Archivo                  | `font-mono-ui` (the body default)      |
| Data    | Martian Mono at 75% width  | Archivo                  | `mono-label`, `font-data`, `font-mono` |

Fonts are loaded in `src/app/layout.tsx`; classes read `--font-display`,
`--font-ui`, `--font-data`, `--display-weight`, `--display-stretch`,
`--data-stretch`, so one class is right for both people.

- **Unbounded is wide.** It runs about a quarter wider than an ordinary face.
  Page titles are `2rem` to `2.5rem`, the home name tops out at `4.1rem`, and
  every big word is checked at 390px. Long post titles step down
  (`writing/title-size.ts`).
- **Data is for things that are measured or typed**: dates, counts, durations,
  keys, stacks. Never whole sentences.
- **Sentence case or lowercase.** Alen's headings are lowercase. No small
  uppercase letter-spaced labels above headings. The one exception is Ban's
  label tape, because that is what label tape looks like.
- Reading text is 16 to 18px at about 1.6; lines stay under about 65
  characters (posts are held to 34rem).

## Layout

- One column, `max-w-3xl` (48rem), centred, 16px gutters. The nav, the home
  page and every content page share its edges.
- **The margin belongs to the script.** A column with `orig-col` gets his
  original hung outside it on the right from 1180px (`orig-col-wide` for a
  wider column, from 1500px). Below that, one line of script sits above each
  heading and paragraph originals are left out. Because it hangs outside the
  column, no layout has to make room for it.
- Rows, space and alignment before boxes. A page is a header, then sections
  separated by space, each with rows separated by one hairline. Cards are rare
  and never nested.
- Hairlines are solid, 1px, `border-border`. No dashed or dotted rules, no
  ghost borders at 40% alpha.
- Phone first. No sideways scroll anywhere; wide things (code, tables) scroll
  inside themselves. Touch targets are 44px.

Each page has its own shape, on the same column:

| Page         | Shape                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------- |
| `/`          | name left, saucer right with the links in its beam; about, listening, recent writing, contact |
| `/working`   | dated ledger: when on the left, what on the right (kept as it was)                            |
| `/building`  | featured projects as full-width plates, everything else as a dense index                      |
| `/playing`   | a shelf: what he is playing now as one large cover, then walls of covers                      |
| `/using`     | the desk photo as a plate, then gear as a two-column glossary                                 |
| `/writing`   | the newest post leads, earlier ones as rows under a year rule                                 |
| a post       | a reading page: title, standfirst, 34rem measure, each `h2` with its original                 |
| `/listening` | what is playing as an epigraph, then artists, tracks, recent plays                            |
| toy pages    | the claim in display type, one small line, his script, one control                            |

## Elevation and depth

There is none on the page. Things that really float (dialog, command bar,
tooltip, toast) get a solid surface, a 1px border and at most one plain
shadow. No backdrop blur, no glow, no drop shadow on flat things.

## Shapes

- Alen: `--radius: 0.25rem`. `rounded-sm` on controls and pictures. Round is
  for things that are round (the pilot in the saucer, a live dot).
- Ban: square. `--radius: 0`, and `rounded` is squared for him in
  `styles/ban.css`. His paper is torn, not rounded.

## Components

### Navigation (`src/app/ClientLayout.tsx`)

A fixed matte bar, the ground colour, with a hairline under it. Top-level
pages show `alen.is`, `exp`, `projects` with a green rule under the current
one; deeper pages show a breadcrumb. Home is always in view; on a phone the
pages in between fold into `…` and the current page ends in an ellipsis if it
has to. On the right: back to top (only after scrolling), the theme as a word,
the `/` key for the command bar. Nothing in it moves unless the visitor did
something. For Ban the names sit on strips of red label tape and there is a
grey `alen` tag to switch back.

### The original (`src/components/ui/alien-script.tsx`, `src/styles/original.css`)

His script is 16 drawn glyphs, shipped once as an SVG sprite (`AlienSprite` in
the root layout) and drawn with `<use>`.

```tsx
<section className="has-orig">
    <Original text={paragraph} />      {/* first child of .has-orig */}
    <p>{paragraph}</p>
</section>

<SectionHeading alen="about" ban="The accused" />
```

- `<Original text kind="p|h|title" />` must be the first child of an element
  with `has-orig`, inside a column with `orig-col`. `p` is three lines, margin
  only. `h` is one line above a heading on narrow screens. `title` is the home
  page's name: always above, always lit.
- `<SectionHeading>` is a heading with its original. Pass `bare` when the
  heading sits in a flex row and put `has-orig` and the `<Original>` on the row.
- `<PageHeader>` and `<EmptyState>` carry their own.
- The glyphs are a stable hash of the text. They are decoration
  (`aria-hidden`) and never the only carrier of meaning.
- Use it on the main blocks of a page: each section heading, the main
  paragraphs, each big row. Not on every small thing.
- On arrival the script writes itself in, a glyph at a time, in about a third
  of a second. The English is already there.

### The reading lamp (`src/components/ui/reading-lamp.tsx`)

Whatever block is in the middle band of the screen has its original lit in the
accent; blocks already passed stay a little brighter than ones not read yet.
It answers scrolling, so it works on a phone, and only a colour changes. It
does not light for Ban: under him Alen's writing is just grey.

### Page header (`src/components/ui/page-header.tsx`)

Title in the display face, a small plain line after it on the same baseline,
one sentence under it, an optional action on the right, and its original.
Props: `eyebrow`, `title`, `banTitle`, `titleExtra`, `children`, `aside`.

### Rows, plates, covers

- **Row**: content between two hairlines. The whole row is the link when it
  goes somewhere; hover and focus turn its name to the accent and nothing
  else moves.
- **Plate** (`/building`, `/using`): a full-width block with a display-face
  name, plain sentences, a line of data, and clear links.
- **Cover** (`/playing`, `/listening`): a flat picture with a 1px border and
  small radius. A missing picture falls back to the name set in type on a flat
  tile (or the first letters in his script on `/listening`).

### Links and buttons

- A link in running text is the words ruled under in the accent
  (`LinkButton`). The rule is always there, so a link does not depend on
  colour or hover to be found.
- Buttons are flat with a 1px border; the primary one is filled with the
  accent. Hover, focus-visible, active and disabled are all drawn. A button
  says what it does.
- External links carry a small drawn arrow (`ExternalMark`).

### Command bar (`src/components/ui/command-bar.tsx`)

Opened with `/`. A flat ruled panel on a flat scrim, headed "alen is …" in the
display face. Rows are plain, the active one marked by an accent edge. Key
hints are drawn as keys. It is not a terminal: no prompt characters.

### The saucer (`src/components/ui/saucer.tsx`, `hero-saucer.tsx`, `styles/hero.css`)

One saucer, one drawing, flat and matte: a dome with the pilot in it (a cell:
a ring with a nucleus), a lens hull, five pill lights, an emitter. Stroke and
flat fills only. It appears small in the nav, large on the home page with the
contact links standing in its beam (two flat cones), and it is what carries a
page away on a page change. Do not draw a second saucer.

- **"person"**: the word on the home page (`glitch-word.tsx`). Pointing at it,
  focusing it or tapping it steps it through two frames of his script into
  "alien", and the ship leans toward the word while it shows.
- **`clamped`**: the same ship after Ban got to it. Grey, lights out, an amber
  wheel clamp on the rim and a ticket: "Parked in my spot."

### Image reveal (`src/components/ui/beam-image.tsx`, `styles/image-reveal.css`)

A picture waits as a flat tile. When it has loaded, a sheet the colour of the
tile with one line of his glyphs on its edge slides off it, once, in under
half a second. Cached pictures and reduced motion skip it, and a picture is
never left hidden if the script does not run. Ban's version pulls a bar off
sideways.

### Empty and error states (`src/components/ui/empty-state.tsx`)

One line of his script, then plain words, left-aligned, no box and no icon.
An empty state says what will be there. An error says what happened and what
still works ("github isn't answering right now. the profile link above still
works.").

### Ban's paste-up (`src/styles/ban.css`, `ban-sheet.tsx`, `ban-marks.tsx`)

- **Sheet** (`<BanSheet seed under corner>`): an opaque sheet of paper with
  torn top and bottom edges and a slight lean, different for every `seed` and
  the same on every render. Used for every page header, and for "about" and
  "contact" on his home page.
- **Peel**: each sheet has a dog-eared corner that is a real button ("See what
  Alen had here"). Hover, focus or a tap folds it back to show Alen's word for
  the thing, in his green and his type. It is never the only way to read
  anything.
- **Tape**: his nav names on red embossed label tape.
- **Spray** (`<Sprayed>`): "Alen" sprayed out, once, on the home page.
- **Marker** (`<Marker>`): a hand-drawn line under a sentence Ban added. Never
  under a fact (a name, a date, a number, a link). Once or twice a page.
- **Tear-off tabs**: his contact section is a flyer whose foot is cut into
  tabs, one link each, one already taken.
- **Strength**: medium. On an inner page the takeover is the taped nav and the
  header sheet. The content rows stay Alen's layout in grey and fully
  readable: a recruiter can still read `/working` in twenty seconds as Ban.

### Motion

- Text renders at once. No staggered entrances, no fade-up on scroll, no hover
  lift.
- Motion answers something the visitor did, lasts 120 to 250ms, and moves
  only `transform` and `opacity`. Curves are `--ease-out` and `--ease-in-out`.
- The things that move by themselves: the script writing itself in on
  arrival, the saucer hovering on the home page, and a live signal (the
  current job's dot, the bars beside a playing track).
- **Page change, Alen**: the saucer comes down, takes the page up its beam and
  sets the next one down (`ufo-abduction.tsx`, `styles/abduction.css`).
- **Page change, Ban**: one rip. A torn paper edge crosses the screen between
  the old page and the new one in about 170ms.
- **Changing person**: the new person's page is cut in across the old one on a
  diagonal (`switchPersona`).
- `prefers-reduced-motion` turns all of it into instant changes.

## Do's and Don'ts

### Do

- Put his script beside the main blocks of any new page.
- Give every new page its own shape on the shared column.
- Say state in words. Use the data face for the numbers.
- Check a new page as Alen and as Ban, light and dark, at 390px and 1280px.
- Keep each area's CSS in its own file under `src/styles/` (they are imported
  in order in `src/app/layout.tsx`); keep `globals.css` for tokens, base and
  shared utilities.

### Don't

- No glow, blur panels, gradients as decoration, grain, plankton, scanlines or
  corner brackets.
- No terminal or HUD costume: `// labels`, `status:`, file-name captions,
  bracketed text, meters, stat chips, counters.
- No second hue for Alen. No second alien alphabet (the old Unicode one is
  gone; there is only the drawn script).
- No dashed rules. No cards inside cards. No icons in tinted squares.
- No numbering things that are not a sequence.
- No entrance choreography. If something needs an animation to have a
  personality, it does not have one yet.
- Don't mark a fact with Ban's marker, and don't hide a fact under his paper.

## Two people

The site has a second person on it. Alen is the default. **Ban** is the other
one: same body, same CV, opposite manners. Think Jekyll and Hyde. He is hidden.
Nothing in Alen's site links to him except `/evil`, which nobody links to
either.

### How it works

- Who is in lives in `localStorage` (`alen-persona`) and on
  `<html data-persona="alen|ban">`, set before first paint by an inline script
  in `<head>` (`src/lib/persona.ts`). No cookie, no server read, so every page
  stays static.
- The door is `/ban` ("Alen is Ban"). `?as=ban` and `?as=alen` on any URL also switch, then
  remove themselves from the address bar. While Ban is in, the nav grows an
  `alen` button that switches back.
- The switch itself is a view transition: the new person's page is cut in
  across the old one on a diagonal (`switchPersona` in `src/lib/persona.ts`).
- Light and dark still work for both people. That makes four palettes, all in
  the first block of `src/app/globals.css`, all using the same role names.

### Writing a page for two people

```tsx
import { Persona, OnlyAlen, OnlyBan } from '@/components/persona'

;<p>
    <Persona alen="Where I've worked, newest first." ban="Everyone who has paid me. They got their money's worth." />
</p>
```

`<Persona>` renders both versions and CSS shows one. It works in server and
client components and never flashes. Rules:

- **Words go through `<Persona>`.** Behaviour goes through `usePersona()`
  (`src/hooks/use-persona.ts`, client only) or `getPersona()` at event time.
  Never render words from the hook: the server always says "alen" and the
  text would flash.
- The wrappers are `display: contents`. Put `<Persona>` **inside** the element
  being laid out (`<p><Persona … /></p>`), not around it, or the parent's
  `space-y-*`, `first:` and `last:` rules stop working. Pass `as="div"` when
  the content is block level.
- `ban:` and `alen:` are Tailwind variants for per-person styling on one
  element: `text-left ban:text-center`.
- `PageHeader` takes `banTitle`. While Ban is in, the header becomes a sheet of
  his paper with his title set like a poster and Alen's title small and struck
  out above it, so the page still says what it is. The strike (class `struck`)
  is for titles and nowhere else.
- CMS content: `asBanExperiences`, `asBanProjects`, `asBanPersonalInfo` in
  `src/lib/ban-content.ts` lay Ban's overlay (`src/data/ban/*.json`, keyed by
  id) over Alen's rows. Ban only overrides the telling, never the facts.
- Metadata (`title`, `description`, OG) stays Alen's. Crawlers and link
  previews never meet Ban. The tab title is corrected in the browser.

### Ban, the brief

**Subject.** The same engineer with the politeness removed. He did not design
anything: he took Alen's site, drained it, and stuck his own things on top.
The reference is a wall that has been fly-posted, not a horror poster.

|                 | Alen                                      | Ban                                                    |
| --------------- | ----------------------------------------- | ------------------------------------------------------ |
| World           | a flat page with his script in the margin | the same page, drained grey, pasted over               |
| Accent          | one green                                 | red                                                    |
| Signal ("live") | the accent                                | hazard amber                                           |
| Display type    | Unbounded                                 | Archivo, condensed and heavy                           |
| Body type       | Atkinson Hyperlegible Next                | Archivo                                                |
| Data            | Martian Mono, condensed                   | Archivo                                                |
| Corners         | small radius                              | square; paper is torn                                  |
| Page header     | title with its original                   | a torn sheet, his title as a poster, Alen's struck out |
| Nav             | words on a matte bar                      | the same bar, his names on label tape                  |
| Home hero       | the saucer, with the links in its beam    | "Alen" sprayed out, the saucer clamped and ticketed    |
| Contact         | a sentence with links                     | a flyer with tear-off tabs                             |
| His script      | lights up as you read                     | grey, never lit; shows green under a peel              |
| Page change     | saucer abducts the page                   | one fast rip                                           |
| Image reveal    | a line of script slides off               | a bar pulled off sideways                              |
| Mark            | the cell                                  | marker under his own boasts                            |

Most of this is carried by tokens and by `src/styles/ban.css`, so a page gets
Ban's look without being touched. What a page owes him is his words.

### The two voices

**Alen.** First person, plain, a little self-deprecating. Lowercase labels and
title lines. Says what the thing is, then stops. Jokes are deadpan and short,
and he keeps his own markers ("tho", "cause", "iykyk"). He never sells. A
sentence of his names something real: a product, a number, a year.

**Ban.** First person, sentence case, full stops. Short declaratives. He takes
the credit, blames the hardware, never apologises and never asks. He does not
use "tho". He is contemptuous of Alen ("he", never by flattering name) and
pleased with himself.

The joke is the framing. The facts do not change. Every employer, date, product
and number on Ban's pages is the true one from Alen's. "Built the survey system
that thousands of contractors filled in" becomes "Made thousands of contractors
fill in a survey." Rules for him:

- His villainy is petty and domestic: pushing to main on a Friday, reading the
  docs and telling no one, finishing your sentences. Never actual harm.
- He never insults an employer, a client, a colleague, the reader, or any group
  of people. He is rude about Alen and about things (a broken IEM, a backlog).
  This is still a real person's CV and a recruiter may read it in this mode.
- No horror vocabulary (blood, souls, darkness, doom). He is a man who does not
  return the shopping cart, not a demon.
- Same anti-slop rules as everything else, same ban on em dashes.
- Everyday words, for both of them. Ban is blunt, not fancy: "Weapons", not
  "Arsenal"; "on purpose", not "premeditated". He uses contractions like
  anyone else ("I don't", "it's"). If a word would make a reader stop and
  look it up, pick the plainer one.

### What Ban calls the pages

| Route         | Alen       | Ban        |
| ------------- | ---------- | ---------- |
| `/` nav label | alen.is    | ban.is     |
| `/working`    | Experience | Record     |
| `/building`   | Projects   | Schemes    |
| `/using`      | Gear       | Weapons    |
| `/listening`  | Listening  | Noise      |
| `/playing`    | Playing    | Wins       |
| `/writing`    | Writing    | Statements |
| `/coding`     | Coding     | Proof      |
| `/meeting`    | Meeting    | A word     |
| `/sharing`    | Sharing    | Loot       |
| `/lifting`    | Lifting    | Training   |
| `/thankful`   | Thankful   | Debts      |

### Adjective pages answer differently

`alen.is/<word>` is a claim, and the two of them disagree about most of them.
`/evil`: Alen says no, Ban says obviously. `/ban` ("Alen is Ban"): Alen says
not right now and asks you not to press the button; once Ban is in, the same
page says he is now, and offers the way back.
`/cool`, `/human`, `/angry` and the rest get a second answer the same way: one
`<Persona>` around the verdict, the mechanics untouched.

`/drowning` is the one where the mechanics change. Ban doesn't drown: while he
is in, nothing sinks and nothing swims up, the page is one still screen ("He
drowns. Not me."), and the tab keeps saying "Alen is drowning". Letting Alen
back in from the nav starts the dive.

`/lost` (Conway's Game of Life) has no grid lines on its board. Alen's cells
are round, like a colony of something alive; Ban's are square.

## Words

The writing standard is `.claude/skills/anti-slop-writing/SKILL.md`, and its
revision pass is the checklist. It applies to everything a reader can see:
UI strings, every page's title line and tagline, section labels, empty and
error states, toasts, the `title` and `description` of every route, the CMS
content (`personal-info.json`, `experiences.json`, `projects.json`,
`social-links.json` in `src/data/`, and their rows in the database), the repeat
labels in `src/lib/streak.ts`, and both blog posts.

The rules that bite on this site:

- Could the sentence appear unchanged on another engineer's site? Then it
  needs a specific (a number, a name, a user, an outcome) or it goes.
  "Improved code quality through better testing and code review standards"
  fails. "Added phone verification as a fraud signal" passes.
- No em dashes, blog posts included. Replace with a period, a comma or
  parentheses, and rebuild the sentence if the aside was carrying it.
- No promotional adjectives or inflated claims in project descriptions:
  "AI-powered", "superfast", "first ever", "dynamic", "solutions".
- Sentence case for descriptions and labels. Title case only for proper names.
- Errors say what happened, with no exclamation mark. Empty states say what
  will be there.
- Jokes stay. So do the voice markers ("tho", "cause", "iykyk", "(not my
  fault)"); they are Alen's, not a pattern.

CMS rows live in the database; the JSON is the source of truth for them.
After editing the JSON, apply it with a targeted upsert, not `pnpm cms:seed`,
which wipes every table first.
