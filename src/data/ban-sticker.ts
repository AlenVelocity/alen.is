/**
 * The sticker on /ban, which the takeover also uses. The front is the drawing
 * Alen's friends made of him (see art-credits.ts), as they drew it. The back
 * is the same drawing with Alen's eyebrows and red antenna on it, in Ban's
 * print like every other sticker's back. Both are baked by
 * scripts/make-stickers.mjs. Use them whole: nobody redraws, cuts out or
 * recolours their picture.
 */
export const BAN_STICKER = {
    front: '/stickers/alienme-head-big.webp',
    back: '/stickers/ban/alienme-head-big.webp',
    /** Both are square. The back is this many px across, the front half that: he gets shown much bigger */
    size: 2582,
    /** How much of each side is vinyl border, as a fraction of the whole */
    border: 91 / 2582
} as const
