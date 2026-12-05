import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { format } from 'date-fns'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { TbArrowLeft } from 'react-icons/tb'
import { Persona } from '@/components/persona'
import { PageTransition } from '@/components/ui/page-transition'
import { Original } from '@/components/ui/alien-script'
import { getPostBySlug, getPostSlugs } from '@/lib/blog'
import { mdxComponents } from '@/components/ui/mdx-components'
import { BeamUp } from '@/components/ui/beam-up'
import { titleSize } from '../../title-size'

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

/** The way back to the index. Once above the title and once after the last line. */
function AllPosts() {
    return (
        <Link
            href="/writing"
            className="group -ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm text-muted-foreground transition-colors duration-150 hover:text-accent active:text-accent"
        >
            <TbArrowLeft
                className="h-[1em] w-[1em] transition-transform duration-150 ease-out group-hover:-translate-x-0.5 motion-reduce:transition-none"
                aria-hidden="true"
            />
            <span className="underline decoration-border decoration-1 underline-offset-4 group-hover:decoration-accent">
                <Persona alen="all posts" ban="all statements" />
            </span>
        </Link>
    )
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const post = getPostBySlug(slug)
    if (!post || !post.meta.published) notFound()

    return (
        <PageTransition>
            {/* The column is the site's 48rem one, so the title, code and tables can use
                all of it. Running text keeps to a 65-character measure inside it. */}
            <div className="container orig-col max-w-3xl px-4 py-8 md:py-12">
                <nav aria-label="Back" className="mb-6 md:mb-8">
                    <AllPosts />
                </nav>

                <header className="has-orig mb-10 border-b border-border pb-8 md:mb-12 md:pb-10">
                    <Original text={post.meta.title} kind="h" />
                    <h1 className={`text-display break-words ${titleSize(post.meta.title, 'page')}`}>
                        {post.meta.title}
                    </h1>
                    <p className="mt-5 max-w-[34rem] text-[1.0625rem] leading-relaxed text-muted-foreground md:text-lg md:leading-relaxed">
                        {post.meta.description}
                    </p>
                    {/* Two groups with a gap and no dot between them, so a wrap never leaves a dot hanging */}
                    <p className="mono-label mt-5 flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
                        <span className="whitespace-nowrap">
                            <time dateTime={post.meta.date}>{format(new Date(post.meta.date), 'MMM d, yyyy')}</time>
                            <span className="mx-2" aria-hidden="true">
                                ·
                            </span>
                            <Persona
                                alen={`${post.meta.readingMinutes} min read`}
                                ban={`${post.meta.readingMinutes} min of your time`}
                            />
                        </span>
                        {post.meta.tags.length > 0 && <span>{post.meta.tags.join(' · ')}</span>}
                    </p>
                </header>

                <article>
                    <MDXRemote source={post.content} components={mdxComponents} />
                </article>

                <footer className="mt-14 border-t border-border pt-8">
                    <BeamUp slug={slug} />
                    <div className="mt-6">
                        <AllPosts />
                    </div>
                </footer>
            </div>
        </PageTransition>
    )
}
