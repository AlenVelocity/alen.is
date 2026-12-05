'use client'

import { useEffect } from 'react'

/**
 * The reading lamp. Whatever block is in the middle band of the screen has
 * its original lit (`data-lamp="lit"` on the `.has-orig` element); blocks that
 * have been passed stay a little brighter than ones not read yet
 * (`data-lamp="read"`). The colours are in globals.css under THE ORIGINAL.
 *
 * It answers scrolling, which works on a phone as well as with a mouse, and it
 * moves nothing: only a colour changes. Pages stream and change under it, so
 * it watches for new blocks instead of scanning once.
 */
export function ReadingLamp() {
    useEffect(() => {
        const lamp = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const host = entry.target as HTMLElement
                    if (entry.isIntersecting) host.dataset.lamp = 'lit'
                    else if (host.dataset.lamp === 'lit') host.dataset.lamp = 'read'
                }
            },
            // A band across the middle of the screen, a little above centre: where eyes rest
            { rootMargin: '-34% 0px -46% 0px' }
        )
        const seen = new WeakSet<Element>()
        const scan = () => {
            document.querySelectorAll('.has-orig').forEach((host) => {
                if (seen.has(host)) return
                seen.add(host)
                lamp.observe(host)
            })
        }
        scan()
        let queued = 0
        const watcher = new MutationObserver(() => {
            cancelAnimationFrame(queued)
            queued = requestAnimationFrame(scan)
        })
        watcher.observe(document.body, { childList: true, subtree: true })
        return () => {
            cancelAnimationFrame(queued)
            watcher.disconnect()
            lamp.disconnect()
        }
    }, [])
    return null
}
