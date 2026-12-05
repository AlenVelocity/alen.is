'use client'

import { useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import { posthog } from '@/components/posthog-provider'
import { Sticker } from '@/components/sticker/sticker'
import { Note } from '@/components/sticker/note'
import { STICKERS } from '@/components/sticker/catalog'
import { useFinePointer } from '@/components/sticker/use-fine-pointer'
import { Persona } from '@/components/persona'
import { cn } from '@/lib/utils'

/** Faster than this (px/s) when let go, and the sticker is thrown, not placed */
const THROW_SPEED = 900

/**
 * The two stickers beside the name: Alen as an otter, and Alen as he really
 * is (a watermelon with antennae).
 *
 * The alien is the toy. Pick it up and put it anywhere. Throw it hard enough
 * to leave the page and the saucer brings it back. Double click it and it
 * turns yellow, which fixes it (Yellow Watermelons, projects.json).
 */
export function HeroStickers() {
    const fine = useFinePointer()
    const reduce = useReducedMotion()
    const x = useMotionValue(0)
    const y = useMotionValue(0)
    const rotate = useMotionValue(7)
    const alienRef = useRef<HTMLDivElement>(null)
    const [dragging, setDragging] = useState(false)
    const [yellow, setYellow] = useState(false)
    const [saucer, setSaucer] = useState<null | { left: number; top: number }>(null)
    const busy = useRef(false)

    const art = STICKERS.aliensheen

    /** Yellow Watermelons: double click and it's fixed */
    const fix = () => {
        setYellow((v) => !v)
        posthog.capture('watermelon_fixed', { yellow: !yellow })
    }

    /** The alien left the page: send the saucer for it */
    const fetchBack = async () => {
        const el = alienRef.current
        if (!el) return
        busy.current = true
        // Where it lives, in page coordinates, with the drag offset taken out
        const rect = el.getBoundingClientRect()
        const homeLeft = rect.left - x.get() + window.scrollX
        const homeTop = rect.top - y.get() + window.scrollY
        posthog.capture('sticker_thrown_away', { sticker: 'aliensheen' })

        // The saucer flies in over the spot, lowers the sticker into place, leaves
        setSaucer({ left: homeLeft + rect.width / 2, top: homeTop - 40 })
        // Start the sticker just under the top of the viewport, above its spot
        const fromY = window.scrollY - homeTop - rect.height
        x.set(0)
        y.set(Math.min(fromY, -rect.height))
        rotate.set(-4)
        await new Promise((r) => setTimeout(r, 520))
        await Promise.all([
            animate(y, 0, { duration: 0.75, ease: [0.22, 1, 0.36, 1] }),
            animate(rotate, 7, { duration: 0.75, ease: [0.22, 1, 0.36, 1] })
        ])
        setTimeout(() => setSaucer(null), 520)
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
                flipOrder={1}
                priority
                className="hero-otter absolute"
                alt="Alen, drawn as a round sea otter with curly hair and glasses"
            />

            <motion.div
                ref={alienRef}
                className={cn('sticker hero-alien absolute', yellow && 'is-yellow')}
                data-drag={fine ? 'on' : 'off'}
                data-dragging={dragging}
                style={{ x, y, rotate }}
                drag={fine && !busy.current}
                dragMomentum={false}
                whileDrag={reduce ? undefined : { scale: 1.06 }}
                onDragStart={() => setDragging(true)}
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
                    if (!fine) fix()
                }}
                // A toggle: pressing it (double click, tap, Enter) turns it yellow and back
                role="button"
                tabIndex={0}
                aria-pressed={yellow}
                aria-label={`${art.alt}. press to turn it yellow`}
            >
                <div className="sticker-flip" style={{ '--flip-delay': '0ms' } as CSSProperties}>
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
                    <img
                        className="sticker-face"
                        data-side="back"
                        src="/stickers/ban/aliensheen.webp"
                        width={art.w}
                        height={art.h}
                        alt=""
                        draggable={false}
                        loading="lazy"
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
                <Persona alen="also me" ban="also him" />
            </Note>

            {saucer &&
                createPortal(
                    <motion.div
                        className="pointer-events-none fixed left-0 top-0 z-50"
                        initial={{ x: saucer.left + 400, y: -200 - window.scrollY, rotate: 10 }}
                        animate={{
                            x: [saucer.left + 400, saucer.left - 110, saucer.left - 110, saucer.left - 700],
                            y: [-200, saucer.top - window.scrollY - 70, saucer.top - window.scrollY - 70, -260],
                            rotate: [10, -3, 2, -12]
                        }}
                        transition={{ duration: 2.1, times: [0, 0.26, 0.82, 1], ease: 'easeInOut' }}
                        aria-hidden="true"
                    >
                        <img src="/stickers/ufosheens.webp" width={220} height={113} alt="" className="sticker-face" />
                    </motion.div>,
                    document.body
                )}
        </div>
    )
}
