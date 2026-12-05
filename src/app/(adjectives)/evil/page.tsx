import Link from 'next/link'
import { Metadata } from 'next'
import { constructMetadata } from '@/lib/metadata'
import { Persona } from '@/components/persona'
import { Verdict } from '../_components/verdict'
import { EvilNo } from './evil-verdict'

export const metadata: Metadata = {
    ...constructMetadata({
        title: 'evil',
        description: 'Alen is evil? He returns the shopping cart.',
        slug: 'evil',
        ogTitle: 'Alen is evil',
        openGraph: { description: 'He returns the shopping cart.' }
    }),
    // Unlisted. It is the only page that points at /ban
    robots: { index: false, follow: false }
}

/**
 * The two of them disagree about this one. Alen says no, and the answer slips
 * now and then (see EvilNo). Ban does not slip.
 */
export default function Evil() {
    return (
        <div className="sheet page-in">
            <div className="adj-page">
                <Verdict
                    claim="evil"
                    alen={<EvilNo />}
                    ban="Obviously."
                    banLine={<span className="ban-struck">no</span>}
                    note="who, me?"
                    className="verdict-short"
                />

                <p className="adj-say">
                    <Persona
                        alen="i return the shopping cart. i thank the bus driver. i only break prod by accident."
                        ban="I break prod on purpose. I take the last one and put the empty box back. He told you to ask anyone, and you asked me."
                    />
                </p>

                <Link href="/ban" className="adj-go ink-link">
                    <Persona alen="ask anyone" ban="Ask him yourself" />
                    <span className="adj-go-arrow" aria-hidden="true">
                        →
                    </span>
                </Link>
            </div>
        </div>
    )
}
