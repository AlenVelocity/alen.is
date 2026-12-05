'use client'

import { useEffect, useRef, useState } from 'react'
import { AlienGlyph, glyphIndex } from './alien-script'

/** How long each frame of his script shows before the next, in ms */
const FRAME_MS = 70
const FRAMES = 2

/**
 * "person" on the home page. Point at it and it turns into "alien": the word
 * steps through two frames of his script and comes out in English, and the
 * ship in the hero leans toward it (that part is CSS:
 * `.hero:has(.person-word[data-alien='true'])`). Leave and it goes back the
 * same way.
 *
 * With a mouse it follows the pointer. On a touch screen or from the keyboard
 * there is no hover, so pressing it toggles. Under reduced motion the word
 * simply changes.
 */
export function GlitchPersonWord({ className }: { className?: string }) {
    const [isAlien, setIsAlien] = useState(false)
    /** Which frame of script is showing, or null when the English is */
    const [frame, setFrame] = useState<number | null>(null)
    const mouse = useRef(false)
    const timers = useRef<number[]>([])

    useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

    const set = (next: boolean) => {
        if (next === isAlien) return
        timers.current.forEach(window.clearTimeout)
        timers.current = []
        setIsAlien(next)
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setFrame(null)
        for (let f = 0; f < FRAMES; f++) timers.current.push(window.setTimeout(() => setFrame(f), f * FRAME_MS))
        timers.current.push(window.setTimeout(() => setFrame(null), FRAMES * FRAME_MS))
    }

    const word = isAlien ? 'alien' : 'person'

    return (
        <button
            type="button"
            className={`person-word ${className ?? ''}`}
            data-alien={isAlien}
            aria-pressed={isAlien}
            aria-label={word}
            onPointerEnter={(event) => {
                mouse.current = event.pointerType === 'mouse'
                if (mouse.current) set(true)
            }}
            onPointerLeave={(event) => {
                if (event.pointerType === 'mouse') set(false)
            }}
            onClick={(event) => {
                // A mouse click lands while the pointer is already over the word, where
                // hover has done the job. Touch and the keyboard (detail 0) toggle.
                if (mouse.current && event.detail !== 0) return
                set(!isAlien)
            }}
        >
            {frame === null
                ? word
                : [...word].map((char, i) => <AlienGlyph key={i} index={glyphIndex(char, i + frame * 5)} />)}
        </button>
    )
}
