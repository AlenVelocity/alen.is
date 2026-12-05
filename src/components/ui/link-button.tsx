import Link from 'next/link'
import { cn } from '@/lib/utils'

interface InkLinkProps {
    href: string
    children: React.ReactNode
    className?: string
    target?: string
}

/**
 * A link inside running text: underlined in ink, and a marker stroke fills
 * in behind it on hover (.ink-link in globals.css). Links that leave the
 * site open in a new tab.
 */
export function InkLink({ href, children, className, target }: InkLinkProps) {
    const external = /^(https?:|mailto:)/.test(href)
    if (external) {
        return (
            <a
                href={href}
                target={target ?? (href.startsWith('mailto:') ? undefined : '_blank')}
                rel="noopener noreferrer"
                className={cn('ink-link', className)}
            >
                {children}
            </a>
        )
    }
    return (
        <Link href={href} target={target} className={cn('ink-link', className)}>
            {children}
        </Link>
    )
}

/** The old name, kept for pages that still import it */
export const LinkButton = InkLink
