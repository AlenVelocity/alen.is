import Image from 'next/image'
import { AlienGlyph, glyphIndex } from '@/components/ui/alien-script'
import { BeamImage } from '@/components/ui/beam-image'
import { RING_FROM } from '@/lib/streak'
import { cn } from '@/lib/utils'

/** Sleeves that pile up behind a cover at most. The count beside it says the rest */
const MAX_PILE = 4

/**
 * How many sleeves a streak puts behind the cover: none until the track is on
 * repeat, then one for each time it came round before this one.
 */
export function pileFor(frequency: number): number {
    return frequency >= RING_FROM ? Math.min(frequency - 1, MAX_PILE) : 0
}

interface CoverProps {
    src?: string | null
    /** Stands in for a missing picture, written in his script. Usually the track or the artist */
    name: string
    /** Leave empty when the name is printed right beside it */
    alt?: string
    /** The box: width and height classes */
    className?: string
    sizes: string
    /** The large ones arrive with the site's image reveal; the small repeated ones just load */
    reveal?: boolean
    priority?: boolean
    /** From pileFor(): the same sleeve again behind this one, once per repeat */
    pile?: number
    /** How far each sleeve in the pile sits from the one in front, in px */
    step?: number
}

/**
 * Album art or an artist's picture, flat and square. Without a picture the
 * tile holds the start of the name in Alen's script instead of an icon.
 *
 * A track on repeat gets the same sleeve piled up behind it, drawn as
 * outlines in the signal colour (it only happens while the track is playing).
 * This replaces the spinning ring: the pile says "again" without moving. The
 * pile is drawn inside the box, with the front sleeve that much smaller, so a
 * cover takes the same room on the page whether or not it has one.
 */
export function Cover({ src, name, alt = '', className, sizes, reveal, priority, pile = 0, step = 4 }: CoverProps) {
    const glyphs = [...name.replace(/\s+/g, '')].slice(0, 3)
    // The front sleeve, and each one behind it, is the box less the room the pile takes
    const inset = pile * step

    return (
        <div className={cn('relative shrink-0', className)}>
            {[...Array(pile)].map((_, i) => (
                <span
                    key={i}
                    className="absolute left-0 top-0 rounded-sm border border-signal"
                    style={{
                        right: inset,
                        bottom: inset,
                        transform: `translate(${(pile - i) * step}px, ${(pile - i) * step}px)`,
                        // Further back, fainter: depth without a shadow
                        opacity: 1 - (pile - i - 1) * 0.2
                    }}
                    aria-hidden="true"
                />
            ))}
            <div
                className="absolute left-0 top-0 overflow-hidden rounded-sm bg-muted"
                style={{ right: inset, bottom: inset }}
            >
                {src ? (
                    reveal ? (
                        <BeamImage src={src} alt={alt} sizes={sizes} className="object-cover" priority={priority} />
                    ) : (
                        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
                    )
                ) : (
                    <span
                        className="absolute inset-0 flex items-center justify-center gap-[5%]"
                        style={{ color: 'var(--orig-rest)' }}
                        aria-hidden="true"
                    >
                        {glyphs.map((char, i) => (
                            <AlienGlyph key={i} index={glyphIndex(char, i)} className="w-[19%]" />
                        ))}
                    </span>
                )}
            </div>
        </div>
    )
}
