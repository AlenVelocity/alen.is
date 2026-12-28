'use client'

import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type CSSProperties,
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode
} from 'react'
import Link from 'next/link'
import { GiGamepad } from 'react-icons/gi'
import { RemoteImage } from '@/components/ui/remote-image'
import { usePersona } from '@/hooks/use-persona'
import { useRoving } from '@/hooks/use-roving'
import { wantsStill } from '@/lib/motion-pref'

export interface ScaleGame {
    name: string
    href: string
    /** "54.4 hrs", or what to say when there are none */
    label: ReactNode
    /** Width next to the most played game, 0 to 1, so that the areas are the hours */
    k: number
    /** Covers, best first, already at about the size this one is shown */
    art: (string | null)[]
    /** Covers for when it comes up close */
    big: (string | null)[]
}

interface ToScaleProps {
    /** Ranked by hours. The first is the case */
    played: ScaleGame[]
    unplayed: ScaleGame[]
    rest: ReactNode
    /** What there is to say about the backlog, once the case has been opened or slammed */
    backlog: ReactNode
}

/** How far off a small cover a press can land and still count, in px. Some of them are two pixels wide */
const REACH = 26
/** A second press this soon after the first was meant for the first */
const DOUBLE_MS = 350

const Cover = ({ sources, priority }: { sources: (string | null)[]; priority?: boolean }) => (
    <RemoteImage
        sources={sources}
        alt=""
        priority={priority}
        fallback={<GiGamepad className="absolute inset-0 m-auto h-1/4 w-1/4 text-muted-foreground" />}
    />
)

/** How far a point is from a box, 0 inside it */
const awayFrom = (box: DOMRect, x: number, y: number) =>
    Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom))

/** A cover that has been picked up: where it came from and where it went */
interface Lifted {
    game: ScaleGame
    width: number
    from: string
    to: string
    at: number
}

/**
 * Every game he has played, sized by its hours, so one of them is the whole
 * page. That one is a case. The games he never started are inside it. The
 * others come up close when pressed. Ban doesn't let anybody see inside.
 */
export function ToScale({ played, unplayed, rest, backlog }: ToScaleProps) {
    const [top, ...others] = played
    const persona = usePersona()
    const [open, setOpen] = useState(false)
    const [slammed, setSlammed] = useState(false)
    const [lifted, setLifted] = useState<Lifted | null>(null)
    /** The covers inside are asked for last, once the ones that can be seen have had their turn */
    const [stocked, setStocked] = useState(false)
    const field = useRef<HTMLDivElement>(null)
    const box = useRef<HTMLDivElement>(null)
    const door = useRef<HTMLDivElement>(null)
    const up = useRef<HTMLAnchorElement>(null)
    const busy = useRef(false)

    const columns = Math.ceil(Math.sqrt(unplayed.length))
    const small = useRoving(others.length)
    const inside = useRoving(unplayed.length, () => columns)

    /** The one that's up goes back to its place. A copy does the going, so the next can come up at once */
    const putDown = () => {
        const node = up.current
        if (node && lifted && !wantsStill()) {
            const leaving = node.cloneNode(true) as HTMLElement
            leaving.style.pointerEvents = 'none'
            field.current?.append(leaving)
            leaving
                .animate([{ transform: lifted.to }, { transform: lifted.from }], {
                    duration: 200,
                    easing: 'cubic-bezier(0.4, 0, 0.6, 1)',
                    fill: 'forwards'
                })
                .finished.finally(() => leaving.remove())
        }
        setLifted(null)
    }

    const pickUp = (from: Element, game: ScaleGame) => {
        if (!field.current) return
        putDown()
        setSlammed(false)
        const [around, start] = [field.current.getBoundingClientRect(), from.getBoundingClientRect()]
        const width = Math.min(168, around.width * 0.46)
        const keepIn = (at: number, most: number) => Math.max(0, Math.min(most, at))
        const [left, y] = [start.left - around.left, start.top - around.top]
        const x = keepIn(left + (start.width - width) / 2, around.width - width)
        const lean = (game.name.length % 7) - 3
        setLifted({
            game,
            width,
            from: `translate(${left}px, ${y}px) scale(${start.width / width})`,
            to: `translate(${x}px, ${keepIn(y + (start.height - width * 1.5) / 2, around.height - width * 1.5)}px) rotate(${lean}deg)`,
            at: performance.now()
        })
    }

    useLayoutEffect(() => {
        if (!lifted || wantsStill()) return
        up.current?.animate([{ transform: lifted.from }, { transform: lifted.to }], {
            duration: 320,
            easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)'
        })
    }, [lifted])

    const close = () => {
        putDown()
        setOpen(false)
        setSlammed(false)
    }

    useEffect(() => {
        setLifted(null)
        setOpen(false)
        setSlammed(false)
    }, [persona])

    useEffect(() => {
        const timer = window.setTimeout(() => setStocked(true), 2000)
        return () => window.clearTimeout(timer)
    }, [])

    // Where a cover came from is measured, and a resize moves everything
    useEffect(() => {
        const node = field.current
        if (!node) return
        let width = node.clientWidth
        const observer = new ResizeObserver(() => {
            if (node.clientWidth === width) return
            width = node.clientWidth
            setLifted(null)
        })
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    /** Ban opens it far enough to see there is something in there, and that's enough */
    const slam = async () => {
        if (busy.current) return
        putDown()
        if (!wantsStill()) {
            busy.current = true
            await door.current
                ?.animate(
                    [
                        { transform: 'rotateY(0)' },
                        { transform: 'rotateY(-34deg)', offset: 0.62, easing: 'cubic-bezier(0.7, 0, 1, 0.6)' },
                        { transform: 'rotateY(0)' }
                    ],
                    { duration: 620, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }
                )
                .finished.catch(() => {})
            box.current?.animate(
                [0, -7, 5, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
                { duration: 260 }
            )
            // Everything else on the shelf feels it
            for (const cover of small.buttons.current) {
                const hop = `translate(${4 + Math.random() * 6}px, ${-3 - Math.random() * 8}px) rotate(${(Math.random() - 0.5) * 14}deg)`
                cover?.animate([{ transform: 'none' }, { transform: hop }, { transform: 'none' }], {
                    duration: 300,
                    easing: 'ease-out'
                })
            }
            busy.current = false
        }
        setSlammed(true)
    }

    const pressCase = () => {
        if (unplayed.length === 0) return
        if (persona === 'ban') void slam()
        else if (open) close()
        else {
            putDown()
            setStocked(true)
            setOpen(true)
        }
    }

    /** Between the covers, a press goes to the nearest. In empty space it puts everything back */
    const pressField = (event: MouseEvent) => {
        const [nearest] = others
            .map((game, index) => {
                const node = small.buttons.current[index]
                const away = node ? awayFrom(node.getBoundingClientRect(), event.clientX, event.clientY) : Infinity
                return { game, node, away }
            })
            .sort((a, b) => a.away - b.away)
        if (nearest?.node && nearest.away < REACH && nearest.game !== lifted?.game) pickUp(nearest.node, nearest.game)
        else if (lifted) putDown()
        else close()
    }

    /**
     * Each cover is a link to its page. Pointing at one brings it up first and
     * the way through is the big one, or its name. With a keyboard, arriving
     * on it brings it up and Enter goes there.
     */
    const cover = (game: ScaleGame) => ({
        href: game.href,
        prefetch: false,
        'aria-label': game.name,
        onClick: (event: MouseEvent) => {
            event.stopPropagation()
            if (event.detail === 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
            event.preventDefault()
            if (lifted?.game === game) putDown()
            else pickUp(event.currentTarget, game)
        },
        onFocus: (event: React.FocusEvent) => {
            if (event.currentTarget.matches(':focus-visible')) pickUp(event.currentTarget, game)
        }
    })

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') close()
    }

    return (
        <div className="to-scale" onKeyDown={onKeyDown}>
            <div ref={field} className="scale-field" onClick={pressField}>
                <div ref={box} className="scale-case" data-open={open}>
                    <button
                        type="button"
                        className="scale-lid"
                        aria-expanded={open}
                        aria-label={top.name}
                        onClick={(event) => {
                            event.stopPropagation()
                            pressCase()
                        }}
                    />
                    <div
                        className="scale-inside"
                        role="group"
                        inert={!open}
                        style={{ '--columns': columns } as CSSProperties}
                        onKeyDown={inside.onKeyDown}
                    >
                        {unplayed.map((game, index) => (
                            <Link key={game.href} {...inside.item(index)} {...cover(game)} className="reprint">
                                {stocked && <Cover sources={game.art} />}
                            </Link>
                        ))}
                    </div>
                    <div ref={door} className="scale-door" aria-hidden="true">
                        <span className="scale-front">
                            <span className="reprint">
                                <Cover sources={top.art} priority />
                            </span>
                        </span>
                        <span className="scale-back" />
                    </div>
                </div>
                <div className="contents" onKeyDown={small.onKeyDown}>
                    {others.map((game, index) => (
                        <Link
                            key={game.href}
                            {...small.item(index)}
                            {...cover(game)}
                            className="scale-game reprint"
                            style={{ '--k': game.k } as CSSProperties}
                        >
                            <RemoteImage sources={game.art} alt="" fallback={null} />
                        </Link>
                    ))}
                </div>
                {lifted && (
                    <Link
                        ref={up}
                        href={lifted.game.href}
                        // The name in the caption is the same link, and that one can be tabbed to
                        tabIndex={-1}
                        aria-hidden="true"
                        className="scale-lifted"
                        style={{ width: lifted.width, transform: lifted.to }}
                        onClick={(event) => {
                            event.stopPropagation()
                            if (performance.now() - lifted.at < DOUBLE_MS) event.preventDefault()
                        }}
                    >
                        <span className="reprint">
                            <Cover sources={lifted.game.big} />
                        </span>
                    </Link>
                )}
            </div>
            <div className="scale-name" role="status" data-pressed={!!lifted || open || slammed}>
                {lifted ? (
                    <Caption name={lifted.game.name} href={lifted.game.href}>
                        {lifted.game.label}
                    </Caption>
                ) : open || slammed ? (
                    backlog
                ) : (
                    <Caption name={top.name} href={top.href}>
                        {rest}
                    </Caption>
                )}
            </div>
        </div>
    )
}

function Caption({ name, href, children }: { name: string; href: string; children: ReactNode }) {
    return (
        <>
            <p className="display text-[1.15rem] leading-[1.35]">
                <Link href={href} className="transition-colors hover:text-[hsl(var(--accent))]">
                    {name}
                </Link>
            </p>
            <p className="data text-[0.95rem] text-muted-foreground">{children}</p>
        </>
    )
}
