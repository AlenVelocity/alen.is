'use client'

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Persona } from '@/components/persona'
import { ANTON } from './anton'

/** Rows of words. Each word is a block of its own colour, edge to edge, like a line on Aloud's stage */
type Rows = string[][]

const ALEN: Rows = [['ALEN', 'IS'], ['BUILDING']]
const BAN: Rows = [['BAN'], ['BUILT', 'IT']]

const W = 1000
const H = 400
/** Space between the ink and the edge of its block, and between two letters */
const PAD = 20
const GAP = 9

interface Aim {
    /** Where the pointer is, 0 to 1 each way */
    at: { x: number; y: number } | null
    /** The word turned up to full, counted from the first */
    loud: number | null
}

interface Box {
    x: number
    y: number
    w: number
    h: number
}

const near = (distance: number, reach: number) => Math.exp(-((distance / reach) ** 2))

/** Split `total` between things by weight */
function share(weights: number[], total: number) {
    const sum = weights.reduce((a, b) => a + b, 0)
    return weights.map((weight) => (weight / sum) * total)
}

/**
 * How much room everything wants, as flat lists the spring can chase: a
 * weight per row and one per letter. Measured from where things sit at rest,
 * so growing a letter never moves the thing that made it grow.
 */
function weigh(rows: Rows, { at, loud }: Aim) {
    const row: number[] = []
    const letter: number[] = []
    let word = 0
    rows.forEach((words, r) => {
        const hasLoud = loud !== null && loud >= word && loud < word + words.length
        const y = (r + 0.5) / rows.length
        row.push(1 + (at ? 0.9 * near(at.y - y, 0.42) : 0) + (hasLoud ? 1.9 : 0))

        const natural = words.map((w) => [...w].map((c) => ANTON[c].w))
        const total = natural.flat().reduce((a, b) => a + b, 0)
        const onRow = at ? near(at.y - y, 0.4) : 0
        let run = 0
        words.forEach((_, w) => {
            const isLoud = loud === word + w
            natural[w].forEach((width) => {
                const x = (run + width / 2) / total
                run += width
                letter.push(
                    (width / total) *
                        (1 + (at ? 1.7 * onRow * near(at.x - x, 0.13) : 0)) *
                        (isLoud && words.length > 1 ? 3.2 : 1)
                )
            })
        })
        word += words.length
    })
    return [...row, ...letter]
}

/** Weights to boxes: one per word (its block) and one per letter (its ink) */
function layout(rows: Rows, weights: number[]) {
    const words: Box[] = []
    const letters: Box[] = []
    const heights = share(weights.slice(0, rows.length), H)
    let at = rows.length
    let y = 0
    rows.forEach((row, r) => {
        const h = heights[r]
        const count = row.join('').length
        const widths = share(weights.slice(at, at + count), W - row.length * PAD * 2 - (count - row.length) * GAP)
        at += count
        let x = 0
        let i = 0
        row.forEach((word) => {
            const start = x
            x += PAD
            for (let c = 0; c < word.length; c++) {
                letters.push({ x, y: y + PAD, w: widths[i], h: h - PAD * 2 })
                x += widths[i++] + (c < word.length - 1 ? GAP : 0)
            }
            x += PAD
            words.push({ x: start, y, w: x - start, h })
        })
        y += h
    })
    return { words, letters }
}

const place = (char: string, b: Box) => {
    const { x, w } = ANTON[char]
    const [sx, sy] = [b.w / w, b.h / 1760]
    return `matrix(${sx.toFixed(5)} 0 0 ${(-sy).toFixed(5)} ${(b.x - x * sx).toFixed(2)} ${(b.y + b.h).toFixed(2)})`
}

const REST: Aim = { at: null, loud: null }

function LoudWords({ rows, loud, onPick }: { rows: Rows; loud: number | null; onPick: (word: number) => void }) {
    const svg = useRef<SVGSVGElement>(null)
    const aim = useRef<Aim>(REST)
    const now = useRef(weigh(rows, REST))
    const speed = useRef(now.current.map(() => 0))
    const frame = useRef(0)
    const [first] = useState(() => layout(rows, weigh(rows, REST)))
    const text = rows.flat()
    const chars = [...text.join('')]

    const draw = useCallback(() => {
        const el = svg.current
        if (!el) return
        const { words, letters } = layout(rows, now.current)
        el.querySelectorAll('rect').forEach((rect, i) => {
            // A hair wider and taller, so no line of page shows between two blocks
            rect.setAttribute('x', (words[i].x - 0.5).toFixed(2))
            rect.setAttribute('y', (words[i].y - 0.5).toFixed(2))
            rect.setAttribute('width', (words[i].w + 1).toFixed(2))
            rect.setAttribute('height', (words[i].h + 1).toFixed(2))
        })
        const all = [...rows.flat().join('')]
        el.querySelectorAll('path').forEach((path, i) => path.setAttribute('transform', place(all[i], letters[i])))
    }, [rows])

    /** Runs only while something is still on its way, and stops by itself */
    const wake = useCallback(() => {
        const goal = weigh(rows, aim.current)
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            now.current = goal
            draw()
            return
        }
        if (frame.current) return
        let last = performance.now()
        const step = (t: number) => {
            const dt = Math.min((t - last) / 1000, 0.032)
            last = t
            const target = weigh(rows, aim.current)
            let moving = false
            target.forEach((goal, i) => {
                const pull = 210 * (goal - now.current[i]) - 23 * speed.current[i]
                speed.current[i] += pull * dt
                now.current[i] += speed.current[i] * dt
                if (Math.abs(speed.current[i]) > 0.0005 || Math.abs(goal - now.current[i]) > 0.0005) moving = true
            })
            draw()
            frame.current = moving ? requestAnimationFrame(step) : 0
        }
        frame.current = requestAnimationFrame(step)
    }, [rows, draw])

    useEffect(() => {
        aim.current = { ...aim.current, loud }
        wake()
    }, [loud, wake])
    useEffect(
        () => () => {
            cancelAnimationFrame(frame.current)
            frame.current = 0
        },
        []
    )

    const follow = (e: PointerEvent<SVGSVGElement>) => {
        // A finger is scrolling, not pointing. And with motion turned down, words only move when pressed
        if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const box = e.currentTarget.getBoundingClientRect()
        aim.current = {
            ...aim.current,
            at: { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }
        }
        wake()
    }

    return (
        <svg
            ref={svg}
            className="loud-words"
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={text.join(' ').toLowerCase()}
            onPointerMove={follow}
            onPointerLeave={() => {
                aim.current = { ...aim.current, at: null }
                wake()
            }}
            onClick={(e) => {
                const hit = (e.target as Element).closest('[data-word]')
                if (hit) onPick(Number(hit.getAttribute('data-word')))
            }}
        >
            {text.map((word, i) => {
                const b = first.words[i]
                return (
                    <rect
                        key={word}
                        data-word={i}
                        className={i % 2 ? 'loud-red' : 'loud-plum'}
                        x={b.x - 0.5}
                        y={b.y - 0.5}
                        width={b.w + 1}
                        height={b.h + 1}
                    />
                )
            })}
            {chars.map((char, i) => (
                <path key={i} d={ANTON[char].d} transform={place(char, first.letters[i])} />
            ))}
        </svg>
    )
}

/**
 * Aloud's own trick on the name of the page: the words fill the space whatever
 * happens, so a letter near the pointer takes room from the others. Press a
 * word and it is turned up; the button goes through them one at a time.
 */
export function AloudToy() {
    const [loud, setLoud] = useState<number | null>(null)
    const pick = (word: number) => setLoud((now) => (now === word ? null : word))
    // Both sides have three words
    const next = () => setLoud((now) => (now === null ? 0 : now === 2 ? null : now + 1))

    return (
        <div className="toy aloud">
            <div className="aloud-sheet">
                <Persona
                    as="div"
                    alen={<LoudWords rows={ALEN} loud={loud} onPick={pick} />}
                    ban={<LoudWords rows={BAN} loud={loud} onPick={pick} />}
                />
            </div>
            <button type="button" className="toy-verb toy-verb-button" onClick={next}>
                <span className="lettering">
                    {loud === 2 ? <Persona alen="shh" ban="enough" /> : <Persona alen="louder" ban="louder" />}
                </span>
            </button>
        </div>
    )
}
