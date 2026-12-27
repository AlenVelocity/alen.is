'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'

interface RemoteImageProps {
    /** Where the picture can be found, best first. Empty entries are skipped */
    sources: (string | null | undefined)[]
    alt: string
    /** What goes in the box when there is no picture, or none of them loaded */
    fallback: ReactNode
    priority?: boolean
}

/**
 * A picture from another site (Last.fm, Deezer, Steam, Xbox), filling the
 * positioned box it is put in. Each source is tried in turn, and when they
 * have all failed the box gets `fallback`, so nobody ever sees the browser's
 * broken-image icon.
 *
 * Nothing here is resized on the way (see `images` in next.config.mjs), so
 * pass URLs that are already about the right size.
 */
export function RemoteImage({ sources, alt, fallback, priority }: RemoteImageProps) {
    // Kept by URL, not by position, so a new track in the same box starts fresh
    const [failed, setFailed] = useState<string[]>([])
    const src = sources.find((source) => source && !failed.includes(source))

    if (!src) return <>{fallback}</>

    return (
        <Image
            key={src}
            src={src}
            alt={alt}
            fill
            priority={priority}
            className="object-cover"
            onError={() => setFailed((urls) => [...urls, src])}
        />
    )
}
