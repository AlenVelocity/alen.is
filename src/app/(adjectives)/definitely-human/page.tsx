import Link from 'next/link'
import { Metadata } from 'next'
import { constructMetadata } from '@/lib/metadata'
import { Persona, OnlyBan } from '@/components/persona'
import { Note } from '@/components/sticker/note'
import { Verdict } from '../_components/verdict'

export const metadata: Metadata = constructMetadata({
    title: 'definitely human',
    description: 'Alen is definitely human. Trust me.',
    slug: 'definitely-human',
    image: '/api/og/?is=definitely%20human',
    ogTitle: 'Alen is definitely human',
    openGraph: { description: 'Alen is definitely human. Trust me.' }
})

/** Reassuring facts that get progressively less reassuring */
const CREDENTIALS = [
    'drinks water',
    'has a favourite persona character',
    'has human friends',
    'experiences the emotion',
    'likes klance',
    'has the normal amount of blood',
    'photosynthesizes to sumika songs'
]

/**
 * Second stop of /human, /definitely-human, /alien. Alen doubles down with a
 * list. Ban answered once already, so he leaves the list up and reviews it.
 */
export default function DefinitelyHuman() {
    return (
        <div className="sheet page-in">
            <div className="adj-page adj-tight">
                <Verdict
                    claim="definitely human"
                    alen="trust me"
                    ban="Once was enough."
                    note="captcha, second attempt"
                />

                <OnlyBan as="div">
                    <p className="adj-say">He wrote this list himself. Nobody who drinks water writes it down.</p>
                </OnlyBan>

                {/* The list is Alen's in both modes: it is what Ban is talking about */}
                <ul className="adj-checks text-base text-foreground/80">
                    {CREDENTIALS.map((line) => (
                        <li key={line}>
                            <span className="tick" aria-hidden="true">
                                ✓
                            </span>
                            {line}
                        </li>
                    ))}
                </ul>

                <div className="flex flex-col items-center">
                    <Link href="/alien" className="adj-go ink-link">
                        <Persona alen="still not convinced?" ban="It gets worse" />
                        <span className="adj-go-arrow" aria-hidden="true">
                            →
                        </span>
                    </Link>
                    <Note arrow="up" arrowSide="above" tilt={-3} arrowWidth={60} className="ml-28">
                        <Persona alen="(do not press it pls)" ban="(Press it.)" />
                    </Note>
                </div>
            </div>
        </div>
    )
}
