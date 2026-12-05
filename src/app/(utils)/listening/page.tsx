import { Suspense, cache } from 'react'
import { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { FiHeadphones } from 'react-icons/fi'
import { formatDistanceToNowStrict, parse } from 'date-fns'
import { api } from '@/trpc/server'
import { constructMetadata } from '@/lib/metadata'
import { encodeTrackParam } from '@/lib/lastfm'
import { calculateFrequency, getStreakInfo, RING_FROM } from '@/lib/streak'
import { Persona } from '@/components/persona'
import { PageHeader } from '@/components/ui/page-header'
import { StreamFade } from '@/components/ui/stream-fade'
import { InkLink } from '@/components/ui/link-button'
import { SkeletonBar, SkeletonTile } from '@/components/ui/signal-skeleton'
import { SumikaDialog } from './sumika-dialog'
import { TopSignals } from './_components/top-signals'
import { Cover, EmptyCover } from './_components/cover'

export const metadata: Metadata = constructMetadata({
    title: 'Listening',
    description:
        "What I'm playing right now and what I played before it, from Last.fm. Mostly video game soundtracks and Japanese rock.",
    slug: 'listening',
    ogTitle: 'Alen is Listening'
})

/** How far back the page looks. Also the number in the "most played" label */
const SCROBBLE_WINDOW = 200
/** Artists in the "most played" chart */
const TOP_ARTISTS = 6
/** Rows in the recent list, after repeats are folded together */
const RECENT_ROWS = 20

const TRUTH_URL = 'https://open.spotify.com/track/29OHAngqPMvOrDPfl3s9x7?si=ae88719df17c4c95'

/**
 * One Last.fm round trip per request, shared by every section below through
 * React cache(): each Suspense boundary awaits the same promise, so the static
 * parts of the page go out at once and the scrobble sections arrive together.
 * Resolves to null when Last.fm does not answer, so one section can say so
 * and the rest of the page still renders.
 */
const getScrobbles = cache(async () => {
    try {
        return await api.lastfm.getRecentTracks({ limit: SCROBBLE_WINDOW })
    } catch {
        return null
    }
})

/** The same size as the cover the now-playing slot holds, so it keeps its place while loading */
const COVER_SIZE = 'w-28 sm:w-40'

function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
    return (
        <div className="flex items-baseline justify-between gap-4 mb-4">
            <h2 className="display text-[1.3rem]">{children}</h2>
            {aside && <span className="label shrink-0">{aside}</span>}
        </div>
    )
}

/**
 * The page reads top down: what is playing (the cover is the sticker), a few
 * lines about what he listens to, then the numbers. From lg the two lists sit
 * side by side, recent on the left where the eye goes first.
 */
export default function Listening() {
    return (
        <div className="sheet page-in">
            <PageHeader word="listening" title="Listening" banTitle="Noise" eyebrow="what's on loop">
                <Persona
                    alen="Everything I play gets scrobbled to Last.fm and ends up here."
                    ban="Everything I play gets written down. I've got nothing to hide and I'm not turning it down."
                />
            </PageHeader>

            <Suspense fallback={<NowPlayingSkeleton />}>
                <NowPlayingSection />
            </Suspense>

            <section className="column mt-14 space-y-4 text-[1.08rem] leading-[1.7] text-foreground/85">
                <p>
                    <Persona
                        alen="Mostly video game OSTs (Persona is elite) and Japanese rock. Always down for recommendations though."
                        ban="He takes recommendations. I don't. It's video game soundtracks and Japanese rock here, and nothing beats Persona's."
                    />
                </p>
                <p>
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
                <p>
                    <Persona
                        alen={
                            <>
                                Now I&apos;ve <InkLink href={TRUTH_URL}>reached out to the truth</InkLink> (iykyk)
                            </>
                        }
                        ban={
                            <>
                                After that I <InkLink href={TRUTH_URL}>reached out to the truth</InkLink>. I&apos;m not
                                explaining that.
                            </>
                        }
                    />
                </p>
            </section>

            {/* Both lists drop out when Last.fm has nothing, and the space they would take goes with them */}
            <div className="mt-16 grid gap-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20 [&:not(:has(section))]:hidden">
                <div className="lg:order-2">
                    <Suspense fallback={<MostPlayedSkeleton />}>
                        <MostPlayedSection />
                    </Suspense>
                </div>
                <div className="lg:order-1 min-w-0">
                    <Suspense fallback={<RecentScrobblesSkeleton />}>
                        <RecentScrobblesSection />
                    </Suspense>
                </div>
            </div>

            {/* A playlist, last, at the player's compact height */}
            <section className="column mt-16">
                <SectionTitle>a playlist</SectionTitle>
                <div className="rounded-[10px] ban:rounded-[2px] overflow-hidden">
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
    )
}

/** Section titles, shared by each section and the skeleton that holds its place */
const mostPlayedTitle = 'most played'
const mostPlayedAside = `last ${SCROBBLE_WINDOW} scrobbles`
const recentTitle = <Persona alen="recent scrobbles" ban="played before" />

/** Percent-encoded on top of the slug, so a "/" or "?" in a name stays inside its path segment */
function trackHref(track: { artist: string; name: string }) {
    const segment = (value: string) => encodeURIComponent(encodeTrackParam(value))
    return `/listening/to/${segment(track.artist)}/${segment(track.name)}`
}

/** "4 days ago" from Last.fm's "dd MMM yyyy, HH:mm" UTC stamp. Empty while a track is still playing */
function scrobbledAgo(date: string | null | undefined): string {
    if (!date) return ''
    try {
        const utcDate = parse(date, 'dd MMM yyyy, HH:mm', new Date())
        const localDate = new Date(utcDate.getTime() - utcDate.getTimezoneOffset() * 60000)
        return formatDistanceToNowStrict(localDate, { addSuffix: true })
    } catch {
        return ''
    }
}

/**
 * Skeletons. Each is built from the same boxes as the section that replaces
 * it (same sizes, same number of rows), so nothing below it moves when
 * Last.fm answers.
 */

function NowPlayingSkeleton() {
    return (
        <section className="flex items-center gap-6 sm:gap-10" aria-hidden="true">
            <SkeletonTile className={`${COVER_SIZE} aspect-square rounded-[10px] -rotate-3`} />
            <div className="flex-1 min-w-0 space-y-3">
                <SkeletonBar width="6rem" height="0.8rem" />
                <SkeletonBar width="60%" height="1.6rem" delay={0.1} />
                <SkeletonBar width="40%" height="0.8rem" delay={0.2} />
            </div>
        </section>
    )
}

function MostPlayedSkeleton() {
    return (
        <section aria-hidden="true">
            <SectionTitle aside={mostPlayedAside}>{mostPlayedTitle}</SectionTitle>
            {[...Array(TOP_ARTISTS)].map((_, i) => (
                <div key={i} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-2">
                    <SkeletonTile className="w-9 h-9 rounded-full" />
                    <div className="space-y-2">
                        <SkeletonBar width={`${35 + ((i * 13) % 30)}%`} height="0.7rem" delay={i * 0.05} />
                        <div className="h-[3px] rounded-full bg-foreground/[0.07]" />
                    </div>
                    <SkeletonBar width="1.6rem" height="0.6rem" />
                </div>
            ))}
        </section>
    )
}

function RecentScrobblesSkeleton() {
    return (
        <section aria-hidden="true">
            <SectionTitle>{recentTitle}</SectionTitle>
            {[...Array(RECENT_ROWS)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-2.5 border-b border-border/60 last:border-b-0">
                    <SkeletonTile className="w-10 h-10 rounded-[6px]" />
                    <div className="flex-1 min-w-0 space-y-2">
                        <SkeletonBar width={`${45 + ((i * 17) % 35)}%`} height="0.7rem" delay={(i % 6) * 0.05} />
                        <SkeletonBar width={`${25 + ((i * 11) % 20)}%`} height="0.55rem" delay={(i % 6) * 0.05} />
                    </div>
                    <SkeletonBar width="4rem" height="0.55rem" className="shrink-0" />
                </div>
            ))}
        </section>
    )
}

/**
 * The now-playing slot when there is no cover to put in it: the outline a
 * peeled sticker leaves, and one line saying why. Both empty cases (Last.fm
 * down, nothing scrobbled) land here, so the lists below simply don't render.
 */
function NothingPlaying({ alen, ban }: { alen: string; ban: string }) {
    return (
        <StreamFade>
            <section className="flex items-center gap-6 sm:gap-10">
                <EmptyCover className={COVER_SIZE} />
                <div className="min-w-0">
                    <p className="hand text-[1.15rem] !text-muted-foreground">
                        <Persona alen="nothing to show" ban="nothing here" />
                    </p>
                    <p className="mt-2 text-[1.08rem] leading-snug text-pretty">
                        <Persona alen={alen} ban={ban} />
                    </p>
                </div>
            </section>
        </StreamFade>
    )
}

/** Streamed sections. Each awaits the same getScrobbles() promise. */

/**
 * The top slot always holds a track, so the page keeps its shape: the one
 * playing now, or failing that the last one played. Only a playing track gets
 * the signal colour and, once it has come round three times, the ring.
 */
async function NowPlayingSection() {
    const scrobbles = await getScrobbles()
    if (!scrobbles) {
        return (
            <NothingPlaying
                alen="last.fm isn't answering right now. the cover goes back here when it does."
                ban="Last.fm isn't answering. I'm still playing, you just can't see it."
            />
        )
    }

    const track = scrobbles.nowPlaying ?? scrobbles.recentlyPlayed[0]
    if (!track) {
        return (
            <NothingPlaying
                alen="nothing scrobbled lately. tracks land here as i play them."
                ban="Nothing played lately. I've been quiet. It won't last."
            />
        )
    }

    const isLive = !!scrobbles.nowPlaying
    const frequency = isLive ? calculateFrequency(track, scrobbles.recentlyPlayed) : 1
    const { subtitle, banSubtitle, borderGradient, shadowStyle } = getStreakInfo(frequency, isLive, 'large')
    const onRepeat = frequency >= RING_FROM
    const ago = scrobbledAgo(track.date)

    return (
        <StreamFade>
            <section>
                <Link href={trackHref(track)} className="group flex items-center gap-6 sm:gap-10">
                    <Cover
                        src={track.image ?? null}
                        alt={track.album ? `Cover of ${track.album}` : `Cover art for ${track.name}`}
                        frequency={frequency}
                        gradient={borderGradient}
                        shadow={shadowStyle}
                        className={COVER_SIZE}
                        sizes="160px"
                        priority
                    />
                    <span className="flex-1 min-w-0">
                        {isLive ? (
                            <span className="hand block text-[1.15rem] !text-[hsl(var(--signal))]">
                                <Persona alen={subtitle} ban={banSubtitle} />
                                {onRepeat && <span className="ml-1.5 data">×{frequency}</span>}
                            </span>
                        ) : (
                            <span className="hand block text-[1.15rem] !text-muted-foreground">
                                <Persona
                                    alen={ago ? `last played, ${ago}` : subtitle}
                                    ban={ago ? `Last played ${ago}.` : banSubtitle}
                                />
                            </span>
                        )}
                        <span className="display block mt-1.5 text-[clamp(1.4rem,4.5vw,2.2rem)] text-balance break-words group-hover:text-[hsl(var(--accent))] transition-colors">
                            {track.name}
                        </span>
                        <span className="block mt-1.5 text-muted-foreground truncate">
                            {track.artist}
                            {track.album && <span className="hidden sm:inline"> · {track.album}</span>}
                        </span>
                    </span>
                </Link>
            </section>
        </StreamFade>
    )
}

async function MostPlayedSection() {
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
        // No pictures is fine: the rows fall back to the headphones tile
    }

    const imageMap = new Map(artistImages.map((a) => [a.artist, a.image]))
    const signals = topArtists.map((s) => ({
        ...s,
        image: imageMap.get(s.artist) ?? null
    }))

    return (
        <StreamFade>
            <section>
                <SectionTitle aside={mostPlayedAside}>{mostPlayedTitle}</SectionTitle>
                <TopSignals signals={signals} />
            </section>
        </StreamFade>
    )
}

async function RecentScrobblesSection() {
    const scrobbles = await getScrobbles()
    // The now-playing slot says why there is nothing, once, for the whole page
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
        [] as ((typeof scrobbles.recentlyPlayed)[0] & { key: string; count: number })[]
    )
    const displayTracks = groupedTracks.slice(0, RECENT_ROWS)

    if (displayTracks.length === 0) return null

    return (
        <StreamFade>
            <section>
                <SectionTitle>{recentTitle}</SectionTitle>
                <ol>
                    {displayTracks.map((track, index) => (
                        <li key={`${track.key}-${index}`} className="border-b border-border/60 last:border-b-0">
                            <Link href={trackHref(track)} className="group flex items-center gap-3 py-2.5">
                                {/* Small and repeated, so a plain thumbnail, and decorative: the name is beside it */}
                                <span className="relative w-10 h-10 rounded-[6px] ban:rounded-[2px] overflow-hidden shrink-0 bg-muted">
                                    {track.image ? (
                                        <Image src={track.image} alt="" fill sizes="40px" className="object-cover" />
                                    ) : (
                                        <FiHeadphones className="absolute inset-0 m-auto w-3.5 h-3.5 text-muted-foreground" />
                                    )}
                                </span>
                                <span className="flex-1 min-w-0">
                                    <span className="flex items-baseline gap-2">
                                        <span className="font-medium truncate group-hover:text-[hsl(var(--accent))] transition-colors">
                                            {track.name}
                                        </span>
                                        {track.count > 1 && (
                                            <span className="data shrink-0 text-sm text-muted-foreground">
                                                ×{track.count}
                                            </span>
                                        )}
                                    </span>
                                    <span className="block text-sm text-muted-foreground truncate">{track.artist}</span>
                                </span>
                                <span className="data shrink-0 text-sm text-muted-foreground">
                                    {scrobbledAgo(track.date)}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ol>
            </section>
        </StreamFade>
    )
}
