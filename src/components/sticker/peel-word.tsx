'use client'

import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { posthog } from '@/components/posthog-provider'

interface PeelWordProps {
    /** What the label says */
    label: string
    /** What is printed underneath */
    under: string
    /** Analytics name */
    id: string
}

/**
 * A word with a label stuck over it. Drag the label off (or tap it) and the
 * word underneath is the true one. The label stays where it was dropped,
 * slightly crooked, so the evidence is still on the page.
 */
export function PeelWord({ label, under, id }: PeelWordProps) {
    const reduce = useReducedMotion()
    const [peeled, setPeeled] = useState(false)

    const markPeeled = () => {
        if (peeled) return
        setPeeled(true)
        posthog.capture('peel', { id })
    }

    return (
        <span className="peel">
            <span className="peel-under" aria-hidden={!peeled}>
                {under}
            </span>
            <motion.button
                type="button"
                className="peel-label"
                aria-label={peeled ? `${label} (peeled off)` : `${label}. Peel it off.`}
                drag
                dragMomentum={false}
                dragElastic={0.2}
                whileDrag={reduce ? undefined : { scale: 1.08, rotate: -8 }}
                onDragEnd={(_, info) => {
                    if (Math.hypot(info.offset.x, info.offset.y) > 18) markPeeled()
                }}
                // A tap peels it for you: up and off to the side, then it sticks there
                onTap={() => !peeled && markPeeled()}
                animate={peeled ? { x: 34, y: -26, rotate: 14 } : undefined}
                transition={{ type: 'spring', stiffness: 380, damping: 22 }}
            >
                {label}
            </motion.button>
        </span>
    )
}
