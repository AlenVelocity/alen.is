import { format } from 'date-fns'
import { renderBlogOgImage, OG_SIZE } from '@/lib/og'
import { getPostBySlug, getPostSlugs } from '@/lib/blog'

export const alt = 'alen is writing'
export const size = OG_SIZE
export const contentType = 'image/png'

export function generateStaticParams() {
    return getPostSlugs().map((slug) => ({ slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const post = getPostBySlug(slug)

    if (!post) {
        return renderBlogOgImage({
            title: 'lost page',
            date: '',
            readingMinutes: 1,
            tags: []
        })
    }

    return renderBlogOgImage({
        title: post.meta.title,
        date: format(new Date(post.meta.date), 'MMM d, yyyy'),
        readingMinutes: post.meta.readingMinutes,
        tags: post.meta.tags
    })
}
