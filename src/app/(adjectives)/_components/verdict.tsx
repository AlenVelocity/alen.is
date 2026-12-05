import type { ReactNode } from 'react'
import { OnlyAlen, Persona } from '@/components/persona'
import { Lettering } from '@/components/sticker/lettering'
import { cn } from '@/lib/utils'
import '@/styles/pages/adjectives.css'

interface VerdictProps {
    /** The rest of the URL, so the small line reads "alen is <claim>" */
    claim: string
    /** Alen's answer, lettered big */
    alen: ReactNode
    /** Ban's answer, on the back of the same lettering */
    ban: ReactNode
    /** What Ban writes on the small line. Defaults to Alen's answer, crossed out. */
    banLine?: ReactNode
    /** A few handwritten words beside the answer, Alen's only */
    note?: ReactNode
    tilt?: number
    className?: string
}

/**
 * The top of an adjective page: the URL read out loud ("alen is human"),
 * then the answer in big lettering, the one loud thing on the page. Ban
 * crosses out what Alen answered and his own answer is on the back of the
 * sticker, so the takeover turns it over.
 */
export function Verdict({ claim, alen, ban, banLine, note, tilt = -2, className }: VerdictProps) {
    return (
        <header className={cn('flex flex-col items-center text-center', className)}>
            <p className="label text-[0.95rem] ban:text-[0.8rem]">
                <Persona
                    alen={
                        <>
                            alen is <span className="text-foreground">{claim}</span>
                        </>
                    }
                    ban={banLine ?? <span className="ban-struck">{alen}</span>}
                />
            </p>
            <h1 className="verdict mt-3">
                <Lettering alen={alen} ban={ban} tilt={tilt} />
            </h1>
            {note && (
                <OnlyAlen as="div">
                    <p className="hand mt-3 text-[1.2rem] -rotate-2">{note}</p>
                </OnlyAlen>
            )}
        </header>
    )
}
