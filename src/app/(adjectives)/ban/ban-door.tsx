'use client'

import { useEffect } from 'react'
import { posthog } from '@/components/posthog-provider'
import { STICKERS } from '@/components/sticker/catalog'
import { getPersona, switchPersona, type Persona as Who, type SwitchFrom } from '@/lib/persona'
import { PeelSticker } from './peel-sticker'

function letIn(who: Who, from: SwitchFrom) {
    switchPersona(who, from)
    // Switched on the spot (reduced motion): the button they pressed has gone, so hand its focus on
    if (getPersona() === who) {
        document
            .querySelector<HTMLElement>(who === 'ban' ? '[data-ban-now]' : '.ban-peel')
            ?.focus({ preventScroll: true })
    }
    posthog.capture('persona_switch', { to: who, from: 'ban_page' })
}

/** Alen's side: the sticker Ban is on the back of */
export function LetHimOut() {
    // Everything the takeover needs, fetched while they are still deciding
    useEffect(() => {
        const get = () => import('@/lib/takeover').then((m) => m.prepare())
        const id = setTimeout(get, 600)
        return () => clearTimeout(id)
    }, [])
    return <PeelSticker onPeeled={(middle) => letIn('ban', { at: middle })} />
}

/** Ban's side: the saucer, still in Alen's colours. It takes him away. */
export function PutHimBack() {
    const art = STICKERS.ufosheens
    return (
        <button
            type="button"
            className="ban-ride"
            data-saucer
            aria-label="Put him back"
            onClick={(e) => letIn('alen', { saucer: e.currentTarget })}
        >
            <img src="/stickers/ufosheens.webp" width={art.w} height={art.h} alt="" draggable={false} />
        </button>
    )
}
