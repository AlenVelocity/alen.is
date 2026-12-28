import { Suspense, cache } from 'react'
import { Metadata } from 'next'
import { api } from '@/trpc/server'
import { GiGamepad } from 'react-icons/gi'
import { FaXbox } from 'react-icons/fa'
import Link from 'next/link'
import { slugify, fetchXboxGames, fetchSteamArt, formatHours, xboxArt } from '@/lib/steam'
import { constructMetadata } from '@/lib/metadata'
import { PageHeader } from '@/components/ui/page-header'
import { RemoteImage } from '@/components/ui/remote-image'
import { SkeletonLine, SkeletonTile } from '@/components/ui/signal-skeleton'
import { StreamFade } from '@/components/ui/stream-fade'
import { BanInk } from '@/components/ban-ink'
import { Persona } from '@/components/persona'
import { ToScale, type ScaleGame } from './_components/to-scale'
import '@/styles/pages/playing.css'

export const metadata: Metadata = constructMetadata({
    title: 'Playing',
    description: 'My Steam and Xbox libraries, ranked by hours, with the backlog.',
    slug: 'playing',
    ogTitle: 'Alen is Playing'
})

/**
 * How bad the unplayed share of the library is. Alen reads it as a status,
 * Ban as a charge he pleads to.
 */
function backlogStatus(ratio: number) {
    const tone = 'text-[hsl(var(--accent))]'
    if (ratio < 0.15) return { alen: 'under control', ban: 'not a crime', tone }
    if (ratio < 0.35) return { alen: 'fine', ban: 'not guilty', tone }
    // The darker shades in light mode, so the words stay readable on the white sheet
    if (ratio < 0.55) return { alen: 'getting bad', ban: 'no comment', tone: 'text-amber-700 dark:text-amber-400' }
    if (ratio < 0.75) return { alen: 'bad', ban: 'they were on sale', tone: 'text-orange-700 dark:text-orange-400' }
    return { alen: 'beyond saving', ban: 'guilty, and happy about it', tone: 'text-destructive' }
}

/**
 * Each source is asked once per request and shared by the sections below, so
 * the page goes out at once and each part arrives when its own source has
 * answered. Xbox is the slow one, and nothing else waits for it.
 */
const getOwned = cache(async () => (await api.gaming.getOwnedGames()).steam)
const getRecent = cache(async () => (await api.gaming.getRecentlyPlayed()).steam)
/** Xbox lists its launchers as games. A real one has a score to earn */
const getXbox = cache(async () => (await fetchXboxGames()).filter((game) => game.maxGamerscore > 0))

const getXboxOnly = cache(async () => {
    const [xbox, owned] = await Promise.all([getXbox(), getOwned()])
    const onSteam = new Set(owned?.games.map((game) => slugify(game.name)))
    return xbox.filter((game) => !onSteam.has(slugify(game.name)))
})

/** Past this share of the most played game's width, a 32px icon isn't enough */
const ICON_UP_TO = 0.036

export default function Playing() {
    return (
        <div className="sheet page-in">
            <PageHeader word="playing" title="Playing" banTitle="Wins">
                <p>
                    <Persona
                        alen="Big fan of story-driven games and JRPGs. Persona changed my brain chemistry."
                        ban="Story games and JRPGs. Persona changed his brain chemistry. I took it from there."
                    />
                </p>
                <Suspense fallback={<SkeletonLine className="data mt-2 text-[0.95rem]" width="22rem" />}>
                    <LibraryLine />
                </Suspense>
            </PageHeader>

            <BanInk />
            <Suspense fallback={<ScaleSkeleton />}>
                <ScaleSection />
            </Suspense>
            <Suspense fallback={null}>
                <RecentSection />
            </Suspense>
            {process.env.SHOW_REVIEWS === 'true' && (
                <Suspense fallback={null}>
                    <ReviewsSection />
                </Suspense>
            )}
            <Suspense fallback={null}>
                <XboxSection />
            </Suspense>
        </div>
    )
}

/** The case and its caption, which is most of what the section is before anything in it is known */
function ScaleSkeleton() {
    return (
        <div className="to-scale" aria-hidden="true">
            <SkeletonTile className="w-[min(70cqw,410px)] aspect-[2/3] rounded-[9px] ban:rounded-[2px]" />
            <div className="scale-name" />
        </div>
    )
}

/** "69 games on Steam, 21 on Xbox. 3,323 hours, which is 138 days.", or whichever half answered */
async function LibraryLine() {
    const [owned, xbox] = await Promise.all([getOwned(), getXboxOnly()])
    const counts = [
        owned ? `${owned.games.length} games on Steam` : null,
        xbox.length > 0 ? `${xbox.length}${owned ? '' : ' games'} on Xbox` : null
    ].filter((part): part is string => part !== null)
    if (counts.length === 0) return null

    const total = (owned?.games.reduce((sum, game) => sum + game.playtime_forever, 0) ?? 0) / 60
    const hours = Math.round(total).toLocaleString('en-US')
    const days = Math.round(total / 24)

    return (
        <p className="data mt-2 text-[0.95rem] text-muted-foreground">
            {counts.join(', ')}.
            {total > 0 && (
                <Persona
                    alen={` ${hours} hours, which is ${days} days.`}
                    ban={` ${hours} hours. That's ${days} days and I'd do it again.`}
                />
            )}
        </p>
    )
}

/** The Steam library, sized by hours, with the unplayed ones inside the most played one */
async function ScaleSection() {
    const owned = await getOwned()
    const played = owned?.games.filter((game) => game.playtime_forever > 0) ?? []
    if (!owned || played.length === 0) {
        // Something else is still worth showing if Xbox has it, so this waits to find out
        return (await getXboxOnly()).length > 0 ? null : <NoGames />
    }

    const unplayed = owned.games.filter((game) => game.playtime_forever === 0)
    const artFor = await fetchSteamArt(owned.games.map((game) => game.appid))
    const most = played[0].playtime_forever

    const toScale = (game: (typeof owned.games)[number], index: number): ScaleGame => {
        const { portrait, portraitLarge, header } = artFor(game.appid)
        const k = Number(Math.sqrt(game.playtime_forever / most).toFixed(4))
        const covers = [portrait, header]
        return {
            name: game.name,
            href: `/playing/${slugify(game.name)}`,
            label: k > 0 ? formatHours(game.playtime_forever_hours) : 'never opened',
            k,
            art:
                k > 0 && k < ICON_UP_TO
                    ? [game.img_icon_url, ...covers]
                    : k > 0 && index === 0
                      ? [portraitLarge, ...covers]
                      : covers,
            big: covers
        }
    }

    const total = Math.round(owned.games.reduce((sum, game) => sum + game.playtime_forever, 0) / 60)
    const share = unplayed.length / owned.games.length
    const status = backlogStatus(share)
    const percent = Math.round(share * 100)
    const games = unplayed.length === 1 ? 'game' : 'games'
    const hours = `${Math.round(most / 60).toLocaleString('en-US')} of ${total.toLocaleString('en-US')} hours`

    return (
        <StreamFade>
            <section>
                <ToScale
                    played={played.map(toScale)}
                    unplayed={unplayed.map(toScale)}
                    rest={<Persona alen={`${hours}, to scale`} ban={`${hours}. To scale.`} />}
                    backlog={
                        <>
                            <p className="display text-[1.15rem] leading-[1.35]">
                                <Persona
                                    alen={`${unplayed.length} unplayed ${games}`}
                                    ban={`${unplayed.length} ${games} bought, never played`}
                                />
                            </p>
                            <p className="flex flex-wrap items-baseline gap-x-3">
                                <span className={`hand text-[1.1rem] ${status.tone}`}>
                                    <Persona alen={`status: ${status.alen}`} ban={`I say: ${status.ban}`} />
                                </span>
                                <span className="data text-[0.95rem] text-muted-foreground">
                                    <Persona
                                        alen={`${percent}% of the library, never opened.`}
                                        ban={`${percent}% of the library. He bought them.`}
                                    />
                                </span>
                            </p>
                        </>
                    }
                />
            </section>
        </StreamFade>
    )
}

async function RecentSection() {
    const recent = await getRecent()
    if (!recent?.length) return null
    const artFor = await fetchSteamArt(recent.map((game) => game.appid))

    return (
        <StreamFade>
            <section className="column mt-16">
                <SectionTitle aside="steam, past 2 weeks">recently played</SectionTitle>
                <ul>
                    {recent.map((game) => (
                        <li key={game.appid} className="border-b border-border/60 last:border-b-0">
                            <Link
                                href={`/playing/${slugify(game.name)}`}
                                className="group flex items-center gap-3 py-2.5"
                            >
                                <span className="reprint relative w-8 aspect-[2/3] shrink-0 rounded-[4px] ban:rounded-none overflow-hidden bg-muted">
                                    <RemoteImage
                                        sources={[artFor(game.appid).portrait, artFor(game.appid).header]}
                                        alt=""
                                        fallback={
                                            <GiGamepad className="absolute inset-0 m-auto w-3.5 h-3.5 text-muted-foreground" />
                                        }
                                    />
                                </span>
                                <span className="flex-1 min-w-0 font-medium truncate group-hover:text-[hsl(var(--accent))] transition-colors">
                                    {game.name}
                                </span>
                                {game.playtime_2weeks_hours > 0 && (
                                    <span className="data shrink-0 text-sm text-muted-foreground">
                                        {formatHours(game.playtime_2weeks_hours)}
                                    </span>
                                )}
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        </StreamFade>
    )
}

async function ReviewsSection() {
    const reviewsData = await api.reviews.getReviewsByType({ type: 'GAME' })
    if (reviewsData.length === 0) return null
    return (
        <section className="column mt-16">
            <SectionTitle>
                <Persona alen="my reviews" ban="his reviews" />
            </SectionTitle>
            <ul>
                {reviewsData.map((review) => (
                    <li
                        key={review.id}
                        className="flex items-start gap-4 py-3 border-b border-border/60 last:border-b-0"
                    >
                        <span className="relative w-24 aspect-[460/215] shrink-0 rounded-[4px] ban:rounded-none overflow-hidden bg-muted">
                            <RemoteImage
                                sources={[review.image]}
                                alt=""
                                fallback={
                                    <GiGamepad className="absolute inset-0 m-auto w-5 h-5 text-muted-foreground" />
                                }
                            />
                        </span>
                        <span className="flex-1 min-w-0">
                            <span className="flex items-baseline gap-2">
                                <span className="font-semibold truncate">{review.name}</span>
                                {review.rating && (
                                    <span className="data shrink-0 text-sm text-muted-foreground">
                                        {review.rating}/10
                                    </span>
                                )}
                            </span>
                            <span className="block text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                                {review.content}
                            </span>
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    )
}

/** Xbox gives scores and no hours, so these can't be drawn to scale */
async function XboxSection() {
    const playedAt = (iso?: string) => (iso ? Date.parse(iso) || 0 : 0)
    const games = [...(await getXboxOnly())].sort((a, b) => playedAt(b.lastPlayed) - playedAt(a.lastPlayed))
    if (games.length === 0) return null

    return (
        <StreamFade>
            <section className="column mt-16">
                <SectionTitle aside="by last played">xbox library</SectionTitle>
                <ul>
                    {games.map((game) => (
                        <li key={game.titleId} className="border-b border-border/60 last:border-b-0">
                            <Link
                                href={`/playing/${slugify(game.name)}`}
                                className="group flex items-center gap-3 py-2.5"
                            >
                                {/* Small and repeated, so a plain thumbnail */}
                                <span className="reprint relative w-10 h-10 shrink-0 rounded-[6px] ban:rounded-none overflow-hidden bg-muted">
                                    <RemoteImage
                                        sources={[game.image && xboxArt(game.image, 120)]}
                                        alt=""
                                        fallback={
                                            <FaXbox className="absolute inset-0 m-auto w-3.5 h-3.5 text-muted-foreground" />
                                        }
                                    />
                                </span>
                                <span className="flex-1 min-w-0 font-medium truncate group-hover:text-[hsl(var(--accent))] transition-colors">
                                    {game.name}
                                </span>
                                <span className="data shrink-0 text-sm text-muted-foreground">
                                    {game.currentGamerscore}/{game.maxGamerscore} G
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        </StreamFade>
    )
}

/** Neither platform answered: the outline where the game would be, and why */
function NoGames() {
    return (
        <section className="flex items-center gap-6 sm:gap-10">
            <span
                aria-hidden="true"
                className="relative block shrink-0 w-28 sm:w-40 aspect-[2/3] -rotate-3 rounded-[10px] ban:rounded-[2px] border-2 border-dashed border-muted-foreground/40"
            >
                <GiGamepad className="absolute inset-0 m-auto w-1/4 h-1/4 text-muted-foreground/50" />
            </span>
            <p className="min-w-0 text-[1.08rem] leading-snug text-pretty">
                <Persona alen="couldn't load my games from Steam or Xbox." ban="Steam and Xbox aren't answering." />
            </p>
        </section>
    )
}

function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
    return (
        <div className="flex items-baseline justify-between gap-4 mb-5">
            <h2 className="display text-[1.3rem]">{children}</h2>
            {aside && <span className="label shrink-0">{aside}</span>}
        </div>
    )
}
