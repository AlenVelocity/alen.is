import Image from 'next/image'
import { FiCheck } from 'react-icons/fi'
import { Persona } from '@/components/persona'
import { SectionHeading } from '@/components/ui/alien-script'

export interface AchievementItem {
    id: string
    name: string
    description?: string
    icon?: string
    /** ISO date of the unlock, when the platform reports one */
    date?: string
    /** Xbox gamerscore for this achievement */
    score?: number
}

interface AchievementListProps {
    unlocked: number
    total: number
    pct: number
    /** How far along that is, in each person's words */
    status: { alen: string; ban: string } | null
    /** Earned, newest first */
    earned: AchievementItem[]
    /** Not earned yet, in the platform's order */
    locked: AchievementItem[]
}

/** How many earned ones are on the page before the rest go behind "the other N" */
const SHOWN = 10

function formatUnlockDate(isoDate: string): string {
    const date = new Date(isoDate)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * One achievement. Earned or not is said three ways, none of them colour
 * alone: the mark in front (a tick, or an empty ring), words for a screen
 * reader, and the right-hand column (a date, or "not yet").
 */
function Row({ achievement, earned }: { achievement: AchievementItem; earned: boolean }) {
    const date = achievement.date ? formatUnlockDate(achievement.date) : ''
    return (
        <li className="flex items-start gap-3 border-b border-border py-3">
            <span
                aria-hidden="true"
                className={`mt-2.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    earned ? 'border-accent bg-accent text-accent-foreground' : 'border-muted-foreground/60'
                }`}
            >
                {earned && <FiCheck className="h-3 w-3" strokeWidth={3.5} />}
            </span>
            {/* The name is right beside it, so the icon says nothing of its own */}
            {achievement.icon && (
                <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-sm border border-border bg-card">
                    <Image
                        src={achievement.icon}
                        alt=""
                        fill
                        sizes="36px"
                        unoptimized
                        className={`object-cover ${earned ? '' : 'opacity-50 grayscale'}`}
                    />
                </span>
            )}
            {/* On a phone the date goes under the words, so a long description keeps the width */}
            <div className="flex min-h-9 min-w-0 flex-1 flex-col justify-center gap-x-4 gap-y-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className={`text-sm font-medium ${earned ? '' : 'text-muted-foreground'}`}>
                        <span className="sr-only">{earned ? 'Earned: ' : 'Not earned: '}</span>
                        {achievement.name}
                    </p>
                    {achievement.description && (
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {achievement.description}
                        </p>
                    )}
                </div>
                <p className="mono-label flex shrink-0 gap-3 text-muted-foreground">
                    <span>{earned ? date || 'earned' : 'not yet'}</span>
                    {achievement.score !== undefined && achievement.score > 0 && <span>{achievement.score} G</span>}
                </p>
            </div>
        </li>
    )
}

/** The rest of a list, folded under a line that says how many. Native, so it opens without JavaScript. */
function More({ label, items, earned }: { label: string; items: AchievementItem[]; earned: boolean }) {
    return (
        <details className="group border-b border-border">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2.5 text-sm transition-colors duration-150 hover:text-accent active:text-accent [&::-webkit-details-marker]:hidden">
                {/* Ban writes in sentence case; the words are the same */}
                <span className="ban:first-letter:uppercase">{label}</span>
                <span className="mono-label text-muted-foreground ban:first-letter:uppercase">
                    <span className="group-open:hidden">show</span>
                    <span className="hidden group-open:inline">hide</span>
                </span>
            </summary>
            <ul className="border-t border-border [&>li:last-child]:border-b-0">
                {items.map((achievement) => (
                    <Row key={achievement.id} achievement={achievement} earned={earned} />
                ))}
            </ul>
        </details>
    )
}

/** A game's achievements: the count in a sentence, the latest earned, then the rest. One block for Steam and Xbox. */
export function AchievementList({ unlocked, total, pct, status, earned, locked }: AchievementListProps) {
    const shown = earned.slice(0, SHOWN)
    const rest = earned.slice(SHOWN)
    const hasRows = earned.length > 0 || locked.length > 0

    return (
        <section className="mb-12">
            <SectionHeading alen="achievements" ban="Achievements" className="mb-1.5" />
            <p className="mb-5 text-sm text-muted-foreground">
                {unlocked} of {total} earned. {pct}%
                {status && (
                    <>
                        , <Persona alen={status.alen} ban={status.ban} />
                    </>
                )}
                .
            </p>

            {hasRows && (
                <div className="border-t border-border">
                    {shown.length > 0 && (
                        <ul>
                            {shown.map((achievement) => (
                                <Row key={achievement.id} achievement={achievement} earned />
                            ))}
                        </ul>
                    )}
                    {rest.length > 0 && <More label={`the other ${rest.length} earned`} items={rest} earned />}
                    {locked.length > 0 && (
                        <More label={`the ${locked.length} not earned yet`} items={locked} earned={false} />
                    )}
                </div>
            )}
        </section>
    )
}
