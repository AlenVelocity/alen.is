import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Buttons are flat: a fill or a ruled edge, a small radius, no shadow. Hover
 * changes the colour, a press nudges the scale, keyboard focus gets the site's
 * ring (globals.css), and a disabled one is faded and ignores the pointer.
 * The default and large sizes are 44px tall, a thumb's width; `sm` is for
 * dense rows where the row itself is the target.
 *
 * Each variant names its own border colour (none is set on the base), so
 * `buttonVariants()` can be put straight on a link without tailwind-merge.
 */
const buttonVariants = cva(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm border text-sm font-medium transition-[color,background-color,border-color,scale] duration-150 ease-out active:[scale:0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
    {
        variants: {
            variant: {
                default: 'border-transparent bg-accent text-accent-foreground hover:bg-accent/85 active:bg-accent/75',
                destructive:
                    'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/85 active:bg-destructive/75',
                outline:
                    'border-border bg-transparent text-foreground hover:border-accent/60 hover:text-accent active:border-accent',
                secondary: 'border-border bg-card text-foreground hover:bg-muted active:bg-muted',
                ghost: 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground active:bg-muted',
                link: 'border-transparent text-foreground underline decoration-accent/40 decoration-1 underline-offset-4 hover:text-accent hover:decoration-accent'
            },
            size: {
                default: 'h-11 px-4',
                sm: 'h-9 px-3 text-xs',
                lg: 'h-12 px-6',
                icon: 'h-11 w-11'
            }
        },
        defaultVariants: {
            variant: 'default',
            size: 'default'
        }
    }
)

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
        VariantProps<typeof buttonVariants> {
    asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
        const Comp = asChild ? Slot : 'button'
        return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    }
)
Button.displayName = 'Button'

export { Button, buttonVariants }
