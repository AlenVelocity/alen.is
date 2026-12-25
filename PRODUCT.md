# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two kinds of visit (from the October 2026 inventory of the site, not changed since):

- A recruiter or another engineer at a desk with about five minutes, who lands on `/`, `/working` or `/building` and wants to know what Alen has done.
- A friend on a phone who was sent a link to one page (`/alien`, `/bi`, `/drowning`, `/cool`) and wants the joke to land.

## Product Purpose

Alen Yohannan's personal site. It is his CV, his project list, his writing, and a pile of small toy pages. It works when a stranger can read his work history in twenty seconds on a phone, and when every page feels like the same person made it: the person whose friends draw him as stickers.

## Positioning

- Every address is a sentence: `alen.is/working`, `alen.is/listening`, `alen.is/alien`. Routes are named so the URL reads as a claim about him.
- He says he is a person and is plainly an alien. The site never admits it outright.
- A second person lives on the same site. Ban has the same body and the same CV with the manners removed. He is hidden behind `/ban` and tells the same facts his own way. A stranger can find him: on the home page, a corner of the last letter of Alen's name is coming up.

## Operating Context

- Content pages are read: home, experience, projects, writing, gear, games, music, code.
- Toy pages are played with once: `/alien`, `/drowning`, `/bi`, `/cool`, `/lost`, the human chain.
- Live data comes from Last.fm, Spotify, Steam, Xbox, GitHub and Cal.com, so pages have loading, empty and error states.
- Light and dark both exist for both people.

## Capabilities and Constraints

- Next.js 16 App Router, React 19, Tailwind 3 with CSS variables, Framer Motion, tRPC, Prisma.
- CMS content sits in a production Postgres database with JSON mirrors in `src/data/`. Design work does not change it.
- Who is in (Alen or Ban) is set on `<html data-persona>` before first paint. Words switch through `<Persona>`, looks through tokens in `globals.css`.
- Metadata and structured data always stay Alen's.

## Brand Commitments

December 2026: Alen rejected the second redesign ("no this is not it") and
handed over full creative control. The site is now a sheet of stickers made
from his own pictures (see DESIGN.md). What carried over from the 22 November
2026 list, and what changed:

- Green stays Alen's colour, now the mint of his old sticker logo. No second
  hue on his side.
- The saucer stays, as his own sticker art: it brings back a thrown sticker on
  the home page and picks up the alien on /alien. The saucer in the nav, the
  abduction page change and images beaming in are gone.
- Ban keeps his red. His amber stays only as the "live" signal.
- No background grid lines.
- Alen's side reads as alien through his own art, not through a terminal,
  Matrix or deep-sea look.
- The site keeps its personality: the jokes, the toy pages, Ban.

Standing from earlier work:

- Nothing in the nav moves unless the visitor did something.
- No stat chips, counters or HUD readouts.
- No border and shadow around text. Shadows belong to stickers.
- Voice: Alen is lowercase, plain and deadpan. Ban is sentence case, blunt and pleased with himself. Everyday words for both, no em dashes.

## Evidence on Hand

- Real work history, projects (with stars and source links), two blog posts, gear list, live listening and gaming data.
- His own sticker art in `public/`, baked into die-cut stickers in `public/stickers/` by `scripts/make-stickers.mjs`: the otter that is him, the watermelon alien, the saucer, his old logo, his desk. Friends drew some of it and are credited by name in the footer: Aneth, Diana and Aarin drew him as an alien, Bilal drew the logo.
- A handwriting signature font (`public/fonts/Better Signature Font`).
- Hand-drawn creature sprites for `/drowning`.

## Product Principles

1. The facts are the same for everyone. Alen and Ban only differ in how they tell them.
2. The professional pages get read first and fast. Personality never costs a recruiter their twenty seconds.
3. One surprise per page, and it answers something the visitor did.
4. The jokes stay.
