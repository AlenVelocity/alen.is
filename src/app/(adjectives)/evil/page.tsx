import Link from 'next/link'
import { Metadata } from 'next'
import { CenteredPage } from '@/components/ui/centered-page'
import { constructMetadata } from '@/lib/metadata'
import { Persona } from '@/components/persona'
import { Original } from '@/components/ui/alien-script'
import { BanSheet } from '@/components/ui/ban-sheet'
import { DOOR_BUTTON, DOOR_BUTTON_BAN } from '../ban/door-button'
import { EvilVerdict } from './evil-verdict'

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
 * now and then (see EvilVerdict). Ban does not slip: his answer is on a sheet
 * of his paper, pasted over Alen's, and the corner peels back to the "no".
 */
export default function Evil() {
    return (
        <CenteredPage>
            <BanSheet
                seed="evil verdict"
                under="no"
                underNote="who, me?"
                className="w-full max-w-md"
                sheetClassName="flex flex-col items-center gap-6 text-center ban:gap-5"
            >
                <p className="text-sm text-muted-foreground">
                    <Persona alen="who, me?" ban={<span className="struck">no</span>} />
                </p>

                <h1 className="has-orig text-display text-6xl md:text-7xl ban:text-[3.5rem] ban:md:text-[4.5rem] ban:leading-[0.92]">
                    <Original text="no" kind="h" className="[&_.orig-ln]:justify-center" />
                    <EvilVerdict />
                </h1>

                <p className="text-foreground/85 leading-relaxed text-pretty">
                    <Persona
                        alen="i return the shopping cart. i thank the bus driver. i only break prod by accident."
                        ban="I break prod on purpose. I take the last one and put the empty box back. He told you to ask anyone, and you asked me."
                    />
                </p>

                <Persona
                    alen={
                        <Link href="/ban" className={DOOR_BUTTON}>
                            ask anyone
                        </Link>
                    }
                    ban={
                        <Link href="/ban" className={DOOR_BUTTON_BAN}>
                            Ask him yourself
                        </Link>
                    }
                />
            </BanSheet>
        </CenteredPage>
    )
}
