import type { MDXRemoteProps } from 'next-mdx-remote/rsc'
import Link from 'next/link'

type MDXComponents = MDXRemoteProps['components']

/** Body copy in a post: a little bigger than the rest of the site, with room between lines */
const BODY = 'text-[1.1rem] leading-[1.75] text-foreground/85 ban:text-foreground/90'

/**
 * Renderers for MDX posts. Headings are the display face, the rest is the
 * person's text face, and all of it follows the tokens so a post changes
 * hands with the rest of the site.
 *
 * Code is the exception: always JetBrains Mono, and the one place on the site
 * where a block gets a background, because code needs its own edges to be
 * read as code.
 */
export const mdxComponents: MDXComponents = {
    // The page already has its h1 (the post title), so a `#` in a post is a section
    h1: (props) => <h2 className="display text-[1.45rem] md:text-[1.6rem] mt-14 mb-4 first:mt-0" {...props} />,
    h2: (props) => <h2 className="display text-[1.45rem] md:text-[1.6rem] mt-14 mb-4 first:mt-0" {...props} />,
    h3: (props) => <h3 className="display text-[1.15rem] md:text-[1.25rem] mt-10 mb-3 first:mt-0" {...props} />,
    p: (props) => <p className={`${BODY} mb-6 break-words`} {...props} />,
    a: ({ href, ...props }) =>
        href?.startsWith('/') ? (
            <Link href={href} className="ink-link" {...props} />
        ) : (
            <a href={href} target="_blank" rel="noopener noreferrer" className="ink-link" {...props} />
        ),
    ul: (props) => <ul className="list-disc pl-6 mb-6 space-y-2 marker:text-[hsl(var(--accent)/0.7)]" {...props} />,
    ol: (props) => (
        <ol className="list-decimal pl-6 mb-6 space-y-2 marker:text-muted-foreground marker:font-semibold" {...props} />
    ),
    li: (props) => <li className={`${BODY} pl-1 break-words [&>p]:mb-2`} {...props} />,
    blockquote: (props) => (
        <blockquote
            className="border-l-2 border-[hsl(var(--accent)/0.5)] pl-5 my-8 text-foreground/75 [&>p]:text-foreground/75 [&>p:last-child]:mb-0"
            {...props}
        />
    ),
    // Inline code: a light wash of the person's colour, so it reads as typed without shouting
    code: (props) => (
        <code
            className="font-mono text-[0.86em] px-[0.35em] py-[0.1em] rounded-[5px] ban:rounded-none bg-[hsl(var(--accent)/0.09)] text-foreground break-words"
            {...props}
        />
    ),
    pre: (props) => (
        <pre
            className="font-mono text-[0.88rem] leading-[1.7] my-8 p-4 sm:p-5 rounded-[10px] ban:rounded-none bg-[hsl(var(--accent)/0.07)] overflow-x-auto [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-[1em] [&>code]:break-normal"
            {...props}
        />
    ),
    // Pictures in a post are stuck on, like everything else Alen puts on the sheet
    img: ({ alt, ...props }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            alt={alt ?? ''}
            loading="lazy"
            decoding="async"
            className="block max-w-full h-auto my-10 rounded-[10px] ban:rounded-none ring-[3px] ring-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] -rotate-1"
            {...props}
        />
    ),
    hr: () => <hr className="my-12 mx-auto w-24 border-0 border-t-2 border-dashed border-border" />,
    strong: (props) => <strong className="font-semibold text-foreground" {...props} />
}
