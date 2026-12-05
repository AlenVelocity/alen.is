/**
 * Change page from anywhere, including code that has no router (keyboard
 * listeners, the command bar). ClientLayout listens and does the push.
 */
export const GO_EVENT = 'alen:go'

export function go(href: string) {
    if (typeof window === 'undefined') return
    window.dispatchEvent(new CustomEvent(GO_EVENT, { detail: href }))
}
