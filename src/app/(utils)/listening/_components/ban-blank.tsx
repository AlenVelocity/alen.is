'use client'

import { useEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import { MarkerLine } from '@/components/marker-line'
import { wantsStill } from '@/lib/motion-pref'

/** He lets you finish typing first */
const PATIENCE_MS = 650

const normal = (text: string) => text.trim().toLowerCase()

/**
 * Ban's answer to a request. There is a blank for a song. Whatever goes in it
 * is crossed out, he writes his own above the line, and then he shows his
 * working: one mark for every time it has been played.
 */
export function BanBlank({ song, plays }: { song: string; plays: number }) {
    const [typed, setTyped] = useState('')
    const [answer, setAnswer] = useState<'no' | 'yes' | null>(null)
    const timer = useRef(0)
    const input = useRef<HTMLInputElement>(null)
    useEffect(() => () => window.clearTimeout(timer.current), [])

    const reply = (text: string) => {
        window.clearTimeout(timer.current)
        if (!text.trim()) return
        const right = normal(text) === normal(song)
        if (right) setTyped(song)
        setAnswer(right ? 'yes' : 'no')
    }

    const startOver = () => {
        if (answer !== 'no') return
        setTyped('')
        setAnswer(null)
    }

    return (
        <form
            autoComplete="off"
            onSubmit={(event) => {
                event.preventDefault()
                if (!answer) reply(typed)
                input.current?.blur()
            }}
        >
            <div className="ban-blank" data-answer={answer ?? undefined}>
                <label htmlFor="ban-blank" className="display">
                    Listening to
                </label>
                <span className="ban-blank-line">
                    <input
                        ref={input}
                        id="ban-blank"
                        className="display"
                        value={typed}
                        maxLength={60}
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="done"
                        onFocus={startOver}
                        onPointerDown={startOver}
                        onChange={(event) => {
                            const { value } = event.target
                            // Typing on after he has crossed it out is the start of another one
                            const text =
                                answer !== 'no' ? value : value.startsWith(typed) ? value.slice(typed.length) : ''
                            setTyped(text)
                            setAnswer(null)
                            window.clearTimeout(timer.current)
                            timer.current = window.setTimeout(() => reply(text), PATIENCE_MS)
                        }}
                    />
                    {answer === 'no' && (
                        <>
                            {/* The same words again, small and struck out, because a line can't be drawn through an input */}
                            <span className="ban-blank-was" aria-hidden="true">
                                <span className="ban-struck">{typed}</span>
                            </span>
                            <span className="ban-blank-is display">{song}</span>
                        </>
                    )}
                    <MarkerLine />
                </span>
            </div>
            <div role="status">
                {answer && (
                    <p className="mt-5 flex flex-wrap items-baseline gap-x-3">
                        <span className="display data text-[1.7rem]">{plays.toLocaleString('en-US')}</span>
                        <span className="hand text-[1.2rem]">
                            {answer === 'yes' ? 'Finally.' : `You meant ${song}.`}
                        </span>
                    </p>
                )}
            </div>
            {answer && <Tally count={plays} />}
        </form>
    )
}

/** Marks in fives, as big as they can be and still all fit in the box */
function Tally({ count }: { count: number }) {
    const canvas = useRef<HTMLCanvasElement>(null)
    const { resolvedTheme } = useTheme()
    /** Scratched once. A resize or the lights redraw it as it stands */
    const drawn = useRef(false)

    useEffect(() => {
        const el = canvas.current
        const pen = el?.getContext('2d')
        if (!el || !pen) return
        let frame = 0
        let width = 0

        const draw = () => {
            cancelAnimationFrame(frame)
            width = el.clientWidth
            const height = el.clientHeight
            const dpr = Math.min(2, window.devicePixelRatio || 1)
            el.width = width * dpr
            el.height = height * dpr
            pen.scale(dpr, dpr)

            const groups = Math.ceil(count / 5)
            let size = width < 500 ? 56 : 84
            while (size > 2 && Math.floor(width / size) * Math.floor(height / (size * 1.12)) < groups) size *= 0.99
            const perRow = Math.floor(width / size)
            const [w, h] = [size * 0.66, size * 0.74]
            // A hand is never straight, but it is the same hand every time it's redrawn
            let seed = count
            const wobble = () => {
                seed = (seed * 16807) % 2147483647
                return (seed / 2147483647 - 0.5) * size * 0.14
            }
            pen.lineCap = 'round'
            pen.lineWidth = Math.max(0.55, Math.min(6, size * 0.088))
            pen.strokeStyle = `hsl(${getComputedStyle(el).getPropertyValue('--hand')})`

            const mark = (i: number) => {
                const group = Math.floor(i / 5)
                const x = (group % perRow) * size + size * 0.1
                const y = Math.floor(group / perRow) * size * 1.12 + size * 0.14
                pen.beginPath()
                if (i % 5 < 4) {
                    const at = x + (w * ((i % 5) + 0.35)) / 4
                    pen.moveTo(at + wobble(), y + wobble())
                    pen.quadraticCurveTo(at + wobble(), y + h / 2, at + wobble(), y + h + wobble())
                } else {
                    pen.moveTo(x - w * 0.06 + wobble(), y + h * 0.8 + wobble())
                    pen.lineTo(x + w * 1.02 + wobble(), y + h * 0.2 + wobble())
                }
                pen.stroke()
            }

            let i = 0
            if (drawn.current || wantsStill()) {
                while (i < count) mark(i++)
                return
            }
            const takes = Math.min(1300, 260 + count)
            let start = 0
            const step = (now: number) => {
                start ||= now
                const t = Math.min(1, (now - start) / takes)
                const upTo = Math.ceil(count * t * t * (3 - 2 * t))
                while (i < upTo) mark(i++)
                if (t < 1) frame = requestAnimationFrame(step)
                else drawn.current = true
            }
            frame = requestAnimationFrame(step)
        }

        draw()
        const observer = new ResizeObserver(() => {
            if (el.clientWidth === width) return
            drawn.current = true
            draw()
        })
        observer.observe(el)
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
        }
    }, [count, resolvedTheme])

    return <canvas ref={canvas} className="ban-tally" aria-hidden="true" />
}
