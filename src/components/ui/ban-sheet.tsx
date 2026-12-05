'use client'

import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { OnlyBan } from '@/components/persona'
import { AlienGlyph, scriptLines } from './alien-script'

/** A small repeatable random stream from a string, so a sheet tears the same way on the server and in the browser */
function stream(seed: string) {
    let state = 0
    for (const char of seed) state = (state * 31 + char.charCodeAt(0)) >>> 0
    return () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296
}

/** Points along the top and bottom edges, and along each side */
const EDGE_POINTS = 26
const SIDE_POINTS = 5
/** How far an edge wanders in from the box, in px */
const EDGE_TEAR = 5
const SIDE_TEAR = 1.6

/**
 * The outline of a sheet torn off a pad by hand: ragged along the top and
 * bottom, nearly straight down the sides. Different for every seed, the same
 * every time for a given one.
 */
function torn(seed: string): { outline: string; tilt: string } {
    const next = stream(seed)
    const points: string[] = []
    for (let i = 0; i <= EDGE_POINTS; i++) {
        points.push(`${((i / EDGE_POINTS) * 100).toFixed(1)}% ${(next() * EDGE_TEAR).toFixed(1)}px`)
    }
    for (let i = 1; i < SIDE_POINTS; i++) {
        points.push(`calc(100% - ${(next() * SIDE_TEAR).toFixed(1)}px) ${((i / SIDE_POINTS) * 100).toFixed(0)}%`)
    }
    for (let i = EDGE_POINTS; i >= 0; i--) {
        points.push(`${((i / EDGE_POINTS) * 100).toFixed(1)}% calc(100% - ${(next() * EDGE_TEAR).toFixed(1)}px)`)
    }
    for (let i = SIDE_POINTS - 1; i > 0; i--) {
        points.push(`${(next() * SIDE_TEAR).toFixed(1)}px ${((i / SIDE_POINTS) * 100).toFixed(0)}%`)
    }
    // Pasted by hand, so never square to the page: between 0.25 and 0.8 of a degree, either way
    const lean = 0.25 + next() * 0.55
    return { outline: `polygon(${points.join(',')})`, tilt: `${(next() < 0.5 ? -lean : lean).toFixed(2)}deg` }
}

interface BanSheetProps {
    /** Anything that is this sheet's alone (its title will do). Decides how it is torn. */
    seed: string
    /** What Alen had here, in his word for it. Shown under the corner when it is peeled. */
    under: string
    /** A few more of his words, under that one */
    underNote?: string
    /** Which corner is dog-eared. Pick the one with nothing to press in it. */
    corner?: 'br' | 'tr'
    /** On the outer box, which is the one that takes part in the page's layout */
    className?: string
    /** On the sheet itself, which holds the content */
    sheetClassName?: string
    children: ReactNode
}

/**
 * A sheet of Ban's paper, pasted over whatever Alen had in this spot.
 *
 * There is one copy of the content and it is Alen's layout. For Alen the two
 * boxes this adds do nothing at all: every rule that makes it paper is under
 * `html[data-persona='ban']` in styles/ban.css. For Ban the inner box becomes
 * an opaque off-white sheet with torn edges, set a fraction of a degree off
 * square, and inside it the colour tokens are re-pointed at ink and paper, so
 * whatever is on it (links, muted text, borders, buttons) reads on paper
 * without knowing it is there.
 *
 * One corner is dog-eared. Pointing at it, focusing it or tapping it peels
 * the sheet back far enough to show what is underneath: Alen's page, with its
 * green still in. That is a look, never the only way to read anything.
 *
 * An <Original> that belongs to the same block goes outside this, as its
 * sibling: it hangs in the margin, where the paper's edge would cut it off.
 */
export function BanSheet({
    seed,
    under,
    underNote,
    corner = 'br',
    className,
    sheetClassName,
    children
}: BanSheetProps) {
    const underId = useId()
    // Three ways to hold the corner back. A click or a tap pins it; the mouse
    // and the keyboard only hold it while they are there.
    const [pinned, setPinned] = useState(false)
    const [pointed, setPointed] = useState(false)
    const [focused, setFocused] = useState(false)
    const peeled = pinned || pointed || focused

    const { outline, tilt } = torn(seed)
    const glyphs = scriptLines(under, 1, 6)[0]

    return (
        <div
            className={`ban-sheet-wrap ${className ?? ''}`}
            data-corner={corner}
            data-peeled={peeled ? '' : undefined}
            style={{ '--ban-torn': outline, '--ban-tilt': tilt } as CSSProperties}
        >
            <OnlyBan>
                <span id={underId} className="ban-sheet-under" aria-hidden="true">
                    <span className="ban-sheet-under-script">
                        {glyphs.map((index, i) =>
                            index === null ? (
                                <span key={i} className="w-1.5" />
                            ) : (
                                <AlienGlyph key={i} index={index} className="w-2.5 h-2.5" />
                            )
                        )}
                    </span>
                    <b>{under}</b>
                    {/* The space is for a screen reader: this box is read out as the button's description */}
                    {underNote && <span> {underNote}</span>}
                </span>
            </OnlyBan>
            <div className={`ban-sheet ${sheetClassName ?? ''}`}>{children}</div>
            <OnlyBan>
                <span className="ban-sheet-flap" aria-hidden="true" />
                <button
                    type="button"
                    className="ban-sheet-peel"
                    aria-label="See what Alen had here"
                    aria-describedby={underId}
                    aria-pressed={pinned}
                    onClick={() => setPinned((was) => !was)}
                    // Touch has no hover to leave, so only a mouse holds it this way
                    onPointerEnter={(event) => event.pointerType === 'mouse' && setPointed(true)}
                    onPointerLeave={() => setPointed(false)}
                    onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
                    onBlur={() => setFocused(false)}
                    onKeyDown={(event) => event.key === 'Escape' && setPinned(false)}
                />
            </OnlyBan>
        </div>
    )
}
