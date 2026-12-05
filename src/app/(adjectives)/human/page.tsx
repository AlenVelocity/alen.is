import Link from 'next/link'
import { Metadata } from 'next'
import { constructMetadata } from '@/lib/metadata'
import { Persona } from '@/components/persona'
import { Original } from '@/components/ui/alien-script'
import { ToyPage, ToyTitle, Slip, TOY_BUTTON } from '../_components/toy'

export const metadata: Metadata = constructMetadata({
    title: 'human',
    description: 'Alen is human. Obviously. Why would you even check?',
    slug: 'human',
    ogTitle: 'Alen is human',
    openGraph: { description: 'Alen is human. Obviously.' }
})

/**
 * First stop of /human, /definitely-human, /alien. Alen insists and gives
 * himself away doing it: one word of his answer he started in his own script,
 * crossed out, and wrote again in English. There is one such slip here, two
 * on the next page, and on the last he stops crossing them out.
 * Ban says the least he can get away with.
 */
export default function Human() {
    return (
        <ToyPage>
            <ToyTitle
                original="yes i am"
                small={<Persona alen="captcha" ban={<span className="struck">yes, i am</span>} />}
            >
                <Persona alen="yes, i am" ban="On paper." />
            </ToyTitle>

            <div className="has-orig mb-9">
                <Original text="i like uh games and stuff just like you and every other human i also breathe the normal air" />
                <p className="text-lg sm:text-xl text-foreground/85 leading-normal max-w-[36ch]">
                    <Persona
                        alen={
                            <>
                                i like uh, games and stuff, just like you and every other <Slip text="alien" />
                                human. I also breathe the normal air and everything.
                            </>
                        }
                        ban="He told you he breathes the normal air. I have the papers. You can't see them."
                    />
                </p>
            </div>

            <Link href="/definitely-human" className={TOY_BUTTON}>
                <Persona alen="trust me" ban="He made a second page" />
            </Link>
        </ToyPage>
    )
}
