import { api } from '@/trpc/server'
import { FiHeadphones } from 'react-icons/fi'
import Link from 'next/link'
import Image from 'next/image'
import { calculateFrequency, getStreakInfo, RING_FROM } from '@/lib/streak'
import { SkeletonBar, SkeletonTile } from '@/components/ui/signal-skeleton'
import { StreamFade } from '@/components/ui/stream-fade'
import { Persona } from '@/components/persona'

/**
 * The section and its label travel with the card, so the two states that have
 * a card (loading, loaded) have a label and the one that has none (Last.fm is
 * down, or nothing has been scrobbled) leaves no label behind over a gap.
 * The label names the section, and the card says whether the track is playing
 * now or was played earlier.
 */
function ListeningSection({ children }: { children: React.ReactNode }) {
    return (
        <section className="column mt-16">
            <h2 className="display text-[1.3rem] mb-4">
                <Persona alen="on repeat" ban="noise" />
            </h2>
            {children}
        </section>
    )
}

/**
 * Placeholder rendered by the home page's Suspense boundary while the
 * Last.fm round trip is in flight: shimmer bars in the shape of the card.
 */
export function CurrentlyListeningSkeleton() {
    return (
        <ListeningSection>
            <div className="flex items-center gap-4 py-1" aria-hidden="true">
                <SkeletonTile className="w-14 h-14" />
                <div className="flex-1 min-w-0 space-y-2.5">
                    <SkeletonBar width="45%" height="0.7rem" delay={0} />
                    <SkeletonBar width="28%" height="0.55rem" delay={0.1} />
                </div>
                <SkeletonBar width="4.5rem" height="0.5rem" delay={0.2} className="shrink-0 mr-1.5" />
            </div>
        </ListeningSection>
    )
}

/**
 * Server component streamed in behind Suspense: the hero renders immediately
 * while this section waits on Last.fm, instead of the whole page (or a
 * client-side fetch waterfall) paying for the API's latency.
 */
export async function CurrentlyListening() {
    let lastFmData: Awaited<ReturnType<typeof api.lastfm.getRecentTracks>>
    try {
        lastFmData = await api.lastfm.getRecentTracks()
    } catch {
        // Last.fm being down shouldn't break the home page, so the section is dropped
        return null
    }

    if (!lastFmData || (lastFmData.recentlyPlayed.length === 0 && !lastFmData.nowPlaying)) {
        return null
    }

    const currentTrack = lastFmData.nowPlaying || lastFmData.recentlyPlayed[0]
    const isNowPlaying = !!lastFmData.nowPlaying
    // A streak only counts while the track is the one playing, as on /listening
    const frequency = isNowPlaying ? calculateFrequency(currentTrack, lastFmData.recentlyPlayed) : 1
    const onRepeat = frequency >= RING_FROM
    const { subtitle, banSubtitle } = getStreakInfo(frequency, isNowPlaying, 'small', true)

    return (
        <ListeningSection>
            <StreamFade>
                <Link href="/listening" className="group flex items-center gap-4">
                    {/* The cover is the one picture here, so it is the one with an edge */}
                    <span className="relative w-14 h-14 shrink-0 rounded-md ban:rounded-none overflow-hidden bg-muted outline outline-[3px] outline-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] -rotate-2 group-hover:rotate-0 transition-transform duration-200">
                        {currentTrack.image ? (
                            <Image
                                src={currentTrack.image}
                                alt={`${currentTrack.name} cover`}
                                fill
                                sizes="56px"
                                className="object-cover"
                            />
                        ) : (
                            <FiHeadphones className="absolute inset-0 m-auto w-5 h-5 text-muted-foreground" />
                        )}
                    </span>
                    <span className="flex-1 min-w-0">
                        <span className="block font-semibold truncate group-hover:text-[hsl(var(--accent))] transition-colors">
                            {currentTrack.name}
                        </span>
                        <span className="block text-sm text-muted-foreground truncate">{currentTrack.artist}</span>
                    </span>
                    <span className={`hand shrink-0 text-[1rem] ${isNowPlaying ? '' : '!text-muted-foreground'}`}>
                        <Persona alen={subtitle} ban={banSubtitle} />
                        {onRepeat && <span className="ml-1 data">×{frequency}</span>}
                    </span>
                </Link>
            </StreamFade>
        </ListeningSection>
    )
}
