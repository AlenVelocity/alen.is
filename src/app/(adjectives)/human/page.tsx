import Link from 'next/link'
import { Metadata } from 'next'
import { constructMetadata } from '@/lib/metadata'
import { Persona } from '@/components/persona'
import { Verdict } from '../_components/verdict'

export const metadata: Metadata = constructMetadata({
    title: 'human',
    description: 'Alen is human. Obviously. Why would you even check?',
    slug: 'human',
    ogTitle: 'Alen is human',
    openGraph: { description: 'Alen is human. Obviously.' }
})

/**
 * First stop of /human, /definitely-human, /alien. Alen insists and gives
 * himself away doing it. Ban says the least he can get away with.
 */
export default function Human() {
    return (
        <div className="sheet page-in">
            <div className="adj-page">
                <Verdict claim="human" alen="yes, i am" ban="On paper." note="captcha" />

                <p className="adj-say">
                    <Persona
                        alen="i like uh, games and stuff, just like you and every other human. I also breathe the normal air and everything."
                        ban="He told you he breathes the normal air. I have the papers. You can't see them."
                    />
                </p>

                <Link href="/definitely-human" className="adj-go ink-link">
                    <Persona alen="trust me" ban="He made a second page" />
                    <span className="adj-go-arrow" aria-hidden="true">
                        →
                    </span>
                </Link>
            </div>
        </div>
    )
}
