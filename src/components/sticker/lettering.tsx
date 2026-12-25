import type { CSSProperties, ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface LetteringProps {
    /** Alen's words, on the front */
    alen: ReactNode
    /** Ban's words, on the back. Leave out to print the same words on both sides. */
    ban?: ReactNode
    as?: ElementType
    className?: string
    tilt?: number
    flipOrder?: number
    style?: CSSProperties
    /** Laid over the front, in its own pixels (see LooseCorner on the home page) */
    over?: ReactNode
}

/**
 * Words cut out of vinyl: the display face with a thick border and the
 * sticker's shadow (.lettering in globals.css). Two-sided like every
 * sticker, so Ban's takeover turns it over to his line. Server component:
 * both sides are in the HTML and CSS decides which one is up.
 *
 * The side that's down is visibility: hidden, which also takes it out of
 * what screen readers hear, so whichever side is up is the one read out. The
 * back is `hidden` as well, for readers that ignore CSS (see <Persona>);
 * stickers.css shows it while Ban is in or a turn is under way.
 */
export function Lettering({
    alen,
    ban,
    as: Tag = 'span',
    className,
    tilt = 0,
    flipOrder = 0,
    style,
    over
}: LetteringProps) {
    return (
        <Tag className={cn('sticker', className)} style={{ rotate: tilt ? `${tilt}deg` : undefined, ...style }}>
            <span className="sticker-flip" style={{ '--flip-delay': `${flipOrder * 90}ms` } as CSSProperties}>
                <span className="lettering lettering-face" data-side="front" data-as-face="alen">
                    {alen}
                </span>
                <span className="lettering lettering-face" data-side="back" data-nosnippet="" hidden>
                    {ban ?? alen}
                </span>
            </span>
            {over}
        </Tag>
    )
}
