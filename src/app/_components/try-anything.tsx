'use client'

import { Persona } from '@/components/persona'
import { openCommandBar } from '@/components/ui/command-bar'
import { posthog } from '@/components/posthog-provider'

/**
 * The front page's word that the rest of the site is a game: anything after
 * alen.is/ gets an answer. Pressing it opens the "/" prompt, which it doesn't say.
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
            <Persona alen="alen.is/anything works." ban="alen.is/anything. I'll answer." />
        </button>
    )
}
