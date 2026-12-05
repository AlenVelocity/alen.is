import Link from 'next/link'
import { api } from '@/trpc/server'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { calculateFrequency, RING_FROM } from '@/lib/streak'
import { Persona } from '@/components/persona'
import { Cover } from '@/app/(utils)/listening/_components/cover'
import { LiveMark } from '@/app/(utils)/listening/_components/live-mark'
import { SkeletonBlock, SkeletonLine, skeletonPulse } from '@/app/(utils)/listening/_components/skeleton'
import { playedAgo } from '@/app/(utils)/listening/_components/track'

/**
 * The home page's listening row: one line of the column that says what is
 * playing, or what played last, and leads to /listening.
 *
 * Every state is the same height (ROW), so the page below it does not move
 * when Last.fm answers, or when it does not: a failure is one quiet line in
 * the place the track would have been.
 */
const ROW = 'flex min-h-[3.75rem] items-center gap-3.5 border-y border-border py-2'

function ListeningSection({ children }: { children: React.ReactNode }) {
    return (
        <section className="mb-20">
            <SectionHeading alen="listening" ban="Noise" className="mb-5" />
            {children}
        </section>
    )
}

/** Rendered by the home page's Suspense boundary while the Last.fm round trip is in flight */
export function CurrentlyListeningSkeleton() {
    return (
        <ListeningSection>
            <div className={`${ROW} ${skeletonPulse}`} aria-hidden="true">
                <SkeletonBlock className="h-11 w-11" />
                <div className="min-w-0 flex-1">
                    <SkeletonLine className="leading-snug" width="45%" />
                    <SkeletonLine className="text-sm" width="28%" />
                </div>
                <SkeletonLine className="mono-label shrink-0" width="5rem" />
            </div>
        </ListeningSection>
    )
}

/** The row when there is no track to put in it. Said once, quietly, and still a way through to the page */
function NothingPlaying({ children }: { children: React.ReactNode }) {
    return (
        <ListeningSection>
            <p className={`${ROW} text-sm text-muted-foreground`}>{children}</p>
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
        // Last.fm being down shouldn't break the home page, or leave a hole in it
        return (
            <NothingPlaying>
                <Persona
                    alen="last.fm isn't answering right now."
                    ban="Last.fm isn't answering. I'm still playing, you just can't see it."
                />
            </NothingPlaying>
        )
    }

    const currentTrack = lastFmData?.nowPlaying || lastFmData?.recentlyPlayed[0]
    if (!currentTrack) {
        return (
            <NothingPlaying>
                <Persona alen="nothing scrobbled lately." ban="Nothing played lately. It won't last." />
            </NothingPlaying>
        )
    }

    const isNowPlaying = !!lastFmData.nowPlaying
    // A streak only counts while the track is the one playing, as on /listening
    const frequency = isNowPlaying ? calculateFrequency(currentTrack, lastFmData.recentlyPlayed) : 1
    const onRepeat = frequency >= RING_FROM
    const ago = playedAgo(currentTrack.date)

    return (
        <ListeningSection>
            <Link
                href="/listening"
                className={`has-orig group ${ROW} transition-opacity duration-150 active:opacity-70`}
            >
                <Original text={`${currentTrack.name} ${currentTrack.artist}`} lines={2} />
                {/* Decorative: the track's name is right beside it */}
                <Cover src={currentTrack.image} name={currentTrack.name} sizes="44px" className="h-11 w-11" />

                <div className="min-w-0 flex-1">
                    <p className="truncate font-medium leading-snug transition-colors duration-150 group-hover:text-accent">
                        {currentTrack.name}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{currentTrack.artist}</p>
                </div>

                {/* Status, after the track and not over it. Playing right now is live,
                    so it takes the signal colour and the live mark; a track that has
                    finished says when, plainly. */}
                {isNowPlaying ? (
                    <p className="mono-label flex shrink-0 items-center gap-2 text-signal">
                        <LiveMark />
                        <span>
                            <Persona alen="now playing" ban="Playing now." />
                            {/* On repeat. The count is all the row has room for; /listening says the rest */}
                            {onRepeat && (
                                <span className="ml-1.5">
                                    <span aria-hidden="true">×{frequency}</span>
                                    <span className="sr-only">{frequency} times in a row</span>
                                </span>
                            )}
                        </span>
                    </p>
                ) : (
                    <p className="mono-label shrink-0 text-muted-foreground">
                        {ago ? (
                            <Persona alen={`last played ${ago}`} ban={`Played ${ago}.`} />
                        ) : (
                            <Persona alen="recently played" ban="Played earlier." />
                        )}
                    </p>
                )}
            </Link>
        </ListeningSection>
    )
}
