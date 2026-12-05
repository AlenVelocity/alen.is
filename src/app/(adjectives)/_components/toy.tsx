import '@/styles/toys.css'
import type { ReactNode } from 'react'
import { Original, scriptLines } from '@/components/ui/alien-script'
import { cn } from '@/lib/utils'

/**
 * The column a toy page sits in: the same 48rem column as every other page,
 * so the claim starts at the left edge the nav starts at ("alen.is / human",
 * and under it, his answer). The stage in layout.tsx centres it top to
 * bottom; the extra room underneath lifts it to where a title sits.
 */
export function ToyPage({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn('orig-col w-full max-w-3xl px-4 pt-10 pb-[calc(2.5rem+7vh)]', className)}>{children}</div>
}

interface ToyTitleProps {
    /** Alen's words for the heading, for the original printed with it */
    original: string
    /** The small line that follows the heading, like the one on a page header */
    small?: ReactNode
    /** Type size classes. Unbounded is wide: check anything new at 390px. */
    size?: string
    className?: string
    children: ReactNode
}

/** The claim: one line of display type, his original of it, and a small line after it. */
export function ToyTitle({
    original,
    small,
    size = 'text-[2.75rem] sm:text-6xl md:text-[5rem] ban:text-7xl ban:sm:text-8xl ban:md:text-[7.5rem]',
    className,
    children
}: ToyTitleProps) {
    return (
        <header className={cn('has-orig mb-6', className)}>
            <Original text={original} kind="h" />
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                {/* Not through cn(): tailwind-merge reads text-display as a colour and drops it */}
                <h1 className={`text-display ${size}`}>{children}</h1>
                {small && <p className="text-sm text-muted-foreground">{small}</p>}
            </div>
        </header>
    )
}

function Glyphs({ row }: { row: number[] }) {
    return row.map((index, g) => (
        <svg key={g} viewBox="0 0 20 20">
            <use href={`#ag${index}`} />
        </svg>
    ))
}

/** One line of script as its words, so a long line can only break between them */
function scriptWords(text: string, perLine: number): number[][] {
    const words: number[][] = [[]]
    for (const index of scriptLines(text, 1, perLine)[0]) {
        if (index === null) words.push([])
        else words[words.length - 1].push(index)
    }
    return words.filter((word) => word.length > 0)
}

/**
 * A word he started writing in his own script and crossed out. Put it right
 * before the English word he wrote instead. `text` is what he nearly said; it
 * only decides which glyphs are drawn.
 */
export function Slip({ text }: { text: string }) {
    return (
        <span className="toy-slip" aria-hidden="true">
            <Glyphs row={scriptWords(text, 6)[0] ?? []} />
        </span>
    )
}

/** A line of his script in the page itself, not the margin. Sized by its font-size. */
export function ScriptLine({ text, className }: { text: string; className?: string }) {
    return (
        <span className={cn('toy-script', className)} aria-hidden="true">
            {scriptWords(text, 22).map((word, w) => (
                <span key={w}>
                    <Glyphs row={word} />
                </span>
            ))}
        </span>
    )
}

const BUTTON =
    'inline-flex items-center justify-center min-h-11 px-4 text-sm font-medium border rounded-sm transition-[color,background-color,border-color,scale] duration-150 ease-out active:[scale:0.97]'

/** The quiet action on a toy page: a ruled box that takes the accent when pointed at */
export const TOY_BUTTON = cn(BUTTON, 'border-border text-foreground hover:text-accent hover:border-accent')

/** The one action a page is for: in the accent, and filled when pointed at */
export const TOY_BUTTON_MAIN = cn(
    BUTTON,
    'border-accent text-accent hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground'
)
