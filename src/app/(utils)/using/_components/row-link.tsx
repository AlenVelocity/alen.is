import type { ReactNode } from 'react'
import { TbArrowDown } from 'react-icons/tb'
import { ExternalMark } from '@/components/ui/external-mark'

/** Where a row goes, said with a mark: down the page, or off the site */
export function RowMark({ href }: { href: string }) {
    return href.startsWith('#') ? (
        <TbArrowDown
            className="ml-1 inline-block h-[1em] w-[1em] align-[-0.125em] text-[0.85em] text-muted-foreground"
            aria-hidden="true"
        />
    ) : (
        <ExternalMark className="ml-1 text-[0.85em] text-muted-foreground" />
    )
}

/** A row is a link when it has somewhere to go */
export function RowLink({ href, className, children }: { href?: string; className: string; children: ReactNode }) {
    if (!href) return <div className={className}>{children}</div>
    const away = !href.startsWith('#') && { target: '_blank', rel: 'noopener noreferrer' }
    return (
        <a href={href} className={className} {...away}>
            {children}
        </a>
    )
}
