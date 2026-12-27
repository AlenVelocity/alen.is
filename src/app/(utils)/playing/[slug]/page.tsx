import { ExternalMark } from '@/components/ui/external-mark'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { api } from '@/trpc/server'
import { resolveSlug, formatHours, xboxArt } from '@/lib/steam'
import { AchievementList } from '../_components/achievement-list'
import Link from 'next/link'
import { GiGamepad } from 'react-icons/gi'
import { InkLink } from '@/components/ui/link-button'
import { RemoteImage } from '@/components/ui/remote-image'
import { Persona } from '@/components/persona'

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

/**
 * How far through the achievements a game is, in words. Mirrors backlogStatus
 * on /playing: Alen reads it as a status, Ban as a verdict on the game.
 */
function completionStatus(pct: number) {
    if (pct >= 100) return { alen: 'fully cleared', ban: 'beaten', tone: 'text-[hsl(var(--accent))]' }
    if (pct >= 75) return { alen: 'mopping up', ban: 'almost beaten', tone: 'text-[hsl(var(--accent))]' }
    // The darker shades in light mode, so the words stay readable on the white sheet
    if (pct >= 40) return { alen: 'making progress', ban: 'working on it', tone: 'text-amber-700 dark:text-amber-400' }
    if (pct >= 10)
        return { alen: 'barely scratched', ban: 'barely touched', tone: 'text-orange-700 dark:text-orange-400' }
    return { alen: 'untouched', ban: 'not yet', tone: 'text-muted-foreground' }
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
    const stats = [
        isSteam && !neverPlayed ? `${formatHours(game.playtime_forever_hours)} total` : null,
        recentHours > 0 ? `${formatHours(recentHours)} in the past 2 weeks` : null,
        completionPct !== null ? `${completionPct}% of achievements unlocked` : null
    ].filter((s): s is string => s !== null)

    // The ten most recent unlocks, newest first
    const unlockedSteam = achievements
        ? achievements.achievements
              .filter((a) => a.achieved === 1)
              .sort((a, b) => b.unlocktime - a.unlocktime)
              .slice(0, 10)
        : []

    const unlockedXbox = hasDetailedXbox
        ? xboxDetailedAchievements
              .filter((a) => a.isUnlocked)
              .sort((a, b) => {
                  if (!a.unlockedDate || !b.unlockedDate) return 0
                  return new Date(b.unlockedDate).getTime() - new Date(a.unlockedDate).getTime()
              })
              .slice(0, 10)
        : []

    return (
        <div className="sheet page-in">
            <div className="pt-6 md:pt-10">
                <Link
                    href="/playing"
                    className="label inline-flex items-center min-h-10 hover:text-foreground transition-colors"
                >
                    <Persona alen="back to playing" ban="back to wins" />
                </Link>
            </div>

            {/* The store header is this page's sticker: beside the name from md, above it on a phone.
                The name is the heading, so the picture needs no alt */}
            <header className="mt-6 flex flex-col md:flex-row md:items-center gap-8 md:gap-12">
                {game.image && (
                    <span className="relative block w-[calc(100%-1rem)] max-w-[22rem] md:w-[22rem] shrink-0 aspect-[460/215] rounded-[10px] ban:rounded-[2px] overflow-hidden bg-muted outline outline-[4px] outline-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] -rotate-2">
                        <RemoteImage
                            sources={[isSteam ? game.image : xboxArt(game.image, 704)]}
                            alt=""
                            priority
                            fallback={
                                <GiGamepad className="absolute inset-0 m-auto w-1/4 h-1/4 text-muted-foreground" />
                            }
                        />
                    </span>
                )}
                <div className="min-w-0">
                    <p className="label">
                        <Persona
                            alen={`alen is playing, on ${isSteam ? 'steam' : 'xbox'}`}
                            ban={`On ${isSteam ? 'Steam' : 'Xbox'}.`}
                        />
                    </p>
                    <h1 className="display mt-2 text-[clamp(1.9rem,5.5vw,3rem)] text-balance break-words">
                        {game.name}
                    </h1>
                    {(neverPlayed || stats.length > 0) && (
                        <p className="data mt-3 text-sm text-muted-foreground">
                            {neverPlayed && <Persona alen="Not played yet. " ban="Haven't got to it. " />}
                            {stats.length > 0 && `${stats.join('. ')}.`}
                        </p>
                    )}
                </div>
            </header>

            <div className="column mt-16">
                {/* Review */}
                {showReviews && reviewData && (
                    <section className="mb-14">
                        <h2 className="display text-[1.3rem] mb-3">
                            <Persona alen="my review" ban="his review" />
                        </h2>
                        {reviewData.rating && (
                            <p className="data text-[1.4rem] mb-2">
                                {reviewData.rating}
                                <span className="text-muted-foreground text-base">/10</span>
                            </p>
                        )}
                        <p className="text-foreground/85 whitespace-pre-wrap leading-[1.7]">{reviewData.content}</p>
                    </section>
                )}

                {/* Achievements */}
                {achievements && achievements.totalAchievements > 0 && (
                    <AchievementList
                        unlocked={achievements.unlockedAchievements}
                        total={achievements.totalAchievements}
                        pct={completionPct ?? 0}
                        status={completion}
                        items={unlockedSteam.map((a) => ({
                            id: a.apiname,
                            name: a.name ?? '',
                            description: a.description,
                            icon: a.icon,
                            date: a.unlockDate ?? undefined
                        }))}
                    />
                )}
                {xboxAchievements && xboxAchievements.total > 0 && !achievements && (
                    <AchievementList
                        unlocked={xboxAchievements.current}
                        total={xboxAchievements.total}
                        pct={completionPct ?? 0}
                        status={completion}
                        items={unlockedXbox.map((a) => ({
                            id: a.id,
                            name: a.name,
                            description: a.description,
                            icon: a.icon,
                            date: a.unlockedDate,
                            score: a.gamerscore
                        }))}
                    />
                )}

                {/* Store link */}
                {isSteam && appid && (
                    <p>
                        <InkLink href={`https://store.steampowered.com/app/${appid}`} className="font-medium">
                            view on steam
                            <ExternalMark className="ml-0.5 text-muted-foreground" />
                        </InkLink>
                    </p>
                )}
            </div>
        </div>
    )
}
