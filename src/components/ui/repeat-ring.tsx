import type { ReactNode } from 'react'
import { LOUD_FROM, RING_FROM } from '@/lib/streak'

interface RepeatRingProps {
    /** How many times the track has come round recently. Under 3 the ring is not drawn */
    frequency: number
    /** From getStreakInfo: the conic sweep for this tier */
    gradient: string
    /** From getStreakInfo: the glow for this tier, if any */
    shadow?: string
    className?: string
    /** Corner radius class for the ring. It should be the child's radius plus the 2px the ring adds. */
    rounded?: string
    /** How thick the ring is, in px. 2 by default; a cover that is a sticker uses its die-cut width */
    thickness?: number
    children: ReactNode
}

/**
 * The spinning border a track earns once it is on repeat. One copy for the
 * home card, the now-playing card on /listening and the album art on a track
 * page. Spins faster the deeper the obsession, floored at 1.5s a turn so a
 * long streak never reads as a strobe.
 */
export function RepeatRing({
    frequency,
    gradient,
    shadow,
    className = '',
    rounded = 'rounded',
    thickness = 2,
    children
}: RepeatRingProps) {
    if (frequency < RING_FROM) return <div className={`relative ${className}`}>{children}</div>

    return (
        <div className={`relative ${rounded} overflow-visible ${className}`} style={{ padding: thickness }}>
            {shadow && (
                <div
                    // The quiet tiers glow in the accent, and nothing glows on Ban's paper.
                    // The loud tiers are an alarm and keep their glow for both of them.
                    className={`absolute ${rounded} z-[-1] ${frequency < LOUD_FROM ? 'ban:hidden' : ''}`}
                    style={{ boxShadow: shadow, inset: thickness }}
                />
            )}
            <div className={`absolute inset-0 ${rounded} overflow-hidden z-[-2]`}>
                <div
                    className="absolute left-1/2 top-1/2 w-[1000px] h-[1000px] -ml-[500px] -mt-[500px] origin-center"
                    style={{
                        backgroundImage: gradient,
                        animation: `spin-slow ${Math.max(1.5, 4.5 - frequency * 0.25)}s linear infinite`
                    }}
                />
            </div>
            {children}
        </div>
    )
}
