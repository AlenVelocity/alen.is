import { Metadata } from 'next'
import { Persona } from '@/components/persona'
import { PageTransition } from '@/components/ui/page-transition'
import { PageHeader } from '@/components/ui/page-header'
import { getAllPosts } from '@/lib/blog'
import { PostIndex } from './_components/post-index'

export const metadata: Metadata = {
    title: 'Writing',
    description: 'Posts about things I built, and what went wrong on the way.',
    openGraph: {
        title: 'Alen is Writing',
        description: 'Posts about things I built, and what went wrong on the way.',
        images: [{ url: '/api/og?is=writing', width: 1200, height: 630, alt: 'alen is writing' }]
    },
    alternates: { canonical: '/writing' }
}

export default function Writing() {
    const posts = getAllPosts()

    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                <PageHeader
                    eyebrow={`${posts.length} ${posts.length === 1 ? 'post' : 'posts'} so far`}
                    title="Writing"
                    banTitle="Statements"
                >
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="Written down so I don't have to figure it out twice."
                            ban="Written down so he can't deny it later."
                        />
                    </p>
                </PageHeader>

                <PostIndex posts={posts} />
            </div>
        </PageTransition>
    )
}
