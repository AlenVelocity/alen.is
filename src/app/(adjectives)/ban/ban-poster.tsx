'use client'

import { useEffect, useRef } from 'react'
import { BAN_STICKER } from '@/data/ban-sticker'
import { isMinimalMotion } from '@/lib/motion-pref'
import { PERSONA_EVENT } from '@/lib/persona'
import { lastPointer, trackPointer } from '@/lib/pointer'

/** How far the sticker turns to face the pointer, in degrees */
const MOST = 11

/**
 * Ban's sticker, bigger than there is room for. The picture is left alone:
 * it's the whole sticker that turns to face wherever you are pointing.
 */
export function BanPoster() {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const el = ref.current
        if (!el) return
        if (isMinimalMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const at = { x: 0, y: 0 }
        const to = { x: 0, y: 0 }
        let raf = 0

        const step = () => {
            at.x += (to.x - at.x) * 0.12
            at.y += (to.y - at.y) * 0.12
            const done = Math.hypot(to.x - at.x, to.y - at.y) < 0.002
            el.style.transform = `rotateX(${(-at.y * MOST * 0.7).toFixed(2)}deg) rotateY(${(at.x * MOST).toFixed(2)}deg)`
            raf = done ? 0 : requestAnimationFrame(step)
        }
        const stop = trackPointer(() => {
            const p = lastPointer()
            const box = el.parentElement!.getBoundingClientRect()
            // Not on the page right now (the other one is in)
            if (!p || !box.width) return
            const dx = (p.x - (box.left + box.width / 2)) / (box.width * 0.7)
            const dy = (p.y - (box.top + box.height / 2)) / (box.height * 0.7)
            const far = Math.max(1, Math.hypot(dx, dy))
            to.x = dx / far
            to.y = dy / far
            if (!raf) raf = requestAnimationFrame(step)
        })
        // The takeover puts it down flat. It starts from there
        const land = () => {
            cancelAnimationFrame(raf)
            raf = at.x = at.y = to.x = to.y = 0
            el.style.transform = ''
        }
        window.addEventListener(PERSONA_EVENT, land)
        return () => {
            stop()
            window.removeEventListener(PERSONA_EVENT, land)
            cancelAnimationFrame(raf)
        }
    }, [])

    return (
        <div className="ban-mug" aria-hidden="true">
            <div ref={ref}>
                <img
                    src={BAN_STICKER.back}
                    width={BAN_STICKER.size}
                    height={BAN_STICKER.size}
                    alt=""
                    draggable={false}
                />
            </div>
        </div>
    )
}
