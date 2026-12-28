'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import { Persona } from '@/components/persona'
import { useFinePointer } from '@/components/sticker/use-fine-pointer'
import { Print, type ArtName } from '../art'

interface FlingPrint {
    name: ArtName
    /** Where it sits in the pocket: % of the stage from the left and top, and its lean */
    left: number
    top: number
    lean: number
    /** Where it lands when it is flung by a press, in % of the stage's width */
    to: { x: number; y: number; lean: number }
}

/** Back to front. The wave goes last because it is the one that gets flung first */
const PRINTS: FlingPrint[] = [
    { name: 'fling-csv', left: 7, top: 23, lean: -22, to: { x: -4, y: -17, lean: -13 } },
    { name: 'fling-film', left: 65, top: 24, lean: 23, to: { x: 5, y: 4, lean: 9 } },
    { name: 'fling-pdf', left: 20, top: 12, lean: -11, to: { x: -9, y: -10, lean: -4 } },
    { name: 'fling-vinyl', left: 51, top: 13, lean: 13, to: { x: 5, y: -15, lean: -8 } },
    { name: 'fling-wave', left: 36, top: 5, lean: -3, to: { x: 31, y: -12, lean: 14 } }
]

const WAVE = PRINTS.length - 1

interface Handle {
    fling: () => void
    home: () => void
}

/**
 * Fling is "point at the computer and flick", so here the flicking is real:
 * with a mouse any print comes out of the pocket and goes as far as it was
 * thrown. A press (the only gesture on a phone) throws it for you, and a press
 * on the pocket throws the wave, or puts back whatever is out.
 */
export function FlingToy() {
    const [out, setOut] = useState<readonly number[]>([])
    const stage = useRef<HTMLDivElement>(null)
    const prints = useRef<(Handle | null)[]>([])

    const mark = (i: number, isOut: boolean) =>
        setOut((now) => (isOut === now.includes(i) ? now : isOut ? [...now, i] : now.filter((n) => n !== i)))

    return (
        <div ref={stage} className="toy fling" data-out={out.length > 0}>
            {PRINTS.map((print, i) => (
                <Flung
                    key={print.name}
                    ref={(handle) => {
                        prints.current[i] = handle
                    }}
                    print={print}
                    index={i}
                    stage={stage}
                    onOut={(isOut) => mark(i, isOut)}
                />
            ))}
            <Print name="fling-pocket" className="fling-pocket" flipOrder={4} />
            <button
                type="button"
                className="fling-press"
                onClick={() => {
                    if (out.length === 0) prints.current[WAVE]?.fling()
                    else out.forEach((i) => prints.current[i]?.home())
                }}
            >
                <span className="sr-only">
                    {out.length > 0 ? (
                        <Persona alen="put back" ban="clean up" />
                    ) : (
                        <Persona alen="fling it" ban="throw it" />
                    )}
                </span>
            </button>
        </div>
    )
}

interface FlungProps {
    print: FlingPrint
    index: number
    stage: React.RefObject<HTMLDivElement | null>
    onOut: (out: boolean) => void
}

const Flung = forwardRef<Handle, FlungProps>(function Flung({ print, index, stage, onOut }, ref) {
    const el = useRef<HTMLDivElement>(null)
    const fine = useFinePointer()
    const reduce = useReducedMotion()
    const x = useMotionValue(0)
    const y = useMotionValue(0)
    const rotate = useMotionValue(print.lean)
    const [dragging, setDragging] = useState(false)
    // In front of the pocket, once it is clear of it
    const [front, setFront] = useState(false)
    const isOut = useRef(false)
    const moved = useRef(false)
    const flight = useRef<{ stop: () => void }[]>([])
    const timer = useRef(0)

    const stop = () => {
        window.clearTimeout(timer.current)
        flight.current.forEach((a) => a.stop())
        flight.current = []
    }
    useEffect(() => stop, [])

    const setOut = (next: boolean) => {
        isOut.current = next
        onOut(next)
    }

    const home = () => {
        stop()
        setOut(false)
        setFront(false)
        const back = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 260, damping: 26 }
        flight.current = [animate(x, 0, back), animate(y, 0, back), animate(rotate, print.lean, back)]
    }

    const fling = () => {
        const width = stage.current?.offsetWidth ?? 0
        const to = { x: (print.to.x / 100) * width, y: (print.to.y / 100) * width }
        stop()
        setOut(true)
        if (reduce) {
            setFront(true)
            x.set(to.x)
            y.set(to.y)
            rotate.set(print.to.lean)
            return
        }
        // Up and out of the pocket first, then over the edge of it
        const up = Math.min(to.y, 0) - width * 0.2
        const timing = { duration: 0.62, ease: 'easeOut' as const }
        flight.current = [
            animate(x, [x.get(), to.x * 0.35, to.x], { ...timing, times: [0, 0.45, 1] }),
            animate(y, [y.get(), up, to.y], { ...timing, times: [0, 0.45, 1], ease: ['easeOut', 'easeIn'] }),
            animate(rotate, [rotate.get(), print.to.lean + 26, print.to.lean], { ...timing, times: [0, 0.55, 1] })
        ]
        timer.current = window.setTimeout(() => setFront(true), 280)
    }

    useImperativeHandle(ref, () => ({ fling, home }))

    /** Keep it on the sheet: how far it can still go each way from where it is */
    const room = () => {
        const rect = el.current!.getBoundingClientRect()
        const sheet = (stage.current?.closest('.sheet') ?? document.body).getBoundingClientRect()
        // A little in from the edge: it turns as it lands, and a turned print is wider
        const left = Math.max(sheet.left, 0) + 28
        const right = Math.min(sheet.right, document.documentElement.clientWidth) - 28
        return {
            x: [x.get() + left - rect.left, x.get() + right - rect.right],
            y: [y.get() + 80 - rect.top, y.get() + window.innerHeight - 12 - rect.bottom]
        }
    }

    return (
        <motion.div
            ref={el}
            className="sticker fling-print"
            // onTap would make it a tab stop with no name. The title link and the pocket are the keyboard's way in
            tabIndex={-1}
            data-drag={fine ? 'on' : 'off'}
            data-dragging={dragging}
            data-front={front}
            style={{ left: `${print.left}%`, top: `${print.top}%`, x, y, rotate }}
            drag={fine}
            dragMomentum={false}
            onPointerDown={() => {
                moved.current = false
                stop()
            }}
            onDragStart={() => {
                moved.current = true
                setDragging(true)
            }}
            onDrag={() => {
                if (!front && Math.hypot(x.get(), y.get()) > 56) setFront(true)
            }}
            onDragEnd={(_, info) => {
                setDragging(false)
                // As far as the hand threw it, and no further than the sheet
                const throwTo = { x: x.get() + info.velocity.x * 0.2, y: y.get() + info.velocity.y * 0.2 }
                if (Math.hypot(throwTo.x, throwTo.y) < 64) return home()
                const limits = room()
                const clamp = (v: number, [min, max]: number[]) => Math.min(Math.max(v, min), Math.max(min, max))
                const land = { type: 'spring' as const, stiffness: 170, damping: 24 }
                setOut(true)
                setFront(true)
                if (reduce) return
                flight.current = [
                    animate(x, clamp(throwTo.x, limits.x), { ...land, velocity: info.velocity.x }),
                    animate(y, clamp(throwTo.y, limits.y), { ...land, velocity: info.velocity.y }),
                    animate(rotate, rotate.get() + Math.max(-28, Math.min(28, info.velocity.x * 0.02)), land)
                ]
            }}
            onTap={() => {
                if (moved.current) return
                if (isOut.current) home()
                else fling()
            }}
        >
            <Print name={print.name} flipOrder={4 + index} />
        </motion.div>
    )
})
