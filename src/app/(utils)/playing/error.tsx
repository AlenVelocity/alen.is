'use client'

import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'

/** Something threw while the shelf or a game's page was being put together. Said plainly, with a way to ask again. */
export default function PlayingError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <div className="container orig-col max-w-3xl py-10 md:py-14">
            <PageHeader eyebrow="human simulation logs" title="Playing" banTitle="Wins">
                <p className="text-sm text-muted-foreground">
                    <Persona
                        alen="Something broke while asking Steam and Xbox. The games are fine."
                        ban="Steam and Xbox broke. Not my doing."
                    />
                </p>
            </PageHeader>
            <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-11 items-center rounded-sm border border-border px-4 text-sm transition-[color,border-color,scale] duration-150 hover:border-accent/60 hover:text-accent active:[scale:0.97]"
            >
                <Persona alen="ask again" ban="Ask again" />
            </button>
        </div>
    )
}
