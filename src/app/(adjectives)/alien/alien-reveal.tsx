'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ufoAbduct, ABDUCTION_TIMINGS, UFO_PHASE_EVENT, type Phase } from '@/components/ui/ufo-abduction'
import { Persona, OnlyAlen } from '@/components/persona'
import { Original } from '@/components/ui/alien-script'
import { cn } from '@/lib/utils'
import { ToyPage, ScriptLine, TOY_BUTTON, TOY_BUTTON_MAIN } from '../_components/toy'
import { SpaceShader } from './space-shader'

/**
 * The payoff at the end of /human → /definitely-human → /alien.
 *
 * On the two pages before this he crossed his own script out wherever it
 * slipped into a sentence. Here he has stopped: the line over the heading is
 * what he actually wrote, at full size and not struck, and the English under
 * it is the translation.
 *
 * The abduction itself is the plain site-wide UFO show (see ufo-abduction.tsx)
 * running its `alien_page` pacing. The orbit drawing only arrives after, when
 * the visitor is left up there for a while before being dropped home.
 *
 * Reduced motion: the saucer does not come (ufo-abduction.tsx skips the show),
 * the page changes to orbit after the same wait with nothing moving, and the
 * drawing is a still.
 */

/** Wait out the incoming page-transition warp before calling the saucer (it ignores overlapping requests) */
const SUMMON_DELAY_MS = 1400
/**
 * Switch to orbit exactly when the saucer beams the page back down, so what
 * materialises is already the view from up there. Waiting for the abduction to
 * fully settle would flash the old copy first.
 */
const ORBIT_AT_MS = ABDUCTION_TIMINGS.alien_page.departAt
/** How long the visitor drifts in orbit before being returned */
const ORBIT_SECONDS = 30

/** The small line after the heading, during the abduction, so the build-up reads as a sequence */
const PHASE_STATUS: Record<Phase, string> = {
    idle: 'i mean you found me',
    arrive: 'something showed up',
    beam: 'beam locked on',
    swallow: 'yep, that happened',
    depart: 'heading up',
    'warp-out': 'gone',
    'warp-in': 'landed'
}

/**
 * The same line from Ban, who is not an alien. The saucer comes anyway (it
 * cannot tell the two of them apart), so he narrates it as someone else's
 * lift. There is no idle line: while nothing is happening he shows Alen's
 * confession, struck out. The two warp lines only keep the record whole: his
 * page changes are redactions, which the saucer's phases never announce.
 */
const BAN_PHASE_STATUS: Record<Exclude<Phase, 'idle'>, string> = {
    arrive: 'That is for him.',
    beam: 'It cannot tell us apart.',
    swallow: 'Typical.',
    depart: 'Going up.',
    'warp-out': 'Gone.',
    'warp-in': 'Back.'
}

/**
 * What it is like up there. Deliberately absurd, but it counts down for real.
 * Plain rows: a name, and the figure in the data face.
 */
function OrbitReadout({ remaining }: { remaining: number }) {
    const elapsed = ORBIT_SECONDS - remaining
    const altitude = (410 + elapsed * 2.3).toFixed(1)
    const ROW = 'flex items-baseline justify-between gap-6 border-b border-border py-2'
    const VALUE = 'font-data text-[0.8rem] tabular-nums text-foreground'

    return (
        <dl className="max-w-[17rem] border-t border-border text-sm text-muted-foreground">
            <div className={ROW}>
                <dt>altitude</dt>
                <dd className={VALUE}>{altitude} km</dd>
            </div>
            <div className={ROW}>
                <dt>air</dt>
                <dd className={VALUE}>
                    <Persona alen="fine, apparently" ban="stale" />
                </dd>
            </div>
            <div className={ROW}>
                <dt>back in</dt>
                <dd className={VALUE}>{remaining}s</dd>
            </div>
        </dl>
    )
}

export function AlienReveal() {
    const [phase, setPhase] = useState<Phase>('idle')
    const [inOrbit, setInOrbit] = useState(false)
    const [remaining, setRemaining] = useState(ORBIT_SECONDS)
    const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

    const track = (t: ReturnType<typeof setTimeout>) => {
        timersRef.current.push(t)
        return t
    }

    // Mirror the abduction's phase for the small line after the heading
    useEffect(() => {
        const onPhase = (e: Event) => setPhase((e as CustomEvent<Phase>).detail)
        window.addEventListener(UFO_PHASE_EVENT, onPhase)
        return () => window.removeEventListener(UFO_PHASE_EVENT, onPhase)
    }, [])

    /** Abduct, then leave the visitor up there */
    const runSequence = useCallback((delay: number) => {
        track(
            setTimeout(() => {
                ufoAbduct()
                track(
                    setTimeout(() => {
                        setRemaining(ORBIT_SECONDS)
                        setInOrbit(true)
                    }, ORBIT_AT_MS)
                )
            }, delay)
        )
    }, [])

    useEffect(() => {
        runSequence(SUMMON_DELAY_MS)
        const timers = timersRef.current
        return () => timers.forEach(clearTimeout)
    }, [runSequence])

    // Countdown while in orbit; hitting zero drops the visitor home
    useEffect(() => {
        if (!inOrbit) return
        const tick = setInterval(() => {
            setRemaining((r) => {
                if (r <= 1) {
                    clearInterval(tick)
                    setInOrbit(false)
                    return 0
                }
                return r - 1
            })
        }, 1000)
        return () => clearInterval(tick)
    }, [inOrbit])

    const returned = !inOrbit && remaining < ORBIT_SECONDS

    const goAgain = () => {
        setRemaining(ORBIT_SECONDS)
        runSequence(0)
    }

    const alenHeading = inOrbit ? "yeah that's earth down there" : 'ok, you got me'

    return (
        <>
            <SpaceShader visible={inOrbit} />
            {/* In orbit the planet has the bottom of the screen, so the words keep to the rest */}
            <ToyPage className={cn('relative z-10', inOrbit && 'pb-[30vh]')}>
                <header className="mb-6">
                    {/* What he wrote, not crossed out any more. Above the English, and larger than it
                        has been anywhere else. */}
                    <OnlyAlen as="div">
                        <ScriptLine text={alenHeading} className="mb-4 text-[1.2rem] sm:text-[1.5rem]" />
                    </OnlyAlen>
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                        <h1
                            className={`text-display ${
                                inOrbit
                                    ? 'text-[2rem] sm:text-5xl md:text-[3.5rem] ban:text-6xl ban:sm:text-7xl ban:md:text-[6rem]'
                                    : 'text-[2.4rem] sm:text-6xl md:text-[4.5rem] ban:text-8xl ban:sm:text-9xl ban:md:text-[10rem]'
                            }`}
                        >
                            <Persona alen={alenHeading} ban={inOrbit ? 'There was a bus to catch.' : 'No.'} />
                        </h1>
                        {/* The line that follows the saucer. It changes with a hard cut; each
                            line is whole from its first frame. */}
                        <p className="text-sm text-muted-foreground" role="status">
                            <Persona
                                alen={inOrbit ? 'somewhere up here' : PHASE_STATUS[phase]}
                                ban={
                                    inOrbit ? (
                                        'Low orbit. Not my idea.'
                                    ) : phase === 'idle' ? (
                                        <span className="struck">ok, you got me</span>
                                    ) : (
                                        BAN_PHASE_STATUS[phase]
                                    )
                                }
                            />
                        </p>
                    </div>
                </header>

                <div className="has-orig mb-7">
                    <Original
                        text={
                            inOrbit
                                ? 'smaller than youd think take a sec ill drop you back down soon'
                                : 'you werent supposed to find this page someones coming to sort it out'
                        }
                    />
                    <p className="text-lg sm:text-xl text-foreground/85 leading-normal max-w-[36ch]">
                        <Persona
                            alen={
                                inOrbit
                                    ? "smaller than you'd think. take a sec, i'll drop you back down soon."
                                    : returned
                                      ? "you're back. mostly intact. let's not talk about this again."
                                      : "you weren't supposed to find this page. someone's coming to sort it out"
                            }
                            ban={
                                inOrbit
                                    ? "He shows Earth to everyone. We go back down when it notices I'm not him."
                                    : returned
                                      ? 'That proves nothing. I still take the bus.'
                                      : 'The saucer is his. I take the bus.'
                            }
                        />
                    </p>
                </div>

                {inOrbit && (
                    <div className="mb-7">
                        <OrbitReadout remaining={remaining} />
                    </div>
                )}

                {/* Controls. The row keeps its height while there is nothing in it, so the
                    words above do not shift when the buttons arrive. */}
                <div className="flex flex-wrap items-center gap-2 min-h-11">
                    {inOrbit ? (
                        <button type="button" onClick={() => setInOrbit(false)} className={TOY_BUTTON_MAIN}>
                            <Persona alen="put me back" ban="Put me back" />
                        </button>
                    ) : (
                        returned && (
                            <>
                                <button type="button" onClick={goAgain} className={TOY_BUTTON_MAIN}>
                                    <Persona alen="again?" ban="Again" />
                                </button>
                                <Link href="/human" className={TOY_BUTTON}>
                                    <Persona alen="i saw nothing" ban="I saw nothing" />
                                </Link>
                            </>
                        )
                    )}
                </div>
            </ToyPage>
        </>
    )
}
