import { Metadata } from 'next'
import { api } from '@/trpc/server'

import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'
import { InkLink } from '@/components/ui/link-button'
import { Sticker } from '@/components/sticker/sticker'

export const metadata: Metadata = constructMetadata({
    title: 'Coding',
    description: 'My last year on GitHub: the contribution graph, commit counts and languages.',
    slug: 'coding',
    ogTitle: 'Alen is Coding'
})

/** The profile the page is about. Kept here too so the link still works when the API does not. */
const GITHUB_USERNAME = 'AlenVelocity'

type ContributionDay = { date: string; contributionCount: number; color: string }

/** Accent strength per level. Level 0 (nothing that day) is the muted surface instead. */
const LEVEL_ALPHA = [0, 0.3, 0.5, 0.75, 1]

const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const count = (n: number) => n.toLocaleString('en-US')
const plural = (n: number, word: string) => `${count(n)} ${word}${n === 1 ? '' : 's'}`

/**
 * GitHub sends a colour with every day, out of its own light-theme greens.
 * Only the order of those colours is kept: sorted by the smallest count they
 * appear on, a colour's place in the list is that day's level (0 to 4). The
 * cells are then drawn in the site's accent, so the graph follows the palette
 * (and whoever is in) instead of staying GitHub green on every theme.
 */
function contributionLevels(days: ContributionDay[]): Map<string, number> {
    const lowest = new Map<string, number>()
    for (const day of days) {
        lowest.set(day.color, Math.min(lowest.get(day.color) ?? Infinity, day.contributionCount))
    }
    const ordered = [...lowest.entries()].sort((a, b) => a[1] - b[1])
    // A year with something on every single day has no "nothing" colour to take level 0
    const first = ordered.length > 0 && ordered[0][1] > 0 ? 1 : 0
    return new Map(ordered.map(([color], i) => [color, Math.min(i + first, 4)]))
}

function ContributionGraph({ days, total }: { days: ContributionDay[]; total: number }) {
    // Pad the front so every column is a Sunday→Saturday week, like GitHub's own graph
    // (the API window rarely starts on a Sunday, which skewed every row off its weekday)
    const lead = days.length ? new Date(days[0].date).getUTCDay() : 0
    const cells: (ContributionDay | null)[] = [...Array<null>(lead).fill(null), ...days]
    const weekCount = Math.ceil(cells.length / 7)
    const mobileCells = cells.slice(Math.max(0, weekCount - 20) * 7)
    const levels = contributionLevels(days)

    // Columns are fractions of the container rather than fixed 11px squares, so the
    // full year fits the page width instead of scrolling (and hiding the recent weeks)
    const renderGrid = (list: (ContributionDay | null)[], className: string) => (
        <div
            className={`${className} grid-flow-col gap-[3px] [grid-template-rows:repeat(7,auto)]`}
            style={{ gridTemplateColumns: `repeat(${Math.ceil(list.length / 7)}, minmax(0, 1fr))` }}
        >
            {list.map((day, i) => {
                if (!day) return <div key={`pad-${i}`} />
                const level = day.contributionCount === 0 ? 0 : Math.max(1, levels.get(day.color) ?? 1)
                const on = dayFormat.format(new Date(day.date))
                return (
                    <div
                        key={day.date}
                        className={`aspect-square rounded-[3px] ban:rounded-none ${level === 0 ? 'bg-muted' : ''}`}
                        style={
                            level > 0 ? { backgroundColor: `hsl(var(--accent) / ${LEVEL_ALPHA[level]})` } : undefined
                        }
                        title={
                            day.contributionCount === 0
                                ? `nothing on ${on}`
                                : `${plural(day.contributionCount, 'contribution')} on ${on}`
                        }
                    />
                )
            })}
        </div>
    )

    return (
        <div role="img" aria-label={`${plural(total, 'contribution')} in the last year, one square per day`}>
            {renderGrid(cells, 'hidden sm:grid')}
            {renderGrid(mobileCells, 'grid sm:hidden')}
        </div>
    )
}

function LanguageBar({ languages }: { languages: { name: string; color: string; percentage: number }[] }) {
    // The colours are GitHub's own, one per language, so they stay as data
    const colorOf = (lang: { color: string }) => lang.color || 'hsl(var(--muted-foreground))'

    return (
        <div>
            <div className="h-2.5 rounded-full ban:rounded-none overflow-hidden flex bg-muted" aria-hidden="true">
                {languages.map((lang) => (
                    <div
                        key={lang.name}
                        className="h-full"
                        style={{ backgroundColor: colorOf(lang), width: `${lang.percentage}%` }}
                    />
                ))}
            </div>
            <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
                {languages.slice(0, 6).map((lang) => (
                    <li key={lang.name} className="flex items-baseline gap-2 min-w-0">
                        <span
                            className="w-2.5 h-2.5 shrink-0 rounded-full ban:rounded-none translate-y-[0.05em]"
                            style={{ backgroundColor: colorOf(lang) }}
                            aria-hidden="true"
                        />
                        <span className="font-medium truncate">{lang.name}</span>
                        <span className="data text-sm text-muted-foreground">{lang.percentage}%</span>
                    </li>
                ))}
            </ul>
        </div>
    )
}

/** A section heading, with a small note on the right about what the numbers cover */
function SectionTitle({ children, aside }: { children: React.ReactNode; aside: React.ReactNode }) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-5">
            <h2 className="display text-[1.3rem]">{children}</h2>
            <span className="label">{aside}</span>
        </div>
    )
}

/**
 * The shared header, with the profile link in it whether or not the numbers
 * came back. The sticker is his old logo, the one with the TS badge.
 */
function Header({ username, children }: { username: string; children?: React.ReactNode }) {
    return (
        <PageHeader
            word="coding"
            title="Coding"
            banTitle="Proof"
            eyebrow="commit history"
            sticker={<Sticker name="logo" width={230} tilt={4} flipOrder={1} />}
        >
            {children}
            <p className="mt-3">
                <InkLink href={`https://github.com/${username}`} className="font-semibold">
                    github.com/{username}
                </InkLink>
            </p>
        </PageHeader>
    )
}

export default async function Coding() {
    let githubData
    try {
        githubData = await api.github.getStats()
    } catch {
        // One sentence for what happened, and the profile link above it as the way out
        return (
            <div className="sheet page-in">
                <Header username={GITHUB_USERNAME} />
                <EmptyState>
                    <Persona
                        alen="github isn't answering right now. the graph of every day i pushed something goes here when it does."
                        ban="GitHub isn't answering. No proof, no case."
                    />
                </EmptyState>
            </div>
        )
    }

    const counts = [
        plural(githubData.commits, 'commit'),
        plural(githubData.pullRequests, 'pull request'),
        plural(githubData.issues, 'issue')
    ].join(', ')
    // One day is not a streak
    const streak = githubData.currentStreak >= 2 ? githubData.currentStreak : 0

    return (
        <div className="sheet page-in">
            <Header username={githubData.username}>
                <p>
                    <span className="data">
                        {plural(githubData.totalContributions, 'contribution')} in the last year. {counts}.
                    </span>{' '}
                    <Persona
                        alen={streak > 0 ? `${streak} days in a row right now.` : null}
                        ban={`${streak > 0 ? `${streak} days in a row. ` : ''}All on purpose.`}
                    />
                </p>
            </Header>

            {/* Contribution graph: the one picture on the page */}
            <section>
                <SectionTitle
                    aside={
                        // A phone has room for twenty weeks, not fifty-three
                        <>
                            <span className="sm:hidden">
                                <Persona alen="last 20 weeks" ban="Last 20 weeks" />
                            </span>
                            <span className="hidden sm:inline">
                                <Persona alen="last 12 months" ban="Last 12 months" />
                            </span>
                        </>
                    }
                >
                    <Persona alen="every day" ban="Every day I did it" />
                </SectionTitle>
                <ContributionGraph days={githubData.contributionDays} total={githubData.totalContributions} />
            </section>

            <section className="column mt-16">
                <SectionTitle aside={<Persona alen="public repos, by size" ban="Public repos, by size" />}>
                    <Persona alen="languages" ban="Methods" />
                </SectionTitle>
                <LanguageBar languages={githubData.topLanguages} />
            </section>
        </div>
    )
}
