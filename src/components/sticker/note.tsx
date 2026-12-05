'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Arrows as Alen would draw them in excalidraw: one wobbly stroke and a
 * two-line head. Drawn in a 120 × 60 box; the note puts the words at the
 * tail end and the arrow points away from them.
 */
const ARROWS = {
    // from the words on the right, curving to something on the left
    left: { body: 'M112 34 C 88 44, 58 46, 22 30', head: 'M34 22 L 21 30 L 33 40' },
    // from the words on the left, to something on the right
    right: { body: 'M8 34 C 32 46, 66 44, 98 28', head: 'M86 21 L 99 28 L 88 39' },
    // from the words below, up to something above
    up: { body: 'M30 56 C 22 40, 30 22, 52 8', head: 'M39 8 L 53 7 L 49 20' },
    // from the words above, down to something below
    down: { body: 'M24 4 C 18 22, 30 42, 56 52', head: 'M44 54 L 57 52 L 52 40' },
    // a loop: for notes that point back at what they sit under
    loop: {
        body: 'M10 40 C 30 58, 52 50, 50 32 C 48 18, 30 22, 38 36 C 46 50, 80 52, 104 26',
        head: 'M92 22 L 105 25 L 99 37'
    }
} as const

export type ArrowDirection = keyof typeof ARROWS

interface NoteProps {
    children: ReactNode
    arrow?: ArrowDirection
    /** Where the arrow goes relative to the words */
    arrowSide?: 'before' | 'after' | 'above' | 'below'
    tilt?: number
    className?: string
    style?: CSSProperties
    arrowWidth?: number
}

/**
 * A handwritten note in the margin, written (and its arrow drawn) the first
 * time it scrolls into view. Notes are asides: decorative to the layout,
 * but their words are real text, so they are read out in order.
 */
export function Note({
    children,
    arrow,
    arrowSide = 'before',
    tilt = -3,
    className,
    style,
    arrowWidth = 72
}: NoteProps) {
    const ref = useRef<HTMLSpanElement>(null)
    const [seen, setSeen] = useState(false)

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setSeen(true)
                    io.disconnect()
                }
            },
            { rootMargin: '0px 0px -12% 0px' }
        )
        io.observe(el)
        return () => io.disconnect()
    }, [])

    const svg = arrow ? (
        <svg
            viewBox="0 0 120 60"
            width={arrowWidth}
            height={arrowWidth / 2}
            aria-hidden="true"
            className="shrink-0 overflow-visible"
        >
            <path d={ARROWS[arrow].body} pathLength={1} />
            <path d={ARROWS[arrow].head} pathLength={1} />
        </svg>
    ) : null

    const vertical = arrowSide === 'above' || arrowSide === 'below'

    return (
        <span
            ref={ref}
            className={cn('note hand', vertical ? 'flex-col' : 'items-center', className)}
            data-seen={seen}
            style={{ rotate: `${tilt}deg`, ...style }}
        >
            {(arrowSide === 'before' || arrowSide === 'above') && svg}
            <span className="note-text">{children}</span>
            {(arrowSide === 'after' || arrowSide === 'below') && svg}
        </span>
    )
}
