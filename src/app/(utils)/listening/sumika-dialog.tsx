'use client'

import Image from 'next/image'
import { useState, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Persona } from '@/components/persona'

/**
 * A phrase in the /listening prose that opens the Spotify Wrapped card from
 * the sumika year. `children` are the words that get the underline, so each
 * of them can lead into it with his own sentence.
 */
export function SumikaDialog({ children }: { children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                // Same look as LinkButton, so the two links in the prose read as a pair
                className="text-left font-medium text-foreground underline decoration-accent/40 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent active:text-accent active:decoration-accent"
            >
                {children}
            </button>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                {/* The card is twice as tall as it is wide, so let it scroll on a short screen */}
                <DialogContent className="max-h-[90vh] max-w-[19rem] gap-3 overflow-y-auto p-5">
                    <DialogTitle className="section-label">
                        <Persona alen="sumika, wrapped" ban="The receipt" />
                    </DialogTitle>
                    <Image
                        src="/images/sumika-wrapped.png"
                        alt="Spotify Wrapped card. My top artist: sumika. 76,178 minutes listened, top 0.001% of listeners worldwide."
                        width={1080}
                        height={2161}
                        sizes="264px"
                        className="h-auto w-full rounded-sm"
                    />
                    {/* The card's two numbers again in plain text, for anyone who cannot read them off the picture */}
                    <DialogDescription className="mono-label text-muted-foreground">
                        <Persona
                            alen="76,178 minutes in one year. top 0.001% of listeners."
                            ban="76,178 minutes in one year. Top 0.001% of listeners. I'd do it again."
                        />
                    </DialogDescription>
                </DialogContent>
            </Dialog>
        </>
    )
}
