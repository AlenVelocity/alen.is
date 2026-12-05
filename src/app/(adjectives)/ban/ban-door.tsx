'use client'

import Link from 'next/link'
import { OnlyBan, Persona } from '@/components/persona'
import { Sticker } from '@/components/sticker/sticker'
import { PACK } from '@/components/sticker/catalog'
import { switchPersona, type Persona as Who } from '@/lib/persona'
import { posthog } from '@/components/posthog-provider'

/**
 * The one control on /ban, under the alien sticker. Pressing it lets Ban out,
 * and the takeover turns the sticker (and the lettering above it) over. The
 * sticker's pack line is rewritten with it: Ban doesn't make stickers, he
 * takes them. Once he is out, the same spot puts Alen back.
 */
export function BanDoor() {
    const letIn = (who: Who) => {
        switchPersona(who)
        posthog.capture('persona_switch', { to: who, from: 'ban_page' })
    }

    return (
        <div className="flex flex-col items-center gap-6">
            <figure className="flex flex-col items-center gap-2">
                <Sticker name="aliensheen" width={150} tilt={6} flipOrder={2} movable />
                <figcaption className="data text-[0.8rem] text-muted-foreground">
                    <Persona
                        alen={`${PACK.alen.pack} · by ${PACK.alen.author}`}
                        ban={
                            <>
                                {PACK.ban.pack} · by <span className="ban-struck">alen</span> {PACK.ban.author}
                            </>
                        }
                    />
                </figcaption>
            </figure>

            <OnlyBan as="div">
                <p className="hand text-[1.3rem] -rotate-2" aria-live="polite">
                    ban removed alen.
                </p>
            </OnlyBan>

            <Persona
                as="div"
                alen={
                    <button
                        onClick={() => letIn('ban')}
                        className="min-h-[44px] px-5 rounded-full bg-foreground text-background font-semibold text-[1.05rem] transition-[scale,opacity] duration-150 hover:opacity-90 active:scale-[0.96]"
                    >
                        let him out
                    </button>
                }
                ban={
                    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                        <Link href="/" className="adj-go ink-link">
                            Look around
                        </Link>
                        <button
                            onClick={() => letIn('alen')}
                            className="min-h-[44px] px-2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Put him back
                        </button>
                    </div>
                }
            />
        </div>
    )
}
