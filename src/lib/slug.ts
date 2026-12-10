/**
 * alen.is/<anything>: what the catch-all page (app/(adjectives)/[slug]) does
 * with an address that isn't a page. Shared by that page, the nav (which
 * shows the address as crumbs) and the command bar, so it stays free of
 * anything server-only. The blocklist lives in slug-blocklist.ts and is
 * only ever read on the server.
 */

/**
 * Every real top-level segment, so the client can tell a page from a guess
 * without asking. Next itself never needs this (a real route always wins over
 * [slug]); the nav and the footer do. Add new pages here.
 */
export const TOP_LEVEL_SEGMENTS = new Set([
    // (adjectives)
    'alien',
    'angry',
    'ban',
    'bi',
    'cool',
    'definitely-human',
    'drowning',
    'evil',
    'gay',
    'human',
    'mad',
    'pan',
    'straight',
    'thinking',
    // (professional)
    'building',
    'experience',
    'working',
    // (utils)
    'coding',
    'lifting',
    'listening',
    'lost',
    'meeting',
    'playing',
    'sharing',
    'thankful',
    'using',
    'writing',
    // the rest
    'management',
    'blogging',
    'opengraph-image'
])

/**
 * Not pages, and not guesses either: these keep their 404. `api` has no page
 * of its own, and the folders in public/ only hold files.
 */
const RESERVED = new Set(['api', 'fonts', 'gear', 'icons', 'images', 'projects', 'pusheen', 'screenshots', 'stickers'])

/** Longer than this and the word isn't shown, just the generic page */
export const MAX_SLUG = 30

/** What one path segment is: a real page, something that should 404, or a guess */
export function segmentKind(segment: string): 'page' | 'reserved' | 'guess' {
    const s = segment.toLowerCase()
    if (TOP_LEVEL_SEGMENTS.has(s)) return 'page'
    // A file that isn't there (favicon.png, wp-login.php), or Next's own paths
    if (RESERVED.has(s) || s.includes('.') || s.startsWith('_')) return 'reserved'
    return 'guess'
}

/** A single-segment address that the catch-all page answers */
export function isGuessPath(pathname: string): boolean {
    const parts = pathname.split('/').filter(Boolean)
    return parts.length === 1 && segmentKind(safeDecode(parts[0])) === 'guess'
}

export function safeDecode(part: string): string {
    try {
        return decodeURIComponent(part)
    } catch {
        return part
    }
}

/**
 * The guess, cleaned: lowercase, hyphens collapsed and trimmed. Null when
 * what's left isn't plain a-z, 0-9 and hyphens, or is too long: those get
 * the generic page and the word is never shown.
 */
export function cleanSlug(segment: string): string | null {
    const s = safeDecode(segment)
        .toLowerCase()
        .replace(/-{2,}/g, '-')
        .replace(/^-+|-+$/g, '')
    if (!s || s.length > MAX_SLUG || !/^[a-z0-9-]+$/.test(s)) return null
    return s
}

/**
 * FNV-1a, then murmur3's finaliser: the same address always gets the same
 * answer, and short words still spread evenly over ten answers (FNV alone
 * leaves its low bits lumpy, and `% 10` only looks at those).
 */
export function slugHash(s: string): number {
    let h = 0x811c9dc5
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 0x01000193)
    }
    h ^= h >>> 16
    h = Math.imul(h, 0x85ebca6b)
    h ^= h >>> 13
    h = Math.imul(h, 0xc2b2ae35)
    h ^= h >>> 16
    return h >>> 0
}

/**
 * What the command bar sends you to for a word it doesn't know: whatever was
 * typed, as one path segment, so it always reaches the catch-all page.
 * "sleepy?" is typed the way the site asks, so the question mark goes.
 */
export function typedToPath(typed: string): string | null {
    const word = typed
        .trim()
        .replace(/[\s?!.]+$/, '')
        .replace(/\s+/g, '-')
    return word ? `/${encodeURIComponent(word)}` : null
}
