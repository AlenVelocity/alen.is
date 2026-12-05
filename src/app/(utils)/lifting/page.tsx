import { Metadata } from 'next'
import { PageTransition } from '@/components/ui/page-transition'

import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { Persona } from '@/components/persona'

export const metadata: Metadata = constructMetadata({
    title: 'Lifting',
    description: 'My workouts, once the API starts believing me.',
    slug: 'lifting',
    ogTitle: 'Alen is Lifting'
})

/**
 * Nothing is wired up yet (the fitness router exists, the page does not call
 * it), so this is the shared header, the one line, and the log as it stands:
 * ruled top and bottom like a ledger, with nothing written in it.
 */
export default function Lifting() {
    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                <PageHeader eyebrow="gym log" title="Lifting" banTitle="Training">
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="I swear I'm actually working out. The API just doesn't believe me yet."
                            ban="I train. The API doesn't believe me. That's the API's problem."
                        />
                    </p>
                </PageHeader>

                <section>
                    <div className="has-orig flex flex-wrap items-baseline justify-between gap-x-4 mb-4">
                        <Original text="workouts none on record" kind="h" className="basis-full" />
                        <SectionHeading bare alen="workouts" ban="the record" />
                        <span className="mono-label text-muted-foreground shrink-0">0 logged</span>
                    </div>
                    <div className="border-y border-border">
                        <EmptyState original="it does not believe me">
                            <Persona alen="workouts show up here when it does" ban="No records. Take my word for it." />
                        </EmptyState>
                    </div>
                </section>
            </div>
        </PageTransition>
    )
}
