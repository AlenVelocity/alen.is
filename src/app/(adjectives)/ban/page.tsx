import { Metadata } from 'next'
import { CenteredPage } from '@/components/ui/centered-page'
import { constructMetadata } from '@/lib/metadata'
import { Persona } from '@/components/persona'
import { Original } from '@/components/ui/alien-script'
import { BanSheet } from '@/components/ui/ban-sheet'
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
 * the same person. The button lets Ban out. Once he is out, the same page
 * says he is, on a sheet of his paper pasted over Alen's answer, and offers
 * the way back.
 *
 * Alen's side is the question, the answer and one button, with his original
 * of the answer over it. The only thing on it that is not his is the one word
 * "ban", which is in Ban's face and Ban's red (.ban-slip).
 */
export default function Ban() {
    return (
        <CenteredPage>
            <BanSheet
                seed="ban door"
                under="not right now"
                className="w-full max-w-md"
                sheetClassName="flex flex-col items-center gap-6 text-center ban:gap-5"
            >
                <p className="text-sm text-muted-foreground">
                    <Persona alen="alen is ban?" ban={<span className="struck">not right now</span>} />
                </p>

                <h1 className="has-orig text-display text-[2rem] md:text-[2.5rem] ban:text-[3.5rem] ban:md:text-[4.5rem] ban:leading-[0.92]">
                    <Original text="not right now" kind="h" className="[&_.orig-ln]:justify-center" />
                    <Persona alen="not right now" ban="He is now." />
                </h1>

                <p className="text-foreground/85 leading-relaxed text-pretty">
                    <Persona
                        alen={
                            <>
                                <span className="ban-slip text-[1.2em]">ban</span> is the other guy. same face, no
                                manners. i keep him behind this page. please don&apos;t press that.
                            </>
                        }
                        ban="He kept me behind this page and asked you nicely not to press that. You pressed it. The site is mine until someone puts him back."
                    />
                </p>

                <BanDoor />
            </BanSheet>
        </CenteredPage>
    )
}
