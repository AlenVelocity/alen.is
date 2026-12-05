import type { ReactNode } from 'react'
import Link from 'next/link'
import { FiCheck } from 'react-icons/fi'
import { Persona } from '@/components/persona'
import { GameCover, type CoverSource } from './game-cover'

interface CoverTileProps {
    href: string
    name: string
    sources: CoverSource[]
    sizes: string
    /** Xbox art is square; Steam's capsule is upright */
    square?: boolean
    /** One short line under the cover: the hours, the score */
    caption?: ReactNode
    /** Every achievement earned. A flat corner mark on the cover, and the words under it. */
    finished?: boolean
}

/**
 * One cover on the wall. The cover is the link to the game's page. Its name
 * comes up along the bottom edge on hover and on keyboard focus; nothing is
 * kept behind that, since the art, the alt text and the game's page all say it.
 * Goes inside a <ul>.
 */
export function CoverTile({ href, name, sources, sizes, square, caption, finished }: CoverTileProps) {
    return (
        <li className="min-w-0">
            <Link href={href} className="group block transition-[scale] duration-150 active:[scale:0.98]">
                <div
                    className={`relative overflow-hidden rounded-sm border border-border bg-card transition-colors duration-150 group-hover:border-accent group-focus-visible:border-accent ${square ? 'aspect-square' : 'aspect-[2/3]'}`}
                >
                    <GameCover sources={sources} name={name} sizes={sizes} />
                    {finished && (
                        <span
                            aria-hidden="true"
                            className="absolute left-0 top-0 flex h-5 w-5 items-center justify-center bg-accent text-accent-foreground"
                        >
                            <FiCheck className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                    )}
                    <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 line-clamp-3 border-t border-border bg-background px-1.5 py-1 text-[0.7rem] leading-tight text-foreground opacity-0 transition-opacity duration-150 [overflow-wrap:anywhere] group-focus-visible:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
                    >
                        {name}
                    </span>
                </div>
                {caption && <span className="mono-label mt-1.5 block truncate text-muted-foreground">{caption}</span>}
                {finished && (
                    <span className="mono-label block truncate text-foreground">
                        <Persona alen="all achievements" ban="All achievements" />
                    </span>
                )}
            </Link>
        </li>
    )
}
