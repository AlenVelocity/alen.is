'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '@/trpc/react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { posthog } from '@/components/posthog-provider'
import { Persona } from '@/components/persona'

/**
 * The blog's answer to Medium's clap: a tally, the way you'd count anything
 * on paper. Each tap draws one stroke in the margin, four up and one across,
 * up to fifty. Ban counts the same way; he just says so.
 *
 * Same counter as the old saucer button (`blog-beams:<slug>` in
 * localStorage, `signals.boost` on the server), so readers keep their marks.
 * Only the reader's own tally is shown: the global total has no read endpoint.
 *
 * Taps land instantly against local state and batch into a single mutation
 * once the tapping stops, so a burst of 30 costs one request.
 */

const MAX_MARKS = 50
/** Quiet period after the last tap before the accumulated taps are sent */
const FLUSH_DELAY_MS = 900

/** A small, fixed wobble per stroke, so the marks look drawn and stay put between renders */
function wobble(i: number, salt: number) {
    const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
    return (x - Math.floor(x) - 0.5) * 2
}

/** One stroke of a group: the first four stand up, the fifth crosses them */
function strokePath(i: number) {
    const n = i % 5
    if (n === 4) {
        return `M1 ${22 + wobble(i, 1) * 2} C 10 ${15 + wobble(i, 2) * 2}, 20 ${11 + wobble(i, 3) * 2}, 31 ${4 + wobble(i, 4) * 2}`
    }
    const x = 5 + n * 7 + wobble(i, 5)
    return `M${x} ${2 + wobble(i, 6)} Q ${x + wobble(i, 7) * 1.5} 14, ${x + wobble(i, 8)} ${26 + wobble(i, 9)}`
}

export function Tally({ slug }: { slug: string }) {
    const [mine, setMine] = useLocalStorage<number>(`blog-beams:${slug}`, 0)
    /** Marks from this visit draw themselves; the ones already there just are */
    const [drawnFrom, setDrawnFrom] = useState<number | null>(null)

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

    const maxed = mine >= MAX_MARKS

    const mark = () => {
        if (mineRef.current >= MAX_MARKS) return
        if (drawnFrom === null) setDrawnFrom(mineRef.current)

        const next = mineRef.current + 1
        mineRef.current = next
        setMine(next)
        pendingRef.current += 1

        if (flushTimerRef.current) clearTimeout(flushTimerRef.current)
        flushTimerRef.current = setTimeout(flush, FLUSH_DELAY_MS)

        // Same event name as the saucer had, so the numbers carry on
        if (next === 1) posthog.capture('blog_beam_up', { slug })
    }

    const groups = Array.from({ length: Math.ceil(mine / 5) }, (_, g) =>
        Array.from({ length: Math.min(5, mine - g * 5) }, (_, k) => g * 5 + k)
    )

    return (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
                type="button"
                onClick={mark}
                disabled={maxed}
                className="tally-button hand min-h-11 text-[1.15rem] -rotate-1 enabled:cursor-pointer disabled:cursor-default"
            >
                <Persona
                    alen={maxed ? "ok that's plenty, thanks" : 'read it? leave a mark'}
                    ban={maxed ? `${MAX_MARKS}. I've stopped counting.` : "Mark it if you read it. I'm counting."}
                />
            </button>

            {mine > 0 && (
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-live="polite">
                    {groups.map((group, g) => (
                        <svg
                            key={g}
                            viewBox="0 0 32 28"
                            width={32}
                            height={28}
                            aria-hidden="true"
                            className="tally-group overflow-visible"
                        >
                            {group.map((i) => (
                                <path
                                    key={i}
                                    d={strokePath(i)}
                                    pathLength={1}
                                    className={drawnFrom !== null && i >= drawnFrom ? 'tally-fresh' : undefined}
                                />
                            ))}
                        </svg>
                    ))}
                    <span className="data text-sm text-muted-foreground">
                        <Persona alen={`${mine} from you`} ban={`${mine}. Noted.`} />
                    </span>
                </span>
            )}
        </div>
    )
}
