import { Metadata } from 'next'
import Image from 'next/image'

import { constructMetadata } from '@/lib/metadata'
import { OnlyBan } from '@/components/persona'
import { Verdict } from '../../_components/verdict'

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
        <div className="sheet page-in">
            <div className="adj-page">
                <Verdict claim="angry" alen="don't talk to me" ban="He's sulking." note="( ｡ •`ᴖ´• ｡)" tilt={2} />

                {/* Stuck on like a sticker: white edge, the sticker shadow, a little crooked */}
                <Image
                    src="/pusheen/pusheen-not-talking.gif"
                    alt="pusheen on a pillow with its back turned"
                    width={200}
                    height={200}
                    className="w-[200px] h-auto rounded-[14px] ban:rounded-[3px] ring-[5px] ring-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] -rotate-3"
                />

                <OnlyBan as="div">
                    <p className="adj-say">That&apos;s him sulking. I keep a list. He&apos;s on it twice.</p>
                </OnlyBan>
            </div>
        </div>
    )
}
