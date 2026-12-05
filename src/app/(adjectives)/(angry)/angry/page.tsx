import { Metadata } from 'next'
import Image from 'next/image'

import { constructMetadata } from '@/lib/metadata'
import { Persona, OnlyBan } from '@/components/persona'
import { ToyPage, ToyTitle } from '../../_components/toy'

export const metadata: Metadata = constructMetadata({
    title: 'angry',
    description: "Alen is angry. Don't talk to him.",
    slug: 'angry',
    ogTitle: 'Alen is angry',
    openGraph: { description: "Alen is angry. Don't talk to him." }
})

/**
 * Alen is pretending, with a cat that has turned its back. Ban is calm, which
 * is worse: to him the cat is Alen.
 */
export default function Angry() {
    return (
        <ToyPage>
            <Image
                src="/pusheen/pusheen-not-talking.gif"
                alt="pusheen on a pillow with its back turned"
                width={200}
                height={200}
                className="mb-6 rounded-sm"
            />
            {/* The face is not in the display type: Unbounded has none of its letters */}
            <ToyTitle
                original="dont talk to me"
                size="text-[2.2rem] sm:text-5xl md:text-[4rem] ban:text-6xl ban:sm:text-7xl ban:md:text-[6.5rem]"
                small={
                    <Persona
                        alen={<span className="text-xl sm:text-2xl whitespace-nowrap">( ｡ •`ᴖ´• ｡)</span>}
                        ban={null}
                    />
                }
                className="mb-0"
            >
                <Persona alen="Don't talk to me" ban="That's him sulking." />
            </ToyTitle>
            <OnlyBan as="div">
                <p className="mt-4 text-xl text-foreground/85">I keep a list. He&apos;s on it twice.</p>
            </OnlyBan>
        </ToyPage>
    )
}
