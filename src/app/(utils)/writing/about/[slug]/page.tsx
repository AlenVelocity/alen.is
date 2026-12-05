import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { format } from 'date-fns'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { Persona } from '@/components/persona'
import { Sticker } from '@/components/sticker/sticker'
import { Note } from '@/components/sticker/note'
import type { StickerName } from '@/components/sticker/catalog'
import { getAllPosts, getPostBySlug, getPostSlugs } from '@/lib/blog'
import { mdxComponents } from '@/components/ui/mdx-components'
import { Tally } from './_components/tally'
import '@/styles/pages/writing.css'

export function generateStaticParams() {
    return getPostSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params
    const post = getPostBySlug(slug)
    if (!post) return {}

    return {
        title: `writing about ${post.meta.title}`,
        description: post.meta.description,
        openGraph: {
            title: post.meta.title,
            description: post.meta.description,
            url: `https://alen.is/writing/about/${slug}`
        },
        alternates: { canonical: `/writing/about/${slug}` }
    }
}

/**
 * A sticker in the margin, only for a post where one of Alen's drawings is
 * actually what the post is about. Most posts have none.
 */
const MARGIN: Partial<Record<string, { sticker: StickerName; alen: string; ban: string }>> = {
    'console-mode-controller-wake': { sticker: 'setup', alen: 'the pc in question', ban: 'my pc now' }
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const post = getPostBySlug(slug)
    if (!post || !post.meta.published) notFound()

    const allPosts = getAllPosts()
    const index = allPosts.findIndex((p) => p.slug === slug)
    const entryNumber = String((index >= 0 ? index : allPosts.length) + 1).padStart(3, '0')
    // getAllPosts is newest first, so the next one down the list is the older post
    const older = index >= 0 ? allPosts[index + 1] : undefined
    const margin = MARGIN[slug]

    return (
        <div className="sheet page-in">
            <div className="relative pt-8 md:pt-14">
                <header className="column">
                    {/* The URL read out loud, like every other page: alen is writing about … */}
                    <p className="label mb-3">
                        <Link href="/writing" className="inline-flex min-h-10 items-center hover:text-foreground">
                            <Persona
                                alen="alen is writing about"
                                ban={
                                    <>
                                        <span className="ban-struck">writing about</span>
                                        <span className="ml-2.5">Statement {entryNumber}</span>
                                    </>
                                }
                            />
                        </Link>
                    </p>
                    <h1 className="display text-[clamp(1.85rem,5.4vw,2.7rem)] ban:text-[clamp(1.6rem,4.6vw,2.3rem)] leading-[1.12] ban:leading-[1.15] text-balance break-words">
                        {post.meta.title}
                    </h1>
                    <p className="mt-5 data text-[0.95rem] text-muted-foreground">
                        {format(new Date(post.meta.date), 'MMM d, yyyy')}
                        <span className="mx-2" aria-hidden="true">
                            ·
                        </span>
                        <Persona
                            alen={`${post.meta.readingMinutes} min read`}
                            ban={`${post.meta.readingMinutes} min of your time`}
                        />
                        {post.meta.tags.length > 0 && (
                            <>
                                <span className="mx-2" aria-hidden="true">
                                    ·
                                </span>
                                {post.meta.tags.join(', ')}
                            </>
                        )}
                    </p>
                </header>

                {margin && (
                    <div className="hidden lg:block absolute right-0 top-24 w-[270px]">
                        <Sticker name={margin.sticker} width={270} tilt={3} flipOrder={1} />
                        <Note arrow="up" arrowSide="above" tilt={-3} className="mt-2 ml-10" arrowWidth={56}>
                            <Persona alen={margin.alen} ban={margin.ban} />
                        </Note>
                    </div>
                )}
            </div>

            <article className="column mt-12">
                <MDXRemote source={post.content} components={mdxComponents} />
            </article>

            <footer className="column mt-16 mb-4 space-y-10">
                <Tally slug={slug} />
                <nav className="flex flex-col items-start gap-6 text-[1rem]">
                    <Link href="/writing" className="ink-link font-semibold">
                        <Persona alen="all posts" ban="All statements" />
                    </Link>
                    {older && (
                        <Link href={`/writing/about/${older.slug}`} className="group block max-w-full">
                            <span className="label block">
                                <Persona alen="older" ban="Previously" />
                            </span>
                            <span className="font-semibold group-hover:text-[hsl(var(--accent))] transition-colors">
                                {older.title}
                            </span>
                        </Link>
                    )}
                </nav>
            </footer>
        </div>
    )
}
