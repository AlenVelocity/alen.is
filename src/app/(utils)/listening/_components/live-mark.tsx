import '@/styles/listening.css'

/**
 * Three bars that move. Only ever beside a track that is playing right now:
 * it is a live indicator and takes the signal colour. Decorative, so the words
 * next to it have to say "now playing" themselves.
 */
export function LiveMark({ className }: { className?: string }) {
    return (
        <span className={`listening-live ${className ?? ''}`} aria-hidden="true">
            <span />
            <span />
            <span />
        </span>
    )
}
