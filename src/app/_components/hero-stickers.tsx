'use client'

import { useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { posthog } from '@/components/posthog-provider'
import { Sticker } from '@/components/sticker/sticker'
import { Note } from '@/components/sticker/note'
import { STICKERS } from '@/components/sticker/catalog'
import { useFinePointer } from '@/components/sticker/use-fine-pointer'
import { Persona } from '@/components/persona'
import { usePersona } from '@/hooks/use-persona'
import { cn } from '@/lib/utils'
import { getPersona } from '@/lib/persona'

/** Faster than this (px/s) when let go, and the sticker is thrown, not placed */
const THROW_SPEED = 900

/** The saucer as drawn on the page, in px */
const SAUCER_W = 200
const SAUCER_H = Math.round((SAUCER_W / STICKERS.ufosheens.w) * STICKERS.ufosheens.h)

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * The two stickers beside the name: Alen as an otter, and Alen as he really
 * is (a watermelon with antennae).
 *
 * The alien is the toy. Pick it up and put it anywhere, with a mouse or a
 * finger. Throw it hard enough to leave the page and the saucer brings it
 * back. Double click it (tap, on a phone) and it turns yellow, which fixes it
 * (Yellow Watermelons, projects.json).
 */
export function HeroStickers() {
    const fine = useFinePointer()
    const ban = usePersona() === 'ban'
    const reduce = useReducedMotion()
    const x = useMotionValue(0)
    const y = useMotionValue(0)
    const rotate = useMotionValue(7)
    const scale = useMotionValue(1)
    // The saucer, in viewport coordinates (it is fixed to the window)
    const sx = useMotionValue(-1000)
    const sy = useMotionValue(-1000)
    const sRotate = useMotionValue(0)
    const beam = useMotionValue(0)
    const beamScale = useTransform(beam, [0, 1], [0.4, 1])
    const alienRef = useRef<HTMLDivElement>(null)
    const [dragging, setDragging] = useState(false)
    const [yellow, setYellow] = useState(false)
    const [saucer, setSaucer] = useState<null | { ban: boolean }>(null)
    const [carried, setCarried] = useState(false)
    const busy = useRef(false)
    // Set when a press turns into a drag, so letting go of a throw isn't also a tap
    const moved = useRef(false)

    const art = STICKERS.aliensheen

    /** Yellow Watermelons: double click and it's fixed */
    const fix = () => {
        setYellow((v) => !v)
        posthog.capture('watermelon_fixed', { yellow: !yellow })
    }

    /**
     * The alien left the page: the saucer goes and gets it. One continuous
     * trip: it comes in from the side the alien went out of, carrying it
     * underneath, slows to a hover over the alien's spot, lowers it on the
     * beam, presses it onto the sheet, and leaves the other way.
     */
    const fetchBack = async () => {
        const el = alienRef.current
        const parent = el?.offsetParent as HTMLElement | null
        if (!el || !parent) return
        busy.current = true
        posthog.capture('sticker_thrown_away', { sticker: 'aliensheen' })

        // Where it lives, in window coordinates, from layout (not the
        // transformed box, which is rotated and wherever it was thrown)
        const p = parent.getBoundingClientRect()
        const w = el.offsetWidth
        const h = el.offsetHeight
        const home = { x: p.left + el.offsetLeft + w / 2, y: p.top + el.offsetTop + h / 2 }
        const now = el.getBoundingClientRect()
        const gone = { x: now.left + now.width / 2, y: now.top + now.height / 2 }
        // Which way it went: the saucer comes back from there
        const side = gone.x > window.innerWidth / 2 ? 1 : -1

        // Hovering: saucer centred over the spot, its belly just above the sticker
        const hover = { x: home.x, y: home.y - h / 2 - SAUCER_H / 2 - 18 }
        // Carrying: the sticker hangs tucked under the saucer
        const hang = SAUCER_H / 2 + h / 2 - 14
        const start = {
            x: side > 0 ? window.innerWidth + SAUCER_W : -SAUCER_W,
            y: Math.max(-SAUCER_H, Math.min(gone.y, window.innerHeight * 0.4)) - 60
        }
        // The sticker's offsets are from home, so "under the saucer" is this
        const under = (sxv: number, syv: number) => ({ x: sxv - home.x, y: syv + hang - home.y })

        sx.set(start.x)
        sy.set(start.y)
        sRotate.set(14 * side)
        beam.set(0)
        const u0 = under(start.x, start.y)
        x.set(u0.x)
        y.set(u0.y)
        rotate.set(7 + 10 * side)
        scale.set(0.92)
        setCarried(true)
        setSaucer({ ban: getPersona() === 'ban' })
        await wait(60)

        // 1. Carried in, decelerating into a hover, banking against the turn
        const glide = { duration: 1.05, ease: [0.16, 1, 0.3, 1] as const }
        const u1 = under(hover.x, hover.y)
        await Promise.all([
            animate(sx, hover.x, glide),
            animate(sy, hover.y, glide),
            animate(sRotate, [14 * side, -5 * side, 2 * side, 0], { duration: 1.2, ease: 'easeOut' }),
            animate(x, u1.x, glide),
            animate(y, u1.y, glide),
            // The sticker swings like something hanging, a beat behind the saucer
            animate(rotate, [7 + 10 * side, 7 - 9 * side, 7 + 4 * side, 7 - 1 * side], {
                duration: 1.25,
                ease: 'easeOut'
            })
        ])

        // 2. Beam on, lowered into place while the saucer holds still
        animate(beam, 1, { duration: 0.18, ease: 'easeOut' })
        await wait(120)
        await Promise.all([
            animate(x, 0, { duration: 0.5, ease: [0.45, 0, 0.55, 1] }),
            animate(y, -8, { duration: 0.5, ease: [0.45, 0, 0.55, 1] }),
            animate(rotate, 7, { duration: 0.5, ease: [0.45, 0, 0.55, 1] }),
            animate(scale, 1.06, { duration: 0.5, ease: [0.45, 0, 0.55, 1] }),
            animate(sy, [hover.y, hover.y - 4, hover.y], { duration: 0.5, ease: 'easeInOut' })
        ])

        // 3. Pressed onto the sheet: down, a slight squash, settled
        setCarried(false)
        animate(beam, 0, { duration: 0.2, ease: 'easeIn' })
        animate(y, 0, { type: 'spring', stiffness: 700, damping: 22 })
        await animate(scale, [1.06, 0.97, 1], { duration: 0.32, ease: 'easeOut' })

        // 4. The saucer leaves the other way, speeding up as it climbs
        const leave = { duration: 0.75, ease: [0.55, 0, 0.9, 0.4] as const }
        await Promise.all([
            animate(sx, hover.x - side * (window.innerWidth * 0.6), leave),
            animate(sy, -SAUCER_H * 2, leave),
            animate(sRotate, -12 * side, { duration: 0.6, ease: 'easeIn' })
        ])
        setSaucer(null)
        busy.current = false
    }

    /** More than half of it is outside the window: it's gone, whether it was thrown or put there */
    const offPage = () => {
        const r = alienRef.current?.getBoundingClientRect()
        if (!r) return false
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        return cx < 0 || cx > window.innerWidth || cy < 0 || cy > window.innerHeight
    }

    /** Put it back with no fuss (reduced motion: no saucer, no flight) */
    const snapBack = () => {
        x.set(0)
        y.set(0)
        rotate.set(7)
        scale.set(1)
    }

    const onDragEnd = (_: unknown, info: { velocity: { x: number; y: number } }) => {
        setDragging(false)
        const speed = Math.hypot(info.velocity.x, info.velocity.y)
        if (speed < THROW_SPEED || reduce) {
            // Dragged off the edge and let go: it still needs fetching
            if (offPage()) {
                if (reduce) snapBack()
                else fetchBack()
                return
            }
            // Placed: press it down where it is, slightly crooked
            animate(rotate, 7 + Math.max(-6, Math.min(6, info.velocity.x / 200)), {
                type: 'spring',
                stiffness: 500,
                damping: 26
            })
            return
        }
        // Thrown: it keeps going the way it was thrown
        const tx = x.get() + info.velocity.x * 0.45
        const ty = y.get() + info.velocity.y * 0.45
        animate(rotate, rotate.get() + info.velocity.x / 40, { duration: 0.5, ease: 'easeOut' })
        Promise.all([
            animate(x, tx, { duration: 0.5, ease: [0.16, 1, 0.3, 1] }),
            animate(y, ty, { duration: 0.5, ease: [0.16, 1, 0.3, 1] })
        ]).then(() => {
            if (offPage()) fetchBack()
        })
    }

    return (
        <div className="hero-stickers">
            {/* The otter: lower down, half under the alien */}
            <Sticker
                name="rakko"
                width={150}
                tilt={-9}
                flipOrder={2}
                priority
                className="hero-otter absolute"
                alt="Alen, drawn as a round sea otter with curly hair and glasses"
            />

            <motion.div
                ref={alienRef}
                className={cn('sticker hero-alien absolute', yellow && 'is-yellow', carried && 'is-carried')}
                data-drag={fine ? 'on' : 'off'}
                data-dragging={dragging}
                // On a phone too: it's the one sticker worth fighting the scroll for,
                // so a swipe that starts on it picks it up (a tap still turns it yellow)
                style={{ x, y, rotate, scale, touchAction: 'none' }}
                drag={!carried}
                dragMomentum={false}
                whileDrag={reduce ? undefined : { scale: 1.06 }}
                onPointerDown={() => (moved.current = false)}
                onDragStart={() => {
                    moved.current = true
                    setDragging(true)
                }}
                onDragEnd={onDragEnd}
                onDoubleClick={fix}
                onKeyDown={(e) => {
                    // From the keyboard, Enter or Space is the double click
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        fix()
                    }
                }}
                whileTap={!fine && !reduce ? { scale: 0.96 } : undefined}
                onTap={() => {
                    // On a phone, a tap is the double click: it's the only gesture left
                    if (!fine && !moved.current) fix()
                }}
                // A toggle: pressing it (double click, tap, Enter) turns it yellow and back
                role="button"
                tabIndex={0}
                aria-pressed={yellow}
                aria-label={
                    ban
                        ? `${STICKERS.alienme.alt}, scowling. press to turn it yellow`
                        : `${art.alt}. press to turn it yellow`
                }
            >
                <div className="sticker-flip" style={{ '--flip-delay': '90ms' } as CSSProperties}>
                    <img
                        className="sticker-face alien-face"
                        data-side="front"
                        src="/stickers/aliensheen.webp"
                        width={art.w}
                        height={art.h}
                        alt=""
                        draggable={false}
                        fetchPriority="high"
                    />
                    {/* The other side of this one isn't the watermelon. It's him */}
                    <img
                        className="sticker-face hero-ban"
                        data-side="back"
                        src="/stickers/ban/alienme.webp"
                        width={STICKERS.alienme.w}
                        height={STICKERS.alienme.h}
                        alt=""
                        draggable={false}
                        fetchPriority="low"
                    />
                </div>
                {yellow && (
                    <span className="hand absolute -bottom-3 -right-4 text-[1.35rem] rotate-[-8deg]" aria-live="polite">
                        <Persona alen="fixed." ban="no." />
                    </span>
                )}
            </motion.div>

            {/* Under each sticker, pointing up at it */}
            <Note arrow="up" arrowSide="above" tilt={-5} className="hero-note-otter absolute" arrowWidth={46}>
                <Persona alen="me" ban="him" />
            </Note>
            <Note arrow="up" arrowSide="above" tilt={4} className="hero-note-alien absolute" arrowWidth={46}>
                <Persona alen="also me" ban="me" />
            </Note>

            {saucer &&
                createPortal(
                    <motion.div
                        className="pointer-events-none fixed left-0 top-0 z-50"
                        style={{
                            x: sx,
                            y: sy,
                            rotate: sRotate,
                            width: SAUCER_W,
                            marginLeft: -SAUCER_W / 2,
                            marginTop: -SAUCER_H / 2
                        }}
                        aria-hidden="true"
                    >
                        {/* The beam: a soft cone of light under the saucer, only while lowering */}
                        <motion.div
                            className="saucer-beam"
                            style={{ opacity: beam, scaleX: beamScale, top: SAUCER_H * 0.62 }}
                        />
                        <img
                            src={saucer.ban ? '/stickers/ban/ufosheens.webp' : '/stickers/ufosheens.webp'}
                            width={SAUCER_W}
                            height={SAUCER_H}
                            alt=""
                            className="saucer-face relative"
                        />
                    </motion.div>,
                    document.body
                )}
        </div>
    )
}
