import { Fragment } from 'react'
import type { Artist } from '@/data/art-credits'
import { cn } from '@/lib/utils'

/**
 * A list of artists as a phrase ("Aneth, Diana and Aarin"), each name a link
 * to their own page. The ::after makes each name a 44px target without
 * moving the line it sits in. Where lines sit close together (a handwritten
 * note), pass a smaller `after:-inset-y-*` so one name doesn't cover the next.
 */
export function ArtistNames({ artists, className }: { artists: readonly Artist[]; className?: string }) {
    return (
        <>
            {artists.map((artist, i) => (
                <Fragment key={artist.name}>
                    {i > 0 && (i === artists.length - 1 ? ' and ' : ', ')}
                    <a
                        href={artist.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                            "ink-link relative after:absolute after:inset-x-0 after:-inset-y-3.5 after:content-['']",
                            className
                        )}
                    >
                        {artist.name}
                    </a>
                </Fragment>
            ))}
        </>
    )
}
