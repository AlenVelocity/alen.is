import { isMinimalMotion } from './motion-pref'

/**
 * Two people share this site. Alen is the default. Ban is the other one: he
 * gets let out at /ban (or with ?as=ban) and stays until someone puts him
 * back (the nav's [alen] button, /ban again, or ?as=alen).
 *
 * Who is in lives in localStorage and on <html data-persona>. The attribute is
 * set by PERSONA_BOOT_SCRIPT before first paint, so the page never flashes the
 * wrong person, and every page stays static: the server renders both people's
 * words (see components/persona.tsx) and CSS shows the one who is in.
 */
export type Persona = 'alen' | 'ban'

export const PERSONA_KEY = 'alen-persona'
/** `?as=ban` or `?as=alen` on any URL switches and then removes itself */
export const PERSONA_PARAM = 'as'
/** Fired on window after a switch so mounted components can follow */
export const PERSONA_EVENT = 'alen:persona'

export function getPersona(): Persona {
    if (typeof document === 'undefined') return 'alen'
    return document.documentElement.dataset.persona === 'ban' ? 'ban' : 'alen'
}

/** Switch immediately, no ceremony. */
export function setPersona(persona: Persona) {
    try {
        window.localStorage.setItem(PERSONA_KEY, persona)
    } catch {
        // No storage (private mode): the switch still holds until the next full load
    }
    document.documentElement.dataset.persona = persona
    window.dispatchEvent(new Event(PERSONA_EVENT))
}

/**
 * Make <html data-persona> agree with what is stored. The boot script does
 * this before first paint; this is the second line of defence, for the cases
 * where the attribute goes missing afterwards (React regenerating the whole
 * document after a hydration error drops attributes it did not render) or
 * where another tab changed who is in. Returns true if it had to fix anything.
 */
export function syncPersona(): boolean {
    let stored: Persona = 'alen'
    try {
        stored = window.localStorage.getItem(PERSONA_KEY) === 'ban' ? 'ban' : 'alen'
    } catch {
        // No storage: keep whoever the attribute says, defaulting to Alen
        stored = getPersona()
    }
    if (document.documentElement.dataset.persona === stored) return false
    document.documentElement.dataset.persona = stored
    window.dispatchEvent(new Event(PERSONA_EVENT))
    return true
}

/** Where a switch was asked for, so the takeover starts from there. All optional. */
export interface SwitchFrom {
    /** Window pixels: what Ban comes through */
    at?: { x: number; y: number }
    /** The saucer on the page, if it's the one that takes him away */
    saucer?: HTMLElement
}

/** What the takeover needs before it can start: rejects if that takes too long. `stop()` once it's all there. */
export interface Patience {
    over: Promise<never>
    stop: () => void
}

/**
 * How long that is. A font, a picture or Safari drawing the page can hang
 * without ever failing, and somebody is looking at a page where nothing happens.
 */
const PATIENCE_MS = 4000

let switching = false

/**
 * Switch with the takeover (lib/takeover): Ban tears through the page, or the
 * saucer pulls his whole site off Alen's. Loaded only when it's needed. If the
 * browser can't do it, the stickers turn over instead. With motion turned
 * down, here or in the system, it just switches. Settles when it's over, and
 * by then the other one is in, whatever went wrong on the way.
 */
export async function switchPersona(persona: Persona, from: SwitchFrom = {}): Promise<void> {
    if (switching || getPersona() === persona) return
    if (isMinimalMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setPersona(persona)
        return
    }
    switching = true
    let timer = 0
    const over = new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error('takeover: took too long')), PATIENCE_MS)
    })
    const patience = { over, stop: () => window.clearTimeout(timer) }
    try {
        await Promise.race([import('./takeover').then((m) => m.takeover(persona, from, patience)), over])
    } catch {
        if (getPersona() !== persona) await turnOver(persona)
    } finally {
        patience.stop()
        switching = false
    }
}

/**
 * The plain way: every sticker on the page turns over to the other person's
 * side, one after another, and the sheet changes colour under them.
 * html.flipping turns the CSS transitions on for the length of it (see
 * styles/stickers.css); without it a page simply loads already turned.
 */
export const FLIP_MS = 1200

function turnOver(persona: Persona) {
    const root = document.documentElement
    root.classList.add('flipping')
    window.setTimeout(() => root.classList.remove('flipping'), FLIP_MS)
    return new Promise<void>((resolve) => {
        // Let the class land first so the transition has a start state
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        // A page that gets no frames still switches
        window.setTimeout(resolve, 400)
    }).then(() => setPersona(persona))
}

/**
 * Inlined at the top of <body> so it runs before anything paints. Kept as a
 * string of plain ES5: it ships as is, with no build step in between.
 */
export const PERSONA_BOOT_SCRIPT = `(function(){var d=document.documentElement;try{var k='${PERSONA_KEY}',u=new URL(location.href),q=u.searchParams.get('${PERSONA_PARAM}');if(q==='ban'||q==='alen'){localStorage.setItem(k,q);u.searchParams.delete('${PERSONA_PARAM}');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}d.dataset.persona=localStorage.getItem(k)==='ban'?'ban':'alen'}catch(e){d.dataset.persona='alen'}})()`
