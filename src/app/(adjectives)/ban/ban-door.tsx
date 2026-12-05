'use client'

import Link from 'next/link'
import { Persona } from '@/components/persona'
import { switchPersona, type Persona as Who } from '@/lib/persona'
import { posthog } from '@/components/posthog-provider'
import { DOOR_BUTTON, DOOR_BUTTON_BAN } from './door-button'

/** The one control on /ban: lets Ban out, and once he is out, puts him back. */
export function BanDoor() {
    const letIn = (who: Who) => {
        switchPersona(who)
        posthog.capture('persona_switch', { to: who, from: 'ban_page' })
    }

    return (
        <Persona
            as="div"
            alen={
                <button type="button" onClick={() => letIn('ban')} className={DOOR_BUTTON}>
                    let him out
                </button>
            }
            ban={
                <div className="flex flex-col items-center gap-1">
                    <Link href="/" className={DOOR_BUTTON_BAN}>
                        Look around
                    </Link>
                    <button
                        type="button"
                        onClick={() => letIn('alen')}
                        className="inline-flex items-center min-h-11 px-3 text-sm text-muted-foreground underline decoration-1 underline-offset-4 hover:text-accent transition-colors duration-150"
                    >
                        Put him back
                    </button>
                </div>
            }
        />
    )
}
