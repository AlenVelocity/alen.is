'use client'

import { useCallback, useEffect, useRef } from 'react'
import { api } from '@/trpc/react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { posthog } from '@/components/posthog-provider'
import { cn } from '@/lib/utils'
import { Persona, OnlyAlen, OnlyBan } from '@/components/persona'
import { Saucer } from './saucer'
import '@/styles/writing.css'

/**
 * The blog's answer to Medium's clap. Tap repeatedly, up to a cap.
 *
 * For Alen a tap beams the post up to the mothership. Ban's posts are
 * statements, so for him the same tap stamps one. Same counter and same
 * mutation either way. It is a plain button that says what it does: the only
 * thing that moves is its icon, once per tap, and the tally beside it.
 *
 * Only the reader's own tally is shown. The global total is neither rendered
 * nor fetchable (the API has no read endpoint yet, see routers/signals.ts,
 * which keeps the older storage name).
 *
 * Taps land instantly against local state and batch into a single mutation
 * once the tapping stops, so a burst of 30 costs one request.
 */

const MAX_BEAMS = 50
/** Quiet period after the last tap before the accumulated taps are sent */
const FLUSH_DELAY_MS = 900

/** Ban's side of the button: a rubber stamp, handle up. Inherits currentColor. */
function Stamp({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="5.5" r="3.5" />
            <path d="M10.5 8h3l1 6h-5z" />
            <rect x="4" y="14" width="16" height="4" />
            <rect x="3" y="20" width="18" height="1.5" />
        </svg>
    )
}

export function BeamUp({ slug }: { slug: string }) {
    const [mine, setMine] = useLocalStorage<number>(`blog-beams:${slug}`, 0)

    const pendingRef = useRef(0)
    const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    /**
     * Authoritative running tally. Reading `mine` in the click handler would
     * see the value from the last render, so a fast burst of taps would all
     * compute the same "+1". The ref advances synchronously instead.
     */
    const mineRef = useRef(mine)

    // Pick up the value restored from localStorage after mount
    useEffect(() => {
        mineRef.current = mine
    }, [mine])

    const { mutate } = api.signals.boost.useMutation({
        // Fire-and-forget: a dropped tap isn't worth interrupting anyone over
        onError: () => {}
    })

    const flush = useCallback(() => {
        const amount = pendingRef.current
        pendingRef.current = 0
        if (amount > 0) mutate({ slug, amount })
    }, [mutate, slug])

    // Don't lose buffered taps when the reader leaves mid-burst
    useEffect(() => {
        const onHide = () => {
            if (flushTimerRef.current) clearTimeout(flushTimerRef.current)
            flush()
        }
        window.addEventListener('pagehide', onHide)
        return () => {
            window.removeEventListener('pagehide', onHide)
            onHide()
        }
    }, [flush])

    const maxed = mine >= MAX_BEAMS

    const handleBeam = () => {
        if (mineRef.current >= MAX_BEAMS) return

        const next = mineRef.current + 1
        mineRef.current = next
        setMine(next)
        pendingRef.current += 1

        if (flushTimerRef.current) clearTimeout(flushTimerRef.current)
        flushTimerRef.current = setTimeout(flush, FLUSH_DELAY_MS)

        if (next === 1) posthog.capture('blog_beam_up', { slug })
    }

    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={handleBeam}
                    disabled={maxed}
                    className={cn(
                        'inline-flex min-h-11 items-center gap-2.5 rounded-sm border px-4 text-sm font-medium transition-[color,border-color,scale] duration-150',
                        maxed
                            ? 'cursor-default border-border text-muted-foreground'
                            : 'border-border hover:border-accent hover:text-accent active:[scale:0.97] active:border-accent active:text-accent'
                    )}
                >
                    {/* Keyed on the tally, so each tap plays the icon's one small move again.
                        Nothing has been tapped at 0, so nothing moves on load. */}
                    <span key={mine} className={cn('block', mine > 0 && 'writing-beam-hop')}>
                        <OnlyAlen>
                            <Saucer className="h-auto w-6" />
                        </OnlyAlen>
                        <OnlyBan>
                            <Stamp className="h-5 w-5" />
                        </OnlyBan>
                    </span>
                    <Persona alen="beam it up" ban="Stamp it" />
                </button>

                {/* The reader's own tally. The global total stays private */}
                <span
                    className={cn(
                        'font-data text-sm tabular-nums transition-colors duration-150',
                        mine > 0 ? 'text-accent' : 'text-muted-foreground'
                    )}
                >
                    <span className="sr-only">
                        <Persona alen="times you beamed it up: " ban="Times you stamped it: " />
                    </span>
                    <span aria-hidden="true">×</span>
                    {mine}
                </span>
            </div>

            <p className="text-sm text-muted-foreground" aria-live="polite">
                <Persona
                    alen={maxed ? "ok that's plenty, thanks" : 'tap the saucer to beam this post up'}
                    ban={maxed ? `${MAX_BEAMS}. The stamp is out of ink.` : "Stamp it if you read it. I'm counting."}
                />
            </p>
        </div>
    )
}
