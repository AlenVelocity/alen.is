'use client'

import { useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { animate, motion, useMotionValue, useReducedMotion, type MotionValue } from 'framer-motion'
import { posthog } from '@/components/posthog-provider'
import { Persona } from '@/components/persona'
import { Lettering } from '@/components/sticker/lettering'
import { Note } from '@/components/sticker/note'
import { STICKERS } from '@/components/sticker/catalog'
import { cn } from '@/lib/utils'

/**
 * The end of /human → /definitely-human → /alien, where he admits it.
 *
 * Two of his own stickers on the sheet: the watermelon alien (him) and the
 * saucer (his ride), parked in the corner. Press the saucer and it comes
 * over, lifts the alien off the sheet, flies off with it, and a moment later
 * brings it back and presses it down where it was.
 *
 * For Ban the stickers are turned over to his reprints, and the saucer takes
 * his alien just the same. It cannot tell them apart.
 */

type Phase = 'idle' | 'arrive' | 'lift' | 'depart' | 'gone' | 'return' | 'back'

/** What each of them says while it happens */
const ALEN_SAYS: Record<Phase, string> = {
    idle: "ok, you got me. you weren't supposed to find this page.",
    arrive: 'something showed up',
    lift: 'beam locked on',
    depart: 'heading up',
    gone: 'brb',
    return: 'landed',
    back: "back. mostly intact. let's not talk about this again."
}

const BAN_SAYS: Record<Phase, string> = {
    idle: 'The saucer is his. I take the bus.',
    arrive: 'That is for him.',
    lift: 'It cannot tell us apart.',
    depart: 'Going up.',
    gone: 'Gone.',
    return: 'Back.',
    back: 'That proves nothing. I still take the bus.'
}

/** How long the alien is away, in ms */
const AWAY_MS = 1500

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Both sides of a sticker, so the takeover turns these over like the rest */
function Faces({ name, flipOrder }: { name: 'aliensheen' | 'ufosheens'; flipOrder: number }) {
    const art = STICKERS[name]
    return (
        <div className="sticker-flip" style={{ '--flip-delay': `${flipOrder * 90}ms` } as CSSProperties}>
            <img
                className="sticker-face"
                data-side="front"
                src={`/stickers/${name}.webp`}
                width={art.w}
                height={art.h}
                alt=""
                draggable={false}
                fetchPriority="high"
            />
            <img
                className="sticker-face"
                data-side="back"
                src={`/stickers/ban/${name}.webp`}
                width={art.w}
                height={art.h}
                alt=""
                draggable={false}
                loading="lazy"
            />
        </div>
    )
}

interface Motion {
    x: MotionValue<number>
    y: MotionValue<number>
    rotate: MotionValue<number>
}

export function AlienReveal() {
    const reduce = useReducedMotion()
    const [phase, setPhase] = useState<Phase>('idle')
    const [trips, setTrips] = useState(0)
    const busy = phase !== 'idle' && phase !== 'back'

    const saucerRef = useRef<HTMLButtonElement>(null)
    const alienRef = useRef<HTMLDivElement>(null)
    const saucer: Motion = { x: useMotionValue(0), y: useMotionValue(0), rotate: useMotionValue(-6) }
    const alien: Motion = { x: useMotionValue(0), y: useMotionValue(0), rotate: useMotionValue(5) }
    const alienScale = useMotionValue(1)
    const alienOpacity = useMotionValue(1)

    /** Move both at once; `ease` is shared, durations are in seconds */
    const fly = (
        targets: [Motion, Partial<Record<keyof Motion, number>>][],
        duration: number,
        ease: [number, number, number, number]
    ) =>
        Promise.all(
            targets.flatMap(([m, to]) =>
                (Object.keys(to) as (keyof Motion)[]).map((k) => animate(m[k], to[k]!, { duration, ease }))
            )
        )

    const trip = async () => {
        if (busy) return
        const s = saucerRef.current?.getBoundingClientRect()
        const a = alienRef.current?.getBoundingClientRect()
        if (!s || !a) return
        posthog.capture('alien_trip', { trip: trips + 1 })

        if (reduce) {
            // No flying: the alien is simply gone for a moment, then back
            setPhase('gone')
            alienOpacity.set(0)
            await wait(AWAY_MS)
            alienOpacity.set(1)
            setPhase('back')
            setTrips((n) => n + 1)
            return
        }

        // Over the alien, hull just clear of its antennae
        const hoverX = a.left + a.width / 2 - (s.left + s.width / 2)
        const hoverY = a.top - s.bottom + 6
        setPhase('arrive')
        await fly([[saucer, { x: hoverX, y: hoverY, rotate: 0 }]], 0.85, [0.22, 1, 0.36, 1])

        // Peeled off the sheet and pulled up under the hull
        setPhase('lift')
        await Promise.all([
            fly([[alien, { y: -a.height * 0.16, rotate: -3 }]], 0.55, [0.34, 1.3, 0.64, 1]),
            animate(alienScale, 0.88, { duration: 0.55 })
        ])

        // Off the right edge, rising a little, the way it's going
        setPhase('depart')
        const away = window.innerWidth - s.left + 80
        await fly(
            [
                [saucer, { x: hoverX + away, y: hoverY - 90, rotate: 8 }],
                [alien, { x: away, y: -a.height * 0.16 - 90, rotate: 6 }]
            ],
            0.75,
            [0.5, 0, 0.75, 0]
        )

        setPhase('gone')
        await wait(AWAY_MS)

        // Back in from the left, together, to the same spot over the sheet
        const from = -(a.right + 60)
        saucer.x.set(hoverX + from)
        saucer.y.set(hoverY - 60)
        alien.x.set(from)
        alien.y.set(-a.height * 0.16 - 60)
        setPhase('return')
        await fly(
            [
                [saucer, { x: hoverX, y: hoverY, rotate: 0 }],
                [alien, { x: 0, y: -a.height * 0.16, rotate: -3 }]
            ],
            0.9,
            [0.22, 1, 0.36, 1]
        )

        // Pressed back down with a little overshoot, and the saucer goes home
        setPhase('back')
        setTrips((n) => n + 1)
        animate(alienScale, 1, { type: 'spring', stiffness: 520, damping: 16 })
        animate(alien.y, 0, { type: 'spring', stiffness: 520, damping: 18 })
        animate(alien.rotate, 5, { type: 'spring', stiffness: 400, damping: 14 })
        await wait(260)
        fly([[saucer, { x: 0, y: 0, rotate: -6 }]], 0.9, [0.65, 0, 0.35, 1])
    }

    const resting = phase === 'idle' || phase === 'back'

    return (
        <div className="sheet page-in flex flex-col items-center py-10 text-center">
            <p className="label">
                <Persona alen="alen is" ban={<span className="ban-struck">alien</span>} />
            </p>
            <h1 className="mt-2 text-[clamp(3.4rem,14vw,6.5rem)] leading-none">
                <Lettering alen="alien" ban="No." tilt={-2} flipOrder={0} />
            </h1>

            <div className="alien-stage">
                <motion.div
                    ref={alienRef}
                    className="sticker alien-sticker"
                    style={{ x: alien.x, y: alien.y, rotate: alien.rotate, scale: alienScale, opacity: alienOpacity }}
                    data-lifted={phase === 'lift' || phase === 'depart' || phase === 'return'}
                    role="img"
                    aria-label={STICKERS.aliensheen.alt}
                >
                    <Faces name="aliensheen" flipOrder={2} />
                </motion.div>

                <motion.button
                    ref={saucerRef}
                    type="button"
                    onClick={trip}
                    disabled={busy}
                    className="sticker alien-saucer"
                    style={{ x: saucer.x, y: saucer.y, rotate: saucer.rotate }}
                    whileTap={resting && !reduce ? { scale: 0.95 } : undefined}
                >
                    <span className="sr-only">
                        <Persona alen="call the saucer" ban="Call his saucer" />
                    </span>
                    <Faces name="ufosheens" flipOrder={1} />
                </motion.button>

                <Note
                    arrow="up"
                    arrowSide="above"
                    tilt={-4}
                    arrowWidth={46}
                    className={cn('alien-note transition-opacity duration-300', !resting && 'opacity-0')}
                >
                    <Persona alen="my ride. press it" ban="his ride. don't." />
                </Note>
            </div>

            <p
                className="mt-8 min-h-[3.3em] max-w-[26rem] text-[1.08rem] leading-[1.65] text-foreground/80"
                aria-live="polite"
            >
                <Persona alen={ALEN_SAYS[phase]} ban={BAN_SAYS[phase]} />
            </p>

            {/* The way out, once he has been and come back. Held in place before
                that, so the page doesn't jump when it shows up. */}
            <Link
                href="/human"
                className={cn(
                    'py-2.5 font-semibold transition-opacity duration-300',
                    trips === 0 && 'invisible opacity-0'
                )}
                tabIndex={trips === 0 ? -1 : undefined}
            >
                <span className="ink-link">
                    <Persona alen="i saw nothing" ban="I saw nothing" />
                </span>
            </Link>
        </div>
    )
}
