import { BAN_STICKER } from '@/data/ban-sticker'
import { lastPointer, trackPointer } from '@/lib/pointer'
import { getPersona, setPersona, type Patience, type Persona, type SwitchFrom } from '@/lib/persona'
import { burst } from './burst'
import { capturePage } from './capture'
import { slurp } from './slurp'
import { loadImage } from './stage'

const frames = (n: number) =>
    new Promise<void>((resolve) => {
        const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve())
        step()
    })

/** Ban's type isn't loaded until he is in, and he can't arrive in the wrong font */
function banFonts() {
    const root = getComputedStyle(document.documentElement)
    return Promise.all(
        ['--font-dela', '--font-archivo', '--font-shantell'].map((v) => {
            const family = root.getPropertyValue(v).split(',')[0]
            return family ? document.fonts.load(`700 40px ${family}`).catch(() => []) : []
        })
    )
}

let ready: Promise<unknown> | null = null

/** Fetch what the takeover needs ahead of time. Safe to call more than once. */
export function prepare() {
    ready ??= Promise.all([
        banFonts(),
        ...[BAN_STICKER.back, '/stickers/ufosheens.webp'].map((src) => loadImage(src))
    ]).catch(() => (ready = null))
    return ready
}

/** Under the canvas, where nobody sees it: no colour fades, just the other one's page */
async function changeOver(to: Persona) {
    const root = document.documentElement
    root.classList.add('switching')
    setPersona(to)
    // The lights change with him a moment later (ClientLayout), so wait that out too
    await frames(4)
    root.classList.remove('switching')
}

/** A CSS colour as numbers, read off a throwaway element so no transition is caught half-way */
function pageColour(): [number, number, number] {
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;visibility:hidden;background:hsl(var(--background))'
    document.body.append(probe)
    const [r, g, b] = (getComputedStyle(probe).backgroundColor.match(/[\d.]+/g) ?? ['229', '36', '43']).map(Number)
    probe.remove()
    return [r / 255, g / 255, b / 255]
}

async function letBanOut(from: SwitchFrom, patience: Patience) {
    const root = document.documentElement
    const untrack = trackPointer(() => {})
    try {
        const page = await Promise.race([prepare().then(() => capturePage()), patience.over])
        patience.stop()
        const at = from.at ?? { x: page.width / 2, y: page.height / 2 }
        await burst({
            page,
            from: at,
            pointer: lastPointer,
            onCovered: async () => {
                // Under the canvas: his page, with its words held back
                root.classList.add('ban-arriving')
                await changeOver('ban')
                const mug = document.querySelector<HTMLElement>('.ban-mug')
                const box = mug?.getBoundingClientRect()
                return {
                    // It is on at an angle, but its middle is its middle
                    x: box?.width ? box.left + box.width / 2 : page.width / 2,
                    y: box?.width ? box.top + box.height / 2 : page.height / 2,
                    width: mug?.offsetWidth || Math.min(page.height * 0.92, page.width),
                    tilt: mug ? (parseFloat(getComputedStyle(mug).rotate) || 0) * (Math.PI / 180) : 0,
                    red: pageColour()
                }
            }
        })
    } finally {
        untrack()
        // Skipped early, or it broke half-way: he is out either way
        if (getPersona() !== 'ban' && root.classList.contains('ban-arriving')) setPersona('ban')
        if (root.classList.contains('ban-arriving')) {
            root.classList.replace('ban-arriving', 'ban-landed')
            setTimeout(() => root.classList.remove('ban-landed'), 1600)
            document.querySelector<HTMLElement>('[data-ban-now]')?.focus({ preventScroll: true })
        }
    }
}

async function putBanBack(from: SwitchFrom, patience: Patience) {
    const saucer = from.saucer
    // The one on the page is the one that flies: it leaves a gap, not a copy
    const box = saucer?.getBoundingClientRect()
    if (saucer) saucer.style.visibility = 'hidden'
    try {
        const page = await Promise.race([capturePage(), patience.over])
        patience.stop()
        await slurp({
            page,
            parked: box?.width
                ? {
                      x: box.left + box.width / 2,
                      y: box.top + box.height / 2,
                      width: saucer!.offsetWidth,
                      tilt: (parseFloat(getComputedStyle(saucer!).rotate) || 0) * (Math.PI / 180)
                  }
                : null,
            onCovered: () => void changeOver('alen')
        })
    } finally {
        if (saucer) saucer.style.visibility = ''
        // The button they pressed has gone; this one is in its place
        if (saucer) document.querySelector<HTMLElement>('.ban-peel')?.focus({ preventScroll: true })
    }
}

/** Runs the whole thing. Rejects if this browser can't, having changed nothing. */
export async function takeover(to: Persona, from: SwitchFrom, patience: Patience) {
    await (to === 'ban' ? letBanOut(from, patience) : putBanBack(from, patience))
    // Skipped before the page underneath had been switched
    if (getPersona() !== to) setPersona(to)
}
