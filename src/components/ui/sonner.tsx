'use client'

import { useTheme } from 'next-themes'
import { Toaster as Sonner } from 'sonner'

type ToasterProps = React.ComponentProps<typeof Sonner>

/**
 * Toasts in the site's own voice: the reading face, the popover fill, a ruled
 * edge and the small radius (sonner ships its own sans, an 8px radius and a
 * soft shadow). A toast floats over the page, so it keeps one plain shadow to
 * say so; nothing glows and nothing is blurred.
 */
const Toaster = ({ ...props }: ToasterProps) => {
    const { resolvedTheme = 'dark' } = useTheme()

    return (
        <Sonner
            theme={resolvedTheme as ToasterProps['theme']}
            className="toaster group"
            // Under the nav bar, not on top of its buttons. A caller's own offset still wins.
            offset={{ top: 'calc(var(--navbar-height) + 0.75rem)' }}
            mobileOffset={{ top: 'calc(var(--navbar-height) + 0.75rem)' }}
            toastOptions={{
                classNames: {
                    toast: 'group toast group-[.toaster]:bg-popover group-[.toaster]:text-popover-foreground group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:shadow-[0_6px_20px_rgb(0_0_0/0.16)] group-[.toaster]:font-mono-ui group-[.toaster]:text-sm group-[.toaster]:rounded-sm',
                    description: 'group-[.toast]:text-muted-foreground',
                    actionButton:
                        'group-[.toast]:bg-accent group-[.toast]:text-accent-foreground group-[.toast]:rounded-sm group-[.toast]:font-medium',
                    cancelButton:
                        'group-[.toast]:bg-transparent group-[.toast]:text-muted-foreground group-[.toast]:rounded-sm'
                }
            }}
            {...props}
        />
    )
}

export { Toaster }
