import CoolPoll from '@/components/CoolPoll'
import { api } from '@/trpc/server'
import { Metadata } from 'next'
import { unstable_rethrow } from 'next/navigation'

import { constructMetadata } from '@/lib/metadata'
import { BeamImage } from '@/components/ui/beam-image'
import { Persona } from '@/components/persona'
import { Original } from '@/components/ui/alien-script'
import { ToyPage } from '../_components/toy'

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
 * makes of the count).
 *
 * The page is the question and the two answers. The exhibit sits beside the
 * question at the question's own height, and the answers take the full width
 * of the column under both.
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
        <ToyPage>
            <div className="has-orig flex flex-wrap items-end justify-between gap-x-5 mb-8 sm:mb-10">
                <Original text="am i cool be honest" kind="h" className="basis-full" />
                <header className="min-w-0">
                    <h1 className="text-display text-[3.4rem] sm:text-[5.5rem] md:text-[6.75rem] leading-[0.98] ban:text-[4.5rem] ban:sm:text-[7rem] ban:md:text-[8.5rem] ban:leading-[0.9]">
                        <Persona
                            alen={
                                <>
                                    am I<br />
                                    cool?
                                </>
                            }
                            ban={
                                <>
                                    I am
                                    <br />
                                    cool.
                                </>
                            }
                        />
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        <Persona alen="be honest" ban={<span className="struck">am I cool?</span>} />
                    </p>
                </header>

                {/* The exhibit: flat, square, and not him */}
                <figure className="shrink-0 w-[7.25rem] sm:w-44 md:w-52">
                    <div className="relative aspect-square overflow-hidden rounded-sm bg-muted">
                        <BeamImage
                            src="/images/rinu-cool.webp"
                            alt="rinu in sunglasses"
                            sizes="(min-width: 768px) 208px, (min-width: 640px) 176px, 116px"
                            className="object-cover"
                            priority
                        />
                    </div>
                    <figcaption className="mt-2 mono-label text-muted-foreground">
                        <Persona alen="exhibit a" ban="Exhibit A. That's not him." />
                    </figcaption>
                </figure>
            </div>

            <CoolPoll initialData={initialPollData} />
        </ToyPage>
    )
}
