import { isValidElement, type ReactNode } from 'react'
import type { MDXRemoteProps } from 'next-mdx-remote/rsc'
import Link from 'next/link'
import { Original } from './alien-script'
import '@/styles/writing.css'

type MDXComponents = MDXRemoteProps['components']

/**
 * Renderers for MDX blog content. Everything is styled through the tokens, so
 * a post changes hands with the rest of the site: Atkinson and Unbounded for
 * Alen, Archivo for Ban. Code is the exception and is a monospace for both
 * (`writing-code` in styles/writing.css).
 *
 * The post's column is 48rem wide. Running text keeps to a measure of about 65
 * characters inside it (MEASURE). Headings, code, tables and pictures may use
 * the whole column, because a code line is better long than wrapped.
 */
const MEASURE = 'max-w-[34rem]'
const BODY = 'text-[1.0625rem] leading-[1.65]'

/** The words of a heading, without its markup, for the original beside it */
function textOf(node: ReactNode): string {
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(textOf).join(' ')
    if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
    return ''
}

/** A section of the post. It carries his original of the heading, like every section heading on the site. */
function Section({ children, ...props }: React.ComponentProps<'h2'>) {
    return (
        <h2
            className="has-orig text-display mb-4 mt-14 break-words text-xl !leading-[1.15] first:mt-0 md:text-2xl ban:text-3xl ban:md:text-4xl ban:!leading-[1.02]"
            {...props}
        >
            <Original text={textOf(children)} kind="h" />
            {children}
        </h2>
    )
}

export const mdxComponents: MDXComponents = {
    // The page already has its h1 (the post title), so a `#` in a post is a section
    h1: Section,
    h2: Section,
    h3: (props) => (
        <h3
            className="text-display mb-3 mt-10 break-words text-base !leading-[1.2] first:mt-0 md:text-lg ban:text-2xl ban:!leading-[1.05]"
            {...props}
        />
    ),
    h4: (props) => <h4 className={`mb-2 mt-8 text-[1.0625rem] font-semibold first:mt-0 ${MEASURE}`} {...props} />,
    p: (props) => <p className={`mb-6 break-words text-foreground/90 ${BODY} ${MEASURE}`} {...props} />,
    a: ({ href, ...props }) => {
        const isInternal = href?.startsWith('/')
        // Underlined in the accent at rest so a link can be found in a paragraph. Hover changes colour and nothing else.
        const className =
            'font-medium text-foreground underline decoration-accent decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent active:text-accent'
        return isInternal ? (
            <Link href={href ?? '#'} className={className} {...props} />
        ) : (
            <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...props} />
        )
    },
    ul: (props) => (
        <ul
            className={`mb-6 list-disc space-y-2 pl-5 text-foreground/90 marker:text-muted-foreground [&_ol]:mb-0 [&_ol]:mt-2 [&_ul]:mb-0 [&_ul]:mt-2 ${MEASURE}`}
            {...props}
        />
    ),
    ol: (props) => (
        <ol
            className={`mb-6 list-decimal space-y-2 pl-7 text-foreground/90 marker:font-data marker:text-[0.8em] marker:text-muted-foreground [&_ol]:mb-0 [&_ol]:mt-2 [&_ul]:mb-0 [&_ul]:mt-2 ${MEASURE}`}
            {...props}
        />
    ),
    li: (props) => <li className={`break-words pl-1 [&>p]:mb-2 ${BODY}`} {...props} />,
    blockquote: (props) => (
        <blockquote
            className={`mb-6 border-l-2 border-accent pl-5 [&>p:last-child]:mb-0 [&>p]:text-muted-foreground ${MEASURE}`}
            {...props}
        />
    ),
    // Inline code. Inside a block the `pre` below takes the box off again.
    code: (props) => (
        <code
            className="writing-code break-words rounded-sm border border-border bg-card px-1 py-px text-[0.8em] text-foreground [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
            {...props}
        />
    ),
    // A code block scrolls sideways inside itself. The page never does.
    pre: (props) => (
        <pre
            tabIndex={0}
            className="writing-code writing-scroll mb-6 max-w-full rounded-sm border border-border bg-card p-4 text-[0.8125rem] leading-[1.7] text-foreground [&>code]:whitespace-pre [&>code]:break-normal [&>code]:border-0 [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-[1em]"
            {...props}
        />
    ),
    img: ({ alt, ...props }) => (
        // A post's pictures come from Markdown, with no size to give next/image
        // eslint-disable-next-line @next/next/no-img-element
        <img
            alt={alt ?? ''}
            loading="lazy"
            className="my-8 block h-auto max-w-full rounded-sm border border-border bg-card"
            {...props}
        />
    ),
    // A wide table scrolls inside its own box, like code
    table: (props) => (
        <div className="writing-scroll mb-6 max-w-full" tabIndex={0}>
            <table className="w-full border-collapse text-left text-[0.9375rem] leading-normal" {...props} />
        </div>
    ),
    th: (props) => (
        <th
            className="whitespace-nowrap border-b border-foreground/40 py-2 pr-6 align-bottom text-sm font-semibold last:pr-0"
            {...props}
        />
    ),
    td: (props) => (
        <td className="border-b border-border py-2.5 pr-6 align-top text-foreground/90 last:pr-0" {...props} />
    ),
    hr: () => <hr className="my-12 border-0 border-t border-border" />,
    strong: (props) => <strong className="font-semibold text-foreground" {...props} />,
    em: (props) => <em className="italic" {...props} />,
    del: (props) => <del className="text-muted-foreground" {...props} />
}
