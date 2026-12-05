import { Metadata } from 'next'
import { api } from '@/trpc/server'
import { GiGamepad } from 'react-icons/gi'
import { FaXbox } from 'react-icons/fa'
import Image from 'next/image'
import Link from 'next/link'
import { slugify, fetchXboxGames, fetchGameDetails, formatHours } from '@/lib/steam'
import { GamePortrait } from './_components/game-portrait'

import { constructMetadata } from '@/lib/metadata'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'

export const metadata: Metadata = constructMetadata({
    title: 'Playing',
    description: 'My Steam and Xbox libraries, ranked by hours, with the backlog.',
    slug: 'playing',
    ogTitle: 'Alen is Playing'
})

const steamHeader = (appid: number) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`
const steamPortrait = (appid: number) =>
    `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_600x900.jpg`

/**
 * How bad the unplayed share of the library is. Alen reads it as a status,
 * Ban as a charge he pleads to. The bar takes the same tone as the label.
 */
function backlogStatus(ratio: number) {
    const accent = { tone: 'text-[hsl(var(--accent))]', bar: 'bg-[hsl(var(--accent))]' }
    if (ratio < 0.15) return { alen: 'under control', ban: 'not a crime', ...accent }
    if (ratio < 0.35) return { alen: 'fine', ban: 'not guilty', ...accent }
    // The darker shades in light mode, so the words stay readable on the white sheet
    if (ratio < 0.55)
        return {
            alen: 'getting bad',
            ban: 'no comment',
            tone: 'text-amber-700 dark:text-amber-400',
            bar: 'bg-amber-500'
        }
    if (ratio < 0.75)
        return {
            alen: 'bad',
            ban: 'they were on sale',
            tone: 'text-orange-700 dark:text-orange-400',
            bar: 'bg-orange-500'
        }
    return { alen: 'beyond saving', ban: 'guilty, and happy about it', tone: 'text-destructive', bar: 'bg-destructive' }
}

export default async function Playing() {
    const showReviews = process.env.SHOW_REVIEWS === 'true'
    const [recentData, ownedData, xboxGames, reviewsData] = await Promise.all([
        api.gaming.getRecentlyPlayed(),
        api.gaming.getOwnedGames(),
        fetchXboxGames(),
        showReviews ? api.reviews.getReviewsByType({ type: 'GAME' }) : Promise.resolve([])
    ])

    const recentGames = recentData.steam
    const ownedGames = ownedData.steam
    const hasData = recentGames || ownedGames || xboxGames.length > 0

    // The store API knows the real (hashed) header path for newer apps. Only the
    // handful of recently played games get this lookup; the archive falls back
    // to a name tile client-side instead of making 60+ store requests.
    const recentCovers = recentGames
        ? await Promise.all(
              recentGames.map((g) => fetchGameDetails(g.appid).then((d) => d?.headerImage ?? steamHeader(g.appid)))
          )
        : []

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

    // Get recently played appids to exclude from Steam library list
    const recentAppIds = new Set(recentGames?.map((g) => g.appid) || [])

    // Xbox entries, minus anything also owned on Steam, most recently played first
    const steamSlugs = new Set(ownedGames?.games.map((g) => slugify(g.name)) || [])
    const playedAt = (iso?: string) => (iso ? Date.parse(iso) || 0 : 0)
    const xboxOnly = xboxGames
        .filter((g) => !steamSlugs.has(slugify(g.name)))
        .sort((a, b) => playedAt(b.lastPlayed) - playedAt(a.lastPlayed))

    // Steam library, ranked by hours
    const libraryGames = ownedGames
        ? ownedGames.games.filter((game) => game.playtime_forever > 0 && !recentAppIds.has(game.appid))
        : []

    // Backlog meter
    const unplayed = ownedGames ? ownedGames.games.filter((g) => g.playtime_forever === 0).length : 0
    const backlogRatio = ownedGames && ownedGames.total_games > 0 ? unplayed / ownedGames.total_games : 0
    const backlog = backlogStatus(backlogRatio)
    const backlogPct = Math.round(backlogRatio * 100)
    const unplayedGames = unplayed === 1 ? 'game' : 'games'

    const [featured, ...alsoRecent] = recentGames ?? []

    return (
        <div className="sheet page-in">
            <PageHeader word="playing" title="Playing" banTitle="Wins" eyebrow="human simulation logs">
                <p>
                    <Persona
                        alen="Big fan of story-driven games and JRPGs. Persona changed my brain chemistry."
                        ban="Story games and JRPGs. Persona changed his brain chemistry. I took it from there."
                    />
                </p>
                {libraryCounts && (
                    <p className="data mt-2 text-[0.95rem] text-muted-foreground">
                        {libraryCounts}.
                        {totalHours > 0 && (
                            <Persona
                                alen={` ${hours} hours, which is ${totalDays} days.`}
                                ban={` ${hours} hours. That's ${totalDays} days and I'd do it again.`}
                            />
                        )}
                    </p>
                )}
            </PageHeader>

            {/* Recently played (Steam). The one on top is this page's sticker; the rest are rows under it */}
            {featured && (
                <section>
                    <SectionTitle aside="steam, past 2 weeks">recently played</SectionTitle>
                    <div className="flex items-center gap-6 sm:gap-10">
                        <Link href={`/playing/${slugify(featured.name)}`} className="group shrink-0">
                            <span className="relative block w-28 sm:w-40 aspect-[2/3] rounded-[10px] ban:rounded-[2px] overflow-hidden bg-muted outline outline-[4px] outline-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] -rotate-3 group-hover:-rotate-1 transition-transform duration-300">
                                <GamePortrait
                                    portraitSrc={steamPortrait(featured.appid)}
                                    headerSrc={recentCovers[0] ?? steamHeader(featured.appid)}
                                    name={featured.name}
                                    sizes="160px"
                                />
                            </span>
                        </Link>
                        <div className="min-w-0 flex-1">
                            <Link href={`/playing/${slugify(featured.name)}`} className="group block">
                                <span className="display block text-[clamp(1.4rem,4.5vw,2.2rem)] text-balance break-words group-hover:text-[hsl(var(--accent))] transition-colors">
                                    {featured.name}
                                </span>
                            </Link>
                            <p className="data mt-2 text-sm text-muted-foreground">
                                {featured.playtime_2weeks_hours > 0 && (
                                    <span className="text-[hsl(var(--signal))] font-semibold">
                                        {formatHours(featured.playtime_2weeks_hours)} recently
                                    </span>
                                )}
                                {featured.playtime_2weeks_hours > 0 && featured.playtime_forever_hours > 0 && ' · '}
                                {featured.playtime_forever_hours > 0 &&
                                    `${formatHours(featured.playtime_forever_hours)} total`}
                            </p>

                            {alsoRecent.length > 0 && (
                                <ul className="mt-5 max-w-[26rem]">
                                    {alsoRecent.map((game, i) => (
                                        <li key={game.appid} className="border-t border-border/60">
                                            <Link
                                                href={`/playing/${slugify(game.name)}`}
                                                className="group flex items-center gap-3 py-2"
                                            >
                                                <span className="relative w-8 aspect-[2/3] shrink-0 rounded-[4px] ban:rounded-none overflow-hidden bg-muted">
                                                    <GamePortrait
                                                        portraitSrc={steamPortrait(game.appid)}
                                                        headerSrc={recentCovers[i + 1] ?? steamHeader(game.appid)}
                                                        name={game.name}
                                                        sizes="32px"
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
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* Reviews, when they're switched on */}
            {showReviews && reviewsData && reviewsData.length > 0 && (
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
                                    {review.image ? (
                                        <Image src={review.image} alt="" fill sizes="96px" className="object-cover" />
                                    ) : (
                                        <GiGamepad className="absolute inset-0 m-auto w-5 h-5 text-muted-foreground" />
                                    )}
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
            )}

            {/* Steam library, ranked by hours: plain thumbnails, a shelf rather than a wall of stickers */}
            {libraryGames.length > 0 && (
                <section className="mt-16">
                    <SectionTitle aside="ranked by hours">steam library</SectionTitle>
                    <ol className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-8 gap-x-2.5 gap-y-4 sm:gap-x-4 sm:gap-y-5">
                        {libraryGames.map((game) => (
                            <li key={game.appid} className="min-w-0">
                                <Link href={`/playing/${slugify(game.name)}`} className="group block">
                                    <span className="relative block aspect-[2/3] rounded-[6px] ban:rounded-none overflow-hidden bg-muted transition-transform duration-200 group-hover:-translate-y-0.5">
                                        <GamePortrait
                                            portraitSrc={steamPortrait(game.appid)}
                                            headerSrc={steamHeader(game.appid)}
                                            name={game.name}
                                            sizes="(min-width: 1024px) 120px, (min-width: 640px) 20vw, 25vw"
                                        />
                                    </span>
                                    <span className="block mt-1.5 text-xs sm:text-[0.85rem] font-medium leading-tight truncate group-hover:text-[hsl(var(--accent))] transition-colors">
                                        {game.name}
                                    </span>
                                    {/* A minute or two rounds to 0.0 hours, so those are given in minutes */}
                                    <span className="data block text-xs text-muted-foreground">
                                        {game.playtime_forever_hours > 0
                                            ? formatHours(game.playtime_forever_hours)
                                            : `${game.playtime_forever} min`}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>

                    {/* The backlog: a sentence and a bar, no box */}
                    {unplayed > 0 && ownedGames && (
                        <div className="column mt-12">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                <p className="font-medium">
                                    <Persona
                                        alen={`backlog: ${unplayed} unplayed ${unplayedGames}`}
                                        ban={`${unplayed} ${unplayedGames} bought, never played`}
                                    />
                                </p>
                                <p className={`hand text-[1.1rem] ${backlog.tone}`}>
                                    <Persona alen={`status: ${backlog.alen}`} ban={`I say: ${backlog.ban}`} />
                                </p>
                            </div>
                            <div
                                className="mt-2 h-[5px] rounded-full ban:rounded-none bg-foreground/[0.07] overflow-hidden"
                                aria-hidden="true"
                            >
                                <div
                                    className={`h-full rounded-full ban:rounded-none ${backlog.bar}`}
                                    style={{ width: `${backlogPct}%` }}
                                />
                            </div>
                            <p className="data mt-2 text-sm text-muted-foreground">
                                <Persona
                                    alen={`${backlogPct}% of the library, never opened.`}
                                    ban={`${backlogPct}% of the library. He bought them.`}
                                />
                            </p>
                        </div>
                    )}
                </section>
            )}

            {/* Xbox library */}
            {xboxOnly.length > 0 && (
                <section className="column mt-16">
                    <SectionTitle aside="by last played">xbox library</SectionTitle>
                    <ul>
                        {xboxOnly.map((game) => (
                            <li key={game.titleId} className="border-b border-border/60 last:border-b-0">
                                <Link
                                    href={`/playing/${slugify(game.name)}`}
                                    className="group flex items-center gap-3 py-2.5"
                                >
                                    {/* Small and repeated, so a plain thumbnail */}
                                    <span className="relative w-10 h-10 shrink-0 rounded-[6px] ban:rounded-none overflow-hidden bg-muted">
                                        {game.image ? (
                                            <Image src={game.image} alt="" fill sizes="40px" className="object-cover" />
                                        ) : (
                                            <FaXbox className="absolute inset-0 m-auto w-3.5 h-3.5 text-muted-foreground" />
                                        )}
                                    </span>
                                    <span className="flex-1 min-w-0 font-medium truncate group-hover:text-[hsl(var(--accent))] transition-colors">
                                        {game.name}
                                    </span>
                                    {game.maxGamerscore > 0 && (
                                        <span className="data shrink-0 text-sm text-muted-foreground">
                                            {game.currentGamerscore}/{game.maxGamerscore} G
                                        </span>
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* Neither platform answered: the outline where the game would be, and why */}
            {!hasData && (
                <section className="flex items-center gap-6 sm:gap-10">
                    <span
                        aria-hidden="true"
                        className="relative block shrink-0 w-28 sm:w-40 aspect-[2/3] -rotate-3 rounded-[10px] ban:rounded-[2px] border-2 border-dashed border-muted-foreground/40"
                    >
                        <GiGamepad className="absolute inset-0 m-auto w-1/4 h-1/4 text-muted-foreground/50" />
                    </span>
                    <div className="min-w-0">
                        <p className="hand text-[1.15rem] !text-muted-foreground">
                            <Persona alen="nothing to show" ban="nothing here" />
                        </p>
                        <p className="mt-2 text-[1.08rem] leading-snug text-pretty">
                            <Persona
                                alen="steam and xbox aren't answering right now. the library shows up here when they do."
                                ban="Steam and Xbox have gone quiet. The conquests stand."
                            />
                        </p>
                    </div>
                </section>
            )}
        </div>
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
