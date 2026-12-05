/**
 * Every sticker on the sheet. The files are baked from Alen's own pictures by
 * scripts/make-stickers.mjs: /stickers/<name>.webp is Alen's side,
 * /stickers/ban/<name>.webp is Ban's reprint on the back. Sizes are the baked
 * files' pixel sizes, so the aspect ratio is known before they load.
 */
export const STICKERS = {
    aliensheen: { w: 419, h: 484, alt: 'a cat-shaped watermelon with alien antennae' },
    ufosheens: { w: 585, h: 301, alt: 'three cats flying a saucer' },
    pusheen: { w: 400, h: 259, alt: 'a round grey cat' },
    naho: { w: 284, h: 402, alt: 'a small plush in a blue suit' },
    // Drawn by Bilal
    logo: { w: 661, h: 411, alt: 'the old "Alen Velocity" logo, with katakana and a TS badge' },
    rakko: { w: 558, h: 558, alt: 'Alen drawn as a round sea otter with curly hair and glasses' },
    rinu: { w: 494, h: 494, alt: 'a red-haired anime character in sunglasses' },
    bicat: { w: 594, h: 478, alt: 'a news screenshot of a cat painted in the bi flag' },
    setup: {
        w: 1446,
        h: 1046,
        alt: "Alen's desk at night: two monitors, a laptop, a glass PC case and posters on the wall"
    },
    shelf: {
        w: 1038,
        h: 788,
        alt: "Alen's shelf: Final Fantasy VII and Persona 5 figures, a Flareon, two Miffys and a Vincent Valentine plush, stood on the boxes of his IEMs"
    },
    // Drawn by Aneth, Diana and Aarin for his birthday (credited in the footer, see data/art-credits.ts)
    alienme: {
        w: 563,
        h: 594,
        alt: 'Alen drawn as a green alien with antennae, glasses and a moustache, sticking his tongue out'
    },
    'alienme-head': { w: 430, h: 430, alt: "Alen's head drawn as a startled green alien with antennae and glasses" }
} as const

export type StickerName = keyof typeof STICKERS

/** Who a sticker belongs to, the way a sticker pack records it */
export const PACK = {
    alen: { pack: 'alen.is', author: 'alen' },
    ban: { pack: 'ban.is (seized)', author: 'ban' }
} as const
