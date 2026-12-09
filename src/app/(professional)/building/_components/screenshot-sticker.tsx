'use client'

import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Image from 'next/image'
import { motion, useReducedMotion } from 'framer-motion'
import { useFinePointer } from '@/components/sticker/use-fine-pointer'
import { cn } from '@/lib/utils'

interface ScreenshotStickerProps {
    src: string
    alt: string
    /** Degrees. Stuck on by hand, so never straight. */
    tilt: number
    /** Where a click on the picture goes. A project whose site is gone has none. */
    href?: string
    /** The little label stuck on its corner: what kind of thing it is */
    badge: ReactNode
    /** Which corner the label went on */
    badgeSide: 'left' | 'right'
    className?: string
}

/**
 * A project's screenshot as a die-cut sticker with a smaller sticker on its
 * corner. With a mouse it can be picked up and moved like the other stickers
 * on the site, and a plain click (no drag) opens the project. On touch it sits
 * under the entry's stretched title link, so a tap opens the project and a
 * swipe scrolls the page.
 */
export function ScreenshotSticker({ src, alt, tilt, href, badge, badgeSide, className }: ScreenshotStickerProps) {
    const fine = useFinePointer()
    const reduce = useReducedMotion()
    const [dragging, setDragging] = useState(false)
    const moved = useRef(false)

    return (
        <motion.div
            className={cn('sticker shot-sticker', fine && 'z-10', className)}
            data-drag={fine ? 'on' : 'off'}
            data-dragging={dragging}
            style={{ rotate: tilt }}
            drag={fine}
            dragMomentum
            dragTransition={{ power: 0.18, timeConstant: 160, bounceStiffness: 400, bounceDamping: 30 }}
            whileDrag={reduce ? undefined : { scale: 1.05, rotate: tilt * 0.4 }}
            transition={{ type: 'spring', stiffness: 520, damping: 30 }}
            onPointerDown={() => {
                moved.current = false
            }}
            onDragStart={() => {
                moved.current = true
                setDragging(true)
            }}
            onDragEnd={() => setDragging(false)}
            onTap={() => {
                if (fine && href && !moved.current) window.open(href, '_blank', 'noopener,noreferrer')
            }}
        >
            <div className="shot-face">
                <Image
                    src={src}
                    alt={alt}
                    width={1200}
                    height={660}
                    sizes="(min-width: 768px) 420px, 92vw"
                    draggable={false}
                    className="aspect-[20/11] w-full rounded-[12px] object-cover ring-[5px] ring-[hsl(var(--vinyl))] ban:rounded-[3px] ban:ring-[4px]"
                />
            </div>
            <span
                className={cn(
                    'shot-badge lettering pointer-events-none absolute -top-5 text-[1.2rem]',
                    badgeSide === 'right' ? '-right-3' : '-left-3'
                )}
                style={{ '--tilt': badgeSide === 'right' ? '8deg' : '-7deg' } as CSSProperties}
            >
                {badge}
            </span>
        </motion.div>
    )
}
