'use client'

import { useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'framer-motion'
import { posthog } from '@/components/posthog-provider'
import { Persona } from '@/components/persona'
import { ArtistNames } from '@/components/artist-names'
import { ART_CREDITS } from '@/data/art-credits'
import { Lettering } from '@/components/sticker/lettering'
import { Note } from '@/components/sticker/note'
import { Sticker } from '@/components/sticker/sticker'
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
const AWAY_MS = 900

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
                fetchPriority="low"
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
    const beam = useMotionValue(0)
    const beamScale = useTransform(beam, [0, 1], [0.4, 1])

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

        // Over the alien, the hull a little way above its antennae
        const gap = Math.min(40, a.height * 0.22)
        const hoverX = a.left + a.width / 2 - (s.left + s.width / 2)
        const hoverY = a.top - s.bottom - gap
        // Lifted: the alien tucked up under the hull
        const tuck = -(gap + 4)
        setPhase('arrive')
        await Promise.all([
            fly([[saucer, { x: hoverX, y: hoverY }]], 0.75, [0.16, 1, 0.3, 1]),
            animate(saucer.rotate, [-6, -12, 3, 0], { duration: 0.85, ease: 'easeOut' })
        ])

        // Beam on, and the alien peels off the sheet and rises into it, swaying
        setPhase('lift')
        animate(beam, 1, { duration: 0.16, ease: 'easeOut' })
        await wait(110)
        await Promise.all([
            animate(alien.y, tuck, { duration: 0.7, ease: [0.45, 0, 0.55, 1] }),
            animate(alien.rotate, [5, -5, 3, -2], { duration: 0.75, ease: 'easeInOut' }),
            animate(alienScale, 0.86, { duration: 0.7, ease: [0.45, 0, 0.55, 1] }),
            animate(saucer.y, [hoverY, hoverY - 5, hoverY], { duration: 0.7, ease: 'easeInOut' })
        ])

        // Off the right edge together, speeding up and climbing
        setPhase('depart')
        animate(beam, 0, { duration: 0.15 })
        // Measured from where the saucer is now (over the alien), not its
        // corner, so it clears the edge instead of stopping half on screen.
        // The pad covers the tilt and the sticker's shadow.
        const pad = 100
        const offRight = window.innerWidth - s.left + pad
        const leave = [0.55, 0, 0.9, 0.4] as [number, number, number, number]
        await Promise.all([
            fly(
                [
                    [saucer, { x: offRight, y: hoverY - 110 }],
                    [alien, { x: offRight - hoverX, y: tuck - 110 }]
                ],
                0.6,
                leave
            ),
            animate(saucer.rotate, 10, { duration: 0.5, ease: 'easeIn' }),
            animate(alien.rotate, 9, { duration: 0.6, ease: 'easeIn' })
        ])

        setPhase('gone')
        await wait(AWAY_MS)

        // Back in from the left, carrying it, braking into the same hover
        // Its right edge just past the left of the screen, alien hanging under it
        const offLeft = -(s.right + pad)
        saucer.x.set(offLeft)
        saucer.y.set(hoverY - 70)
        saucer.rotate.set(12)
        alien.x.set(offLeft - hoverX)
        alien.y.set(tuck - 70)
        alien.rotate.set(12)
        setPhase('return')
        const brake = [0.16, 1, 0.3, 1] as [number, number, number, number]
        await Promise.all([
            fly(
                [
                    [saucer, { x: hoverX, y: hoverY }],
                    [alien, { x: 0, y: tuck }]
                ],
                0.85,
                brake
            ),
            animate(saucer.rotate, [12, -4, 0], { duration: 0.95, ease: 'easeOut' }),
            // Hanging underneath, it swings a beat behind the saucer
            animate(alien.rotate, [12, -8, 4, -1], { duration: 1.05, ease: 'easeOut' })
        ])

        // Lowered on the beam, then pressed onto the sheet with a small squash
        animate(beam, 1, { duration: 0.16, ease: 'easeOut' })
        await Promise.all([
            animate(alien.y, -6, { duration: 0.5, ease: [0.45, 0, 0.55, 1] }),
            animate(alienScale, 1.04, { duration: 0.5, ease: [0.45, 0, 0.55, 1] }),
            animate(alien.rotate, 5, { duration: 0.5, ease: [0.45, 0, 0.55, 1] })
        ])
        setPhase('back')
        setTrips((n) => n + 1)
        animate(beam, 0, { duration: 0.2, ease: 'easeIn' })
        animate(alien.y, 0, { type: 'spring', stiffness: 700, damping: 22 })
        await animate(alienScale, [1.04, 0.97, 1], { duration: 0.3, ease: 'easeOut' })

        // The saucer goes back to its corner
        await Promise.all([
            fly([[saucer, { x: 0, y: 0 }]], 0.8, [0.65, 0, 0.35, 1]),
            animate(saucer.rotate, [0, -10, -6], { duration: 0.85, ease: 'easeInOut' })
        ])
    }

    const resting = phase === 'idle' || phase === 'back'

    return (
        <div className="sheet page-in relative flex flex-col items-center py-10 text-center">
            {/* The evidence, in the margin: his friends drew him like this for his birthday */}
            <figure className="absolute left-2 top-1/2 hidden w-[200px] -translate-y-1/2 xl:block 2xl:left-10">
                <Sticker name="alienme" width={200} tilt={-4} flipOrder={3} />
                <Note arrow="up" arrowSide="before" tilt={3} arrowWidth={50} className="mt-1 ml-6 w-[250px] text-left">
                    <Persona alen="proof." ban="Exhibit B. Accurate now." />
                    <br />
                    drawn by{' '}
                    <ArtistNames artists={ART_CREDITS.alien} className="pointer-events-auto after:-inset-y-1" />
                </Note>
            </figure>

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
                    {/* The beam, only while it is lifting or lowering */}
                    <motion.span
                        className="saucer-beam -z-10"
                        style={{ opacity: beam, scaleX: beamScale, top: '62%' }}
                        aria-hidden="true"
                    />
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

            {/* Narrower screens have no margin for the evidence, so it goes under
                everything, a scroll away */}
            <figure className="mt-10 flex flex-col items-center xl:hidden">
                <Sticker name="alienme" width={180} tilt={3} flipOrder={3} />
                <Note
                    arrow="up"
                    arrowSide="before"
                    tilt={-3}
                    arrowWidth={46}
                    className="mt-1 ml-10 w-[250px] text-left"
                >
                    <Persona alen="proof." ban="Exhibit B. Accurate now." />
                    <br />
                    drawn by{' '}
                    <ArtistNames artists={ART_CREDITS.alien} className="pointer-events-auto after:-inset-y-1" />
                </Note>
            </figure>
        </div>
    )
}
