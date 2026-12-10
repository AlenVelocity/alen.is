'use client'

import { Persona } from '@/components/persona'
import { openCommandBar } from '@/components/ui/command-bar'
import { posthog } from '@/components/posthog-provider'

/**
 * The one hint on the front page that the rest of the site is a game: any
 * word after alen.is/ gets an answer. Pressing it opens the "/" prompt.
 */
export function TryAnything() {
    return (
        <button
            type="button"
            onClick={() => {
                posthog.capture('try_anything_hint')
                openCommandBar()
            }}
            className="hand mt-6 -rotate-2 text-left text-[1.15rem] text-[hsl(var(--hand))] transition-transform duration-150 hover:-rotate-1 active:scale-[0.98]"
        >
            <Persona alen="alen.is/anything works. try one." ban="alen.is/anything. I'll answer." />
        </button>
    )
}
