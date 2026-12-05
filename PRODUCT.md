# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two kinds of visit (from the October 2026 inventory of the site, not changed since):

- A recruiter or another engineer at a desk with about five minutes, who lands on `/`, `/working` or `/building` and wants to know what Alen has done.
- A friend on a phone who was sent a link to one page (`/alien`, `/bi`, `/drowning`, `/cool`) and wants the joke to land.

## Product Purpose

Alen Yohannan's personal site. It is his CV, his project list, his writing, and a pile of small toy pages. It works when a stranger can read his work history in twenty seconds on a phone, and when every page feels like the same person made it.

## Positioning

- Every address is a sentence: `alen.is/working`, `alen.is/listening`, `alen.is/alien`. Routes are named so the URL reads as a claim about him.
- He says he is a person and is plainly an alien. The site never admits it outright.
- A second person lives on the same site. Ban has the same body and the same CV with the manners removed. He is hidden behind `/ban` and tells the same facts his own way.

## Operating Context

- Content pages are read: home, experience, projects, writing, gear, games, music, code.
- Toy pages are played with once: `/alien`, `/drowning`, `/bi`, `/cool`, `/lost`, the human chain. A missing address gets its own 404 page, which links to `/lost`.
- Live data comes from Last.fm, Spotify, Steam, Xbox, GitHub and Cal.com, so pages have loading, empty and error states.
- Light and dark both exist for both people.

## Capabilities and Constraints

- Next.js 16 App Router, React 19, Tailwind 3 with CSS variables, Framer Motion, tRPC, Prisma.
- CMS content sits in a production Postgres database with JSON mirrors in `src/data/`. Design work does not change it.
- Who is in (Alen or Ban) is set on `<html data-persona>` before first paint. Words switch through `<Persona>`, looks through tokens in `src/app/globals.css` and Ban's paste-up in `src/styles/ban.css`.
- Metadata and structured data always stay Alen's.

## Brand Commitments

Confirmed by Alen on 5 December 2026, when he rejected the 22 November "bioluminescent" look as "soulless" and "generic and sloppy" and approved the redesign described in `DESIGN.md`:

- The site is minimal, but it has things going on. Its personality is visible on a still page, not only on arrival or on hover.
- Alen's side reads as alien, not as a terminal or the Matrix, and not as glowing deep water. The alien is in his own drawn script, printed beside the English as "the original".
- The saucer stays, as one flat drawing: in the nav, on the home page with the links in its beam, and carrying pages away on a page change.
- Green stays Alen's colour and his only one. (A pink accent was tried and removed on 11 November 2026. Yellow and orange on `/playing` and brand colours on `/building` were removed on 5 December 2026.)
- Ban's look is a hostile takeover: Alen's layouts drained grey with Ban's paper, tape, marker and spray on top, and Alen's version visible under a peeled corner. He keeps his red, and amber for warnings.
- Display type is Unbounded for Alen and condensed Archivo for Ban.
- The home page and `/working` keep their layouts. Every other page may have its own.

Standing from earlier work:

- Nothing in the nav moves unless the visitor did something.
- No stat chips, counters, meters or HUD readouts.
- A cleaner restyle with nothing going on was built and reverted on 14 November 2026 because it "takes away the soul". Minimal is fine; empty is not.
- Voice: Alen is lowercase, plain and deadpan. Ban is sentence case, blunt and pleased with himself. Everyday words for both, no em dashes.

## Evidence on Hand

- Real work history, projects (with stars and source links), two blog posts, gear list, live listening and gaming data.
- A handwriting signature font (`public/fonts/Better Signature Font`).
- Saucer artwork (`src/components/ui/saucer.tsx`) and his 16-glyph script (`src/components/ui/alien-script.tsx`).
- Hand-drawn creature sprites for `/drowning`.

## Product Principles

1. The facts are the same for everyone. Alen and Ban only differ in how they tell them.
2. The professional pages get read first and fast. Personality never costs a recruiter their twenty seconds.
3. One surprise per page, and it answers something the visitor did. What makes a page his is there before anything moves.
4. The jokes stay.
