import { NextRequest } from 'next/server'
import { renderOgImage, type OgKind } from '@/lib/og'
import { ALL_PAGE_SLUGS, ADJECTIVE_SLUGS, PROFESSIONAL_SLUGS } from '@/lib/routes'

// Dynamic OG card: adjectives ask ("alen is cool?"), professional pages
// declare ("alen is building!"), other real pages state it plainly. Any other
// word gets the generic "alen is …?" card and is never drawn: anyone can ask
// this endpoint for any word, and a card is easy to screenshot.
export function GET(request: NextRequest) {
    if (request.nextUrl.searchParams.get('card') === 'unconfirmed') return renderOgImage(undefined, 'unconfirmed')

    // Some crawlers repeat the query when they follow a redirect, so links
    // shared before the address was fixed ask for "writing?is=writing".
    // Only the part before a second "?" is the word.
    const raw = (request.nextUrl.searchParams.get('is') ?? '').split('?')[0]
    const word = raw
        .replace(/[^a-z0-9 .-]/gi, '')
        .slice(0, 20)
        .toLowerCase()
        .trim()
    if (!word) return renderOgImage()

    const kind: OgKind = ADJECTIVE_SLUGS.has(word)
        ? 'adjective'
        : PROFESSIONAL_SLUGS.has(word)
          ? 'professional'
          : ALL_PAGE_SLUGS.has(word)
            ? 'page'
            : 'unconfirmed'

    return renderOgImage(word, kind)
}
