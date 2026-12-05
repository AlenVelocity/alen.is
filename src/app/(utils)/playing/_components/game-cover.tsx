'use client'

import { useState } from 'react'
import Image from 'next/image'
import { BeamImage } from '@/components/ui/beam-image'

export interface CoverSource {
    src: string
    /**
     * A landscape picture (Steam's store header). It cannot fill an upright
     * tile without losing most of itself, so it sits across the top with the
     * name set under it.
     */
    wide?: boolean
}

interface GameCoverProps {
    /** Pictures to try, best first. When one fails to load the next is tried. */
    sources: CoverSource[]
    name: string
    sizes: string
    /** Beam the picture in once (the lead game, a game's own page). The wall does not: seventy of those is noise. */
    reveal?: boolean
    priority?: boolean
    /** The name is written right beside it, so the cover says nothing of its own: no alt, no name set on a fallback */
    decorative?: boolean
}

/** The name scales with the tile it is on, from the lead cover down to the backlog pile */
const nameClassName =
    'text-display text-[max(0.6rem,9.5cqw)] leading-[1.12] text-foreground line-clamp-5 [overflow-wrap:anywhere] ban:text-[max(0.7rem,13cqw)]'

/**
 * A game's cover. Steam keeps a vertical capsule at a guessable address for
 * most games; newer ones file their art under a hash and only the store
 * header (if that) can be reached. So this tries each picture in turn and,
 * when none is left, sets the name in type on a flat tile.
 * Must be rendered inside a positioned box that has the cover's shape.
 */
export function GameCover({ sources, name, sizes, reveal, priority, decorative }: GameCoverProps) {
    const [tried, setTried] = useState(0)
    const source = sources[tried]
    const next = () => setTried((n) => n + 1)

    if (!source) {
        if (decorative) return <div aria-hidden="true" className="absolute inset-0 bg-card" />
        return (
            <div
                role="img"
                aria-label={name}
                className="absolute inset-0 flex items-end bg-card p-[8%] [container-type:inline-size]"
            >
                <span aria-hidden="true" className={nameClassName}>
                    {name}
                </span>
            </div>
        )
    }

    const picture = reveal ? (
        <BeamImage
            key={source.src}
            src={source.src}
            alt={decorative ? '' : name}
            sizes={sizes}
            priority={priority}
            className="object-cover"
            onError={next}
        />
    ) : (
        <Image
            key={source.src}
            src={source.src}
            alt={decorative ? '' : name}
            fill
            sizes={sizes}
            priority={priority}
            className="object-cover"
            onError={next}
        />
    )

    // A small decorative cover has no room for a name under a header, so the header fills it
    if (!source.wide || decorative) return picture

    return (
        <div className="absolute inset-0 flex flex-col bg-card [container-type:inline-size]">
            <div className="relative aspect-[460/215] w-full shrink-0 border-b border-border">{picture}</div>
            {/* The picture's alt already says the name */}
            <span aria-hidden="true" className={`${nameClassName} m-[8%]`}>
                {name}
            </span>
        </div>
    )
}
