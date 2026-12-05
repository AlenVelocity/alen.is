import { ExternalMark } from '@/components/ui/external-mark'
import { cache } from 'react'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/trpc/server'
import { decodeTrackParam, encodeTrackParam } from '@/lib/lastfm'
import { calculateFrequency, getStreakInfo, RING_FROM } from '@/lib/streak'
import { Persona } from '@/components/persona'
import { InkLink } from '@/components/ui/link-button'
import { Cover } from '../../../_components/cover'

type Props = { params: Promise<{ artist: string; track: string }> }

/** The same window /listening lists from, so any track it links to can be found again here */
const getRecent = cache(() => api.lastfm.getRecentTracks({ limit: 200 }).catch(() => null))

/** A path segment as it was built by encodeTrackParam, percent-encoding undone */
function slugOf(param: string): string {
    try {
        return decodeURIComponent(param).toLowerCase()
    } catch {
        return param.toLowerCase()
    }
}

/**
 * The track a URL points at. Shared by the metadata and the page through
 * React cache(), so Last.fm is asked once per request.
 *
 * The URL scheme writes spaces as hyphens, and reading it back turns every
 * hyphen into a space, including the ones the name really had ("Memories of
 * You -Reload-" comes back as "memories of you  reload "). When Last.fm does
 * not know that name, the real one is looked up among the recent scrobbles,
 * which is where every link on /listening comes from.
 */
const getTrack = cache(async (artistParam: string, trackParam: string) => {
    const lookup = (artist: string, track: string) => api.lastfm.getTrackInfo({ artist, track }).catch(() => null)

    const direct = await lookup(decodeTrackParam(artistParam), decodeTrackParam(trackParam))
    if (direct) return direct

    const recent = await getRecent()
    const scrobble = [recent?.nowPlaying, ...(recent?.recentlyPlayed ?? [])].find(
        (t) =>
            t && encodeTrackParam(t.artist) === slugOf(artistParam) && encodeTrackParam(t.name) === slugOf(trackParam)
    )
    return scrobble ? lookup(scrobble.artist, scrobble.name) : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { artist: artistParam, track: trackParam } = await params

    const track = await getTrack(artistParam, trackParam)
    // The page itself sends an unknown track to /lost
    if (!track) return { title: 'Lost' }

    const description = `${track.name} by ${track.artist}${track.album ? `, from ${track.album}` : ''}.`
    const cover = track.album ? `Cover of ${track.album}` : `Cover art for ${track.name}`

    return {
        // The root template puts "Alen is" in front, so the tab reads as the URL does
        title: `listening to ${track.name}`,
        description,
        openGraph: {
            title: `Alen is listening to ${track.name}`,
            description,
            images: track.image ? [{ url: track.image, width: 300, height: 300, alt: cover }] : undefined
        },
        twitter: {
            card: 'summary',
            title: `Alen is listening to ${track.name}`,
            description,
            images: track.image ? [track.image] : undefined
        },
        alternates: { canonical: `/listening/to/${artistParam}/${trackParam}` }
    }
}

function formatDuration(ms: number): string {
    const totalSeconds = Math.round(ms / 1000)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

function formatNumber(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
    return n.toLocaleString()
}

/** "once", "twice", "57 times" */
function formatPlays(n: number): string {
    if (n === 1) return 'once'
    if (n === 2) return 'twice'
    return `${formatNumber(n)} times`
}

export default async function TrackPage({ params }: Props) {
    const { artist: artistParam, track: trackParam } = await params
    const artistName = decodeTrackParam(artistParam)
    const trackName = decodeTrackParam(trackParam)

    const [track, lastFmData, reviewData] = await Promise.all([
        getTrack(artistParam, trackParam),
        getRecent(),
        api.reviews
            .getReview({
                entityId: `${artistName.replace(/\s+/g, '-').toLowerCase()}-${trackName.replace(/\s+/g, '-').toLowerCase()}`,
                type: 'SONG'
            })
            .catch(() => null)
    ])

    if (!track) notFound()

    const isNowPlaying = !!(
        lastFmData?.nowPlaying &&
        lastFmData.nowPlaying.artist.toLowerCase() === track.artist.toLowerCase() &&
        lastFmData.nowPlaying.name.toLowerCase() === track.name.toLowerCase()
    )

    // A streak only counts while the track is the one playing
    const frequency = isNowPlaying && lastFmData ? calculateFrequency(track, lastFmData.recentlyPlayed) : 1
    const { subtitle, banSubtitle, borderGradient, shadowStyle } = getStreakInfo(frequency, isNowPlaying, 'large')

    const duration = track.duration != null && track.duration > 0 ? formatDuration(track.duration) : null
    const plays = track.userPlaycount != null && track.userPlaycount > 0 ? track.userPlaycount : null

    // The numbers as a sentence, once in each voice
    const alenStats = [
        duration && `${duration} long`,
        plays && `scrobbled ${formatPlays(plays)}`,
        track.userLoved && 'loved'
    ].filter((part): part is string => !!part)
    const banStats = [
        duration && `${duration} long.`,
        plays && `I've played it ${formatPlays(plays)}.`,
        track.userLoved && 'The heart was his doing.'
    ].filter((part): part is string => !!part)

    // The eyebrow finishes the sentence the URL starts, and only claims what Last.fm backs up
    const eyebrow = isNowPlaying ? (
        <Persona alen="i'm listening to" ban="I'm playing" />
    ) : plays ? (
        <Persona alen="i've listened to" ban="I've played" />
    ) : track.userPlaycount === 0 ? (
        <Persona alen="never played this one" ban="Not one of mine" />
    ) : (
        <Persona alen="a track on last.fm" ban="A track on Last.fm" />
    )

    const searchQuery = encodeURIComponent(`${track.artist} ${track.name}`)
    const cover = track.album ? `Cover of ${track.album}` : `Cover art for ${track.name}`

    const links = [
        { label: 'open on last.fm', href: track.url },
        { label: 'search spotify', href: `https://open.spotify.com/search/${searchQuery}` },
        { label: 'search youtube music', href: `https://music.youtube.com/search?q=${searchQuery}` },
        { label: 'search apple music', href: `https://music.apple.com/us/search?term=${searchQuery}` }
    ]

    return (
        <div className="sheet page-in">
            <div className="pt-6 md:pt-10">
                <Link
                    href="/listening"
                    className="label inline-flex items-center min-h-10 hover:text-foreground transition-colors"
                >
                    <Persona alen="← back to listening" ban="← back to the noise" />
                </Link>
            </div>

            {/* The cover is this page's sticker. Beside the name from sm, above it on a phone */}
            <header className="mt-6 flex flex-col sm:flex-row sm:items-center gap-8 sm:gap-12">
                <Cover
                    src={track.image}
                    alt={cover}
                    frequency={frequency}
                    gradient={borderGradient}
                    shadow={shadowStyle}
                    className="w-48 sm:w-64"
                    sizes="256px"
                    priority
                />
                <div className="min-w-0">
                    <p className="label">{eyebrow}</p>
                    <h1 className="display mt-2 text-[clamp(2rem,6vw,3.25rem)] text-balance break-words">
                        {track.name}
                    </h1>
                    <p className="mt-2 text-[1.2rem] text-muted-foreground">{track.artist}</p>

                    {/* Live, so it takes the signal colour */}
                    {isNowPlaying && (
                        <p className="hand mt-4 text-[1.15rem] !text-[hsl(var(--signal))]">
                            <Persona alen={subtitle} ban={banSubtitle} />
                            {frequency >= RING_FROM && <span className="ml-1.5 data">×{frequency}</span>}
                        </p>
                    )}

                    {alenStats.length > 0 && (
                        <p className="data mt-3 text-sm text-muted-foreground">
                            <Persona alen={`${alenStats.join(', ')}.`} ban={banStats.join(' ')} />
                        </p>
                    )}
                </div>
            </header>

            <div className="column mt-16 space-y-12">
                {reviewData && (
                    <section>
                        <SectionTitle>
                            <Persona alen="my review" ban="his review" />
                        </SectionTitle>
                        {reviewData.rating && (
                            <p className="data text-[1.4rem] mb-2">
                                {reviewData.rating}
                                <span className="text-muted-foreground text-base">/10</span>
                            </p>
                        )}
                        <p className="text-foreground/85 whitespace-pre-wrap leading-[1.7]">{reviewData.content}</p>
                    </section>
                )}

                {track.album && (
                    <section>
                        <SectionTitle>album</SectionTitle>
                        {track.albumUrl ? (
                            <InkLink href={track.albumUrl} className="font-medium">
                                {track.album}
                                <ExternalMark className="ml-0.5 text-muted-foreground" />
                            </InkLink>
                        ) : (
                            <p className="font-medium">{track.album}</p>
                        )}
                    </section>
                )}

                {track.tags.length > 0 && (
                    <section>
                        <SectionTitle>tags</SectionTitle>
                        <p className="text-muted-foreground">{track.tags.join(' · ')}</p>
                    </section>
                )}

                {/* Last.fm's wiki summary, so the title says whose words they are */}
                {track.wiki && (
                    <section>
                        <SectionTitle>last.fm says</SectionTitle>
                        <p className="text-foreground/85 leading-[1.7]">{track.wiki}</p>
                    </section>
                )}

                <section>
                    <SectionTitle>elsewhere</SectionTitle>
                    <ul>
                        {links.map((link) => (
                            <li key={link.label} className="border-b border-border/60 last:border-b-0">
                                <a
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between min-h-11 py-2 font-medium hover:text-[hsl(var(--accent))] transition-colors"
                                >
                                    {link.label}
                                    <ExternalMark className="text-muted-foreground" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
    return <h2 className="display text-[1.15rem] mb-3">{children}</h2>
}
