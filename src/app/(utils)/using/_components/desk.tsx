'use client'

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { useTheme } from 'next-themes'
import { STICKERS } from '@/components/sticker/catalog'
import { usePersona } from '@/hooks/use-persona'
import { useRoving } from '@/hooks/use-roving'
import { wantsStill } from '@/lib/motion-pref'
import { RowLink, RowMark } from './row-link'

const { w: W, h: H } = STICKERS.setup

type Point = [x: number, y: number]

/**
 * Where each thing is in the photo, in the sticker's own pixels, and how it
 * goes dark. `deep` is how black the thing itself gets. `room` is how much of
 * the light in the room was coming from it. `faint` things are too dark to be
 * seen going out, so a press draws their outline for a moment.
 */
const THINGS = {
    alienware: {
        shape: [
            [498, 443],
            [905, 441],
            [908, 668],
            [501, 673]
        ],
        deep: 0.95,
        room: 0.18
    },
    legion: {
        shape: [
            [211, 341],
            [482, 359],
            [486, 731],
            [464, 736],
            [434, 745],
            [417, 769],
            [406, 795],
            [325, 801],
            [317, 762],
            [294, 657],
            [214, 663]
        ],
        deep: 0.95,
        room: 0.18
    },
    macbook: {
        shape: [
            [23, 678],
            [292, 660],
            [318, 810],
            [23, 873]
        ],
        deep: 0.95,
        room: 0.08
    },
    pc: {
        shape: [
            [1000, 517],
            [1146, 482],
            [1380, 500],
            [1393, 846],
            [1158, 843],
            [1005, 761]
        ],
        deep: 0.88,
        room: 0.15
    },
    keyboard: {
        shape: [
            [545, 813],
            [837, 812],
            [869, 886],
            [865, 894],
            [525, 896],
            [525, 884]
        ],
        deep: 0.78,
        room: 0.04
    },
    cyclone: {
        shape: [
            [417, 752],
            [448, 734],
            [509, 734],
            [535, 756],
            [541, 800],
            [519, 819],
            [424, 819],
            [408, 795]
        ],
        deep: 0.85,
        room: 0.02
    },
    dualsense: {
        shape: [
            [546, 742],
            [571, 726],
            [629, 726],
            [657, 745],
            [662, 787],
            [646, 810],
            [558, 810],
            [542, 784]
        ],
        deep: 0.85,
        room: 0.02
    },
    // The last two are nearly black in the photo already: all that shows is the light on the
    // Switch's two sticks and on the front of the mouse
    switch: {
        shape: [
            [784, 724],
            [793, 710],
            [810, 706],
            [966, 706],
            [983, 712],
            [992, 727],
            [992, 782],
            [983, 795],
            [795, 795],
            [784, 784]
        ],
        deep: 0.94,
        room: 0,
        faint: true
    },
    mouse: {
        shape: [
            [961, 829],
            [978, 826],
            [995, 828],
            [1004, 842],
            [1014, 865],
            [1016, 884],
            [1008, 898],
            [990, 904],
            [970, 901],
            [957, 889],
            [952, 866],
            [951, 843]
        ],
        deep: 0.94,
        room: 0.01,
        faint: true
    }
} satisfies Record<string, { shape: Point[]; deep: number; room: number; faint?: boolean }>

export type DeskId = keyof typeof THINGS

export interface DeskThing {
    id: DeskId
    name: string
    specs?: string
    href?: string
}

/** A finger can miss by this much, in px on the screen, and still get the nearest thing */
const REACH = 26

/** How far a point is from a shape. 0 inside it */
function distance([x, y]: Point, shape: Point[]) {
    let inside = false
    let nearest = Infinity
    for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
        const [ax, ay] = shape[i]
        const [bx, by] = shape[j]
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
        const along = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)
        const t = Math.min(1, Math.max(0, along))
        nearest = Math.min(nearest, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
    }
    return inside ? 0 : nearest
}

const points = (shape: Point[]) => shape.map((point) => point.join()).join(' ')

/** The box around a shape, in % of the photo, for the button a keyboard lands on */
function box(shape: Point[]): CSSProperties {
    const xs = shape.map(([x]) => x)
    const ys = shape.map(([, y]) => y)
    const [left, top] = [Math.min(...xs), Math.min(...ys)]
    return {
        left: `${(left / W) * 100}%`,
        top: `${(top / H) * 100}%`,
        width: `${((Math.max(...xs) - left) / W) * 100}%`,
        height: `${((Math.max(...ys) - top) / H) * 100}%`
    }
}

const NOTHING: ReadonlySet<DeskId> = new Set()

/**
 * The desk, and everything on it that can be switched off. Point at a thing in
 * the photo and its name is under it. Press it and it goes dark, and the room
 * with it; press it again and it is back. When the last one goes the site's own
 * lights go too. Ban only has to touch one.
 */
export function Desk({ things, alt }: { things: DeskThing[]; alt: string }) {
    const persona = usePersona()
    const { theme, resolvedTheme, setTheme } = useTheme()
    const [off, setOff] = useState(NOTHING)
    /** The last one pressed, or reached from the keyboard. Its name stays, so its link can be got to */
    const [named, setNamed] = useState<DeskThing | null>(null)
    /** Under the mouse, or focused from the keyboard */
    const [hot, setHot] = useState<DeskId | null>(null)
    /** Pressed, and too dark in the photo to show it */
    const [found, setFound] = useState<DeskId | null>(null)
    const { item, onKeyDown, setActive } = useRoving(things.length)
    const plane = useRef<SVGSVGElement>(null)
    const timers = useRef<number[]>([])
    /** What the lights were set to before the desk turned them off */
    const lights = useRef<string | null>(null)

    const allOff = off.size === things.length
    const shown = things.find(({ id }) => id === hot) ?? named

    const stop = () => {
        timers.current.forEach((timer) => window.clearTimeout(timer))
        timers.current = []
    }

    // Whoever comes in finds the desk switched on
    useEffect(() => {
        setOff(NOTHING)
        setNamed(null)
        setFound(null)
        lights.current = null
        return stop
    }, [persona])

    const apply = (next: ReadonlySet<DeskId>) => {
        setOff(next)
        if (next.size === things.length) {
            if (resolvedTheme !== 'dark') {
                lights.current = theme ?? 'system'
                setTheme('dark')
            }
        } else if (lights.current) {
            setTheme(lights.current)
            lights.current = null
        }
    }

    const press = (thing: DeskThing) => {
        stop()
        setActive(things.indexOf(thing))
        if (persona === 'ban') {
            if (off.size > 0) {
                setNamed(thing)
                return apply(NOTHING)
            }
            setNamed(null)
            const everything = new Set(things.map(({ id }) => id))
            if (wantsStill()) return apply(everything)
            // The one he touched goes, comes back, and takes the rest with it
            setOff(new Set([thing.id]))
            timers.current = [
                window.setTimeout(() => setOff(NOTHING), 70),
                window.setTimeout(() => apply(everything), 160)
            ]
            return
        }
        const next = new Set(off)
        if (!next.delete(thing.id)) next.add(thing.id)
        apply(next)
        setNamed(thing)
        if ('faint' in THINGS[thing.id]) {
            setFound(thing.id)
            timers.current = [window.setTimeout(() => setFound(null), 900)]
        } else {
            setFound(null)
        }
    }

    const under = (event: MouseEvent | PointerEvent) => {
        const matrix = plane.current?.getScreenCTM()
        if (!matrix) return null
        const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
        const [closest] = things
            .map((thing) => ({ thing, away: distance([x, y], THINGS[thing.id].shape) * matrix.a }))
            .sort((a, b) => a.away - b.away)
        return closest && closest.away < REACH ? closest.thing : null
    }

    const room = things.reduce((sum, { id }) => sum + (off.has(id) ? THINGS[id].room : 0), 0)
    const face = { width: W, height: H, alt: '', draggable: false, decoding: 'async' as const }

    return (
        <div className="desk">
            <div
                className="desk-photo sticker"
                role="group"
                aria-label={alt}
                onKeyDown={onKeyDown}
                onClick={(event) => {
                    const thing = under(event)
                    if (thing) press(thing)
                }}
                onPointerMove={(event) => event.pointerType === 'mouse' && setHot(under(event)?.id ?? null)}
                onPointerLeave={() => setHot(null)}
                data-hot={hot !== null}
            >
                <div className="sticker-flip" style={{ '--flip-delay': '90ms' } as CSSProperties}>
                    <img
                        {...face}
                        className="sticker-face"
                        data-side="front"
                        src="/stickers/setup.webp"
                        fetchPriority="high"
                    />
                    <img
                        {...face}
                        className="sticker-face"
                        data-side="back"
                        src="/stickers/ban/setup.webp"
                        fetchPriority="low"
                    />
                </div>
                <svg ref={plane} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                    <defs>
                        {/* Inside the die-cut edge, so the border stays lit */}
                        <clipPath id="desk-print">
                            <rect x="23" y="23" width={W - 46} height={H - 46} rx="57" />
                        </clipPath>
                        <filter id="desk-soft">
                            <feGaussianBlur stdDeviation="2.5" />
                        </filter>
                    </defs>
                    <g clipPath="url(#desk-print)">
                        <rect className="desk-room" width={W} height={H} style={{ opacity: room }} />
                        {things.map(({ id }) => (
                            <polygon
                                key={id}
                                className="desk-dark"
                                data-on={off.has(id)}
                                points={points(THINGS[id].shape)}
                                fillOpacity={THINGS[id].deep}
                                filter="url(#desk-soft)"
                            />
                        ))}
                    </g>
                    {things.map(({ id }) => (
                        <polygon
                            key={id}
                            className="desk-cut"
                            data-on={hot === id || found === id}
                            points={points(THINGS[id].shape)}
                        />
                    ))}
                </svg>
                {things.map((thing, index) => (
                    <button
                        key={thing.id}
                        {...item(index)}
                        type="button"
                        className="desk-key"
                        style={box(THINGS[thing.id].shape)}
                        aria-pressed={!off.has(thing.id)}
                        aria-label={[thing.name, thing.specs].filter(Boolean).join(', ')}
                        onFocus={(event) => {
                            if (!event.target.matches(':focus-visible')) return
                            setHot(thing.id)
                            setNamed(thing)
                        }}
                        onBlur={() => setHot(null)}
                        onClick={(event) => {
                            // From the keyboard. A pointer goes to the photo, which finds the nearest thing
                            event.stopPropagation()
                            press(thing)
                        }}
                    />
                ))}
            </div>
            <div className="desk-name">
                <p className="hand text-[1.2rem]" role="status">
                    {allOff && (persona === 'ban' ? 'I only touched one.' : 'it was 2:28 anyway.')}
                </p>
                {!allOff && shown && (
                    <RowLink href={shown.href} className="group inline-block">
                        <p className="display text-[clamp(1rem,5vw,1.15rem)]">
                            <span className={shown.href && 'transition-colors duration-150 group-hover:text-accent'}>
                                {shown.name}
                            </span>
                            {shown.href && <RowMark href={shown.href} />}
                        </p>
                        {shown.specs && <p className="data text-[0.85rem] text-muted-foreground">{shown.specs}</p>}
                    </RowLink>
                )}
            </div>
        </div>
    )
}
