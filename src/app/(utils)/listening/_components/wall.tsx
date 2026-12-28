'use client'

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import Link from 'next/link'
import { RemoteImage } from '@/components/ui/remote-image'
import { usePersona } from '@/hooks/use-persona'
import { useRoving } from '@/hooks/use-roving'

export interface WallSong {
    name: string
    artist: string
    cover: string | null
    href: string
}

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

/** The same small disorder every time, so the server and the browser agree on it */
const jitter = (seed: number) => {
    const x = Math.sin(seed * 127.1) * 43758.5453
    return x - Math.floor(x)
}

/** The first letter or number in a name, for a song nobody has a cover for */
const initial = (name: string) => name.match(/[\p{L}\p{N}]/u)?.[0] ?? '?'

/**
 * Every play in the window, newest first, as covers on a wall. Press one and
 * every time it was played stands up. Ban knocks the rest off.
 */
export function Wall({ songs, plays, rest }: { songs: WallSong[]; plays: number[]; rest: string }) {
    const persona = usePersona()
    const [picked, setPicked] = useState<number | null>(null)
    const wall = useRef<HTMLDivElement>(null)

    const perRow = () => (wall.current ? getComputedStyle(wall.current).gridTemplateColumns.split(' ').length : 1)
    const { item, onKeyDown, setActive, buttons } = useRoving(plays.length, perRow)

    useEffect(() => setPicked(null), [persona])

    const press = (index: number) => {
        setActive(index)
        const song = plays[index]
        // Once Ban has cleared the wall, any press puts it all back
        setPicked((now) => (now === song || (now !== null && persona === 'ban') ? null : song))
    }

    /** The covers are small and there are gaps between them: a miss goes to the nearest */
    const pressNearest = (event: MouseEvent) => {
        const [nearest] = buttons.current
            .map((button, index) => {
                const box = button?.getBoundingClientRect()
                if (!box) return { index, away: Infinity }
                const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
                return { index, away: Math.hypot(event.clientX - x, event.clientY - y) }
            })
            .sort((a, b) => a.away - b.away)
        if (nearest) press(nearest.index)
    }

    const song = picked === null ? null : songs[picked]
    const count = picked === null ? 0 : plays.filter((play) => play === picked).length
    let standing = 0

    return (
        <>
            <div className="wall-name" role="status">
                {song ? (
                    <>
                        <p className="display truncate text-[1.1rem] leading-[1.4]">
                            <Link href={song.href} className="transition-colors hover:text-[hsl(var(--accent))]">
                                {song.name}
                            </Link>
                        </p>
                        <p className="data truncate text-[0.95rem] text-muted-foreground">
                            {song.artist}, {times(count)}
                        </p>
                    </>
                ) : (
                    <p className="data text-[0.95rem] text-muted-foreground">{rest}</p>
                )}
            </div>
            <div
                ref={wall}
                className="wall"
                role="group"
                aria-label="Covers of the last songs played, newest first"
                data-picked={picked !== null}
                onClick={pressNearest}
                onKeyDown={onKeyDown}
            >
                {plays.map((play, index) => {
                    const { name, artist, cover } = songs[play]
                    const up = play === picked
                    const style = {
                        '--lean': `${((jitter(index) - 0.5) * 16).toFixed(1)}deg`,
                        '--spin': `${((jitter(index + 0.3) - 0.5) * 220).toFixed(0)}deg`,
                        '--fall': `${(420 + jitter(index + 0.6) * 320).toFixed(0)}ms`,
                        // They stand up one after another, and fall in no order at all
                        '--wait': `${up ? standing++ * 28 : (jitter(index + 0.9) * 140).toFixed(0)}ms`
                    } as CSSProperties
                    return (
                        <button
                            key={index}
                            type="button"
                            {...item(index)}
                            className="wall-cover"
                            data-up={up}
                            aria-pressed={up}
                            aria-label={`${name}, ${artist}`}
                            style={style}
                            onClick={(event) => {
                                event.stopPropagation()
                                press(index)
                            }}
                        >
                            <span className="reprint absolute inset-0">
                                <RemoteImage
                                    sources={[cover]}
                                    alt=""
                                    fallback={
                                        <span className="display absolute inset-0 grid place-items-center bg-muted text-[0.7rem] text-muted-foreground">
                                            {initial(name)}
                                        </span>
                                    }
                                />
                            </span>
                        </button>
                    )
                })}
            </div>
        </>
    )
}
