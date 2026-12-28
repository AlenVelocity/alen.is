'use client'

import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useFinePointer } from '@/components/sticker/use-fine-pointer'
import { cn } from '@/lib/utils'
import { Print, type ArtName } from './art'

interface ProjectStickerProps {
    /** Its baked picture. Without one it falls back to the screenshot in the CMS. */
    art?: ArtName
    image?: string | null
    /** Degrees. Stuck on by hand, so never straight. */
    tilt: number
    /** Where a click on the picture goes. A project whose site is gone has none. */
    href?: string
    /** A little label stuck on its corner: what kind of thing it is */
    badge?: ReactNode
    flipOrder?: number
    className?: string
}

/**
 * A project's picture as a sticker. With a mouse it can be picked up and moved
 * like the other stickers on the site, and a plain click (no drag) opens the
 * project. On touch it sits under the entry's stretched title link, so a tap
 * opens the project and a swipe scrolls the page.
 */
export function ProjectSticker({ art, image, tilt, href, badge, flipOrder = 0, className }: ProjectStickerProps) {
    const fine = useFinePointer()
    const reduce = useReducedMotion()
    const [dragging, setDragging] = useState(false)
    const moved = useRef(false)
    if (!art && !image) return null

    return (
        <motion.div
            className={cn('sticker project-sticker', fine && 'z-10', className)}
            // onTap would make it a tab stop with no name. The title link (and the lettered button) are the keyboard's way in
            tabIndex={-1}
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
            {art ? (
                <Print name={art} flipOrder={flipOrder} />
            ) : (
                <img
                    src={image!}
                    alt=""
                    width={1200}
                    height={660}
                    loading="lazy"
                    draggable={false}
                    className="project-shot"
                />
            )}
            {badge && (
                <span
                    className="project-badge lettering"
                    style={{ '--tilt': tilt < 0 ? '8deg' : '-7deg' } as CSSProperties}
                    data-side={tilt < 0 ? 'right' : 'left'}
                >
                    {badge}
                </span>
            )}
        </motion.div>
    )
}
