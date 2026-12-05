'use client'

import * as React from 'react'
import * as ProgressPrimitive from '@radix-ui/react-progress'

import { cn } from '@/lib/utils'

/**
 * How far along something is: a flat rule, filled in the accent from the left.
 * Square ended and thin, so it reads as a measurement and not as a pill.
 */
const Progress = React.forwardRef<
    React.ElementRef<typeof ProgressPrimitive.Root>,
    React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root>
>(({ className, value, ...props }, ref) => (
    <ProgressPrimitive.Root
        ref={ref}
        value={value}
        className={cn('relative h-1 w-full overflow-hidden rounded-sm bg-muted', className)}
        {...props}
    >
        <ProgressPrimitive.Indicator
            className="h-full w-full flex-1 bg-accent transition-transform duration-200 ease-out"
            style={{ transform: `translateX(-${100 - Math.max(0, Math.min(100, value || 0))}%)` }}
        />
    </ProgressPrimitive.Root>
))
Progress.displayName = ProgressPrimitive.Root.displayName

export { Progress }
