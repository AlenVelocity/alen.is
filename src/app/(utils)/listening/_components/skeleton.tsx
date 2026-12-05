import { cn } from '@/lib/utils'

/**
 * Loading placeholders for the Last.fm sections: flat blocks in the muted
 * colour, in the shape of what replaces them, so the page does not move when
 * Last.fm answers. Put `skeletonPulse` on the wrapper of a group and the whole
 * group breathes once, slowly, together (and not at all under reduced motion).
 */
export const skeletonPulse = 'animate-pulse motion-reduce:animate-none'

/** Stands in for a picture. `className` is the box, the same classes the picture gets */
export function SkeletonBlock({ className }: { className?: string }) {
    return <div className={cn('shrink-0 rounded-sm bg-muted', className)} />
}

/**
 * Stands in for one line of text. `className` is the text style of the line
 * ("text-sm", "mono-label"), which is what makes the box exactly one line
 * tall in both people's type.
 */
export function SkeletonLine({ width, className }: { width: string; className?: string }) {
    return (
        <div className={cn('flex items-center', className)}>
            {/* The non-breaking space is what makes the box one line tall */}
            <span className="w-0 overflow-hidden">&nbsp;</span>
            <span className="block h-[0.6em] rounded-sm bg-muted" style={{ width }} />
        </div>
    )
}
