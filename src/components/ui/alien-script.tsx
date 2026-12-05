import type { CSSProperties, ReactNode } from 'react'
import { Persona } from '@/components/persona'

/**
 * Alen's script. Sixteen glyphs built from the same few parts (a ring, half a
 * ring, a nucleus, a stem), so they read as one hand. They are drawn, not
 * typed: no font has them, which is the point. A 20 by 20 box, stroked in
 * currentColor.
 */
const RING = 'M10 3a7 7 0 1 0 .01 0'
const DOT = (x: number, y: number) => `M${x} ${y}h.01`

const GLYPHS: string[] = [
    // ring
    RING,
    // ring with a nucleus
    `${RING}${DOT(10, 10)}`,
    // ring with a stem coming down from the top
    `${RING}M10 3v6.5`,
    // dome over a dot
    `M3 12a7 7 0 0 1 14 0${DOT(10, 16)}`,
    // cup on a stem
    'M3 7a7 7 0 0 0 14 0M10 14v4',
    // ring with a bar
    `${RING}M5.5 10h9`,
    // open to the right, a dot in the mouth
    `M13 3.7a7 7 0 1 0 0 12.6${DOT(15.5, 10)}`,
    // open to the left, a dot in the mouth
    `M7 3.7a7 7 0 1 1 0 12.6${DOT(4.5, 10)}`,
    // ring inside a ring
    `${RING}M10 7a3 3 0 1 0 .01 0`,
    // three quarters of a ring, a dot where the rest would be
    `M17 10a7 7 0 1 1-7-7${DOT(15.2, 4.8)}`,
    // small ring with a tail
    'M10 3a4.5 4.5 0 1 0 .01 0M10 12v6',
    // stem into a cup
    'M10 18v-7M4 5a6 6 0 0 0 12 0',
    // three cells
    'M10 3.5a2 2 0 1 0 .01 0M5 12.5a2 2 0 1 0 .01 0M15 12.5a2 2 0 1 0 .01 0',
    // dome inside a dome
    'M3 14a7 7 0 0 1 14 0M6.5 14a3.5 3.5 0 0 1 7 0',
    // ring, crossed
    `${RING}M6 6l8 8`,
    // dome with a leg and a nucleus
    `M3 11a7 7 0 0 1 14 0M3 11v6${DOT(10, 11)}`
]

/**
 * Which glyph stands in for a character. Fixed by the character and where it
 * sits, so the server and the browser draw the same thing and a word always
 * looks the same.
 */
export function glyphIndex(char: string, position: number): number {
    return (char.charCodeAt(0) * 7 + position * 3) % GLYPHS.length
}

/**
 * The sixteen glyphs, drawn once per page as SVG symbols. Every glyph anywhere
 * else is a <use> of one of these, so a margin full of his writing costs a few
 * bytes a letter. Rendered in the root layout.
 */
export function AlienSprite() {
    return (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
            <defs>
                {GLYPHS.map((d, index) => (
                    <symbol key={index} id={`ag${index}`} viewBox="0 0 20 20">
                        <path d={d} />
                    </symbol>
                ))}
            </defs>
        </svg>
    )
}

export function AlienGlyph({ index, className, style }: { index: number; className?: string; style?: CSSProperties }) {
    return (
        <svg
            viewBox="0 0 20 20"
            className={className}
            style={style}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <use href={`#ag${index % GLYPHS.length}`} />
        </svg>
    )
}

/**
 * A phrase the way he would write it: a glyph per letter (his words are
 * shorter than ours, so five at most), broken into lines. The same text always
 * gives the same glyphs, on the server and in the browser.
 */
export function scriptLines(text: string, lines = 3, perLine = 9): (number | null)[][] {
    const words = text
        .toLowerCase()
        .split(/\s+/)
        .map((word) => word.replace(/[^a-z0-9]/g, '').slice(0, 5))
        .filter(Boolean)
    const out: (number | null)[][] = [[]]
    let position = 0
    let previous = -1
    for (const word of words) {
        let line = out[out.length - 1]
        const needed = word.length + (line.length ? 1 : 0)
        if (line.length + needed > perLine) {
            if (out.length >= lines) break
            line = []
            out.push(line)
        } else if (line.length) {
            line.push(null)
        }
        for (const char of word) {
            // Never the same glyph twice running: two alike read as a stutter
            let index = glyphIndex(char, position++)
            if (index === previous) index = (index + 5) % GLYPHS.length
            previous = index
            line.push(index)
        }
    }
    return out
}

interface OriginalProps {
    /** The English this stands beside. He wrote it first; this is that. */
    text: string
    /**
     * `h`: beside a heading. On a narrow screen one line of it sits above the heading.
     * `p`: beside a paragraph or a row. Only shown where there is a margin for it.
     * `title`: always above, lit. The home page's name only.
     */
    kind?: 'h' | 'p' | 'title'
    lines?: number
    perLine?: number
    className?: string
}

/**
 * The original. Every page here is a translation, and what he actually wrote
 * is still printed beside it: in the right margin on a wide screen, as one
 * line above each heading on a narrow one. It is the thing on the page that
 * is his at rest, with nothing moving and nothing hovered.
 *
 * Put it as the FIRST child of an element with the class `has-orig`, inside a
 * column with the class `orig-col` (48rem pages) or `orig-col-wide` (wider
 * ones). The reading lamp (components/ui/reading-lamp.tsx) lights the one
 * beside whatever is being read. All spans, so it can sit inside a heading or
 * a paragraph. Decorative: hidden from screen readers, and Ban's page shows
 * it drained, as something he pasted over.
 */
export function Original({ text, kind = 'p', lines = 3, perLine = 9, className }: OriginalProps) {
    const rows = scriptLines(text, kind === 'title' ? 1 : lines, kind === 'title' ? 14 : perLine)
    let count = 0
    return (
        <span className={`orig ${className ?? ''}`} data-kind={kind} aria-hidden="true">
            {rows.map((row, r) => (
                <span key={r} className="orig-ln">
                    {row.map((index, g) =>
                        index === null ? (
                            <span key={g} className="orig-gap" />
                        ) : (
                            <svg key={g} className="orig-g" style={{ '--i': Math.min(count++, 36) } as CSSProperties}>
                                <use href={`#ag${index}`} />
                            </svg>
                        )
                    )}
                </span>
            ))}
        </span>
    )
}

interface SectionHeadingProps {
    /** Alen's name for the section. Also what the original beside it says. */
    alen: string
    /** Ban's name for it. Defaults to Alen's. */
    ban?: string
    as?: 'h2' | 'h3'
    /**
     * Leave the original out. For a heading that shares a row with something
     * else: the original has to belong to a block as wide as the column, so
     * put `has-orig` and an <Original kind="h" className="basis-full"> on the row.
     */
    bare?: boolean
    className?: string
    /** Anything after the words, inside the heading */
    children?: ReactNode
}

/**
 * The heading of a section: the words, and his original of them. Replaces the
 * small uppercase label with a mark in front.
 */
export function SectionHeading({ alen, ban, as: Tag = 'h2', bare, className, children }: SectionHeadingProps) {
    return (
        <Tag className={`section-label ${bare ? '' : 'has-orig'} ${className ?? ''}`}>
            {!bare && <Original text={alen} kind="h" />}
            <Persona alen={alen} ban={ban ?? alen} />
            {children}
        </Tag>
    )
}
