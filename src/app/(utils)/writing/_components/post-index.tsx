import Link from 'next/link'
import { format } from 'date-fns'
import { Persona } from '@/components/persona'
import { EmptyState } from '@/components/ui/empty-state'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import type { PostMeta } from '@/lib/blog'
import { titleSize } from '../title-size'

function ReadingTime({ minutes }: { minutes: number }) {
    return <Persona alen={`${minutes} min read`} ban={`${minutes} min of your time`} />
}

function Dot() {
    return (
        <span className="mx-2" aria-hidden="true">
            ·
        </span>
    )
}

/** Posts under the year they were written in, keeping the order they arrive in (newest first) */
function byYear(posts: PostMeta[]): [string, PostMeta[]][] {
    const years = new Map<string, PostMeta[]>()
    for (const post of posts) {
        const year = format(new Date(post.date), 'yyyy')
        years.set(year, [...(years.get(year) ?? []), post])
    }
    return [...years]
}

/**
 * The index of posts, newest first. The newest one leads at full size with its
 * description; everything before it is the archive, a plain row each, under
 * the year it was written in. One post is just the lead; fifty is the lead and
 * a long list. Every post is one link, the whole of its block or row.
 */
export function PostIndex({ posts }: { posts: PostMeta[] }) {
    const [lead, ...earlier] = posts

    if (!lead) {
        return (
            <EmptyState>
                <Persona
                    alen="nothing written yet. the next thing i have to figure out goes here."
                    ban="No statements. I said nothing and I'm sticking to it."
                />
            </EmptyState>
        )
    }

    return (
        <>
            <article className="border-y border-border">
                <Link href={`/writing/about/${lead.slug}`} className="group block py-8 md:py-10">
                    <div className="has-orig">
                        <Original text={lead.description} />
                        <p className="mono-label mb-4 text-muted-foreground">
                            <span className="text-accent">
                                <Persona alen="latest" ban="Latest statement" />
                            </span>
                            <Dot />
                            <time dateTime={lead.date}>{format(new Date(lead.date), 'MMM d, yyyy')}</time>
                            <Dot />
                            <ReadingTime minutes={lead.readingMinutes} />
                        </p>
                        <h2
                            className={`text-display break-words transition-colors duration-150 group-hover:text-accent group-active:text-accent ${titleSize(lead.title, 'lead')}`}
                        >
                            {lead.title}
                        </h2>
                        <p className="mt-4 max-w-[34rem] text-base leading-relaxed text-muted-foreground">
                            {lead.description}
                        </p>
                        <p className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                            <span className="text-sm font-medium underline decoration-accent decoration-1 underline-offset-4 transition-colors duration-150 group-hover:text-accent">
                                <Persona alen="read it" ban="Read the statement" />
                            </span>
                            {lead.tags.length > 0 && (
                                <span className="mono-label text-muted-foreground">{lead.tags.join(' · ')}</span>
                            )}
                        </p>
                    </div>
                </Link>
            </article>

            {earlier.length > 0 && (
                <section className="mt-14">
                    <SectionHeading alen="earlier" ban="Earlier statements" className="mb-6" />
                    <div className="space-y-10">
                        {byYear(earlier).map(([year, items]) => (
                            <div key={year}>
                                {/* The year, and a rule from it to the edge of the column */}
                                <h3 className="mono-label flex items-center gap-3 text-muted-foreground">
                                    {year}
                                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                                </h3>
                                <ul className="divide-y divide-border">
                                    {items.map((post) => (
                                        <li key={post.slug}>
                                            <Link
                                                href={`/writing/about/${post.slug}`}
                                                className="group grid min-h-11 items-baseline gap-x-8 gap-y-1.5 py-4 md:grid-cols-[minmax(0,1fr)_auto]"
                                            >
                                                <span className="min-w-0">
                                                    <span className="block text-base font-medium leading-snug underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-150 group-hover:text-accent group-hover:decoration-accent group-active:text-accent">
                                                        {post.title}
                                                    </span>
                                                    {/* No `block` here: line-clamp needs its own display */}
                                                    <span className="mt-1 text-sm leading-relaxed text-muted-foreground line-clamp-2 md:line-clamp-1">
                                                        {post.description}
                                                    </span>
                                                </span>
                                                <span className="mono-label whitespace-nowrap text-muted-foreground">
                                                    <time dateTime={post.date}>
                                                        {format(new Date(post.date), 'MMM d')}
                                                    </time>
                                                    <Dot />
                                                    <ReadingTime minutes={post.readingMinutes} />
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </>
    )
}
