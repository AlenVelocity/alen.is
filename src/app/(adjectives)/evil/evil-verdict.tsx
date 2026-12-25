'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getPersona } from '@/lib/persona'
import { isMinimalMotion } from '@/lib/motion-pref'

/** How long the other answer shows when it slips, in ms */
const SLIP_MIN_MS = 90
const SLIP_EXTRA_MS = 90
/** How long Alen's answer holds between slips, in ms */
const HOLD_MIN_MS = 3200
const HOLD_EXTRA_MS = 4200

/**
 * Alen's answer to "alen is evil": "no". Every few seconds it slips for about
 * a tenth of a second and Ban's answer shows through, in his type, his red
 * and his black vinyl (.evil-slip). Hovering or focusing the word holds the
 * slip open, and following it leads to /ban. The other way there is the
 * loose corner of Alen's name on the home page.
 *
 * This is the front of the lettering. While Ban is in, the back is up and
 * there is nothing to slip: the answer is his.
 */
export function EvilNo() {
    const [slipped, setSlipped] = useState(false)

    useEffect(() => {
        if (getPersona() === 'ban') return
        if (isMinimalMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        let hold: ReturnType<typeof setTimeout>
        let slip: ReturnType<typeof setTimeout>
        const wait = () => {
            hold = setTimeout(
                () => {
                    setSlipped(true)
                    slip = setTimeout(
                        () => {
                            setSlipped(false)
                            wait()
                        },
                        SLIP_MIN_MS + Math.random() * SLIP_EXTRA_MS
                    )
                },
                HOLD_MIN_MS + Math.random() * HOLD_EXTRA_MS
            )
        }
        wait()
        return () => {
            clearTimeout(hold)
            clearTimeout(slip)
        }
    }, [])

    return (
        <Link href="/ban" className="evil-no" aria-label="no" data-slipped={slipped}>
            <span className="evil-word">no</span>
            <span aria-hidden="true" className="evil-slip">
                Obviously.
            </span>
        </Link>
    )
}
