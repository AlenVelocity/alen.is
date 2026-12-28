'use client'

import { useState } from 'react'
import { Persona } from '@/components/persona'
import { Print } from '../art'

/**
 * MeowScript's own opening, in stickers: the cat is above the clouds, you let
 * go, and it lands in the box next to the TV. The whole picture is the button,
 * and nothing on it says so: only a screen reader gets a name for it.
 * Every move is a CSS transition on data-open (styles/pages/building.css), so
 * pressing again half-way turns it round from wherever it is.
 */
export function MeowscriptToy() {
    const [open, setOpen] = useState(false)
    // Nothing to announce until it has been pressed
    const [pressed, setPressed] = useState(false)

    return (
        <div className="toy meow" data-open={open}>
            <button
                type="button"
                className="toy-press"
                onClick={() => {
                    setOpen(!open)
                    setPressed(true)
                }}
            >
                <Print name="meow-tv" className="meow-tv" flipOrder={2} late />
                <Print name="meow-box" className="meow-box" flipOrder={3} late />
                <Print name="meow-cat" className="meow-cat" flipOrder={2} priority />
                <Print name="meow-cloud" className="meow-cloud" flipOrder={1} priority />
                <span className="sr-only">
                    {open ? <Persona alen="back up" ban="again" /> : <Persona alen="let go" ban="drop it" />}
                </span>
            </button>
            <span className="sr-only" role="status">
                {pressed &&
                    (open
                        ? 'The cat landed in a box, next to a TV with MeowScript on it.'
                        : 'The cat is above the clouds.')}
            </span>
        </div>
    )
}
