'use client'

import { useEffect, useRef, useState } from 'react'
import { Persona } from '@/components/persona'
import { getPersona } from '@/lib/persona'
import { Print } from '../art'

/** The two o's, in the picture's own pixels (785 by 365) */
const OS = [218.6, 436]

/** One pen stroke: in from the left under the word, once round the o, and out the other side */
function stroke(cx: number) {
    const [cy, rx, ry, k] = [183, 124, 112, 0.5523]
    const foot = cy + ry
    return [
        `M 6 316 C ${cx * 0.35} 342, ${cx - 90} ${foot + 8}, ${cx} ${foot}`,
        `C ${cx + rx * k} ${foot - 4}, ${cx + rx} ${cy + ry * k}, ${cx + rx} ${cy}`,
        `C ${cx + rx} ${cy - ry * k}, ${cx + rx * k} ${cy - ry}, ${cx} ${cy - ry}`,
        `C ${cx - rx * k} ${cy - ry}, ${cx - rx} ${cy - ry * k}, ${cx - rx + 2} ${cy + 6}`,
        `C ${cx - rx + 4} ${cy + ry * k + 14}, ${cx - rx * 0.4} ${foot + 24}, ${cx + 60} ${foot + 26}`,
        `S 700 344, 782 304`
    ].join(' ')
}

const DRAW_MS = 900

/**
 * The game Loop's site opens with: pick an o, and the pen goes round one of
 * them. It is a fair coin for Alen. Ban moves the loop to the other one.
 */
export function LoopToy() {
    const [round, setRound] = useState<{ n: number; on: 0 | 1; hit: boolean } | null>(null)
    const [score, setScore] = useState({ right: 0, of: 0 })
    const [drawn, setDrawn] = useState(true)
    const timer = useRef(0)
    useEffect(() => () => window.clearTimeout(timer.current), [])

    const pick = (o: 0 | 1) => {
        if (!drawn) return
        const hit = getPersona() === 'ban' ? false : Math.random() < 0.5
        setRound({ n: (round?.n ?? 0) + 1, on: hit ? o : o === 0 ? 1 : 0, hit })
        setDrawn(false)
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        timer.current = window.setTimeout(
            () => {
                setDrawn(true)
                setScore((s) => ({ right: s.right + (hit ? 1 : 0), of: s.of + 1 }))
            },
            still ? 0 : DRAW_MS
        )
    }

    const tally = `${score.right} of ${score.of}`

    return (
        <div className="toy loop">
            <div className="loop-word">
                <Print name="loop" flipOrder={6} />
                {round && (
                    <svg key={round.n} className="loop-pen" viewBox="0 0 785 365" aria-hidden="true">
                        <path d={stroke(OS[round.on])} pathLength={1} />
                    </svg>
                )}
                <button
                    type="button"
                    className="loop-o"
                    style={{ left: `${(OS[0] / 785) * 100}%` }}
                    onClick={() => pick(0)}
                >
                    <span className="sr-only">the first o</span>
                </button>
                <button
                    type="button"
                    className="loop-o"
                    style={{ left: `${(OS[1] / 785) * 100}%` }}
                    onClick={() => pick(1)}
                >
                    <span className="sr-only">the second o</span>
                </button>
            </div>
            <p className="loop-note hand" role="status">
                {!round || !drawn ? (
                    <Persona alen="which o gets the loop?" ban="pick an o. go on." />
                ) : round.hit ? (
                    <Persona alen={`that one. ${tally}`} ban={`that one. ${tally}`} />
                ) : (
                    <Persona alen={`the other one. ${tally}`} ban={`the other one. ${tally}`} />
                )}
            </p>
        </div>
    )
}
