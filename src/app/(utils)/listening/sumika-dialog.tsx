'use client'

import Image from 'next/image'
import { useState, type ReactNode } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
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
                // Same look as InkLink, so the two links in the prose read as a pair
                className="ink-link text-left"
            >
                {children}
            </button>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                {/* No card around it: the Wrapped card is the sticker, held up over the page.
                    It is twice as tall as it is wide, so it scrolls on a short screen */}
                <DialogContent className="max-w-[300px] max-h-[90vh] overflow-y-auto border-0 bg-transparent shadow-none p-5 pt-12 text-white">
                    <DialogTitle className="hand text-[1.3rem] !text-white -rotate-2">
                        <Persona alen="sumika, wrapped" ban="The receipt" />
                    </DialogTitle>
                    <Image
                        src="/images/sumika-wrapped.png"
                        alt="Spotify Wrapped card. My top artist: sumika. 76,178 minutes listened, top 0.001% of listeners worldwide."
                        width={1080}
                        height={2161}
                        sizes="252px"
                        className="w-full h-auto rotate-1 rounded-[14px] ban:rounded-[3px] outline outline-[4px] outline-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)]"
                    />
                </DialogContent>
            </Dialog>
        </>
    )
}
