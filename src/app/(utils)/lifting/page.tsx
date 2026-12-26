import { Metadata } from 'next'

import { constructMetadata } from '@/lib/metadata'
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
 * it). The otter is Alen, for scale.
 */
export default function Lifting() {
    return (
        <div className="sheet page-in">
            <PageHeader
                word="lifting"
                title="Lifting"
                banTitle="Training"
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
                <p className="max-w-[28rem]">
                    <Persona
                        alen="I swear I'm actually working out. The API just doesn't believe me yet."
                        ban="The API wants proof I train. It can take my word for it."
                    />
                </p>
            </PageHeader>
        </div>
    )
}
