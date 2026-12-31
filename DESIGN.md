---
name: alen.is
description: Alen Yohannan's personal site, made as a sheet of stickers. Two people share it, and each has a light and a dark palette.
colors:
    alen-light-background: 'hsl(210 20% 96%)'
    alen-light-foreground: 'hsl(222 31% 11%)'
    alen-light-accent: 'hsl(167 100% 24%)'
    alen-light-mint: 'hsl(167 100% 38%)'
    alen-dark-background: 'hsl(230 57% 12%)'
    alen-dark-foreground: 'hsl(228 60% 94%)'
    alen-dark-accent: 'hsl(156 80% 57%)'
    alen-dark-mint: 'hsl(159 78% 50%)'
    ban-light-background: 'hsl(25 28% 93%)'
    ban-light-foreground: 'hsl(353 29% 5%)'
    ban-light-accent: 'hsl(357 74% 45%)'
    ban-dark-background: 'hsl(0 7% 4%)'
    ban-dark-accent: 'hsl(358 100% 63%)'
typography:
    lettering: 'Mochiy Pop One (Alen), Dela Gothic One (Ban)'
    ui: 'Gabarito (Alen), Archivo (Ban)'
    hand: 'Shantell Sans'
    code: 'JetBrains Mono'
---

# Design system: alen.is

## The idea

The site is a sheet of stickers. Alen already exists as stickers: his
logo (drawn by his friend Bilal) is a die-cut sticker with bubble letters, three more friends drew him as an alien, and the art in `public/` is a
sea otter with his hair and glasses, a watermelon alien, a saucer. The site
takes that literally. Those drawings are die-cut stickers stuck to a plain
sheet: you can pick some of them up, and the words sit next to them like notes
someone wrote in the margin.

Everything else stays quiet. The sheet is plain, the text is plain, and almost
nothing has a border or a card. The stickers are the only loud thing on a
page, and a page gets one or two of them, not ten.

Ban is the other side of every sticker. Letting him in turns every sticker on
the page over, one after another. On the back is his reprint: the same drawing
in red and black ink on black vinyl.

Tests, from what Alen has said he likes and hates:

- **Minimal, but things going on.** A plain page with one thing you can play
  with. Never a page full of moving parts.
- **Familiar thing, used wrong.** A sticker you can throw, a word that peels
  off, a URL that is a sentence.
- **Never cheap.** No stock art, no uniform shimmer, no gradient blobs, no
  emoji standing in for a drawing. Every sticker is a picture of his own: his friends' drawings of him, his photos.
- **No border and shadow on everything.** Shadows belong to stickers. Text,
  lists and sections sit on the sheet with no box around them.

## Tokens

All colours are HSL triplets in `src/app/globals.css`, in four blocks: Alen
light (`:root`), Alen dark (`.dark`), Ban light
(`html[data-persona='ban']`), Ban dark (`html[data-persona='ban'].dark`). Use
the role names, never a raw colour.

| Token                                | What it is for                                                        |
| ------------------------------------ | --------------------------------------------------------------------- |
| `--background`, `--foreground`       | the sheet and the ink                                                 |
| `--muted-foreground`                 | secondary text: dates, meta, captions                                 |
| `--accent`                           | the person's colour as text and link underlines (Alen green, Ban red) |
| `--mint`                             | the fill of lettering. Not for body text: too light on white          |
| `--hand`                             | margin notes                                                          |
| `--signal`                           | happening right now (current job, playing track)                      |
| `--vinyl`                            | the die-cut border: white for Alen, near-black for Ban                |
| `--sticker-shadow`, `--sticker-lift` | a sticker at rest, and picked up                                      |
| `--border`                           | the rare hairline (a dashed footer rule, the command bar)             |

Light mode is a cool white sheet. Dark mode is the room at night: deep blue,
like the photo of his desk, with the green turned up. The theme follows the
system until the visitor flips "lights off" in the nav.

## Type

| Class        | Face                                                                                                      | Use                                           |
| ------------ | --------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `.lettering` | Mochiy Pop One, filled mint with a thick white border (`paint-order: stroke fill`) and the sticker shadow | page titles and the home name. One per screen |
| `.display`   | the same face, no border                                                                                  | section headings, card titles                 |
| (body)       | Gabarito, 17px                                                                                            | everything you read                           |
| `.hand`      | Shantell Sans, in `--hand`                                                                                | margin notes, small asides, the theme toggle  |
| `.label`     | Gabarito 13px semibold, muted                                                                             | small labels over lists                       |
| `.data`      | Gabarito, tabular numbers                                                                                 | dates, counts, durations                      |
| `font-mono`  | JetBrains Mono                                                                                            | code only                                     |

Ban: Dela Gothic One for lettering and display, Archivo for everything else,
labels in uppercase, notes in lowercase with no bounce. His lettering is red
on a black border.

Katakana (アレン) is subset into `src/fonts/*-kana.woff2` for both display faces.

## Layout

- `.sheet` is the page: max 68rem, 16px gutter on phones, 32px from `sm`.
- `.column` is reading width: 40rem. Long text goes in a column, and the
  margin to its right is where stickers and notes go on wide screens.
- Pages start with `PageHeader` (below). Sections are separated by space
  (`mt-16`), headed by an `h2.display` at about 1.3rem, not by rules or boxes.
- Lists are rows of text with space between them. A hairline is allowed
  between rows of a dense list; a card is not.
- At 390px nothing scrolls sideways, every tap target is at least 40px, and
  stickers shrink or move above the text rather than beside it.

## Components

All in `src/components/sticker/` unless noted.

### Sticker

```tsx
<Sticker name="rakko" width={140} tilt={-6} flipOrder={1} movable />
```

A pre-baked die-cut image (`public/stickers/<name>.webp`) with Ban's reprint on
the back (`public/stickers/ban/<name>.webp`). `catalog.ts` lists them with
their sizes and alt text. To add one, put the source art in `public/`, add it
to `scripts/make-stickers.mjs`, run `node scripts/make-stickers.mjs`, and add
it to the catalog. Ban's reprint levels each image first, then maps it to
black, red and paper, so a dark photo and a pale drawing both come out
readable. His die-cut is black, so it gets a thin red keyline to show on a
black page. A sticker shown bigger than its source needs `enlarge: true`, which
smooths the pixel steps and tightens the lines without adding anything; plain
scaling goes soft. `thin` keeps whiskers in the picture without the cut
following them out, and `printed: true` means `banSrc` is already in his inks.

- `movable` lets a mouse pick it up and put it down. On touch it only wobbles
  when tapped, so it never fights the scroll.
- `flipOrder` sets when it turns over in the takeover (90ms apart), so the
  flip runs down the page.
- One or two stickers per page, in the margin or beside the title. Never in
  the reading path of `/working`.

Current stickers: `aliensheen` (watermelon alien), `ufosheens` (saucer),
`pusheen`, `naho`, `logo` (his old logo, drawn by Bilal), `rakko` (the otter, him), `rinu`,
`bicat`, `setup` (his desk), `shelf` (his figures on his IEM boxes), `alienme` and `alienme-head` (him as an alien, drawn by
Aneth, Diana and Aarin for his birthday; Ban's side is his own edit, with the red antenna
and the eyebrows, passed as `banSrc`).

### The toys on `/building`

`/building` is the one page that is a pile of stickers. Alen asked for it to be
more fun than a list, and later for the projects with the most character to
show it. So the big ones are a sticker of the thing itself that does what the
thing does, when you press it. None of them is a drawing of an app's window.

| Project    | The sticker                       | Press it                                                                   |
| ---------- | --------------------------------- | -------------------------------------------------------------------------- |
| MeowScript | the cat above its cloud           | it lets go, and lands in the box next to the TV                            |
| Fling      | a pocket with five prints in it   | the wave is flung out. With a mouse any print can be pulled out and thrown |
| Loop       | the wordmark                      | pick an o. The pen goes round one of them. Ban always picks the other      |
| Aloud      | "ALEN IS BUILDING", edge to edge  | a word is turned up. Under a mouse, letters stretch towards the pointer    |
| Wand, Cube | a cut-out, no toy                 | opens the project. They can be moved like any sticker                      |
| the rest   | a small sticker of its screenshot | the same                                                                   |

- They live in `building/_components/toys/`, the CSS in
  `styles/pages/building.css`. `Print` (`_components/art.tsx`) is one picture
  with both sides, `ProjectSticker` a still one you can move.
- No hints. Nothing on the page says a picture can be pressed or what happens
  then: people find it out. The picture is the button, it may move a little
  under a mouse, and the words for it are for screen readers only. A keyboard
  still reaches every toy and shows a ring on it. The project's name is the link.
- A toy says something once and goes quiet: nothing loops, nothing starts by
  itself, and every press can be undone by the next one, half-way too.
- Slots go by project id. A project missing from the CMS leaves no hole: its
  neighbour takes the row. A featured project with no baked art falls back to
  its CMS screenshot.
- Four toys is the limit. A new one replaces one.
- The art comes from `art/projects/` (sources, and who made what) through
  `node scripts/make-stickers.mjs projects`. Borrowed pieces are credited at the
  foot of the page (`src/data/building-credits.ts`).

The rest of the projects are "the drawer", grouped under lettered years.

### The toys on `/using`, `/listening` and `/playing`

These three have one toy each per person, made out of what the page already
had. The rules above hold here too: no hints, nothing moves by itself, and the
next press undoes the last.

| Page         | Who  | The toy                               | Press it                                                    |
| ------------ | ---- | ------------------------------------- | ----------------------------------------------------------- |
| `/using`     | Alen | the desk photo                        | a thing on it switches off                                  |
| `/using`     | Ban  | the same                              | he takes the whole desk down with it                        |
| `/listening` | Alen | this week's songs as pads of stickers | one peels off for every play. Holding keeps peeling         |
| `/listening` | Ban  | a blank for a song                    | whatever goes in is crossed out. It's Amber                 |
| `/listening` | both | the last 200 plays as covers          | every play of that song stands up. Ban knocks the rest down |
| `/playing`   | Alen | every Steam game, sized by its hours  | the biggest opens, with the unplayed ones inside            |
| `/playing`   | Ban  | the same                              | he slams it                                                 |

- They live in each page's `_components/`, the CSS in `styles/pages/<page>.css`.
- The covers are live, from Last.fm and Steam, so nothing is baked. In Ban's
  time they get his inks from an SVG filter: put `<BanInk />` on the page once
  and `reprint` on the box around the picture.
- When everything on the desk is off, the site's lights go off with it. They
  come back with the first thing switched on.
- What's in the desk photo isn't in the lists on `/using`, except the two
  computers. Pointing at a thing shows its name and link in the gap under the
  photo, and a press keeps them there.
- The desk's outlines are drawn by hand over `setup` (`using/_components/desk.tsx`).
  A new desk photo needs new outlines.
- A crowd of small covers, or the things on the desk, is one tab stop, and the
  arrow keys move inside it (`hooks/use-roving.ts`). A press between two goes to
  the nearest, so the small ones don't need 40px each.
- Every section waits for its own source and nothing else. When a source
  doesn't answer, its section isn't there.

### Lettering

```tsx
<Lettering alen="writing" ban="Statements" tilt={-1.5} />
```

Text as a sticker: two faces, front Alen's and back Ban's, which flip with
everything else. Server component.

### PageHeader (`src/components/ui/page-header.tsx`)

The URL read aloud: a small "alen is", then the word that finishes the
sentence in lettering, then a margin note. Ban crosses Alen's word out and
prints his own name for the page.

```tsx
<PageHeader word="working" title="Experience" banTitle="Record" eyebrow="where i've been" sticker={<Sticker … />}>
    One sentence about the page.
</PageHeader>
```

The margin note and the sentence are both optional. If they would say the same
thing, keep one.

### RepeatRing (`src/components/ui/repeat-ring.tsx`)

A cover's die-cut edge starts spinning once a track has played three times in
a row. It is drawn in the palette (one sweep of the accent, then mint and vinyl
stripes from twenty plays), so it is green for Alen and red for Ban. No glow.

### RemoteImage (`src/components/ui/remote-image.tsx`)

Every picture from Last.fm, Deezer, Steam or Xbox. It takes a list of URLs and
tries them in order. When there is no picture, or none of them loads, the box
stays (with its vinyl edge, if it is a sticker) and holds a small grey icon:
headphones for music, a gamepad for games. Never the browser's broken image,
and never a name squeezed into a tile.

### Note

```tsx
<Note arrow="up" arrowSide="above" tilt={-4}>
    me
</Note>
```

A handwritten aside with an arrow drawn to the thing it is about. The arrow
draws itself when the note scrolls into view. Use them sparingly: one or two a
page, always pointing at something.

### PeelWord

A word with a label stuck over it. Peel the label (drag, or tap) and the real
word is underneath. The home page's "person" peels to "alien".

### InkLink (`src/components/ui/link-button.tsx`)

Links in running text: underlined in the accent, and a marker stroke fills in
behind on hover. `richText()` (`src/lib/rich-text.tsx`) turns the CMS's
`[words](url)` into them.

### Nav and footer (`src/app/ClientLayout.tsx`)

The wordmark is lettering, and the nav reads as the address. From 640px the
front page and the main three have links (working, building, writing) with a
marker line under the current one, every other page shows its address, and `/`
opens the command bar.

A phone has the address on every page: "alen.is / building", with the marker
line under the last word. On the front page the word isn't there yet, only the
line. Pressing it opens the command bar, which is the same blank, so it is the
whole menu on a phone and there is no `/` button. A word too long for the row
ends in "…".

"Lights off" is in handwriting (a moon or a sun on a phone). Nothing in the nav
moves unless the visitor did something. On the toy pages that fill the screen
(`/lost`, `/drowning`) and on `/management` the nav and footer are hidden.

The footer says who drew what, each name linked to that friend's own page:
Aneth, Diana and Aarin drew him as an alien, Bilal drew the logo. The list is
`src/data/art-credits.ts` and the names are drawn by `ArtistNames`
(`src/components/artist-names.tsx`). Both people show the same names and
links; Ban only adds what he did to it. `/alien` has no footer, so the note
beside the drawing names its three artists there.

### Command bar (`src/components/ui/command-bar.tsx`)

`/` or ⌘K opens a card that reads "alen is \_\_\_". Typing finishes the sentence,
and the ghost text suggests the rest. The three main pages come first.

Opened from a phone's nav it is a list to look through: the keyboard stays down
until the blank is pressed, and the page they're on is marked. Opened any other
way it is ready to type in.

## Motion

- **Stickers are physical.** Picked up: scale 1.06, a bigger shadow. Put
  down: a spring with a little overshoot (`--ease-slap`).
- **The saucer is one trip, not a pop-in.** Thrown off the page, the alien
  comes back hanging under the saucer from the side it left by, swinging a
  beat behind. The saucer slows to a hover over its spot, turns its beam on,
  lowers it, presses it onto the sheet (a small squash) and leaves the other
  way, speeding up. On `/alien` the same parts run as a round trip. Both are
  `animate()` calls on motion values, so every step can follow the last.
- **Pages arrive** with a 6px rise and fade (`.page-in`, 320ms, CSS, so it
  never waits for hydration).
- **Notes write themselves** when they scroll into view: words fade in, then
  the arrow draws.
- **The takeover** (`switchPersona`, `src/lib/takeover`): the loudest thing on
  the site, and the only place it is allowed to be. The live page is drawn
  onto a canvas (`capture.ts`: the DOM as an SVG, then a WebGL2 texture) and
  the real one changes over underneath.
    - _Letting him out_ (`burst.ts`, 3s): he knocks twice, presses his face
      through the page from behind, it cracks and tears into strips with his
      sticker printed on their backs, and he comes out as a sheet of vinyl that
      bends, turns left, right and at you, then lunges.
      The last frame is `/ban` exactly as it stands, so nothing jumps when the
      canvas goes. His words land after.
    - _Putting him back_ (`slurp.ts`, 3s): the saucer lifts his whole site off
      by the middle, drinks it like a noodle, and he is stuck on the end of it.
      Alen's page is the real one, live underneath. On `/ban` it is the saucer
      you pressed; anywhere else it flies in.
    - A tap, click or key skips to the end. It loads only when somebody
      switches, and drops its resolution on a slow machine rather than frames.
- **The plain switch** is what runs without WebGL2, or when the takeover isn't
  ready to start after 4 seconds: `html.flipping` turns on the flip. Each
  sticker lifts off the sheet, turns over on its Y axis (640ms, ease in-out) and
  settles back down, in `flipOrder`, title first. The faces swap at the edge-on
  moment by `visibility`, not `backface-visibility` (Safari ignores that on
  anything with a filter), so the wrong side never shows. Lettering keeps its
  own side's colours (`--alen-ink`, `--ban-ink` and their vinyl) all the way
  round, and changes size once, at the edge.
- Reduced motion: no flip, no throw, no drawing. Everything is simply there.
- Drag is only for fine pointers. On a phone, a tap is the gesture, except
  for the alien on home: it can be thrown with a finger too.

## Two people

The site has a second person on it. Alen is the default. **Ban** is the other
one: same body, same CV, opposite manners. He is hidden, not lost. He is never
on Alen's home page. All there is of him there is the last letter of "Hi, I'm
Alen" (`LooseCorner`): a corner of it comes up a moment after the page does,
and the back is black and red. Pull it or press it and it goes to `/ban`. So
does `/evil`, which the pages for addresses that don't exist sometimes suggest.

### How it works

- Who is in lives in `localStorage` (`alen-persona`) and on
  `<html data-persona="alen|ban">`, set before first paint by an inline script
  in `<head>` (`src/lib/persona.ts`). No cookie, no server read, so every page
  stays static.
- The door is `/ban` ("Alen is Ban"). `?as=ban` and `?as=alen` on any URL also
  switch, then remove themselves from the address bar. While Ban is in, the
  nav grows an `alen` button that lets Alen back.
- The switch is the takeover above.
- While he is in he does small things to the place. The lights go off, and go
  back to how they were when he does. Turn them on yourself and he turns them
  off once ("no."); ask twice and they stay on. On `/ban` his whole sticker
  turns to face the pointer. On his home page the big sticker's other side is
  him. Leave him in a hidden tab and its title says "I can wait."

### Writing a page for two people

```tsx
import { Persona, OnlyAlen, OnlyBan } from '@/components/persona'
;<p>
    <Persona
        alen="The desk and what's on it. Most of it still works."
        ban="What I do it with. Some of it quit on me."
    />
</p>
```

- **Words go through `<Persona>`.** It renders both and CSS shows one, in
  server and client components, with no flash. Behaviour goes through
  `usePersona()` or `getPersona()` at event time. Never render words from the
  hook.
- The wrappers are `display: contents`. Put `<Persona>` inside the element
  being laid out, not around it. Pass `as="div"` for block content.
- `ban:` and `alen:` are Tailwind variants for one element styled per person.
- CMS content: `asBanExperiences`, `asBanProjects`, `asBanPersonalInfo` in
  `src/lib/ban-content.ts` lay Ban's overlay (`src/data/ban/*.json`) over
  Alen's rows. Ban only changes the telling, never the facts. In his project
  lines `*was*` leans on that word (`stressed` in `src/lib/rich-text.tsx`).
- Metadata and JSON-LD stay Alen's. Crawlers and link previews never meet Ban.

### What Ban looks like

|           | Alen                                     | Ban                                                                         |
| --------- | ---------------------------------------- | --------------------------------------------------------------------------- |
| Sheet     | cool white / night blue                  | warm paper / black                                                          |
| Stickers  | his drawings, white die-cut              | the same drawings reprinted red and black, black die-cut with a red keyline |
| Lettering | Mochiy Pop One, mint with a white border | Dela Gothic One, red with a black border                                    |
| Body      | Gabarito                                 | Archivo                                                                     |
| Notes     | Shantell, green, bouncy                  | Shantell, red, lowercase, flat                                              |
| Corners   | round                                    | nearly square                                                               |
| Mark      | none                                     | a red line through Alen's word                                              |

### The two voices

**Alen.** First person, lowercase labels and titles, plain, a little
self-deprecating. Says what the thing is, then stops. Keeps his own markers
("tho", "cause", "iykyk"). Never sells.

**Ban.** First person, sentence case, full stops. Takes the credit, blames the
hardware, never apologises. Rude about Alen and about things, never about an
employer, a colleague, the reader or any group. Petty and domestic, never
actual harm. No horror words.

The facts never change between them. Every employer, date, product and number
on Ban's side is the true one.

### What Ban calls the pages

| Route        | Alen      | Ban        |
| ------------ | --------- | ---------- |
| `/working`   | working   | Record     |
| `/building`  | building  | Schemes    |
| `/using`     | using     | Weapons    |
| `/listening` | listening | Noise      |
| `/playing`   | playing   | Wins       |
| `/writing`   | writing   | Statements |
| `/coding`    | coding    | Proof      |
| `/meeting`   | meeting   | A word     |
| `/sharing`   | sharing   | Loot       |
| `/lifting`   | lifting   | Training   |
| `/thankful`  | thankful  | Debts      |

### Adjective pages

`alen.is/<word>` is a claim, and they disagree about most of them. Each page
answers with one big lettered verdict and at most one sticker or toy. `/evil`:
Alen says no, and it slips to Ban's "Obviously." now and then; the slip links
to `/ban`. `/ban`: Alen's side is one big sticker of him with a corner coming
up. Drag it or press it and it peels, turns over and is Ban. Ban's side is his
sticker, bigger than there is room for, on a page that is red with the lights
on or off. Black and paper are the only other inks. Both are the pictures the
site already had (`alienme-head-big`), used whole: nobody cuts them up, redraws
them or moves bits of them about. The saucer on it is Alen's, in
Alen's colours, and it takes him away. `/drowning` is the
one where the mechanics change: Ban doesn't drown.

## Words

The writing standard is `.claude/skills/anti-slop-writing/SKILL.md`. It
applies to everything a reader can see, including CMS content and metadata.

- If a sentence could appear unchanged on another engineer's site, it needs a
  specific (a number, a name, an outcome) or it goes.
- No em dashes anywhere.
- No middle dots between facts. Specs take commas, a place takes parentheses
  ("India (remote)"), and a post's date, length and tags get space between
  them.
- Specs are lowercase except names and units, and are left out when the
  product's name already says them.
- No typed arrows on links. The arrow icon only means "opens somewhere else".
- No promotional adjectives: "AI-powered", "superfast", "dynamic",
  "solutions".
- Errors say what happened, with no exclamation mark. Empty states say what
  will be there.
- The jokes stay, and so do Alen's voice markers.

CMS rows live in the database; the JSON in `src/data/` is the source of truth.
After editing the JSON, apply it with a targeted upsert, not
`pnpm cms:seed`, which wipes every table first.

## Don't

- Don't put a border, a card or a shadow around text.
- Don't use more than two stickers on a page (the home page has four, on
  purpose, the adjective toys may have one big one, `/building` is made of
  them, and the pads on `/listening` are one toy).
- Don't use emoji where a sticker would go.
- Don't animate anything the visitor didn't touch, except arrival and notes
  writing themselves.
- Don't use the lettering for body text or for more than one heading per
  screen.
- Don't put stickers between a recruiter and the facts on `/working`.
