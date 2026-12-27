import { FiHeadphones } from 'react-icons/fi'
import { RemoteImage } from '@/components/ui/remote-image'

/**
 * The artists that come up most in the recent scrobbles, as a bar chart: one
 * row each, the bar's length relative to the artist at the top.
 */

export interface ArtistSignal {
    artist: string
    count: number
    image?: string | null
}

export function TopSignals({ signals }: { signals: ArtistSignal[] }) {
    const max = signals[0]?.count ?? 1

    if (signals.length === 0) return null

    return (
        <ol>
            {signals.map((signal) => {
                const strength = signal.count / max
                return (
                    <li key={signal.artist} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-2">
                        {/* Decorative: the name is right next to it */}
                        <span className="relative w-9 h-9 rounded-full ban:rounded-[2px] overflow-hidden shrink-0 bg-muted">
                            <RemoteImage
                                sources={[signal.image]}
                                alt=""
                                fallback={
                                    <FiHeadphones className="absolute inset-0 m-auto w-3.5 h-3.5 text-muted-foreground" />
                                }
                            />
                        </span>

                        <span className="min-w-0">
                            <span className="block font-medium truncate">{signal.artist}</span>
                            <span className="block mt-1 h-[3px] rounded-full ban:rounded-none bg-foreground/[0.07]">
                                <span
                                    className="block h-full rounded-full ban:rounded-none bg-[hsl(var(--accent))]"
                                    style={{ width: `${Math.max(strength * 100, 6)}%` }}
                                />
                            </span>
                        </span>

                        <span className="data text-sm text-right text-muted-foreground">×{signal.count}</span>
                    </li>
                )
            })}
        </ol>
    )
}
