import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalMark } from '@/components/ui/external-mark'
import { PageTransition } from '@/components/ui/page-transition'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { Persona } from '@/components/persona'
import { api } from '@/trpc/server'
import { resolveSlug, formatHours } from '@/lib/steam'
import { AchievementList } from '../_components/achievement-list'
import { GameCover } from '../_components/game-cover'

// ─── Metadata ────────────────────────────────────────────────────────────────

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params
    const game = await resolveSlug(slug)
    // An unknown game ends up on /lost, and the tab reads "Alen is Lost" on the way
    if (!game) return { title: 'Lost' }

    const desc =
        game.playtime_forever_hours > 0
            ? `${formatHours(game.playtime_forever_hours)} in ${game.name}, and the achievements I've unlocked.`
            : `My achievements in ${game.name}.`

    return {
        title: `Playing ${game.name}`,
        description: desc,
        openGraph: {
            title: `Alen is Playing ${game.name}`,
            description: desc,
            images: game.image ? [{ url: game.image, width: 460, height: 215, alt: game.name }] : undefined
        },
        twitter: {
            card: 'summary_large_image',
            title: `Alen is Playing ${game.name}`,
            description: desc,
            images: game.image ? [game.image] : undefined
        },
        alternates: { canonical: `/playing/${slug}` }
    }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** How far through the achievements a game is, in words. Alen reads it as a status, Ban as a verdict on the game. */
function completionStatus(pct: number) {
    if (pct >= 100) return { alen: 'fully cleared', ban: 'beaten' }
    if (pct >= 75) return { alen: 'mopping up', ban: 'almost beaten' }
    if (pct >= 40) return { alen: 'making progress', ban: 'working on it' }
    if (pct >= 10) return { alen: 'barely scratched', ban: 'barely touched' }
    return { alen: 'untouched', ban: 'not yet' }
}

/** "Mar 3, 2025", or nothing when the platform sent a date that is not one */
function formatDay(iso?: string): string | null {
    if (!iso) return null
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return null
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function GamePage({ params }: Props) {
    const { slug } = await params
    const game = await resolveSlug(slug)
    if (!game) notFound()

    const isSteam = game.platform === 'steam'
    const appid = isSteam ? Number(game.id) : null

    const showReviews = process.env.SHOW_REVIEWS === 'true'
    // Fetch platform-specific data in parallel
    const [achievementsData, recentData, xboxAchievementsData, reviewData] = await Promise.all([
        appid ? api.gaming.getGameAchievements({ appid }).catch(() => ({ steam: null })) : { steam: null },
        isSteam ? api.gaming.getRecentlyPlayed() : { steam: null },
        !isSteam ? api.gaming.getXboxGameAchievements({ titleId: game.id }).catch(() => ({ xbox: [] })) : { xbox: [] },
        showReviews
            ? api.reviews.getReview({ entityId: game.id.toString(), type: 'GAME' }).catch(() => null)
            : Promise.resolve(null)
    ])

    const achievements = achievementsData.steam
    const recentGame = recentData.steam?.find((g) => g.appid === appid)
    const recentHours = recentGame?.playtime_2weeks_hours || 0

    // Detailed Xbox achievement list
    const xboxDetailedAchievements = xboxAchievementsData.xbox || []
    const hasDetailedXbox = !isSteam && xboxDetailedAchievements.length > 0

    // Override xboxAchievements using detailed array if available
    const xboxAchievements = hasDetailedXbox
        ? {
              current: xboxDetailedAchievements.filter((a) => a.isUnlocked).length,
              total: xboxDetailedAchievements.length
          }
        : !isSteam && game.achievements
          ? game.achievements
          : null

    const completionPct =
        achievements && achievements.totalAchievements > 0
            ? Math.round((achievements.unlockedAchievements / achievements.totalAchievements) * 100)
            : xboxAchievements && xboxAchievements.total > 0
              ? Math.round((xboxAchievements.current / xboxAchievements.total) * 100)
              : null

    const completion = completionPct !== null ? completionStatus(completionPct) : null

    // Steam reports playtime, Xbox does not. A Steam game with none gets words, not "0 min"
    const neverPlayed = isSteam && game.playtime_forever_hours <= 0
    // Xbox reports when it was last open instead
    const lastPlayed = !isSteam ? formatDay(game.lastPlayed) : null

    // Earned, newest first; then what is left, in the platform's own order
    const steamItem = (a: NonNullable<typeof achievements>['achievements'][number]) => ({
        id: a.apiname,
        name: a.name ?? '',
        description: a.description,
        icon: a.icon || undefined,
        date: a.unlockDate ?? undefined
    })
    const earnedSteam = achievements
        ? achievements.achievements
              .filter((a) => a.achieved === 1)
              .sort((a, b) => b.unlocktime - a.unlocktime)
              .map(steamItem)
        : []
    const lockedSteam = achievements ? achievements.achievements.filter((a) => a.achieved !== 1).map(steamItem) : []

    const xboxItem = (a: (typeof xboxDetailedAchievements)[number]) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        icon: a.icon,
        date: a.unlockedDate,
        score: a.gamerscore
    })
    const earnedXbox = xboxDetailedAchievements
        .filter((a) => a.isUnlocked)
        .sort((a, b) => {
            if (!a.unlockedDate || !b.unlockedDate) return 0
            return new Date(b.unlockedDate).getTime() - new Date(a.unlockedDate).getTime()
        })
        .map(xboxItem)
    const lockedXbox = xboxDetailedAchievements.filter((a) => !a.isUnlocked).map(xboxItem)

    // Steam: the upright capsule, then the store header. Xbox: its one square picture.
    const covers = isSteam
        ? [
              { src: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.id}/library_600x900.jpg` },
              ...(game.image ? [{ src: game.image, wide: true }] : [])
          ]
        : game.image
          ? [{ src: game.image }]
          : []

    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14">
                {/* Back link */}
                <Link
                    href="/playing"
                    className="mb-6 inline-flex min-h-11 items-center text-sm text-muted-foreground underline decoration-border decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent active:text-accent"
                >
                    <Persona alen="back to playing" ban="Back to wins" />
                </Link>

                {/* The cover, and beside it what it is and the numbers */}
                <div className="has-orig mb-14 grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-x-4 gap-y-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-8">
                    <Original
                        text={`${game.name} on ${isSteam ? 'steam' : 'xbox'}`}
                        kind="h"
                        className="col-span-full"
                    />
                    <div
                        className={`relative overflow-hidden rounded-sm border border-border bg-card ${isSteam ? 'aspect-[2/3]' : 'aspect-square'}`}
                    >
                        <GameCover
                            sources={covers}
                            name={game.name}
                            sizes="(min-width: 640px) 208px, 40vw"
                            reveal
                            priority
                        />
                    </div>

                    <div className="min-w-0">
                        <p className="mb-2 text-sm text-muted-foreground">
                            <Persona
                                alen={`on ${isSteam ? 'steam' : 'xbox'}`}
                                ban={`On ${isSteam ? 'Steam' : 'Xbox'}`}
                            />
                        </p>
                        {/* The display face sits on the span, not the h1: Ban's h1 face is a
                            blackletter, and a game's name (often all capitals) cannot be read in one */}
                        <h1 className="break-words text-xl sm:text-[1.75rem] md:text-3xl ban:text-3xl ban:sm:text-4xl ban:md:text-5xl">
                            <span className="text-display block">{game.name}</span>
                        </h1>
                        <p className="font-data mt-4 text-[0.72rem] leading-relaxed tabular-nums text-muted-foreground sm:text-[0.8rem]">
                            {neverPlayed && (
                                <span className="block">
                                    <Persona alen="Not played yet." ban="Haven't got to it." />
                                </span>
                            )}
                            {recentHours > 0 && (
                                <span className="block text-signal">
                                    {formatHours(recentHours)} in the past two weeks
                                </span>
                            )}
                            {isSteam && !neverPlayed && (
                                <span className="block">{formatHours(game.playtime_forever_hours)} in total</span>
                            )}
                            {lastPlayed && <span className="block">last played {lastPlayed}</span>}
                            {completionPct !== null && (
                                <span className="block">{completionPct}% of achievements earned</span>
                            )}
                        </p>

                        {/* Store link */}
                        {isSteam && appid && (
                            <a
                                href={`https://store.steampowered.com/app/${appid}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-foreground underline decoration-accent/40 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent active:text-accent"
                            >
                                <Persona alen="view on steam" ban="View on Steam" />
                                <ExternalMark />
                            </a>
                        )}
                    </div>
                </div>

                {/* Review */}
                {showReviews && reviewData && (
                    <section className="mb-12">
                        <SectionHeading alen="my review" ban="His review" className="mb-1.5" />
                        {reviewData.rating && (
                            <p className="font-data mb-3 text-[0.8rem] tabular-nums text-muted-foreground">
                                {reviewData.rating} out of 10
                            </p>
                        )}
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                            {reviewData.content}
                        </p>
                    </section>
                )}

                {/* Achievements */}
                {achievements && achievements.totalAchievements > 0 && (
                    <AchievementList
                        unlocked={achievements.unlockedAchievements}
                        total={achievements.totalAchievements}
                        pct={completionPct ?? 0}
                        status={completion}
                        earned={earnedSteam}
                        locked={lockedSteam}
                    />
                )}
                {xboxAchievements && xboxAchievements.total > 0 && !achievements && (
                    <AchievementList
                        unlocked={xboxAchievements.current}
                        total={xboxAchievements.total}
                        pct={completionPct ?? 0}
                        status={completion}
                        earned={earnedXbox}
                        locked={lockedXbox}
                    />
                )}
            </div>
        </PageTransition>
    )
}
