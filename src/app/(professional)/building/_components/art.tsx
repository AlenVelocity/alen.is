import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

/**
 * The project stickers, baked by `node scripts/make-stickers.mjs projects`.
 * Sizes are the pixel sizes of Alen's files, so nothing moves while they load.
 */
export const ART = {
    'meow-cloud': { w: 1308, h: 541 },
    'meow-cat': { w: 398, h: 347 },
    'meow-tv': { w: 814, h: 595 },
    'meow-box': { w: 625, h: 571 },
    'fling-pocket': { w: 1126, h: 378 },
    'fling-csv': { w: 402, h: 440 },
    'fling-pdf': { w: 402, h: 440 },
    'fling-wave': { w: 402, h: 440 },
    'fling-vinyl': { w: 402, h: 440 },
    'fling-film': { w: 402, h: 440 },
    loop: { w: 785, h: 365 },
    wand: { w: 963, h: 470 },
    cube: { w: 572, h: 581 },
    valdle: { w: 464, h: 272 },
    infinity: { w: 464, h: 266 },
    'wa-sticker-formatter': { w: 464, h: 266 },
    kalidokit: { w: 464, h: 266 },
    'whatsapp-botto': { w: 464, h: 266 },
    t2chat: { w: 464, h: 255 }
} as const

export type ArtName = keyof typeof ART

interface PrintProps {
    name: ArtName
    className?: string
    style?: CSSProperties
    /** Order in the takeover: lower turns over first */
    flipOrder?: number
    /** Above the fold: load it with the page */
    priority?: boolean
    /** Not on show yet: load it, but after everything else */
    late?: boolean
}

/** One picture with two sides, Alen's and Ban's. What it does is up to the toy it is part of. */
export function Print({ name, className, style, flipOrder = 0, priority, late }: PrintProps) {
    const { w, h } = ART[name]
    const face = {
        width: w,
        height: h,
        alt: '',
        draggable: false,
        loading: priority || late ? ('eager' as const) : ('lazy' as const),
        decoding: 'async' as const
    }
    return (
        <span className={cn('sticker print', className)} style={style}>
            <span className="sticker-flip" style={{ '--flip-delay': `${flipOrder * 90}ms` } as CSSProperties}>
                <img
                    {...face}
                    className="sticker-face"
                    data-side="front"
                    src={`/stickers/projects/${name}.webp`}
                    fetchPriority={late ? 'low' : undefined}
                />
                <img
                    {...face}
                    className="sticker-face"
                    data-side="back"
                    src={`/stickers/ban/projects/${name}.webp`}
                    fetchPriority="low"
                />
            </span>
        </span>
    )
}
