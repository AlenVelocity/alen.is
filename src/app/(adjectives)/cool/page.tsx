import CoolPoll from '@/components/CoolPoll'
import { api } from '@/trpc/server'
import { Metadata } from 'next'
import { unstable_rethrow } from 'next/navigation'

import { constructMetadata } from '@/lib/metadata'
import { Persona } from '@/components/persona'
import { Sticker } from '@/components/sticker/sticker'
import { Note } from '@/components/sticker/note'
import { Verdict } from '../_components/verdict'

export const metadata: Metadata = constructMetadata({
    title: 'cool',
    description: 'Am I cool?',
    slug: 'cool',
    ogTitle: 'Alen is cool?',
    openGraph: { description: 'Am I cool?' }
})

/**
 * Alen asks the room and puts it to a vote. Ban does not ask: his line is a
 * statement and the poll under it is a formality (see CoolPoll for what he
 * makes of the count). The evidence is stuck on beside the question.
 */
export default async function Cool() {
    // The count is the one thing here that can fail. Without it the page still
    // renders and the poll asks again from the browser. Next's own control-flow
    // errors (the bail-out to dynamic rendering) have to pass through the catch.
    const initialPollData = await api.poll.getCoolPoll().catch((error: unknown) => {
        unstable_rethrow(error)
        return null
    })

    return (
        <div className="sheet page-in">
            <div className="adj-page">
                <Verdict claim="cool" alen="am I cool?" ban="I am cool." note="be honest" tilt={1.5} />

                <div className="flex flex-col items-center">
                    <Sticker name="rinu" width={150} tilt={-6} flipOrder={1} priority />
                    <Note
                        arrow="up"
                        arrowSide="before"
                        tilt={-3}
                        arrowWidth={60}
                        className="-mt-3 ml-16 whitespace-nowrap"
                    >
                        <Persona alen="exhibit_A.jpg" ban="Exhibit A. That's not him." />
                    </Note>
                </div>

                <div className="w-full max-w-[19rem]">
                    <CoolPoll initialData={initialPollData} />
                </div>
            </div>
        </div>
    )
}
