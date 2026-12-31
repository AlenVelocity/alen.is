'use client'

import { useCallback, useEffect, useRef } from 'react'
import { BAN_STICKER } from '@/data/ban-sticker'
import { isMinimalMotion } from '@/lib/motion-pref'

type P = { x: number; y: number }

/** Where the loose corner is on the sticker, from its middle, in sticker widths */
const CORNER: P = { x: 0.48, y: 0.48 }
/** How far it is already lifted, and how far when a pointer comes near */
const LOOSE: P = { x: -0.2, y: -0.17 }
const LOOSER: P = { x: -0.31, y: -0.27 }
/** Pulled this far (in sticker widths) and it comes off by itself */
const COMES_OFF = 0.62

/** The part of the sticker's box on one side of a line, as corners */
function cut(hw: number, hh: number, m: P, n: P, side: 1 | -1) {
    const box = [
        { x: -hw, y: -hh },
        { x: hw, y: -hh },
        { x: hw, y: hh },
        { x: -hw, y: hh }
    ]
    const dist = (p: P) => ((p.x - m.x) * n.x + (p.y - m.y) * n.y) * side
    const out: P[] = []
    box.forEach((a, i) => {
        const b = box[(i + 1) % 4]
        const da = dist(a)
        const db = dist(b)
        if (da >= 0) out.push(a)
        if (da * db < 0) {
            const k = da / (da - db)
            out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })
        }
    })
    return out
}

const polygon = (points: P[], hw: number, hh: number) =>
    points.length > 2
        ? `polygon(${points.map((p) => `${(p.x + hw).toFixed(1)}px ${(p.y + hh).toFixed(1)}px`).join(',')})`
        : 'polygon(0 0)'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Frames can stop coming half-way through (the page is put away, the phone is busy). Nothing waits longer than this for them */
const GRACE = 400

/**
 * The sticker on /ban: Alen, with a corner that never stuck down properly. Pull it from anywhere and it folds back over itself, and Ban is
 * printed on the other side. Far enough and it comes off, turns over, and is
 * slapped back down as him. A click, a tap or Enter peels it the whole way.
 *
 * The fold is real geometry: the page line half-way between where the corner
 * was and where it is now, with everything past it mirrored across.
 *
 * `onPeeled` lets him in, and settles when that's over. Until then the sticker
 * takes no more touches. After it, the corner is back.
 */
export function PeelSticker({ onPeeled }: { onPeeled: (middle: P) => Promise<void> }) {
    const root = useRef<HTMLButtonElement>(null)
    const front = useRef<HTMLSpanElement>(null)
    const back = useRef<HTMLSpanElement>(null)
    const backCut = useRef<HTMLSpanElement>(null)
    const fold = useRef<HTMLSpanElement>(null)
    /** Where the corner has been pulled to, from where it was, in px */
    const pull = useRef<P & { vx: number; vy: number }>({ x: 0, y: 0, vx: 0, vy: 0 })
    const goal = useRef<P>({ x: 0, y: 0 })
    const raf = useRef(0)
    const drag = useRef<null | { id: number; x: number; y: number; from: P; moved: boolean }>(null)
    const busy = useRef(false)

    const size = () => {
        const w = root.current?.offsetWidth ?? 0
        return { w, hw: w / 2, hh: w / 2 }
    }

    const paint = useCallback(() => {
        const { w, hw, hh } = size()
        if (!w || !front.current || !back.current || !backCut.current || !fold.current) return
        const d = pull.current
        const len = Math.hypot(d.x, d.y)
        const open = len > 1
        // The fold: half-way along the pull, square to it
        const n = open ? { x: -d.x / len, y: -d.y / len } : { x: 0.7, y: 0.7 }
        const m = { x: CORNER.x * w + d.x / 2, y: CORNER.y * w + d.y / 2 }
        front.current.style.clipPath = open ? polygon(cut(hw, hh, m, n, -1), hw, hh) : ''
        back.current.style.visibility = open ? 'visible' : 'hidden'
        if (!open) return
        backCut.current.style.clipPath = polygon(
            cut(hw, hh, m, n, 1).map((p) => ({ x: -p.x, y: p.y })),
            hw,
            hh
        )
        // Mirrored across the fold, and drawn as printed on the back, which
        // comes to a plain turn and a shift
        const c = n.x * n.x - n.y * n.y
        const s = 2 * n.x * n.y
        const off = 2 * (m.x * n.x + m.y * n.y)
        back.current.style.transform = `matrix(${c},${s},${-s},${c},${off * n.x},${off * n.y})`
        // The shine where it bends, laid along the fold on the back's own side
        const angle = Math.atan2(n.y, -n.x)
        fold.current.style.transform = `translate(${(-m.x).toFixed(1)}px, ${m.y.toFixed(1)}px) rotate(${angle}rad)`
    }, [])

    /**
     * The page under the nav is a box that scrolls, which would cut the
     * sticker off at its top edge as it folds over. Nothing is scrolled on any
     * window it fits in, so let it out while it's moving.
     */
    const letOut = useCallback((out: boolean) => {
        const stage = root.current?.closest<HTMLElement>('.adjective-stage')
        if (stage) stage.style.overflow = out && stage.scrollTop === 0 ? 'visible' : ''
    }, [])

    /** Follow the goal like something with a bit of spring in it */
    const run = useCallback(() => {
        cancelAnimationFrame(raf.current)
        let last = performance.now()
        const step = (now: number) => {
            const dt = Math.min(0.032, (now - last) / 1000)
            last = now
            const p = pull.current
            const [stiff, damp] = drag.current ? [1500, 74] : [300, 21]
            for (let i = 0; i < 4; i++) {
                p.vx += ((goal.current.x - p.x) * stiff - p.vx * damp) * (dt / 4)
                p.vy += ((goal.current.y - p.y) * stiff - p.vy * damp) * (dt / 4)
                p.x += p.vx * (dt / 4)
                p.y += p.vy * (dt / 4)
            }
            paint()
            const still =
                Math.hypot(goal.current.x - p.x, goal.current.y - p.y) < 0.2 &&
                Math.hypot(p.vx, p.vy) < 4 &&
                !drag.current
            if (!still) raf.current = requestAnimationFrame(step)
            else if (!busy.current) letOut(false)
        }
        raf.current = requestAnimationFrame(step)
    }, [paint, letOut])

    const rest = useCallback(
        (near: boolean) => {
            if (busy.current) return
            const { w } = size()
            const at = near ? LOOSER : LOOSE
            goal.current = { x: at.x * w, y: at.y * w }
            run()
        },
        [run]
    )

    /** Back to a sticker with one loose corner, no fuss: ready for next time */
    const reset = useCallback(() => {
        cancelAnimationFrame(raf.current)
        const { w } = size()
        busy.current = false
        drag.current = null
        root.current?.removeAttribute('data-off')
        for (const el of [front.current, back.current]) if (el) el.style.cssText = ''
        goal.current = { x: LOOSE.x * w, y: LOOSE.y * w }
        pull.current = { ...goal.current, vx: 0, vy: 0 }
        paint()
    }, [paint])

    useEffect(() => {
        reset()
        const el = root.current
        if (!el) return
        // Its size follows the window, and it has none at all while Ban is in
        const ro = new ResizeObserver(() => {
            if (!busy.current && !drag.current) reset()
        })
        ro.observe(el)
        return () => {
            ro.disconnect()
            cancelAnimationFrame(raf.current)
        }
    }, [reset])

    /** All the way off, over, and back down on his side */
    const peelOff = async (el: HTMLElement) => {
        const { w } = size()
        const start = { x: pull.current.x, y: pull.current.y }
        // A long swipe pulls it further than all the way, and that's still only all the way
        const done = Math.min(1, Math.hypot(start.x, start.y) / (w * 1.9))
        const angle = Math.atan2(start.y, start.x)
        const ms = 520 * (1 - done * 0.7)
        await new Promise<void>((resolve) => {
            const t0 = performance.now()
            const step = (now: number) => {
                const t = Math.min(1, (now - t0) / ms)
                // Slow to start, as if the glue were holding, then all at once
                const k = done > 0.3 ? 1 - (1 - t) ** 2 : t * t * (2.2 - 1.2 * t)
                const from = Math.hypot(start.x, start.y)
                const len = from + (w * 1.95 - from) * k
                const a = angle + (Math.atan2(CORNER.y * -1, CORNER.x * -1.15) - angle) * k
                pull.current = { x: Math.cos(a) * len, y: Math.sin(a) * len, vx: 0, vy: 0 }
                paint()
                if (t < 1) {
                    raf.current = requestAnimationFrame(step)
                    return
                }
                clearTimeout(late)
                cancelAnimationFrame(raf.current)
                resolve()
            }
            const late = setTimeout(() => step(Infinity), ms + GRACE)
            raf.current = requestAnimationFrame(step)
        })

        // Off the page now, face up: bring it round to straight and press it down
        const flap = back.current!
        const was = new DOMMatrix(getComputedStyle(flap).transform)
        const turn = Math.atan2(was.b, was.a)
        front.current!.style.visibility = 'hidden'
        backCut.current!.style.clipPath = ''
        fold.current!.style.transform = 'translate(-9999px, 0)'
        el.setAttribute('data-off', '')
        const pose = (x: number, y: number, r: number, s: number) =>
            `translate(${x}px, ${y}px) rotate(${r}rad) scale(${s})`
        const flight = flap.animate(
            [
                { transform: pose(was.e, was.f, turn, 1), easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
                { transform: pose(0, -w * 0.05, 0.05, 1.22), offset: 0.62, easing: 'cubic-bezier(0.7, 0, 1, 0.6)' },
                { transform: pose(0, 0, -0.03, 0.96), offset: 0.86, easing: 'cubic-bezier(0.2, 0, 0.2, 1)' },
                { transform: pose(0, 0, -0.03, 1) }
            ],
            { duration: 520, fill: 'forwards' }
        )
        await Promise.race([flight.finished, wait(520 + GRACE)])
        flap.style.transform = pose(0, 0, -0.03, 1)
        flight.cancel()
        // The beat where nothing happens
        await wait(90)
    }

    const comeOff = async () => {
        const el = root.current
        if (busy.current || !el) return
        busy.current = true
        drag.current = null
        cancelAnimationFrame(raf.current)
        letOut(true)
        try {
            const still = isMinimalMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches
            if (!still) await peelOff(el)
        } catch (error) {
            // Half-way is no place to stop: he comes in without the rest of it
            console.error(error)
        }
        letOut(false)
        try {
            // Unless they have gone to another page meanwhile
            if (el.isConnected) {
                const box = el.getBoundingClientRect()
                await onPeeled({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
            }
        } finally {
            reset()
        }
    }

    /** However a drag ends, the sticker goes somewhere */
    const dropped = (e: React.PointerEvent) => {
        if (drag.current?.id !== e.pointerId) return
        drag.current = null
        rest(false)
    }

    return (
        <button
            ref={root}
            type="button"
            className="ban-peel"
            aria-label="peel the sticker off"
            onPointerEnter={(e) => e.pointerType === 'mouse' && !drag.current && rest(true)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && !drag.current && rest(false)}
            onFocus={(e) => e.target.matches(':focus-visible') && rest(true)}
            onBlur={() => !drag.current && rest(false)}
            onPointerDown={(e) => {
                // One finger at a time: a second one would leave the first one's fold where it was
                if (busy.current || e.button !== 0 || (drag.current && !e.isPrimary)) return
                delete e.currentTarget.dataset.dragged
                e.currentTarget.setPointerCapture(e.pointerId)
                letOut(true)
                drag.current = {
                    id: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                    from: { x: pull.current.x, y: pull.current.y },
                    moved: false
                }
            }}
            onPointerMove={(e) => {
                const g = drag.current
                if (!g || g.id !== e.pointerId) return
                const dx = e.clientX - g.x
                const dy = e.clientY - g.y
                if (!g.moved && Math.hypot(dx, dy) < 5) return
                g.moved = true
                const { w } = size()
                let x = g.from.x + dx * 1.25
                let y = g.from.y + dy * 1.25
                // Pulled the wrong way it only goes flat, it can't fold outwards
                const inward = x * -0.72 + y * -0.69
                if (inward < w * 0.06) {
                    const fix = w * 0.06 - inward
                    x -= 0.72 * fix
                    y -= 0.69 * fix
                }
                goal.current = { x, y }
                run()
            }}
            onPointerUp={(e) => {
                const g = drag.current
                if (!g || g.id !== e.pointerId) return
                drag.current = null
                if (!g.moved) return rest(e.pointerType === 'mouse')
                // The click that follows a drag isn't a click
                e.currentTarget.dataset.dragged = ''
                const { w } = size()
                if (Math.hypot(pull.current.x, pull.current.y) > w * COMES_OFF) comeOff()
                else rest(e.pointerType === 'mouse')
            }}
            onPointerCancel={dropped}
            onLostPointerCapture={dropped}
            onClick={(e) => {
                const el = e.currentTarget
                if ('dragged' in el.dataset) {
                    delete el.dataset.dragged
                    if (e.detail) return
                }
                comeOff()
            }}
        >
            <span className="ban-peel-side">
                <span ref={front} className="ban-peel-cut">
                    <img
                        src={BAN_STICKER.front}
                        width={BAN_STICKER.size}
                        height={BAN_STICKER.size}
                        alt=""
                        draggable={false}
                        fetchPriority="high"
                    />
                </span>
            </span>
            <span ref={back} className="ban-peel-side ban-peel-back">
                <span ref={backCut} className="ban-peel-cut">
                    <img
                        src={BAN_STICKER.back}
                        width={BAN_STICKER.size}
                        height={BAN_STICKER.size}
                        alt=""
                        draggable={false}
                    />
                    <span className="ban-peel-shine">
                        <span ref={fold} />
                    </span>
                </span>
            </span>
        </button>
    )
}
