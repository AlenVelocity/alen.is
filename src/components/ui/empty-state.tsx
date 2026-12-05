import type { ReactNode } from 'react'
import { AlienGlyph, scriptLines } from './alien-script'

interface EmptyStateProps {
    /** The caller's words. Pass a <Persona> to give Ban his own. */
    children: ReactNode
    /**
     * What the line of his script above the words says. It is decoration, so
     * any plain phrase does. Pass `false` to leave the line out.
     */
    original?: string | false
    className?: string
}

/**
 * Nothing here yet, or nothing came back. Said in plain words, flat on the
 * page: no box, no icon, nothing moving. The one mark is a single line of his
 * script above the words, the way an empty entry still gets written down. On
 * Ban's page it is drained like the rest of Alen's writing.
 */
export function EmptyState({ children, original = 'nothing here yet', className }: EmptyStateProps) {
    const line = original === false ? [] : scriptLines(original, 1, 16)[0]
    return (
        <div className={`py-4 ${className ?? ''}`}>
            {line.length > 0 && (
                <span className="flex gap-[0.16rem] mb-2.5 text-[var(--orig-read)]" aria-hidden="true">
                    {line.map((index, i) =>
                        index === null ? (
                            <span key={i} className="w-[0.45rem] shrink-0" />
                        ) : (
                            <AlienGlyph key={i} index={index} className="w-[0.78rem] h-[0.78rem] shrink-0" />
                        )
                    )}
                </span>
            )}
            <p className="text-sm leading-relaxed text-muted-foreground max-w-[52ch]">{children}</p>
        </div>
    )
}
