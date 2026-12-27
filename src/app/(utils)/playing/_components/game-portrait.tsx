'use client'

import { useState } from 'react'
import Image from 'next/image'
import { GiGamepad } from 'react-icons/gi'

interface GamePortraitProps {
    /** Steam's vertical library capsule (300x450) */
    portraitSrc: string
    /** The landscape store header, used to build a tile when there is no capsule */
    headerSrc: string
    name: string
}

/**
 * A Steam library tile. When the vertical capsule doesn't load, it does what
 * Steam's own library does for a game without one: the landscape header on a
 * dark tile with the name under it. When the header fails too, a gamepad: the
 * name is already written next to every tile, and it doesn't fit inside one.
 * Must be rendered inside a positioned 2:3 container.
 */
export function GamePortrait({ portraitSrc, headerSrc, name }: GamePortraitProps) {
    const [stage, setStage] = useState<'portrait' | 'header' | 'none'>('portrait')

    if (stage === 'portrait') {
        return <Image src={portraitSrc} alt={name} fill className="object-cover" onError={() => setStage('header')} />
    }

    if (stage === 'header') {
        return (
            <div className="absolute inset-0 bg-muted/60">
                {/* The same art, blurred, so the tile isn't a flat slab behind the letterboxed header */}
                <Image
                    src={headerSrc}
                    alt=""
                    aria-hidden="true"
                    fill
                    className="object-cover scale-125 blur-md opacity-40"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2">
                    <div className="relative w-full aspect-[460/215] overflow-hidden rounded-[4px] ban:rounded-none">
                        <Image
                            src={headerSrc}
                            alt={name}
                            fill
                            className="object-cover"
                            onError={() => setStage('none')}
                        />
                    </div>
                    <p className="display text-[0.7rem] leading-tight text-center text-foreground/90 line-clamp-3">
                        {name}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div role="img" aria-label={name} className="absolute inset-0">
            <GiGamepad className="absolute inset-0 m-auto w-1/4 h-1/4 text-muted-foreground" />
        </div>
    )
}
