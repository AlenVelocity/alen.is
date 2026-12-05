import { Metadata } from 'next'

import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'
import { Sticker } from '@/components/sticker/sticker'
import { Note } from '@/components/sticker/note'

export const metadata: Metadata = constructMetadata({
    title: 'Lifting',
    description: 'My workouts, once the API starts believing me.',
    slug: 'lifting',
    ogTitle: 'Alen is Lifting'
})

/**
 * Nothing is wired up yet (the fitness router exists, the page does not call
 * it), so this is the header, the one line, and an empty state that says what
 * goes here. The otter is Alen, for scale.
 */
export default function Lifting() {
    return (
        <div className="sheet page-in">
            <PageHeader
                word="lifting"
                title="Lifting"
                banTitle="Training"
                eyebrow="gym log"
                sticker={
                    <div className="relative">
                        <Sticker name="rakko" width={170} tilt={-5} flipOrder={1} />
                        <Note
                            arrow="up"
                            arrowSide="above"
                            tilt={3}
                            className="absolute -bottom-16 -left-10"
                            arrowWidth={52}
                        >
                            <Persona alen="the physique in question" ban="the before photo" />
                        </Note>
                    </div>
                }
            >
                <Persona
                    alen="I swear I'm actually working out. The API just doesn't believe me yet."
                    ban="I train. The API doesn't believe me. That's the API's problem."
                />
            </PageHeader>

            <EmptyState>
                <Persona
                    alen="workouts show up here when it does: what i lifted, how much, and how often i skipped legs."
                    ban="No records. Take my word for it."
                />
            </EmptyState>
        </div>
    )
}
