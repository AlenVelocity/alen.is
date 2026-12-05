import Link from 'next/link'
import { cn } from '@/lib/utils'

interface LinkButtonProps {
    href: string
    children: React.ReactNode
    className?: string
    target?: string
}

/**
 * A link inside running text: the words, ruled under in the accent. The rule
 * is always there, so the link does not depend on colour or on hover to be
 * found. Hover and press answer in the accent; keyboard focus gets the site's
 * ring from globals.css.
 */
export function LinkButton({ href, children, className, target }: LinkButtonProps) {
    return (
        <Link
            href={href}
            target={target}
            className={cn(
                'font-medium text-foreground underline decoration-accent/40 decoration-1 underline-offset-4 hover:decoration-accent hover:text-accent active:text-accent active:decoration-accent transition-colors duration-150',
                className
            )}
        >
            {children}
        </Link>
    )
}
