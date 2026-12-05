import { cache } from 'react'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/trpc/server'
import { decodeTrackParam, encodeTrackParam } from '@/lib/lastfm'
import { calculateFrequency, getStreakInfo, RING_FROM } from '@/lib/streak'
import { Persona } from '@/components/persona'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { ExternalMark } from '@/components/ui/external-mark'
import { PageTransition } from '@/components/ui/page-transition'
import { Cover, pileFor } from '../../../_components/cover'
import { LiveMark } from '../../../_components/live-mark'
import { playedAgo } from '../../../_components/track'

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
    const { subtitle, banSubtitle } = getStreakInfo(frequency, isNowPlaying)
    const onRepeat = frequency >= RING_FROM

    const duration = track.duration != null && track.duration > 0 ? formatDuration(track.duration) : null
    const plays = track.userPlaycount != null && track.userPlaycount > 0 ? track.userPlaycount : null

    // When it last came round, if that was recent enough to still be in the window /listening shows
    const lastScrobble = isNowPlaying
        ? undefined
        : lastFmData?.recentlyPlayed.find(
              (t) =>
                  t.artist.toLowerCase() === track.artist.toLowerCase() &&
                  t.name.toLowerCase() === track.name.toLowerCase()
          )
    const lastPlayed = playedAgo(lastScrobble?.date, 'long')

    // The numbers as a sentence, once in each voice
    const alenStats = [
        duration && `${duration} long`,
        plays && `scrobbled ${formatPlays(plays)}`,
        lastPlayed && `last played ${lastPlayed}`,
        track.userLoved && 'loved'
    ].filter((part): part is string => !!part)
    const banStats = [
        duration && `${duration} long.`,
        plays && `I've played it ${formatPlays(plays)}.`,
        lastPlayed && `Last time was ${lastPlayed}.`,
        track.userLoved && 'The heart was his doing.'
    ].filter((part): part is string => !!part)

    // The line over the title finishes the sentence the URL starts, and only claims what Last.fm backs up
    const lead = isNowPlaying ? (
        <Persona alen="i'm listening to" ban="I'm playing" />
    ) : plays || lastPlayed ? (
        // A scrobble in the recent list is a play too, whatever the count says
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
        <PageTransition>
            <div className="container orig-col max-w-3xl px-4 py-10 md:py-14">
                {/* py-3 is for thumbs: a bare line of text is a 20px target */}
                <Link
                    href="/listening"
                    className="mb-6 inline-block py-3 text-sm text-muted-foreground transition-colors duration-150 hover:text-accent"
                >
                    <Persona alen="back to listening" ban="Back to the noise" />
                </Link>

                {/* The cover, then the sentence: "i've listened to", the track, who it is by.
                    While it is on repeat the cover has the same sleeve piled behind it, as on /listening */}
                <header className="has-orig mb-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
                    <Original text={`listening to ${track.name} ${track.artist}`} />
                    <Cover
                        src={track.image}
                        name={track.name}
                        alt={cover}
                        sizes="(min-width: 640px) 208px, 160px"
                        className="h-40 w-40 sm:h-52 sm:w-52"
                        reveal
                        priority
                        pile={pileFor(frequency)}
                    />
                    <div className="min-w-0 flex-1">
                        <p className="mb-2 text-sm text-muted-foreground">{lead}</p>
                        <h1 className="text-display break-words text-[1.75rem] sm:text-[2.25rem] ban:text-4xl ban:sm:text-5xl">
                            {track.name}
                        </h1>
                        <p className="mt-2.5 text-lg leading-snug text-muted-foreground">{track.artist}</p>

                        {/* Live, so it takes the signal colour */}
                        {isNowPlaying && (
                            <p className="mt-3 flex flex-wrap items-center gap-x-2 font-data text-xs text-signal">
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
                        )}
                    </div>
                </header>

                {/* The facts, in plain words: the numbers as a sentence, then where it is from and what it is filed under */}
                <div className="space-y-1.5 border-t border-border pt-6 leading-[1.65] text-foreground/85">
                    {alenStats.length > 0 && (
                        <p className="tabular-nums">
                            <Persona alen={`${alenStats.join(', ')}.`} ban={banStats.join(' ')} />
                        </p>
                    )}
                    {track.album && (
                        <p>
                            <Persona alen="from " ban="From " />
                            {track.albumUrl ? (
                                <a
                                    href={track.albumUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-medium text-foreground underline decoration-accent/40 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent"
                                >
                                    {track.album}
                                    <span className="sr-only"> (opens in a new tab)</span>
                                </a>
                            ) : (
                                <span className="font-medium text-foreground">{track.album}</span>
                            )}
                            .
                        </p>
                    )}
                    {track.tags.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                            <Persona alen="tagged " ban="Filed under " />
                            {track.tags.join(', ')}.
                        </p>
                    )}
                </div>

                <div className="mt-14 space-y-14">
                    {reviewData && (
                        <section>
                            <SectionHeading alen="my review" ban="His review" className="mb-4" />
                            {reviewData.rating && (
                                <p className="mb-2 font-data text-sm tabular-nums">
                                    {reviewData.rating}
                                    <span className="text-muted-foreground">/10</span>
                                </p>
                            )}
                            <p className="max-w-[62ch] whitespace-pre-wrap leading-[1.65] text-foreground/85">
                                {reviewData.content}
                            </p>
                        </section>
                    )}

                    {/* Last.fm's wiki summary, so the heading says whose words they are */}
                    {track.wiki && (
                        <section>
                            <SectionHeading alen="last.fm says" ban="Last.fm says" className="mb-4" />
                            <div className="has-orig">
                                <Original text={track.wiki} />
                                <p className="max-w-[62ch] leading-[1.65] text-foreground/85">{track.wiki}</p>
                            </div>
                        </section>
                    )}

                    <section>
                        <SectionHeading alen="elsewhere" ban="Elsewhere" className="mb-2" />
                        <ul>
                            {links.map((link) => (
                                <li key={link.label} className="border-b border-border last:border-b-0">
                                    <a
                                        href={link.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group flex min-h-11 items-center justify-between gap-4 py-2 text-[0.95rem] text-foreground/85 transition-[color,opacity] duration-150 hover:text-accent active:opacity-70"
                                    >
                                        <span>
                                            {link.label}
                                            <span className="sr-only"> (opens in a new tab)</span>
                                        </span>
                                        <ExternalMark className="text-muted-foreground transition-colors duration-150 group-hover:text-accent" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </PageTransition>
    )
}
