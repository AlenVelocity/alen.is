import { Metadata } from 'next'
import Link from 'next/link'
import { format } from 'date-fns'
import { Persona } from '@/components/persona'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getAllPosts } from '@/lib/blog'

export const metadata: Metadata = {
    title: 'Writing',
    description: 'Posts about things I built, and what went wrong on the way.',
    openGraph: {
        title: 'Alen is Writing',
        description: 'Posts about things I built, and what went wrong on the way.',
        images: [{ url: '/api/og/?is=writing', width: 1200, height: 630, alt: 'alen is writing' }]
    },
    alternates: { canonical: '/writing' }
}

/** Every post as a plain row: the title, a line of what it's about, then when and how long */
export default function Writing() {
    const posts = getAllPosts()
    const count = `${posts.length} ${posts.length === 1 ? 'post' : 'posts'} so far`

    return (
        <div className="sheet page-in">
            <PageHeader word="writing" title="Writing" banTitle="Statements" eyebrow={count}>
                <Persona
                    alen="Written down so I don't have to figure it out twice."
                    ban="Written down so he can't deny it later."
                />
            </PageHeader>

            {posts.length > 0 ? (
                <ul className="column space-y-2">
                    {posts.map((post) => (
                        <li key={post.slug}>
                            <Link href={`/writing/about/${post.slug}`} className="group block py-4">
                                <h2 className="display text-[1.3rem] md:text-[1.4rem] leading-[1.2] text-pretty group-hover:text-[hsl(var(--accent))] transition-colors">
                                    {post.title}
                                </h2>
                                <p className="mt-2 text-[1.02rem] leading-[1.6] text-foreground/75 line-clamp-2">
                                    {post.description}
                                </p>
                                <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
                                    <span className="data">{format(new Date(post.date), 'MMM d, yyyy')}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="data">
                                        <Persona
                                            alen={`${post.readingMinutes} min read`}
                                            ban={`${post.readingMinutes} min of your time`}
                                        />
                                    </span>
                                    {post.tags.length > 0 && (
                                        <>
                                            <span aria-hidden="true">·</span>
                                            <span className="label">{post.tags.join(', ')}</span>
                                        </>
                                    )}
                                </p>
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <EmptyState>
                    <Persona
                        alen="nothing written yet. the next thing i have to figure out goes here."
                        ban="No statements. I said nothing and I'm sticking to it."
                    />
                </EmptyState>
            )}
        </div>
    )
}
