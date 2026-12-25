'use client'

import { useCallback, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { posthog } from '@/components/posthog-provider'
import { isMinimalMotion } from '@/lib/motion-pref'
import { PERSONA_EVENT } from '@/lib/persona'

type P = { x: number; y: number }

/** Half the vinyl border around the lettering, in ems (.lettering-face in stickers.css) */
const VINYL = 0.11
/** How far the corner has come up, in ems: by itself, and with a pointer on it */
const LOOSE: P = { x: -0.25, y: -0.23 }
const LOOSER: P = { x: -0.46, y: -0.42 }
/** How long the page has been still before it lifts, in ms */
const LIFTS_AFTER = 1300

const poly = (points: P[]) => points.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(',')

/**
 * The last letter of Alen's name hasn't stuck down properly. A corner of it
 * comes up a moment after the page does, and the back is black and red. That
 * is all the home page says about Ban: pull it, or press it, and it goes to
 * /ban, where a much bigger sticker has the same problem.
 *
 * Goes over a <Lettering> whose front is wrapped in [data-loose] (a block
 * inside the one with the shadow, so the cut has a shadow too). It finds the
 * last letter there, cuts the corner out of it, and lays the same corner back,
 * mirrored across the fold, in Ban's print.
 */
export function LooseCorner() {
    const link = useRef<HTMLAnchorElement>(null)
    const flap = useRef<HTMLSpanElement>(null)
    const router = useRouter()

    /** Where things are, in the lettering's own pixels */
    const place = useRef<null | { em: number; corner: P; face: HTMLElement }>(null)
    const pull = useRef({ x: 0, y: 0, vx: 0, vy: 0 })
    const goal = useRef<P>({ x: 0, y: 0 })
    const raf = useRef(0)
    const up = useRef(false)
    const drag = useRef<null | { x: number; y: number; from: P; far: boolean }>(null)

    const paint = useCallback(() => {
        const at = place.current
        const el = flap.current
        if (!at || !el) return
        const { em, corner, face } = at
        const d = { x: pull.current.x * em, y: pull.current.y * em }
        const len = Math.hypot(d.x, d.y)
        if (len < 1) {
            face.style.clipPath = ''
            el.style.visibility = 'hidden'
            return
        }
        // The fold is half-way along the pull and square to it
        const n = { x: -d.x / len, y: -d.y / len }
        const m = { x: corner.x + d.x / 2, y: corner.y + d.y / 2 }
        const wide = len * 0.62 + em * 0.08
        const deep = len / 2 + em * 0.14
        // Everything past it, but no further than this one letter
        const a = { x: m.x - n.y * wide, y: m.y + n.x * wide }
        const b = { x: m.x + n.y * wide, y: m.y - n.x * wide }
        const cut = [a, b, { x: b.x + n.x * deep, y: b.y + n.y * deep }, { x: a.x + n.x * deep, y: a.y + n.y * deep }]
        const all = [
            { x: -999, y: -999 },
            { x: 2999, y: -999 },
            { x: 2999, y: 2999 },
            { x: -999, y: 2999 },
            { x: -999, y: -999 }
        ]
        face.style.clipPath = `polygon(evenodd, ${poly([...all, ...cut, cut[0]])}, -999px -999px)`
        el.style.visibility = 'visible'
        el.style.clipPath = `polygon(${poly(cut)})`
        const [xx, xy, yy] = [1 - 2 * n.x * n.x, -2 * n.x * n.y, 1 - 2 * n.y * n.y]
        const off = 2 * (m.x * n.x + m.y * n.y)
        el.style.transform = `matrix(${xx},${xy},${xy},${yy},${off * n.x},${off * n.y})`
    }, [])

    const run = useCallback(() => {
        if (raf.current) return
        let last = performance.now()
        const step = (now: number) => {
            const dt = Math.min(0.032, (now - last) / 1000)
            last = now
            const p = pull.current
            const [stiff, damp] = drag.current ? [1400, 70] : [260, 15]
            for (let i = 0; i < 4; i++) {
                p.vx += ((goal.current.x - p.x) * stiff - p.vx * damp) * (dt / 4)
                p.vy += ((goal.current.y - p.y) * stiff - p.vy * damp) * (dt / 4)
                p.x += p.vx * (dt / 4)
                p.y += p.vy * (dt / 4)
            }
            paint()
            const still =
                Math.hypot(goal.current.x - p.x, goal.current.y - p.y) < 0.002 && Math.hypot(p.vx, p.vy) < 0.02
            raf.current = still && !drag.current ? 0 : requestAnimationFrame(step)
        }
        raf.current = requestAnimationFrame(step)
    }, [paint])

    const lift = useCallback(
        (to: P) => {
            if (!up.current || drag.current) return
            goal.current = to
            run()
        },
        [run]
    )

    useEffect(() => {
        const el = link.current
        const box = el?.closest<HTMLElement>('.sticker')
        const face = box?.querySelector<HTMLElement>('[data-loose]')
        const letter = flap.current
        if (!el || !box || !face || !letter) return

        const measure = () => {
            const walk = document.createTreeWalker(face, NodeFilter.SHOW_TEXT)
            let text: Text | null = null
            while (walk.nextNode()) if (walk.currentNode.textContent?.trim()) text = walk.currentNode as Text
            const words = text?.data.trimEnd() ?? ''
            if (!text || !words) return
            const range = document.createRange()
            range.setStart(text, words.length - 1)
            range.setEnd(text, words.length)
            const seen = range.getBoundingClientRect()
            // Ban is in, and this side is down
            if (!seen.width) return void (place.current = null)
            const css = getComputedStyle(face)
            const em = parseFloat(css.fontSize)
            // The lettering is on at an angle. Middles stay middles, so turn this one back
            const whole = box.getBoundingClientRect()
            const tilt = -(parseFloat(getComputedStyle(box).rotate) || 0) * (Math.PI / 180)
            const dx = seen.left + seen.width / 2 - (whole.left + whole.width / 2)
            const dy = seen.top + seen.height / 2 - (whole.top + whole.height / 2)
            const mid = {
                x: box.offsetWidth / 2 + dx * Math.cos(tilt) - dy * Math.sin(tilt),
                y: box.offsetHeight / 2 + dx * Math.sin(tilt) + dy * Math.cos(tilt)
            }
            const pen = document.createElement('canvas').getContext('2d')!
            pen.font = `${em}px ${css.fontFamily}`
            const ink = pen.measureText(words.at(-1)!)
            const tall = ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent
            const base = mid.y - tall / 2 + ink.fontBoundingBoxAscent
            const left = mid.x - ink.width / 2
            const corner = { x: left + ink.actualBoundingBoxRight + VINYL * em, y: base + VINYL * em }
            place.current = { em, corner, face }

            letter.textContent = ''
            const copy = document.createElement('span')
            copy.textContent = words.at(-1)!
            Object.assign(copy.style, {
                left: `${left}px`,
                top: `${base - ink.fontBoundingBoxAscent}px`,
                lineHeight: `${tall}px`
            })
            letter.append(copy)
            letter.style.fontSize = `${em}px`
            // Big enough for a thumb, and mostly off the letter
            const reach = Math.max(48, em * 0.75)
            Object.assign(el.style, {
                left: `${corner.x - reach * 0.7}px`,
                top: `${corner.y - reach * 0.7}px`,
                width: `${reach}px`,
                height: `${reach}px`
            })
            paint()
        }

        const still = isMinimalMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let timer: ReturnType<typeof setTimeout>
        document.fonts.ready.then(() => {
            measure()
            timer = setTimeout(
                () => {
                    up.current = true
                    goal.current = LOOSE
                    if (still) {
                        pull.current = { ...LOOSE, vx: 0, vy: 0 }
                        paint()
                    } else run()
                },
                still ? 0 : LIFTS_AFTER
            )
        })
        const ro = new ResizeObserver(measure)
        ro.observe(box)
        window.addEventListener(PERSONA_EVENT, measure)
        return () => {
            clearTimeout(timer)
            cancelAnimationFrame(raf.current)
            raf.current = 0
            ro.disconnect()
            window.removeEventListener(PERSONA_EVENT, measure)
            face.style.clipPath = ''
        }
    }, [paint, run])

    const went = () => posthog.capture('peel', { id: 'home-name' })

    return (
        <span className="loose">
            <span ref={flap} className="loose-flap" aria-hidden="true" />
            <Link
                ref={link}
                href="/ban"
                className="loose-link"
                aria-label="the corner of this is coming up. alen.is/ban"
                draggable={false}
                onPointerEnter={(e) => e.pointerType === 'mouse' && lift(LOOSER)}
                onPointerLeave={() => lift(LOOSE)}
                onFocus={() => lift(LOOSER)}
                onBlur={() => lift(LOOSE)}
                onPointerDown={(e) => {
                    if (e.button !== 0 || e.pointerType !== 'mouse' || !up.current) return
                    e.currentTarget.setPointerCapture(e.pointerId)
                    drag.current = { x: e.clientX, y: e.clientY, from: { ...pull.current }, far: false }
                }}
                onPointerMove={(e) => {
                    const g = drag.current
                    const em = place.current?.em
                    if (!g || !em) return
                    const dx = (e.clientX - g.x) / em
                    const dy = (e.clientY - g.y) / em
                    if (Math.hypot(dx, dy) > 0.08) g.far = true
                    // Up and back over itself, and only so far: it's one corner of one letter
                    const x = Math.min(-0.12, Math.max(-0.66, g.from.x + dx))
                    const y = Math.min(-0.12, Math.max(-0.6, g.from.y + dy))
                    goal.current = { x, y }
                    run()
                }}
                onPointerUp={() => {
                    const far = drag.current?.far
                    drag.current = null
                    if (!far) return
                    went()
                    router.push('/ban')
                }}
                onPointerCancel={() => {
                    drag.current = null
                    lift(LOOSE)
                }}
                onClick={went}
            />
        </span>
    )
}
