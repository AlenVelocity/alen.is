import { cache, Suspense } from 'react'
import { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { PageTransition } from '@/components/ui/page-transition'
import { api } from '@/trpc/server'
import { slugify, fetchXboxGames, fetchGameDetails, formatHours } from '@/lib/steam'
import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { Persona } from '@/components/persona'
import { GameCover } from './_components/game-cover'
import { CoverTile } from './_components/cover-tile'

export const metadata: Metadata = constructMetadata({
    title: 'Playing',
    description: 'My Steam and Xbox libraries, ranked by hours, with the backlog.',
    slug: 'playing',
    ogTitle: 'Alen is Playing'
})

const steamHeader = (appid: number) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`
const steamPortrait = (appid: number) =>
    `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_600x900.jpg`

/** A Steam game's pictures, best first: the upright capsule, then the store header */
const steamCovers = (appid: number, header = steamHeader(appid)) => [
    { src: steamPortrait(appid) },
    { src: header, wide: true }
]

/** The wall: three covers across on a phone, six from a tablet up */
const wallClassName = 'grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-6 sm:gap-x-3'
const wallSizes = '(min-width: 768px) 116px, (min-width: 640px) 16vw, 33vw'

/** The pile: smaller and closer together, because nothing in it has been opened */
const pileClassName = 'grid grid-cols-4 gap-2 sm:grid-cols-8'
const pileSizes = '(min-width: 768px) 88px, (min-width: 640px) 12vw, 25vw'

/**
 * Everything the page asks Steam and Xbox for, once. The header's count and
 * the shelf under it both wait on this, so `cache` keeps it to one round.
 */
const loadShelf = cache(async () => {
    const showReviews = process.env.SHOW_REVIEWS === 'true'
    const [recentData, ownedData, xboxGames, reviewsData] = await Promise.all([
        api.gaming.getRecentlyPlayed(),
        api.gaming.getOwnedGames(),
        fetchXboxGames(),
        showReviews ? api.reviews.getReviewsByType({ type: 'GAME' }) : Promise.resolve([])
    ])

    const recentGames = recentData.steam
    const ownedGames = ownedData.steam

    // The store API knows the real (hashed) header path for newer apps. Only the
    // handful of recently played games get this lookup; the wall falls back to
    // a name tile client-side instead of making 60+ store requests.
    const recentCovers = recentGames
        ? await Promise.all(
              recentGames.map((g) => fetchGameDetails(g.appid).then((d) => d?.headerImage ?? steamHeader(g.appid)))
          )
        : []

    return { recentGames, ownedGames, xboxGames, recentCovers, reviews: showReviews ? reviewsData : [] }
})

/** "Mar 3, 2025", or nothing when the platform sent a date that is not one */
function formatDay(iso?: string): string | null {
    if (!iso) return null
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return null
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** The line under the title: how much there is. It reads "asking" until the platforms answer. */
async function LibraryCount() {
    const { ownedGames, xboxGames } = await loadShelf()

    // Total Steam playtime, and the same number in days
    const totalHours = ownedGames
        ? Math.round(ownedGames.games.reduce((sum, g) => sum + g.playtime_forever_hours, 0))
        : 0
    const totalDays = Math.round(totalHours / 24)
    const hours = totalHours.toLocaleString('en-US')

    // "69 games on Steam, 22 on Xbox", or whichever half answered
    const libraryCounts = [
        ownedGames ? `${ownedGames.total_games} games on Steam` : null,
        xboxGames.length > 0 ? `${xboxGames.length}${ownedGames ? '' : ' games'} on Xbox` : null
    ]
        .filter((part): part is string => part !== null)
        .join(', ')

    if (!libraryCounts) return null

    return (
        <>
            {libraryCounts}.
            {totalHours > 0 && (
                <Persona
                    alen={` ${hours} hours, which is ${totalDays} days.`}
                    ban={` ${hours} hours. That's ${totalDays} days and I'd do it again.`}
                />
            )}
        </>
    )
}

/** The shelf itself: what he is on now, then the walls */
async function Shelf() {
    const { recentGames, ownedGames, xboxGames, recentCovers, reviews } = await loadShelf()
    const hasData = recentGames || ownedGames || xboxGames.length > 0

    // Neither platform answered
    if (!hasData) {
        return (
            <EmptyState>
                <Persona
                    alen="steam and xbox aren't answering right now"
                    ban="Steam and Xbox have gone quiet. The conquests stand."
                />
            </EmptyState>
        )
    }

    // What he has had open in the past two weeks. The most played of them leads the page
    const lead = recentGames?.[0]
    const alsoLately = recentGames?.slice(1) ?? []
    const recentAppIds = new Set(recentGames?.map((g) => g.appid) || [])

    // Steam, with hours on it, most hours first. The ones above are left out
    const played = ownedGames
        ? ownedGames.games.filter((game) => game.playtime_forever > 0 && !recentAppIds.has(game.appid))
        : []

    // Bought and never opened
    const backlog = ownedGames ? ownedGames.games.filter((g) => g.playtime_forever === 0) : []
    const backlogPct =
        ownedGames && ownedGames.total_games > 0 ? Math.round((backlog.length / ownedGames.total_games) * 100) : 0
    const backlogGames = backlog.length === 1 ? 'game' : 'games'

    // Xbox entries, minus anything also owned on Steam, most recently played first
    const steamSlugs = new Set(ownedGames?.games.map((g) => slugify(g.name)) || [])
    const playedAt = (iso?: string) => (iso ? Date.parse(iso) || 0 : 0)
    const xboxOnly = xboxGames
        .filter((g) => !steamSlugs.has(slugify(g.name)))
        .sort((a, b) => playedAt(b.lastPlayed) - playedAt(a.lastPlayed))

    const steamAnswered = Boolean(recentGames || ownedGames)

    return (
        <>
            {!steamAnswered && (
                <p className="mb-12 text-sm text-muted-foreground">
                    <Persona
                        alen="Steam isn't answering right now, so this is only the Xbox half."
                        ban="Steam has gone quiet. This is the Xbox half."
                    />
                </p>
            )}

            {/* ── What he is playing now ─────────────────────── */}
            {lead && (
                <section className="mb-16" aria-label="Playing now">
                    <div className="has-orig grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-6 sm:grid-cols-[15rem_minmax(0,1fr)] sm:gap-x-8">
                        <Original
                            text={`${lead.name} ${formatHours(lead.playtime_2weeks_hours)} in the past two weeks`}
                        />
                        {/* The name beside it is the link a keyboard meets; the cover is the bigger target for a pointer */}
                        <Link
                            href={`/playing/${slugify(lead.name)}`}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="group block self-start transition-[scale] duration-150 active:[scale:0.99] sm:row-span-2"
                        >
                            <div className="relative aspect-[2/3] overflow-hidden rounded-sm border border-border bg-card transition-colors duration-150 group-hover:border-accent">
                                <GameCover
                                    sources={steamCovers(lead.appid, recentCovers[0])}
                                    name={lead.name}
                                    sizes="(min-width: 640px) 240px, 40vw"
                                    reveal
                                    priority
                                />
                            </div>
                        </Link>

                        <div className="min-w-0 self-start">
                            <p className="mb-2 text-sm text-muted-foreground">
                                <Persona alen="playing now, on steam" ban="On now, on Steam" />
                            </p>
                            <h2 className="text-display break-words text-xl sm:text-[1.75rem] md:text-3xl ban:text-3xl ban:sm:text-4xl ban:md:text-5xl">
                                <Link
                                    href={`/playing/${slugify(lead.name)}`}
                                    className="underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent active:text-accent"
                                >
                                    {lead.name}
                                </Link>
                            </h2>
                            <p className="font-data mt-4 text-[0.72rem] leading-relaxed tabular-nums text-muted-foreground sm:text-[0.8rem]">
                                {lead.playtime_2weeks_hours > 0 && (
                                    <span className="block text-signal">
                                        {formatHours(lead.playtime_2weeks_hours)} in the past two weeks
                                    </span>
                                )}
                                {lead.playtime_forever_hours > 0 && (
                                    <span className="block">{formatHours(lead.playtime_forever_hours)} in total</span>
                                )}
                            </p>
                        </div>

                        {alsoLately.length > 0 && (
                            <div className="col-span-2 min-w-0 self-end border-t border-border pt-4 sm:col-span-1 sm:col-start-2">
                                <h3 className="mb-1 text-sm text-muted-foreground">
                                    <Persona alen="also in the past two weeks" ban="Also in the past two weeks" />
                                </h3>
                                <ul>
                                    {alsoLately.map((game, i) => (
                                        <li key={game.appid}>
                                            <Link
                                                href={`/playing/${slugify(game.name)}`}
                                                className="group flex min-h-11 items-center gap-3 py-1.5"
                                            >
                                                <div className="relative aspect-[2/3] w-8 shrink-0 overflow-hidden rounded-sm border border-border bg-card transition-colors duration-150 group-hover:border-accent">
                                                    <GameCover
                                                        sources={steamCovers(game.appid, recentCovers[i + 1])}
                                                        name={game.name}
                                                        sizes="32px"
                                                        decorative
                                                    />
                                                </div>
                                                <span className="min-w-0 flex-1 truncate text-sm font-medium transition-colors duration-150 group-hover:text-accent group-active:text-accent">
                                                    {game.name}
                                                </span>
                                                <span className="mono-label shrink-0 text-muted-foreground">
                                                    {game.playtime_2weeks_hours > 0
                                                        ? `${formatHours(game.playtime_2weeks_hours)} of ${formatHours(game.playtime_forever_hours)}`
                                                        : formatHours(game.playtime_forever_hours)}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Steam answered, and he has not had anything open */}
            {recentGames && recentGames.length === 0 && (
                <p className="mb-12 text-sm text-muted-foreground">
                    <Persona
                        alen="Nothing on Steam in the past two weeks."
                        ban="Nothing in two weeks. I've been busy."
                    />
                </p>
            )}

            {/* ── Reviews ────────────────────────────────────── */}
            {reviews.length > 0 && (
                <section className="mb-16">
                    <SectionHeading alen="reviews" ban="His reviews" className="mb-4" />
                    <ul className="border-t border-border">
                        {reviews.map((review) => (
                            <li key={review.id} className="flex items-start gap-4 border-b border-border py-4">
                                {/* The name is right beside it, so the picture says nothing of its own */}
                                {review.image && (
                                    <div className="relative h-[52px] w-28 shrink-0 overflow-hidden rounded-sm border border-border bg-card">
                                        <Image src={review.image} alt="" fill sizes="112px" className="object-cover" />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="flex items-baseline gap-2">
                                        <span className="truncate font-semibold">{review.name}</span>
                                        {review.rating && (
                                            <span className="mono-label shrink-0 text-muted-foreground">
                                                {review.rating} out of 10
                                            </span>
                                        )}
                                    </p>
                                    <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                                        {review.content}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* ── Played: Steam, most hours first ────────────── */}
            {played.length > 0 && (
                <section className="mb-16">
                    <SectionHeading alen="played" ban="Conquests" className="mb-1.5" />
                    <p className="mb-5 text-sm text-muted-foreground">
                        <Persona
                            alen={`${played.length} more on Steam. Most hours first.`}
                            ban={`${played.length} more on Steam. Most hours first, all of them mine.`}
                        />
                    </p>
                    <ul className={wallClassName}>
                        {played.map((game) => (
                            <CoverTile
                                key={game.appid}
                                href={`/playing/${slugify(game.name)}`}
                                name={game.name}
                                sources={steamCovers(game.appid)}
                                sizes={wallSizes}
                                // A minute or two rounds to 0.0 hours, so those are given in minutes
                                caption={
                                    game.playtime_forever_hours > 0
                                        ? formatHours(game.playtime_forever_hours)
                                        : `${game.playtime_forever} min`
                                }
                            />
                        ))}
                    </ul>
                </section>
            )}

            {/* ── Backlog: bought, never opened ──────────────── */}
            {backlog.length > 0 && (
                <section className="mb-16">
                    <SectionHeading alen="backlog" ban="The backlog" className="mb-1.5" />
                    <p className="mb-5 text-sm text-muted-foreground">
                        <Persona
                            alen={`${backlog.length} ${backlogGames} bought and never opened. That is ${backlogPct}% of the library.`}
                            ban={`${backlog.length} ${backlogGames} bought and never opened, ${backlogPct}% of the library. That's the backlog's fault.`}
                        />
                    </p>
                    <ul className={pileClassName}>
                        {backlog.map((game) => (
                            <CoverTile
                                key={game.appid}
                                href={`/playing/${slugify(game.name)}`}
                                name={game.name}
                                sources={steamCovers(game.appid)}
                                sizes={pileSizes}
                            />
                        ))}
                    </ul>
                </section>
            )}

            {/* ── Xbox: what is not also on Steam, last played first ── */}
            {xboxOnly.length > 0 && (
                <section className="mb-12">
                    <SectionHeading alen="on xbox" ban="On Xbox" className="mb-1.5" />
                    <p className="mb-5 text-sm text-muted-foreground">
                        <Persona
                            alen={`${xboxOnly.length} that ${xboxOnly.length === 1 ? 'is' : 'are'} not on Steam. Last played first. Xbox keeps a score, not the hours.`}
                            ban={`${xboxOnly.length} more. Last played first. Xbox keeps a score, not the hours.`}
                        />
                    </p>
                    <ul className={wallClassName}>
                        {xboxOnly.map((game) => (
                            <CoverTile
                                key={game.titleId}
                                href={`/playing/${slugify(game.name)}`}
                                name={game.name}
                                sources={game.image ? [{ src: game.image }] : []}
                                sizes={wallSizes}
                                square
                                caption={
                                    game.maxGamerscore > 0
                                        ? `${game.currentGamerscore}/${game.maxGamerscore} G`
                                        : formatDay(game.lastPlayed)
                                }
                                finished={
                                    game.totalAchievements > 0 && game.currentAchievements >= game.totalAchievements
                                }
                            />
                        ))}
                    </ul>
                </section>
            )}
        </>
    )
}

export default function Playing() {
    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14">
                <PageHeader eyebrow="human simulation logs" title="Playing" banTitle="Wins">
                    <p className="font-data text-xs tabular-nums text-muted-foreground">
                        <Suspense fallback={<Persona alen="asking steam and xbox" ban="Asking Steam and Xbox." />}>
                            <LibraryCount />
                        </Suspense>
                    </p>
                </PageHeader>

                {/* About */}
                <p className="has-orig mb-12 leading-relaxed text-muted-foreground">
                    <Original text="Big fan of story-driven games and JRPGs. Persona changed my brain chemistry." />
                    <Persona
                        alen="Big fan of story-driven games and JRPGs. Persona changed my brain chemistry."
                        ban="Story games and JRPGs. Persona changed his brain chemistry. I took it from there."
                    />
                </p>

                <Suspense fallback={null}>
                    <Shelf />
                </Suspense>
            </div>
        </PageTransition>
    )
}
