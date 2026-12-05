import { ExternalMark } from '@/components/ui/external-mark'
import { Metadata } from 'next'
import { PageTransition } from '@/components/ui/page-transition'
import { api } from '@/trpc/server'

import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { Persona } from '@/components/persona'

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

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** A month's name is about three columns wide, so two names need that much between them */
const LABEL_SPAN = 3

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

/** One day's square: the muted surface for nothing, the accent at a strength for the rest */
function Cell({ level, title }: { level: number; title?: string }) {
    return (
        <span
            className={`block aspect-square rounded-sm ${level === 0 ? 'bg-muted' : ''}`}
            style={level > 0 ? { backgroundColor: `hsl(var(--accent) / ${LEVEL_ALPHA[level]})` } : undefined}
            title={title}
        />
    )
}

/**
 * Which columns get a month's name over them: the first week of each month,
 * left out where it would run into the one before it or off the end.
 */
function monthMarks(list: (ContributionDay | null)[]): { column: number; label: string }[] {
    const columns = Math.ceil(list.length / 7)
    const marks: { column: number; label: string }[] = []
    let previous = -1
    for (let column = 0; column < columns; column++) {
        const first = list.slice(column * 7, column * 7 + 7).find((day) => day !== null)
        if (!first) continue
        const month = new Date(first.date).getUTCMonth()
        if (month === previous) continue
        // The window usually opens partway through a month: that sliver gets no name
        const opening = previous === -1
        previous = month
        if (opening && new Date(first.date).getUTCDate() > 7) continue
        if (column + LABEL_SPAN > columns) continue
        const last = marks[marks.length - 1]
        if (last && column - last.column < LABEL_SPAN) continue
        marks.push({ column, label: MONTH_LABELS[month] })
    }
    return marks
}

function ContributionGraph({ days, total }: { days: ContributionDay[]; total: number }) {
    // Pad the front so every column is a Sunday→Saturday week, like GitHub's own graph
    // (the API window rarely starts on a Sunday, which skewed every row off its weekday)
    const lead = days.length ? new Date(days[0].date).getUTCDay() : 0
    const cells: (ContributionDay | null)[] = [...Array<null>(lead).fill(null), ...days]
    const weekCount = Math.ceil(cells.length / 7)
    const mobileCells = cells.slice(Math.max(0, weekCount - 20) * 7)
    const levels = contributionLevels(days)

    // Columns are fractions of the container rather than fixed squares, so the
    // full year fits the page width instead of scrolling (and hiding the recent weeks)
    const renderGrid = (list: (ContributionDay | null)[], className: string, gap: string) => {
        const columns = { gridTemplateColumns: `repeat(${Math.ceil(list.length / 7)}, minmax(0, 1fr))` }
        return (
            <div className={className}>
                {/* Month names, on the same columns as the squares under them */}
                <div className={`grid ${gap} mb-1.5 mono-label text-muted-foreground`} style={columns}>
                    {monthMarks(list).map((mark) => (
                        <span key={mark.column} style={{ gridColumn: `${mark.column + 1} / span ${LABEL_SPAN}` }}>
                            {mark.label}
                        </span>
                    ))}
                </div>
                <div className={`grid grid-flow-col ${gap} [grid-template-rows:repeat(7,auto)]`} style={columns}>
                    {list.map((day, i) => {
                        if (!day) return <span key={`pad-${i}`} />
                        const level = day.contributionCount === 0 ? 0 : Math.max(1, levels.get(day.color) ?? 1)
                        const on = dayFormat.format(new Date(day.date))
                        return (
                            <Cell
                                key={day.date}
                                level={level}
                                title={
                                    day.contributionCount === 0
                                        ? `nothing on ${on}`
                                        : `${plural(day.contributionCount, 'contribution')} on ${on}`
                                }
                            />
                        )
                    })}
                </div>
            </div>
        )
    }

    return (
        <div>
            <div role="img" aria-label={`${plural(total, 'contribution')} in the last year, one square per day`}>
                {renderGrid(cells, 'hidden sm:block', 'gap-[3px]')}
                {renderGrid(mobileCells, 'sm:hidden', 'gap-[3px]')}
            </div>
            {/* What the strengths mean, drawn with the squares themselves */}
            <p className="flex items-center justify-end gap-2 mt-3 mono-label text-muted-foreground">
                less
                <span className="flex gap-[3px]" aria-hidden="true">
                    {LEVEL_ALPHA.map((_, level) => (
                        <span key={level} className="block w-2.5">
                            <Cell level={level} />
                        </span>
                    ))}
                </span>
                more
            </p>
        </div>
    )
}

/**
 * Languages as a ledger: a name, how much of the code it is, and that share
 * drawn as a rule in the accent. GitHub sends a colour per language; those
 * are left out, because this page has one colour and the number already says it.
 */
function LanguageLedger({ languages }: { languages: { name: string; percentage: number }[] }) {
    return (
        <ul className="border-t border-border">
            {languages.map((lang) => (
                <li
                    key={lang.name}
                    className="grid grid-cols-[minmax(0,7.5rem)_1fr_3rem] sm:grid-cols-[10rem_1fr_3rem] items-center gap-x-4 py-3 border-b border-border"
                >
                    <span className="text-sm truncate">{lang.name}</span>
                    <span className="block h-1.5 rounded-sm bg-muted overflow-hidden" aria-hidden="true">
                        <span
                            className="block h-full bg-accent"
                            // A language under one percent still gets a mark, so its row is not empty
                            style={{ width: `${Math.max(lang.percentage, 1)}%` }}
                        />
                    </span>
                    <span className="mono-label text-muted-foreground text-right">
                        {lang.percentage < 1 ? '<1%' : `${lang.percentage}%`}
                    </span>
                </li>
            ))}
        </ul>
    )
}

/** The shared header plus the profile link, which is there whether or not the numbers are */
function Header({ username, children }: { username: string; children?: React.ReactNode }) {
    return (
        <PageHeader eyebrow="commit history" title="Coding" banTitle="Proof">
            {children}
            <a
                href={`https://github.com/${username}`}
                target="_blank"
                rel="noopener noreferrer"
                // py-3 -my-3: a thumb-sized target that takes no more room than the words
                className="inline-flex items-center gap-1.5 py-3 -my-3 text-sm text-muted-foreground hover:text-accent active:text-accent transition-colors duration-150"
            >
                <span className="font-data text-[0.8rem]">github.com/{username}</span>
                <ExternalMark />
                <span className="sr-only">(opens in a new tab)</span>
            </a>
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
            <PageTransition>
                <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                    <Header username={GITHUB_USERNAME} />
                    <EmptyState original="github is not answering">
                        <Persona
                            alen="github isn't answering right now. the profile link above still works."
                            ban="GitHub isn't answering. No proof, no case."
                        />
                    </EmptyState>
                </div>
            </PageTransition>
        )
    }

    // One day is not a streak
    const streak = githubData.currentStreak >= 2 ? githubData.currentStreak : 0
    const total = plural(githubData.totalContributions, 'contribution')
    // What the year was made of. Facts, so both of them read the same rows.
    const tally: [label: string, value: string][] = [
        ['commits', count(githubData.commits)],
        ['pull requests', count(githubData.pullRequests)],
        ['issues', count(githubData.issues)],
        ['longest run of days', count(githubData.longestStreak)]
    ]

    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                <Header username={githubData.username}>
                    <p className="text-sm text-muted-foreground mb-3 tabular-nums">
                        {total} in the last year.{' '}
                        <Persona
                            alen={streak > 0 ? `${streak} days in a row right now.` : null}
                            ban={`${streak > 0 ? `${streak} days in a row. ` : ''}All on purpose.`}
                        />
                    </p>
                </Header>

                {/* The year, a square a day: the one picture on the page */}
                <section className="mb-14">
                    <div className="has-orig flex flex-wrap items-baseline justify-between gap-x-4 mb-5">
                        <Original text={`contributions ${total} in the last year`} kind="h" className="basis-full" />
                        <SectionHeading bare alen="contributions" ban="every day I did it" />
                        {/* A phone has room for twenty weeks, not fifty-three */}
                        <span className="mono-label text-muted-foreground shrink-0">
                            <span className="sm:hidden">last 20 weeks</span>
                            <span className="hidden sm:inline">last 12 months</span>
                        </span>
                    </div>
                    <ContributionGraph days={githubData.contributionDays} total={githubData.totalContributions} />
                </section>

                {/* The same year as numbers */}
                <section className="mb-14">
                    <SectionHeading alen="counted" ban="the tally" className="mb-4" />
                    <dl className="border-t border-border">
                        {tally.map(([label, value]) => (
                            <div
                                key={label}
                                className="flex items-baseline justify-between gap-4 py-3 border-b border-border"
                            >
                                <dt className="text-sm">{label}</dt>
                                <dd className="font-data text-sm tabular-nums">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* Languages */}
                <section>
                    <div className="has-orig flex flex-wrap items-baseline justify-between gap-x-4 mb-4">
                        <Original
                            text={`languages ${githubData.topLanguages.map((lang) => lang.name).join(' ')}`}
                            kind="h"
                            className="basis-full"
                        />
                        <SectionHeading bare alen="languages" ban="methods" />
                        <span className="mono-label text-muted-foreground shrink-0">public repos, by size</span>
                    </div>
                    <LanguageLedger languages={githubData.topLanguages} />
                </section>
            </div>
        </PageTransition>
    )
}
