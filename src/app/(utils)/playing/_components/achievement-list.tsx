import Image from 'next/image'
import { FiCheck } from 'react-icons/fi'
import { Persona } from '@/components/persona'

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
    /** The completion readout in each person's words, and its colour */
    status: { alen: string; ban: string; tone: string } | null
    /** The most recent unlocks, newest first. Not the whole list. */
    items: AchievementItem[]
}

function formatUnlockDate(isoDate: string): string {
    const date = new Date(isoDate)
    if (Number.isNaN(date.getTime())) return ''
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Completion bar plus the most recent unlocks. One block for both Steam and Xbox. */
export function AchievementList({ unlocked, total, pct, status, items }: AchievementListProps) {
    // The rows are only the latest few, so the line under them says so. What is
    // still locked is already in the count beside the label.
    const partial = items.length > 0 && items.length < unlocked

    return (
        <section className="mb-14">
            <div className="flex items-baseline justify-between gap-4 mb-3">
                <h2 className="display text-[1.3rem]">achievements</h2>
                <span className="data text-sm text-muted-foreground">
                    {unlocked}/{total}
                </span>
            </div>

            <div
                className="h-[5px] rounded-full ban:rounded-none bg-foreground/[0.07] overflow-hidden"
                aria-hidden="true"
            >
                <div
                    className="h-full rounded-full ban:rounded-none bg-[hsl(var(--accent))]"
                    style={{ width: `${pct}%` }}
                />
            </div>
            {status && (
                <p className={`hand mt-2 text-[1.1rem] ${status.tone}`}>
                    <Persona alen={`status: ${status.alen}`} ban={`status: ${status.ban}`} />
                </p>
            )}

            {items.length > 0 && (
                <ul className="mt-6">
                    {items.map((achievement) => (
                        <li
                            key={achievement.id}
                            className="flex items-center gap-3 py-2.5 border-b border-border/60 last:border-b-0"
                        >
                            {/* The name is right beside it, so the icon says nothing of its own */}
                            <span className="relative w-10 h-10 shrink-0 rounded-[6px] ban:rounded-none overflow-hidden bg-muted">
                                {achievement.icon ? (
                                    <Image
                                        src={achievement.icon}
                                        alt=""
                                        fill
                                        sizes="40px"
                                        unoptimized
                                        className="object-cover"
                                    />
                                ) : (
                                    <FiCheck className="absolute inset-0 m-auto w-4 h-4 text-muted-foreground" />
                                )}
                            </span>
                            <span className="flex-1 min-w-0">
                                <span className="block font-medium truncate">{achievement.name}</span>
                                {achievement.description && (
                                    <span className="block text-sm text-muted-foreground truncate">
                                        {achievement.description}
                                    </span>
                                )}
                            </span>
                            <span className="data flex items-baseline gap-3 shrink-0 text-sm text-muted-foreground">
                                {achievement.score !== undefined && achievement.score > 0 && (
                                    <span>{achievement.score} G</span>
                                )}
                                {achievement.date && (
                                    <span className="hidden sm:inline">{formatUnlockDate(achievement.date)}</span>
                                )}
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            {partial && (
                <p className="mt-3 text-sm text-muted-foreground">
                    the {items.length} most recent, of {unlocked}
                </p>
            )}
        </section>
    )
}
