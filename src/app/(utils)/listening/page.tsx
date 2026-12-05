import { Suspense, cache } from 'react'
import { Metadata } from 'next'
import Link from 'next/link'
import { api } from '@/trpc/server'
import { constructMetadata } from '@/lib/metadata'
import { calculateFrequency, getStreakInfo, RING_FROM } from '@/lib/streak'
import { Persona } from '@/components/persona'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { PageTransition } from '@/components/ui/page-transition'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { LinkButton } from '@/components/ui/link-button'
import { SumikaDialog } from './sumika-dialog'
import { Cover, pileFor } from './_components/cover'
import { LiveMark } from './_components/live-mark'
import { SkeletonBlock, SkeletonLine, skeletonPulse } from './_components/skeleton'
import { playCount, playedAgo, trackHref } from './_components/track'

export const metadata: Metadata = constructMetadata({
    title: 'Listening',
    description:
        "What I'm playing right now and what I played before it, from Last.fm. Mostly video game soundtracks and Japanese rock.",
    slug: 'listening',
    ogTitle: 'Alen is Listening'
})

/** How far back the page looks: the most Last.fm is asked for */
const SCROBBLE_WINDOW = 200
/** Artists in "top artists". Six fills one row from sm up and two rows of three on a phone */
const TOP_ARTISTS = 6
/** Rows in "top tracks" */
const TOP_TRACKS = 5
/** Rows in the recent list, after repeats are folded together */
const RECENT_ROWS = 20

const TRUTH_URL = 'https://open.spotify.com/track/29OHAngqPMvOrDPfl3s9x7?si=ae88719df17c4c95'

/**
 * One Last.fm round trip per request, shared by every section below through
 * React cache(): each Suspense boundary awaits the same promise, so the static
 * parts of the page go out at once and the scrobble sections arrive together.
 * Resolves to null when Last.fm does not answer, so the top of the page can
 * say so and the rest of it still renders.
 */
const getScrobbles = cache(async () => {
    try {
        return await api.lastfm.getRecentTracks({ limit: SCROBBLE_WINDOW })
    } catch {
        return null
    }
})

type Scrobble = NonNullable<Awaited<ReturnType<typeof getScrobbles>>>['recentlyPlayed'][number]

export default function Listening() {
    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl px-4 py-10 md:py-14">
                <PageHeader eyebrow="what's on loop" title="Listening" banTitle="Noise">
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="Everything I play gets scrobbled to Last.fm and ends up here."
                            ban="Everything I play gets written down. I've got nothing to hide and I'm not turning it down."
                        />
                    </p>
                </PageHeader>

                {/* The epigraph: what is playing, or what played last, before anything else is said */}
                <Suspense fallback={<EpigraphSkeleton />}>
                    <Epigraph />
                </Suspense>

                <section className="mb-16 space-y-4 leading-[1.65] text-foreground/85">
                    <div className="has-orig">
                        <Original text="Mostly video game OSTs (Persona is elite) and Japanese rock. Always down for recommendations though." />
                        <p className="max-w-[62ch]">
                            <Persona
                                alen="Mostly video game OSTs (Persona is elite) and Japanese rock. Always down for recommendations though."
                                ban="He takes recommendations. I don't. It's video game soundtracks and Japanese rock here, and nothing beats Persona's."
                            />
                        </p>
                    </div>
                    <div className="has-orig">
                        <Original text="There was a year where only listening to sumika was basically my whole personality. Now I've reached out to the truth" />
                        <p className="max-w-[62ch]">
                            <Persona
                                alen={
                                    <>
                                        There was a year where <SumikaDialog>only listening to sumika</SumikaDialog> was
                                        basically my whole personality.
                                    </>
                                }
                                ban={
                                    <>
                                        I played sumika for 76,178 minutes in one year and{' '}
                                        <SumikaDialog>kept the receipt</SumikaDialog>.
                                    </>
                                }
                            />
                        </p>
                    </div>
                    <p className="max-w-[62ch]">
                        <Persona
                            alen={
                                <>
                                    Now I&apos;ve{' '}
                                    <LinkButton href={TRUTH_URL} target="_blank">
                                        reached out to the truth
                                    </LinkButton>{' '}
                                    (iykyk)
                                </>
                            }
                            ban={
                                <>
                                    After that I{' '}
                                    <LinkButton href={TRUTH_URL} target="_blank">
                                        reached out to the truth
                                    </LinkButton>
                                    . I&apos;m not explaining that.
                                </>
                            }
                        />
                    </p>
                </section>

                <Suspense fallback={<TopArtistsSkeleton />}>
                    <TopArtistsSection />
                </Suspense>

                <Suspense fallback={<TopTracksSkeleton />}>
                    <TopTracksSection />
                </Suspense>

                <Suspense fallback={<RecentSkeleton />}>
                    <RecentSection />
                </Suspense>

                {/* A playlist, last, at the player's compact height */}
                <section>
                    <SectionHeading alen="a playlist" className="mb-5" />
                    <div className="overflow-hidden rounded-sm border border-border">
                        <iframe
                            allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
                            frameBorder="0"
                            height="175"
                            loading="lazy"
                            style={{ width: '100%', overflow: 'hidden', display: 'block' }}
                            sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
                            src="https://embed.music.apple.com/in/playlist/writers-room/pl.u-gxblgd1Tb9VXoJA"
                            title="Apple Music playlist: writers room"
                        />
                    </div>
                </section>
            </div>
        </PageTransition>
    )
}

/**
 * Shapes shared by a section and the skeleton that holds its place, so the
 * two cannot drift apart.
 */
const EPIGRAPH = 'mb-14 border-b border-border pb-10'
const EPIGRAPH_ROW = 'flex flex-col gap-5 sm:flex-row-reverse sm:items-end sm:justify-between sm:gap-8'
const EPIGRAPH_COVER = 'h-28 w-28 sm:h-36 sm:w-36'
const EPIGRAPH_TITLE = 'text-display text-[1.6rem] sm:text-[2.25rem] ban:text-4xl ban:sm:text-5xl'
const ARTIST_GRID = 'grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-6'
const ROW = 'flex min-h-[3.5rem] items-center gap-3.5 py-2'
const ROW_RULE = 'border-b border-border last:border-b-0'

/** The heading of a section that counts plays, with the size of the window it counted over on the right */
function CountedHeading({ alen, ban, plays }: { alen: string; ban: string; plays?: number }) {
    return (
        <div className="has-orig mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
            <Original text={alen} kind="h" className="basis-full" />
            <SectionHeading bare alen={alen} ban={ban} />
            {plays != null && <p className="mono-label text-muted-foreground">from the last {plays} plays</p>}
        </div>
    )
}

/**
 * Skeletons. Each is built from the same boxes as the section that replaces
 * it (same grid, same line heights, same number of rows), so nothing below it
 * moves when Last.fm answers.
 */

function EpigraphSkeleton() {
    return (
        <section className={`${EPIGRAPH} ${skeletonPulse}`} aria-hidden="true">
            <div className={EPIGRAPH_ROW}>
                <SkeletonBlock className={EPIGRAPH_COVER} />
                <div className="min-w-0 flex-1">
                    <SkeletonLine className="mb-3 font-data text-xs" width="8rem" />
                    <SkeletonLine className={EPIGRAPH_TITLE} width="70%" />
                    <SkeletonLine className="mt-3 text-lg" width="45%" />
                </div>
            </div>
        </section>
    )
}

function TopArtistsSkeleton() {
    return (
        <section className="mb-14" aria-hidden="true">
            <CountedHeading alen="top artists" ban="Usual suspects" />
            <div className={`${ARTIST_GRID} ${skeletonPulse}`}>
                {[...Array(TOP_ARTISTS)].map((_, i) => (
                    <div key={i}>
                        <SkeletonBlock className="aspect-square w-full" />
                        <SkeletonLine className="mt-2.5 text-sm" width={`${55 + ((i * 13) % 35)}%`} />
                        <SkeletonLine className="mono-label mt-0.5" width="3rem" />
                    </div>
                ))}
            </div>
        </section>
    )
}

function RowsSkeleton({ rows, ranked }: { rows: number; ranked?: boolean }) {
    return (
        <div className={skeletonPulse}>
            {[...Array(rows)].map((_, i) => (
                <div key={i} className={`${ROW} ${ROW_RULE}`}>
                    {ranked && <span className="w-4 shrink-0" />}
                    <SkeletonBlock className="h-10 w-10" />
                    <div className="min-w-0 flex-1">
                        <SkeletonLine className="text-[0.95rem] leading-snug" width={`${40 + ((i * 17) % 35)}%`} />
                        <SkeletonLine className="text-sm" width={`${22 + ((i * 11) % 20)}%`} />
                    </div>
                    <SkeletonLine className="mono-label shrink-0" width="3rem" />
                </div>
            ))}
        </div>
    )
}

function TopTracksSkeleton() {
    return (
        <section className="mb-14" aria-hidden="true">
            <CountedHeading alen="top tracks" ban="Repeat offences" />
            <RowsSkeleton rows={TOP_TRACKS} ranked />
        </section>
    )
}

function RecentSkeleton() {
    return (
        <section className="mb-14" aria-hidden="true">
            <SectionHeading alen="recent scrobbles" ban="Played before" className="mb-5" />
            <RowsSkeleton rows={RECENT_ROWS} />
        </section>
    )
}

/** Streamed sections. Each awaits the same getScrobbles() promise. */

/**
 * The top of the page always says something: the track playing now, or
 * failing that the last one played (and says which, with how long ago), or
 * that there is nothing to show and why. Only a playing track gets the live
 * mark, the signal colour and the pile of sleeves.
 */
async function Epigraph() {
    const scrobbles = await getScrobbles()
    const track = scrobbles?.nowPlaying ?? scrobbles?.recentlyPlayed[0]

    if (!scrobbles || !track) {
        return (
            <section className={EPIGRAPH}>
                <EmptyState>
                    {scrobbles ? (
                        <Persona
                            alen="nothing scrobbled lately. tracks land here as i play them."
                            ban="Nothing played lately. I've been quiet. It won't last."
                        />
                    ) : (
                        <Persona
                            alen="last.fm isn't answering right now, so there is nothing to list. it usually comes back within a few minutes."
                            ban="Last.fm isn't answering. I'm still playing, you just can't see it."
                        />
                    )}
                </EmptyState>
            </section>
        )
    }

    const isLive = !!scrobbles.nowPlaying
    const frequency = isLive ? calculateFrequency(track, scrobbles.recentlyPlayed) : 1
    const { subtitle, banSubtitle } = getStreakInfo(frequency, isLive)
    const onRepeat = frequency >= RING_FROM
    const ago = playedAgo(track.date, 'long')

    return (
        <section className={`has-orig ${EPIGRAPH}`}>
            <Original text={`${isLive ? 'now playing' : 'last played'} ${track.name} ${track.artist}`} />
            <Link
                href={trackHref(track)}
                className={`group ${EPIGRAPH_ROW} transition-opacity duration-150 active:opacity-70`}
            >
                <Cover
                    src={track.image}
                    name={track.name}
                    alt={track.album ? `Cover of ${track.album}` : `Cover art for ${track.name}`}
                    sizes="(min-width: 640px) 144px, 112px"
                    className={EPIGRAPH_COVER}
                    reveal
                    priority
                    pile={pileFor(frequency)}
                />
                <div className="min-w-0 flex-1">
                    {isLive ? (
                        <p className="mb-3 flex flex-wrap items-center gap-x-2 font-data text-xs text-signal">
                            <LiveMark />
                            <span>
                                <Persona alen="now playing" ban="Playing now." />
                            </span>
                            {onRepeat && (
                                <>
                                    <span className="ban:hidden" aria-hidden="true">
                                        ·
                                    </span>
                                    <span>
                                        <Persona alen={subtitle} ban={banSubtitle} /> ×{frequency}
                                    </span>
                                </>
                            )}
                        </p>
                    ) : (
                        <p className="mb-3 font-data text-xs text-muted-foreground">
                            {ago ? (
                                <Persona alen={`last played ${ago}`} ban={`Played ${ago}.`} />
                            ) : (
                                <Persona alen="last played" ban="Played earlier." />
                            )}
                        </p>
                    )}
                    <h2
                        className={`${EPIGRAPH_TITLE} break-words transition-colors duration-150 group-hover:text-accent`}
                    >
                        {track.name}
                    </h2>
                    <p className="mt-3 text-lg leading-snug text-muted-foreground">
                        {track.artist}
                        {track.album && <span className="text-base"> · {track.album}</span>}
                    </p>
                </div>
            </Link>
        </section>
    )
}

async function TopArtistsSection() {
    const scrobbles = await getScrobbles()
    if (!scrobbles) return null

    // Plays per artist across the whole window
    const artistCounts = scrobbles.recentlyPlayed.reduce((map, track) => {
        map.set(track.artist, (map.get(track.artist) ?? 0) + 1)
        return map
    }, new Map<string, number>())
    const topArtists = [...artistCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, TOP_ARTISTS)
        .map(([artist, count]) => ({ artist, count }))

    if (topArtists.length === 0) return null

    let artistImages: { artist: string; image: string | null }[] = []
    try {
        artistImages = await api.lastfm.getArtistImages({
            artists: topArtists.map((s) => s.artist)
        })
    } catch {
        // No pictures is fine: each tile falls back to the name in his script
    }
    const imageMap = new Map(artistImages.map((a) => [a.artist, a.image]))

    return (
        <section className="mb-14">
            <CountedHeading alen="top artists" ban="Usual suspects" plays={scrobbles.recentlyPlayed.length} />
            {/* Most played first. The order is the ranking, so the list is ordered and unnumbered */}
            <ol className={ARTIST_GRID}>
                {topArtists.map(({ artist, count }) => (
                    <li key={artist} className="min-w-0">
                        <Cover
                            src={imageMap.get(artist)}
                            name={artist}
                            sizes="(min-width: 640px) 112px, 30vw"
                            className="aspect-square w-full"
                        />
                        <p className="mt-2.5 break-words text-sm font-medium leading-snug">{artist}</p>
                        <p className="mono-label mt-0.5 text-muted-foreground">{playCount(count)}</p>
                    </li>
                ))}
            </ol>
        </section>
    )
}

async function TopTracksSection() {
    const scrobbles = await getScrobbles()
    if (!scrobbles) return null

    // Plays per track across the whole window. The first time a track is met is its newest play
    const trackCounts = scrobbles.recentlyPlayed.reduce((map, track) => {
        const key = `${track.name.toLowerCase()}:::${track.artist.toLowerCase()}`
        const seen = map.get(key)
        if (seen) seen.count += 1
        else map.set(key, { track, count: 1 })
        return map
    }, new Map<string, { track: Scrobble; count: number }>())
    const topTracks = [...trackCounts.values()].sort((a, b) => b.count - a.count).slice(0, TOP_TRACKS)

    if (topTracks.length === 0) return null

    return (
        <section className="mb-14">
            <CountedHeading alen="top tracks" ban="Repeat offences" plays={scrobbles.recentlyPlayed.length} />
            <ol>
                {topTracks.map(({ track, count }, index) => (
                    <li key={`${track.name}:::${track.artist}`} className={ROW_RULE}>
                        <TrackRow track={track} rank={index + 1} aside={playCount(count)} />
                    </li>
                ))}
            </ol>
        </section>
    )
}

async function RecentSection() {
    const scrobbles = await getScrobbles()
    // When Last.fm is down or empty the top of the page has already said so
    if (!scrobbles) return null

    // Fold consecutive repeats of the same track into one row with a ×N count
    const groupedTracks = scrobbles.recentlyPlayed.reduce(
        (acc, track) => {
            const key = `${track.name}:::${track.artist}`
            const last = acc[acc.length - 1]
            if (last && last.key === key) {
                last.count += 1
            } else {
                acc.push({ ...track, key, count: 1 })
            }
            return acc
        },
        [] as (Scrobble & { key: string; count: number })[]
    )
    const displayTracks = groupedTracks.slice(0, RECENT_ROWS)

    if (displayTracks.length === 0) return null

    return (
        <section className="mb-14">
            <SectionHeading alen="recent scrobbles" ban="Played before" className="mb-5" />
            <ul>
                {displayTracks.map((track, index) => (
                    <li key={`${track.key}-${index}`} className={ROW_RULE}>
                        <TrackRow
                            track={track}
                            times={track.count}
                            aside={playedAgo(track.date)}
                            asideLabel={playedAgo(track.date, 'long')}
                        />
                    </li>
                ))}
            </ul>
        </section>
    )
}

/**
 * One track as a row: cover, name over artist, and one measured thing on the
 * right in the data face (how long ago, or how many plays). The whole row is
 * the link to the track's page.
 */
function TrackRow({
    track,
    rank,
    times = 1,
    aside,
    asideLabel
}: {
    track: Scrobble
    /** Its place in a ranking. Only "top tracks" is a sequence, so only it has numbers */
    rank?: number
    /** Plays in a row that were folded into this one */
    times?: number
    aside: string
    /** The same thing in full words, for a screen reader ("2 hours ago" for "2h ago") */
    asideLabel?: string
}) {
    return (
        <Link href={trackHref(track)} className={`group ${ROW} transition-opacity duration-150 active:opacity-70`}>
            {/* The <ol> already counts for a screen reader */}
            {rank != null && (
                <span className="mono-label w-4 shrink-0 text-muted-foreground" aria-hidden="true">
                    {rank}
                </span>
            )}
            {/* Small and repeated, so a plain image, and decorative: the name is beside it */}
            <Cover src={track.image} name={track.name} sizes="40px" className="h-10 w-10" />
            <div className="min-w-0 flex-1">
                <p className="flex items-baseline gap-2 text-[0.95rem] leading-snug">
                    <span className="truncate font-medium transition-colors duration-150 group-hover:text-accent">
                        {track.name}
                    </span>
                    {times > 1 && (
                        <span className="mono-label shrink-0 text-muted-foreground">
                            <span aria-hidden="true">×{times}</span>
                            <span className="sr-only">{times} times in a row</span>
                        </span>
                    )}
                </p>
                <p className="truncate text-sm text-muted-foreground">{track.artist}</p>
            </div>
            {aside && (
                <span className="mono-label shrink-0 text-muted-foreground">
                    {asideLabel ? (
                        <>
                            <span aria-hidden="true">{aside}</span>
                            <span className="sr-only">{asideLabel}</span>
                        </>
                    ) : (
                        aside
                    )}
                </span>
            )}
        </Link>
    )
}
