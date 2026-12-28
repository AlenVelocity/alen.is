import { cn } from '@/lib/utils'

/** A marker stroke under a word (or under the space left for one), drawn once when it appears */
export function MarkerLine({ className }: { className?: string }) {
    return (
        <svg
            className={cn('marker-line absolute left-0 right-0 -bottom-1 w-full h-[7px] overflow-visible', className)}
            viewBox="0 0 100 8"
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <path d="M2 5 C 22 2, 48 7, 70 4 S 92 3, 98 5" />
        </svg>
    )
}
