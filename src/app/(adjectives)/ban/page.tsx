import { Metadata } from 'next'
import { constructMetadata } from '@/lib/metadata'
import { Persona } from '@/components/persona'
import { Verdict } from '../_components/verdict'
import { BanDoor } from './ban-door'

export const metadata: Metadata = {
    ...constructMetadata({
        // Capitalised, unlike the adjective pages: here the word is somebody's name
        title: 'Ban',
        description: 'Alen is Ban? Not right now.',
        slug: 'ban',
        ogTitle: 'Alen is Ban',
        openGraph: { description: 'Not right now.' }
    }),
    // The door to the other one: reachable if you know the word, not advertised
    robots: { index: false, follow: false }
}

/**
 * alen.is/ban reads "Alen is Ban", and whether that is true depends on who is
 * in. Alen's answer is "not right now", which gives the game away: they are
 * the same person. Pressing the button lets Ban out, and every sticker on the
 * page turns over to his side. Once he is out, the same page says so and
 * offers the way back.
 */
export default function Ban() {
    return (
        <div className="sheet">
            <div className="adj-page">
                <Verdict
                    claim="ban?"
                    alen="not right now"
                    ban="He is now."
                    banLine={<span className="ban-struck">not right now</span>}
                    note="please don't"
                />

                <p className="adj-say">
                    <Persona
                        alen="ban is the other guy. same face, no manners. every sticker on this site has him on the back. i keep him behind this page. please don't press that."
                        ban="He kept me on the back of his stickers and asked you nicely not to press that. You pressed it. The site is mine until someone puts him back."
                    />
                </p>

                <BanDoor />
            </div>
        </div>
    )
}
