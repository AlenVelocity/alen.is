import type { ReactNode } from 'react'

/**
 * Nothing here yet. The mark is the dashed outline a sticker leaves on its
 * backing sheet once it's been peeled off: the spot where the thing will go.
 * Nothing moves. Ban's outline has square corners, like everything of his.
 *
 * `children` are the caller's words, which should say what will be here.
 * Pass a <Persona> to give Ban his own.
 */
export function EmptyState({ children }: { children: ReactNode }) {
    return (
        <div className="flex items-center gap-5 py-6">
            <span
                aria-hidden="true"
                className="block w-14 h-11 shrink-0 -rotate-6 border-2 border-dashed border-[hsl(var(--muted-foreground)/0.4)] rounded-[48%_52%_44%_56%/58%_46%_54%_42%] ban:rounded-none"
            />
            <p className="max-w-[32rem] text-[1.02rem] leading-[1.55] text-muted-foreground">{children}</p>
        </div>
    )
}
