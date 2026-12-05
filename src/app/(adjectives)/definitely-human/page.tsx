import Link from 'next/link'
import { Metadata } from 'next'
import { constructMetadata } from '@/lib/metadata'
import { Persona, OnlyBan } from '@/components/persona'
import { Original } from '@/components/ui/alien-script'
import { ToyPage, ToyTitle, Slip, TOY_BUTTON } from '../_components/toy'

export const metadata: Metadata = constructMetadata({
    title: 'definitely human',
    description: 'Alen is definitely human. Trust me.',
    slug: 'definitely-human',
    image: '/api/og?is=definitely%20human',
    ogTitle: 'Alen is definitely human',
    openGraph: { description: 'Alen is definitely human. Trust me.' }
})

/**
 * Reassuring facts that get progressively less reassuring. `slip` is a word he
 * began in his own script and crossed out before the English one that follows
 * it (see Slip). He caught two. He did not catch "photosynthesizes".
 */
const CREDENTIALS: { text: string; slip?: { before: string; nearly: string } }[] = [
    { text: 'drinks water' },
    { text: 'has a favourite persona character' },
    { text: 'has human friends', slip: { before: 'human', nearly: 'local' } },
    { text: 'experiences the emotion' },
    { text: 'likes klance' },
    { text: 'has the normal amount of blood', slip: { before: 'blood', nearly: 'fluid' } },
    { text: 'photosynthesizes to sumika songs' }
]

/**
 * Second stop of /human, /definitely-human, /alien. Alen doubles down with a
 * list, ticked off with his own mark. Ban answered once already, so he leaves
 * the list up and reviews it.
 */
export default function DefinitelyHuman() {
    return (
        <ToyPage>
            <ToyTitle
                original="trust me"
                small={<Persona alen="captcha, second attempt" ban={<span className="struck">trust me</span>} />}
            >
                <Persona alen="trust me" ban="Once was enough." />
            </ToyTitle>

            <OnlyBan as="div">
                <p className="text-lg text-foreground/85 leading-normal max-w-[36ch] mb-6">
                    He wrote this list himself. Nobody who drinks water writes it down.
                </p>
            </OnlyBan>

            {/* The list is Alen's in both modes: it is what Ban is talking about */}
            <div className="has-orig mb-8">
                <Original text={CREDENTIALS.map((line) => line.text).join(' ')} lines={5} />
                <ul className="max-w-md border-t border-border">
                    {CREDENTIALS.map(({ text, slip }) => {
                        const at = slip ? text.indexOf(slip.before) : -1
                        return (
                            <li key={text} className="flex items-baseline gap-3 border-b border-border py-2.5">
                                <span className="cell-mark ban:grayscale translate-y-px" aria-hidden="true" />
                                <span>
                                    {slip && at >= 0 ? (
                                        <>
                                            {text.slice(0, at)}
                                            <Slip text={slip.nearly} />
                                            {text.slice(at)}
                                        </>
                                    ) : (
                                        text
                                    )}
                                </span>
                            </li>
                        )
                    })}
                </ul>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link href="/alien" className={TOY_BUTTON}>
                    <Persona alen="still not convinced?" ban="It gets worse" />
                </Link>
                <p className="text-sm text-muted-foreground">
                    <Persona alen="(do not press it pls)" ban="(Press it.)" />
                </p>
            </div>
        </ToyPage>
    )
}
