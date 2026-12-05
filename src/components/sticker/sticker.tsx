'use client'

import { useState, type CSSProperties } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { STICKERS, type StickerName } from './catalog'
import { useFinePointer } from './use-fine-pointer'

interface StickerProps {
    name: StickerName
    /** Rendered width in px. Height follows the picture. */
    width: number
    /** Degrees. Stickers are never put on perfectly straight. */
    tilt?: number
    className?: string
    style?: CSSProperties
    /** Peel it off and move it (mouse only). On by default. */
    movable?: boolean
    /** Order in the takeover: lower turns over first */
    flipOrder?: number
    /** Set when the sticker says something the text around it doesn't */
    alt?: string
    priority?: boolean
}

/**
 * One of Alen's pictures as a die-cut sticker. Grab it and it lifts off the
 * sheet; let go and it sticks wherever it landed (until the next visit).
 * The back is Ban's reprint: when he takes over, every sticker turns over.
 */
export function Sticker({
    name,
    width,
    tilt = 0,
    className,
    style,
    movable = true,
    flipOrder = 0,
    alt,
    priority
}: StickerProps) {
    const art = STICKERS[name]
    const fine = useFinePointer()
    const reduce = useReducedMotion()
    const [dragging, setDragging] = useState(false)
    const canDrag = movable && fine
    const height = Math.round((width / art.w) * art.h)
    const label = alt ?? art.alt

    return (
        <motion.div
            className={cn('sticker', className)}
            data-drag={canDrag ? 'on' : 'off'}
            data-dragging={dragging}
            style={{ width, rotate: tilt, ...style }}
            drag={canDrag}
            dragMomentum
            dragTransition={{ power: 0.18, timeConstant: 160, bounceStiffness: 400, bounceDamping: 30 }}
            whileDrag={reduce ? undefined : { scale: 1.06, rotate: tilt * 0.4 }}
            // Pressed back down: a short settle, not a bounce
            transition={{ type: 'spring', stiffness: 520, damping: 30 }}
            onDragStart={() => setDragging(true)}
            onDragEnd={() => setDragging(false)}
            // A tap on a phone gets a small wobble, as if someone pressed a corner
            whileTap={!canDrag && !reduce ? { rotate: tilt + (tilt >= 0 ? -3 : 3), scale: 0.98 } : undefined}
            role="img"
            aria-label={label}
        >
            <div className="sticker-flip" style={{ '--flip-delay': `${flipOrder * 90}ms` } as CSSProperties}>
                <img
                    className="sticker-face"
                    data-side="front"
                    src={`/stickers/${name}.webp`}
                    width={width}
                    height={height}
                    alt=""
                    draggable={false}
                    loading={priority ? 'eager' : 'lazy'}
                    decoding="async"
                />
                <img
                    className="sticker-face"
                    data-side="back"
                    src={`/stickers/ban/${name}.webp`}
                    width={width}
                    height={height}
                    alt=""
                    draggable={false}
                    // Loaded with the front, so it is there the moment Ban turns it over
                    loading={priority ? 'eager' : 'lazy'}
                    fetchPriority="low"
                    decoding="async"
                />
            </div>
        </motion.div>
    )
}
