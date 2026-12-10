'use client'

import { useEffect, useSyncExternalStore } from 'react'

/**
 * The word the nav shows for an address that isn't a page. The nav can't
 * clean it itself (the blocklist stays on the server), so the catch-all page
 * hands over what it decided to show, and until it has, the nav shows "…?".
 */
let current: { path: string; word: string } | null = null
const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
    listeners.add(onChange)
    return () => listeners.delete(onChange)
}

function publish(next: typeof current) {
    current = next
    listeners.forEach((l) => l())
}

/** Rendered by the catch-all page: "this is the word for this address" */
export function CrumbWord({ word }: { word: string }) {
    useEffect(() => {
        const path = window.location.pathname
        publish({ path, word })
        return () => {
            if (current?.path === path) publish(null)
        }
    }, [word])
    return null
}

/** The word for `path`, once the page has said it */
export function useCrumbWord(path: string): string | null {
    const entry = useSyncExternalStore(
        subscribe,
        () => current,
        () => null
    )
    const norm = (p: string) => p.replace(/\/$/, '')
    return entry && norm(entry.path) === norm(path) ? entry.word : null
}
