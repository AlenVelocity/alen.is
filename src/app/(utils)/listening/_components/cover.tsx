import { FiHeadphones } from 'react-icons/fi'
import { RemoteImage } from '@/components/ui/remote-image'
import { RepeatRing } from '@/components/ui/repeat-ring'
import { RING_FROM } from '@/lib/streak'
import { cn } from '@/lib/utils'

interface CoverProps {
    /** The cover's URLs, best first */
    sources: (string | null | undefined)[]
    alt: string
    /** Plays in a row. From RING_FROM the die-cut edge becomes the spinning ring */
    frequency: number
    gradient: string
    /** Width classes for the cover, e.g. "w-28 sm:w-40" */
    className?: string
    priority?: boolean
}

/**
 * Album art as a sticker: a die-cut edge in the vinyl colour, the sticker
 * shadow and a small tilt that straightens when the row is hovered. It is
 * the one picture on the page that gets this, so it carries the colour.
 *
 * Once a track is on repeat, the die-cut edge is swapped for the spinning
 * ring, so the streak shows on the cover itself and not in a frame around it.
 */
export function Cover({ sources, alt, frequency, gradient, className, priority }: CoverProps) {
    const onRepeat = frequency >= RING_FROM
    const art = (
        <RemoteImage
            sources={sources}
            alt={alt}
            priority={priority}
            // No art from Last.fm, or it didn't load: the edge stays, with headphones where the picture would be
            fallback={
                <FiHeadphones
                    className="absolute inset-0 m-auto w-1/4 h-1/4 text-muted-foreground"
                    aria-hidden="true"
                />
            }
        />
    )

    return (
        <span
            className={cn(
                'block shrink-0 -rotate-3 group-hover:-rotate-1 transition-transform duration-300 [filter:var(--sticker-shadow)]',
                className
            )}
        >
            {onRepeat ? (
                <RepeatRing
                    frequency={frequency}
                    gradient={gradient}
                    thickness={4}
                    rounded="rounded-[14px] ban:rounded-[5px]"
                >
                    <span className="relative block aspect-square rounded-[10px] ban:rounded-[2px] overflow-hidden bg-muted reprint">
                        {art}
                    </span>
                </RepeatRing>
            ) : (
                <span className="relative block aspect-square rounded-[10px] ban:rounded-[2px] overflow-hidden bg-muted outline outline-[4px] outline-[hsl(var(--vinyl))]">
                    <span className="reprint absolute inset-0">{art}</span>
                </span>
            )}
        </span>
    )
}

/**
 * Where the cover goes when there is nothing to put there: the dashed outline
 * a sticker leaves on the sheet when it has been peeled off.
 */
export function EmptyCover({ className }: { className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative block shrink-0 aspect-square -rotate-3 rounded-[10px] ban:rounded-[2px] border-2 border-dashed border-muted-foreground/40',
                className
            )}
        >
            <FiHeadphones className="absolute inset-0 m-auto w-1/4 h-1/4 text-muted-foreground/50" />
        </span>
    )
}
