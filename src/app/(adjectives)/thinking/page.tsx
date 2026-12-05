import Image from 'next/image'
import { Metadata } from 'next'

import { constructMetadata } from '@/lib/metadata'
import { OnlyAlen, OnlyBan } from '@/components/persona'
import { ToyPage, ScriptLine } from '../_components/toy'

export const metadata: Metadata = constructMetadata({
    title: 'thinking',
    description: 'Alen is thinking. Mostly in excalidraw.',
    slug: 'thinking',
    ogTitle: 'Alen is thinking',
    openGraph: { description: 'Alen is thinking. Mostly in excalidraw.' }
})

/**
 * The gif is Alen's whole answer (it loads thoughts and finds none), so his
 * page has no words. What is under it is the caption he wrote for it and then
 * did not translate, which is about as much thinking as went on. Ban's answer
 * goes under it in words.
 */
export default function Thinking() {
    return (
        <ToyPage>
            <h1 className="sr-only">thinking</h1>
            <Image
                src="/thinking.gif"
                alt="pusheen under a loading spinner. thoughts loading, then: no thoughts found"
                width={400}
                height={400}
                className="w-[250px] md:w-[340px] h-auto rounded-sm"
                priority
            />
            <OnlyAlen as="div">
                <ScriptLine text="thoughts loading no thoughts found" className="mt-5 text-[0.95rem]" />
            </OnlyAlen>
            <OnlyBan as="div">
                <p className="mt-6 text-display text-4xl sm:text-5xl max-w-[18ch]">
                    He calls this thinking. I skipped that step.
                </p>
            </OnlyBan>
        </ToyPage>
    )
}
