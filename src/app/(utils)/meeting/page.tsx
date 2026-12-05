'use client'

import { ExternalMark } from '@/components/ui/external-mark'
import Cal, { getCalApi } from '@calcom/embed-react'
import { useEffect } from 'react'
import { useTheme } from 'next-themes'
import { PageTransition } from '@/components/ui/page-transition'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'
import { usePersona } from '@/hooks/use-persona'

const CAL_LINK = 'xlxnyx/20-min'
// The embed and every instruction sent to it have to name the same namespace,
// or the instruction goes to a default embed that is not on the page
const CAL_NAMESPACE = '20-min-meeting'

type Hsl = [h: number, s: number, l: number]

/**
 * Cal's own colour variables, and the token of ours each one takes. They go
 * across into the iframe so the calendar is drawn in the page's palette: its
 * ground is the page's ground, its lines are the page's hairlines, and its one
 * colour is whoever's accent is in. The third value darkens a token a little,
 * for Cal's hover shade of its own buttons.
 */
const CAL_TOKENS: [calName: string, token: string, shade?: number][] = [
    ['cal-brand', '--accent'],
    ['cal-brand-emphasis', '--accent', 0.86],
    ['cal-brand-text', '--accent-foreground'],
    ['cal-bg', '--background'],
    ['cal-bg-muted', '--card'],
    ['cal-bg-subtle', '--muted'],
    ['cal-bg-emphasis', '--border'],
    ['cal-bg-inverted', '--foreground'],
    ['cal-border', '--border'],
    ['cal-border-subtle', '--border'],
    ['cal-border-muted', '--border'],
    ['cal-border-booker', '--border'],
    ['cal-border-emphasis', '--muted-foreground'],
    ['cal-text', '--foreground'],
    ['cal-text-emphasis', '--foreground'],
    ['cal-text-subtle', '--muted-foreground'],
    ['cal-text-muted', '--muted-foreground'],
    ['cal-text-inverted', '--background']
]

/** A colour token off <html>. globals.css stores them as "152 100% 50%". */
function readToken(name: string): Hsl | null {
    const parts = getComputedStyle(document.documentElement)
        .getPropertyValue(name)
        .trim()
        .split(/\s+/)
        .map((part) => parseFloat(part))
    if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN)) return null
    return [parts[0], parts[1], parts[2]]
}

/** The same colour as "#00ff88". It crosses into Cal's iframe, where the site's variables do not exist. */
function toHex([h, s, l]: Hsl): string {
    const light = l / 100
    const a = (s / 100) * Math.min(light, 1 - light)
    const channel = (n: number) => {
        const k = (n + h / 30) % 12
        const value = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
        return Math.round(value * 255)
            .toString(16)
            .padStart(2, '0')
    }
    return `#${channel(0)}${channel(8)}${channel(4)}`
}

export default function MeetingPage() {
    // resolvedTheme, not theme: with theme="system" the latter never equals 'dark'.
    // It is undefined until the client knows, and the embed waits for it, so the
    // calendar never loads in the wrong theme and then flips.
    const { resolvedTheme } = useTheme()
    const theme = resolvedTheme === 'dark' ? 'dark' : resolvedTheme === 'light' ? 'light' : null
    const persona = usePersona()

    // Light or dark, and whose palette: sent again whenever either changes, so
    // the calendar is green on near-black for Alen and red on grey for Ban
    // without a reload
    useEffect(() => {
        if (!theme) return
        let stale = false
        ;(async function () {
            const cal = await getCalApi({ namespace: CAL_NAMESPACE })
            if (stale) return
            // Read after the await: by then the theme class and the persona attribute are on <html>
            const vars: Record<string, string> = {}
            for (const [calName, token, shade] of CAL_TOKENS) {
                const value = readToken(token)
                if (!value) continue
                const [h, s, l] = value
                vars[calName] = toHex(shade ? [h, s, l * shade] : value)
            }
            cal('ui', {
                theme,
                hideEventTypeDetails: false,
                layout: 'month_view',
                cssVarsPerTheme: { light: vars, dark: vars }
            })
        })()
        return () => {
            stale = true
        }
    }, [theme, persona])

    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl pt-10 md:pt-14 px-4">
                <PageHeader eyebrow="the formal route" title="Meeting" banTitle="A word">
                    <p className="text-sm text-muted-foreground mb-3">
                        <Persona alen="Pick a time and I'll be on the call." ban="You're coming. Pick a time." />
                    </p>
                    {/* The same calendar without the embed, for when a blocker eats the iframe */}
                    <a
                        href={`https://cal.com/${CAL_LINK}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        // py-3 -my-3: a thumb-sized target that takes no more room than the words
                        className="inline-flex items-center gap-1.5 py-3 -my-3 text-sm text-muted-foreground hover:text-accent active:text-accent transition-colors duration-150"
                    >
                        open it on cal.com
                        <ExternalMark />
                        <span className="sr-only">(opens in a new tab)</span>
                    </a>
                </PageHeader>
            </div>

            {/* Wider than the text column: the month view wants the room. The height is
                held open before the embed arrives, and it grows with what Cal puts in it. */}
            <div className="container max-w-4xl pb-10">
                <div className="min-h-[32rem]">
                    {theme && (
                        <Cal
                            namespace={CAL_NAMESPACE}
                            calLink={CAL_LINK}
                            style={{ width: '100%', minHeight: 'inherit' }}
                            config={{ layout: 'month_view', theme }}
                        />
                    )}
                </div>
            </div>
        </PageTransition>
    )
}
