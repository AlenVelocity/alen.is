/** Where the visitor is pointing, or last touched, in window pixels. One listener, however many ask. */
let last: { x: number; y: number } | null = null
const listeners = new Set<() => void>()

const onMove = (e: PointerEvent) => {
    last = { x: e.clientX, y: e.clientY }
    listeners.forEach((fn) => fn())
}

export const lastPointer = () => last

export function trackPointer(onChange: () => void) {
    if (!listeners.size) {
        window.addEventListener('pointermove', onMove, { passive: true })
        window.addEventListener('pointerdown', onMove, { passive: true })
    }
    listeners.add(onChange)
    return () => {
        listeners.delete(onChange)
        if (!listeners.size) {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerdown', onMove)
        }
    }
}
