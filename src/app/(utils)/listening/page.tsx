import { Suspense, cache } from 'react'
import { Metadata } from 'next'
import Link from 'next/link'
import { formatDistanceToNowStrict, parse } from 'date-fns'
import { api } from '@/trpc/server'
import { constructMetadata } from '@/lib/metadata'
import { encodeTrackParam } from '@/lib/lastfm'
import { calculateFrequency, getStreakInfo, RING_FROM } from '@/lib/streak'
import { BanInk } from '@/components/ban-ink'
import { OnlyAlen, OnlyBan, Persona } from '@/components/persona'
import { PageHeader } from '@/components/ui/page-header'
import { StreamFade } from '@/components/ui/stream-fade'
import { InkLink } from '@/components/ui/link-button'
import { SkeletonBar, SkeletonTile } from '@/components/ui/signal-skeleton'
import { SumikaDialog } from './sumika-dialog'
import { BanBlank } from './_components/ban-blank'
import { Cover, EmptyCover } from './_components/cover'
import { Pads, type PadSong } from './_components/pads'
import { Playlist } from './_components/playlist'
import { Wall, type WallSong } from './_components/wall'
import '@/styles/pages/listening.css'

export const metadata: Metadata = constructMetadata({
    title: 'Listening',
    description:
        "What I'm playing right now and what I played before it, from Last.fm. Mostly video game soundtracks and Japanese rock.",
    slug: 'listening',
    ogTitle: 'Alen is Listening'
})

/** How far back the wall goes */
const SCROBBLE_WINDOW = 200
/** Pads on Alen's desk. A quiet week with fewer songs than MIN_PADS gets none */
const PADS = 6
const MIN_PADS = 3
/** Songs on the wall to look a cover up for, one request each */
const MISSING_COVERS = 12
/** Ban's answer to everything */
const BAN_SONG = { artist: 'sumika', track: 'Amber' }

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

/** What Last.fm knows about one song, or null */
const getSong = (artist: string, track: string) => api.lastfm.getTrackInfo({ artist, track }).catch(() => null)

/**
 * The page reads top down: what is playing (the cover is the sticker), a few
 * lines about what he listens to, then something to do. Alen has this week's
 * songs as pads to peel, Ban has a blank for requests, and both have the wall.
 */
export default function Listening() {
    return (
        <div className="sheet page-in">
            <PageHeader word="listening" title="Listening" banTitle="Noise">
                <Persona
                    alen="Everything I play gets scrobbled to Last.fm and ends up here."
                    ban="Last.fm keeps a record. I'm not turning it down."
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
                                Now I&apos;ve <InkLink href={TRUTH_URL}>reached out to the truth</InkLink>.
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

            <OnlyAlen as="div">
                <Suspense fallback={<PadsSkeleton />}>
                    <PadsSection />
                </Suspense>
            </OnlyAlen>
            <OnlyBan as="div">
                <Suspense fallback={<div className="mt-16 h-[3.6rem]" />}>
                    <BlankSection />
                </Suspense>
            </OnlyBan>

            <BanInk />
            <Suspense fallback={<WallSkeleton />}>
                <WallSection />
            </Suspense>

            {/* A playlist, last, at the player's compact height */}
            <section className="column mt-16">
                <SectionTitle>a playlist</SectionTitle>
                <Playlist />
            </section>
        </div>
    )
}

/** Section titles, shared by each section and the skeleton that holds its place */
const padsTitle = 'this week'
const wallTitle = <Persona alen="recent scrobbles" ban="played before" />

/** Percent-encoded on top of the slug, so a "/" or "?" in a name stays inside its path segment */
function trackHref(track: { artist: string; name: string }) {
    const segment = (value: string) => encodeURIComponent(encodeTrackParam(value))
    return `/listening/to/${segment(track.artist)}/${segment(track.name)}`
}

/** Last.fm's "dd MMM yyyy, HH:mm" stamp, which is UTC. Null while a track is still playing */
function playedAt(date: string | null | undefined): Date | null {
    if (!date) return null
    const utc = parse(date, 'dd MMM yyyy, HH:mm', new Date())
    return Number.isNaN(utc.getTime()) ? null : new Date(utc.getTime() - utc.getTimezoneOffset() * 60000)
}

/**
 * Skeletons. Each is built from the same boxes as the section that replaces
 * it (same sizes, same number of tiles), so nothing below it moves when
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

function PadsSkeleton() {
    return (
        <section className="mt-16" aria-hidden="true">
            <SectionTitle>{padsTitle}</SectionTitle>
            <div className="pads">
                {[...Array(PADS)].map((_, i) => (
                    <div key={i}>
                        <SkeletonTile className="aspect-square rounded-[12px]" />
                        <div className="mt-3 h-[2.7rem] space-y-2">
                            <SkeletonBar width={`${55 + ((i * 17) % 35)}%`} height="0.8rem" delay={i * 0.05} />
                            <SkeletonBar width="40%" height="0.6rem" delay={i * 0.05} />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    )
}

function WallSkeleton() {
    return (
        <section className="mt-16" aria-hidden="true">
            <SectionTitle aside={`last ${SCROBBLE_WINDOW}`}>{wallTitle}</SectionTitle>
            <div className="wall-name">
                <SkeletonBar width="9rem" height="0.7rem" />
            </div>
            {/* One block the shape of the whole wall: 200 shimmering tiles is a lot of shimmer */}
            <SkeletonTile className="aspect-[1/2] sm:aspect-[2/1]" />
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
                <p className="min-w-0 text-[1.08rem] leading-snug text-pretty">
                    <Persona alen={alen} ban={ban} />
                </p>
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
        return <NothingPlaying alen="couldn't load my recent tracks from Last.fm." ban="Last.fm isn't answering." />
    }

    const track = scrobbles.nowPlaying ?? scrobbles.recentlyPlayed[0]
    if (!track) {
        return <NothingPlaying alen="my next scrobble will show up here." ban="I've been quiet. It won't last." />
    }

    const isLive = !!scrobbles.nowPlaying
    const frequency = isLive ? calculateFrequency(track, scrobbles.recentlyPlayed) : 1
    const { subtitle, banSubtitle, borderGradient } = getStreakInfo(frequency, isLive)
    const onRepeat = frequency >= RING_FROM
    const at = playedAt(track.date)
    const ago = at && formatDistanceToNowStrict(at, { addSuffix: true })

    return (
        <StreamFade>
            <section>
                <Link href={trackHref(track)} className="group flex items-center gap-6 sm:gap-10">
                    <Cover
                        sources={[track.imageLarge, track.image]}
                        alt={track.album ? `Cover of ${track.album}` : `Cover art for ${track.name}`}
                        frequency={frequency}
                        gradient={borderGradient}
                        className={COVER_SIZE}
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
                            {track.album && <span className="hidden sm:inline">, from {track.album}</span>}
                        </span>
                    </span>
                </Link>
            </section>
        </StreamFade>
    )
}

/** This week's songs, one sticker for every play. Last.fm sends the list without covers, so each is looked up */
async function PadsSection() {
    const top = await api.lastfm.getTopTracks({ limit: PADS }).catch(() => [])
    if (top.length < MIN_PADS) return null

    const songs: PadSong[] = await Promise.all(
        top.map(async (track) => ({
            ...track,
            cover: (await getSong(track.artist, track.name))?.image ?? null,
            href: trackHref(track)
        }))
    )

    return (
        <StreamFade>
            <section className="mt-16">
                <SectionTitle>{padsTitle}</SectionTitle>
                <Pads songs={songs} />
            </section>
        </StreamFade>
    )
}

/** Without the number there is no working to show, so without the number there is no blank */
async function BlankSection() {
    const song = await getSong(BAN_SONG.artist, BAN_SONG.track)
    if (!song?.userPlaycount) return null
    return (
        <StreamFade>
            <section className="mt-16">
                <BanBlank song={BAN_SONG.track} plays={song.userPlaycount} />
            </section>
        </StreamFade>
    )
}

/** Every play in the window as a cover. Songs are sent once, and the plays as positions in that list */
async function WallSection() {
    const scrobbles = await getScrobbles()
    // The now-playing slot says why there is nothing, once, for the whole page
    const played = scrobbles?.recentlyPlayed ?? []
    if (played.length === 0) return null

    const songs = new Map<string, WallSong & { index: number }>()
    const plays = played.map((track) => {
        const key = `${track.name}:::${track.artist}`
        const song = songs.get(key) ?? {
            index: songs.size,
            name: track.name,
            artist: track.artist,
            cover: null,
            href: trackHref(track)
        }
        song.cover ??= track.image ?? null
        songs.set(key, song)
        return song.index
    })

    // Some plays are scrobbled without art that Last.fm does have on the song's own page
    await Promise.all(
        [...songs.values()]
            .filter((song) => !song.cover)
            .slice(0, MISSING_COVERS)
            .map(async (song) => {
                song.cover = (await getSong(song.artist, song.name))?.image ?? null
            })
    )

    const oldest = playedAt(played[played.length - 1].date)
    const span = oldest && formatDistanceToNowStrict(oldest)
    const count = `${songs.size} ${songs.size === 1 ? 'song' : 'songs'}`

    return (
        <StreamFade>
            <section className="mt-16">
                <SectionTitle aside={`last ${played.length}`}>{wallTitle}</SectionTitle>
                <Wall
                    songs={[...songs.values()].map(({ index: _, ...song }) => song)}
                    plays={plays}
                    rest={span ? `${count} in ${span}` : count}
                />
            </section>
        </StreamFade>
    )
}
