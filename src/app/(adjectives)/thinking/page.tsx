import Image from 'next/image'
import { Metadata } from 'next'

import { constructMetadata } from '@/lib/metadata'
import { OnlyBan } from '@/components/persona'
import { Verdict } from '../_components/verdict'

export const metadata: Metadata = constructMetadata({
    title: 'thinking',
    description: 'Alen is thinking. Mostly in excalidraw.',
    slug: 'thinking',
    ogTitle: 'Alen is thinking',
    openGraph: { description: 'Alen is thinking. Mostly in excalidraw.' }
})

/**
 * The gif is Alen's whole answer (it loads thoughts and finds none), so all
 * his lettering says is "hold on". Ban's answer goes under it.
 */
export default function Thinking() {
    return (
        <div className="sheet page-in">
            <div className="adj-page">
                <Verdict claim="thinking" alen="hold on" ban="Skipped it." />

                {/* Stuck on like a sticker: white edge, the sticker shadow, a little crooked */}
                <Image
                    src="/thinking.gif"
                    alt="pusheen under a loading spinner. thoughts loading, then: no thoughts found"
                    width={400}
                    height={400}
                    className="w-[240px] md:w-[320px] h-auto rounded-[14px] ban:rounded-[3px] ring-[5px] ring-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] rotate-2"
                    priority
                />

                <OnlyBan as="div">
                    <p className="adj-say">He calls this thinking. I skipped that step.</p>
                </OnlyBan>
            </div>
        </div>
    )
}
