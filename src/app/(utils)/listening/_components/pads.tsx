'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { FiHeadphones } from 'react-icons/fi'
import { RemoteImage } from '@/components/ui/remote-image'
import { wantsStill } from '@/lib/motion-pref'

export interface PadSong {
    name: string
    artist: string
    plays: number
    cover: string | null
    href: string
}

/** Holding a pad this long starts peeling it on its own */
const HOLD_MS = 360
/** The thickest pad, in px. Sheets get thinner before a pad gets taller */
const THICKEST = 58
const SHEET = 0.62
/** Stickers in the air at once, however fast they come off */
const IN_THE_AIR = 12

/**
 * This week's songs as pads of stickers, one sticker for every play. Peel the
 * top one off and it is the same song again, all the way down. Holding keeps
 * peeling, faster and faster. An empty pad fills up again.
 */
export function Pads({ songs }: { songs: PadSong[] }) {
    const most = Math.max(...songs.map((song) => song.plays))
    const sheet = Math.min(SHEET, THICKEST / most)
    return (
        <ul className="pads">
            {songs.map((song) => (
                <Pad key={song.href} song={song} sheet={sheet} />
            ))}
        </ul>
    )
}

function Pad({ song, sheet }: { song: PadSong; sheet: number }) {
    const { plays } = song
    const [left, setLeft] = useState(plays)
    // The real count while a hold is running, ahead of the render
    const count = useRef(plays)
    const pile = useRef<HTMLSpanElement>(null)
    const top = useRef<HTMLSpanElement>(null)
    const hold = useRef(0)
    /** A hold already peeled some, so the click that ends it shouldn't */
    const held = useRef(false)

    const stop = () => window.clearTimeout(hold.current)
    useEffect(() => stop, [])

    const throwOne = () => {
        const [on, face] = [pile.current, top.current]
        if (!on || !face || wantsStill() || on.querySelectorAll('.pad-thrown').length >= IN_THE_AIR) return
        const flying = face.cloneNode(true) as HTMLElement
        flying.classList.add('pad-thrown')
        flying.style.top = `${face.offsetTop}px`
        on.append(flying)
        const side = Math.random() < 0.5 ? -1 : 1
        const turn = side * (14 + Math.random() * 26)
        flying
            .animate(
                [
                    { transform: 'perspective(700px) rotateX(0) rotate(0)', opacity: 1 },
                    {
                        transform: `perspective(700px) translate(${side * 4}%, -16%) rotateX(38deg) rotate(${turn / 4}deg)`,
                        offset: 0.28,
                        easing: 'cubic-bezier(0.4, 0, 0.8, 0.5)'
                    },
                    {
                        transform: `perspective(700px) translate(${side * (40 + Math.random() * 40)}%, 170%) rotate(${turn * 1.6}deg)`,
                        opacity: 1,
                        offset: 0.86
                    },
                    {
                        transform: `perspective(700px) translate(${side * (50 + Math.random() * 40)}%, 215%) rotate(${turn * 2}deg)`,
                        opacity: 0
                    }
                ],
                { duration: 620, easing: 'cubic-bezier(0.2, 0.8, 0.4, 1)' }
            )
            .finished.finally(() => flying.remove())
    }

    /** One sticker off the top, or a new pad when there are none. Says whether there is more to peel */
    const peel = () => {
        if (count.current === 0) {
            count.current = plays
        } else {
            throwOne()
            count.current -= 1
        }
        setLeft(count.current)
        return count.current > 0 && count.current < plays
    }

    const startHold = () => {
        stop()
        held.current = false
        let rounds = 0
        const next = () => {
            held.current = true
            rounds += 1
            if (peel()) hold.current = window.setTimeout(next, Math.max(34, 170 - rounds * 14))
        }
        hold.current = window.setTimeout(next, HOLD_MS)
    }

    return (
        <li className="min-w-0">
            <button
                type="button"
                className="pad"
                data-empty={left === 0}
                aria-label={`${song.name}, a pad of ${plays} stickers`}
                onPointerDown={(event) => event.button === 0 && startHold()}
                onPointerUp={stop}
                onPointerCancel={stop}
                onPointerLeave={stop}
                onContextMenu={(event) => event.preventDefault()}
                onClick={() => {
                    stop()
                    if (!held.current) peel()
                    held.current = false
                }}
            >
                <span
                    ref={pile}
                    className="pad-pile"
                    style={
                        {
                            '--thick': `${Math.max(0, left - 1) * sheet}px`,
                            '--gone': `${(plays - Math.max(1, left)) * sheet}px`
                        } as CSSProperties
                    }
                >
                    <span className="pad-outline" />
                    <span ref={top} className="pad-sheet">
                        <span className="relative block h-full w-full overflow-hidden rounded-[7px] bg-muted">
                            <RemoteImage
                                sources={[song.cover]}
                                alt=""
                                fallback={
                                    <FiHeadphones className="absolute inset-0 m-auto h-1/4 w-1/4 text-muted-foreground" />
                                }
                            />
                        </span>
                    </span>
                    <span className="pad-edge" />
                </span>
            </button>
            <p className="mt-3 text-[0.95rem] leading-snug">
                <Link
                    href={song.href}
                    className="line-clamp-2 font-semibold transition-colors hover:text-[hsl(var(--accent))]"
                >
                    {song.name}
                </Link>
                <span className="data text-muted-foreground">
                    {left === plays
                        ? `${plays} ${plays === 1 ? 'play' : 'plays'}`
                        : left > 0
                          ? `${left} left`
                          : `all ${plays}`}
                </span>
            </p>
        </li>
    )
}
