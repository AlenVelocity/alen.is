'use client'

import { useEffect, useRef } from 'react'
import { BAN_STICKER } from '@/data/ban-sticker'
import { isMinimalMotion } from '@/lib/motion-pref'
import { PERSONA_EVENT } from '@/lib/persona'
import { lastPointer, trackPointer } from '@/lib/pointer'

/** How far the sticker turns to face the pointer, in degrees */
const MOST = 11
/** Nobody has moved for this long: he looks at something else for a moment, then back */
const BORED_MS = 4200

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
        let idle: ReturnType<typeof setTimeout>

        const step = () => {
            at.x += (to.x - at.x) * 0.12
            at.y += (to.y - at.y) * 0.12
            const done = Math.hypot(to.x - at.x, to.y - at.y) < 0.002
            el.style.transform = `rotateX(${(-at.y * MOST * 0.7).toFixed(2)}deg) rotateY(${(at.x * MOST).toFixed(2)}deg)`
            raf = done ? 0 : requestAnimationFrame(step)
        }
        const face = (x: number, y: number) => {
            to.x = x
            to.y = y
            if (!raf) raf = requestAnimationFrame(step)
        }
        const follow = () => {
            const p = lastPointer()
            const box = el.parentElement!.getBoundingClientRect()
            // Not on the page right now (the other one is in)
            if (!p || !box.width) return
            const dx = (p.x - (box.left + box.width / 2)) / (box.width * 0.7)
            const dy = (p.y - (box.top + box.height / 2)) / (box.height * 0.7)
            const far = Math.max(1, Math.hypot(dx, dy))
            face(dx / far, dy / far)
        }
        const wander = () => {
            clearTimeout(idle)
            idle = setTimeout(() => {
                face(Math.random() < 0.5 ? -1 : 1, 0.2)
                idle = setTimeout(() => {
                    follow()
                    wander()
                }, 900)
            }, BORED_MS)
        }
        const stop = trackPointer(() => {
            follow()
            wander()
        })
        // The takeover puts it down flat. It starts from there
        const land = () => {
            cancelAnimationFrame(raf)
            raf = at.x = at.y = to.x = to.y = 0
            el.style.transform = ''
            wander()
        }
        window.addEventListener(PERSONA_EVENT, land)
        wander()
        return () => {
            stop()
            window.removeEventListener(PERSONA_EVENT, land)
            clearTimeout(idle)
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
