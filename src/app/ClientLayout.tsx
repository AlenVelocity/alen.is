'use client'

import React, { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { MotionConfig } from 'framer-motion'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import { Toaster } from '@/components/ui/sonner'
import { posthog } from '@/components/posthog-provider'
import { CommandBar, openCommandBar } from '@/components/ui/command-bar'
import { DrownTrigger } from '@/components/ui/drown-trigger'
import { Persona, OnlyBan } from '@/components/persona'
import { usePersona } from '@/hooks/use-persona'
import { switchPersona } from '@/lib/persona'
import { GO_EVENT } from '@/lib/go'

// The three pages a stranger came for. Everything else is in the command bar.
/** The adjective pages, whose layout is a fixed stage under the nav */
const STAGE_ROUTES = [
    '/cool',
    '/bi',
    '/human',
    '/definitely-human',
    '/alien',
    '/thinking',
    '/angry',
    '/mad',
    '/evil',
    '/ban',
    '/gay',
    '/pan',
    '/straight'
]

/** `wide` drops out on the narrowest phones; `crowded` drops out below 380px, and below 400px while Ban's extra button is in the nav; `last` goes too below 380px for Ban (his type runs wider) */
const NAV_ITEMS: { href: string; label: string; ban: string; wide?: boolean; crowded?: boolean; last?: boolean }[] = [
    { href: '/working', label: 'working', ban: 'record', last: true },
    { href: '/building', label: 'building', ban: 'schemes', crowded: true },
    { href: '/writing', label: 'writing', ban: 'statements', wide: true }
]

/** A marker stroke under the page you're on, drawn once when you arrive */
function Underline() {
    return (
        <svg
            className="nav-underline absolute left-0 right-0 -bottom-1 w-full h-[7px] overflow-visible"
            viewBox="0 0 100 8"
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <path d="M2 5 C 22 2, 48 7, 70 4 S 92 3, 98 5" pathLength={1} />
        </svg>
    )
}

function Navigation() {
    const pathname = usePathname()
    const { resolvedTheme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    const current = pathname === '/' ? '/' : pathname.replace(/\/$/, '')

    useEffect(() => setMounted(true), [])

    const toggleTheme = () => {
        const next = resolvedTheme === 'dark' ? 'light' : 'dark'
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (!document.startViewTransition || reduce) setTheme(next)
        else document.startViewTransition(() => flushSync(() => setTheme(next)))
        posthog.capture('theme_toggle', { theme: next })
    }

    const dark = mounted && resolvedTheme === 'dark'

    return (
        <header className="relative z-30">
            <nav className="sheet flex items-center gap-1 sm:gap-2 h-[var(--navbar-height)]" aria-label="Main">
                <Link
                    href="/"
                    className="nav-mark mr-auto -ml-1 px-1 py-1 text-[1.35rem] sm:text-[1.5rem] transition-transform duration-200 ease-[var(--ease-slap)] hover:-rotate-2 hover:scale-[1.04] active:scale-95"
                    aria-label="alen.is, home"
                >
                    <span className="lettering" data-as-face="alen">
                        <Persona alen="alen.is" ban="ban.is" />
                    </span>
                </Link>

                {NAV_ITEMS.map((item) => {
                    const active = current === item.href || current.startsWith(item.href + '/')
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'relative px-1.5 min-[400px]:px-2 sm:px-2.5 py-2 text-[0.95rem] font-semibold transition-colors duration-150',
                                item.wide && 'max-[400px]:hidden',
                                item.crowded && 'max-[380px]:hidden ban:max-[400px]:hidden',
                                item.last && 'ban:max-[380px]:hidden',
                                active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                            )}
                        >
                            <span className="relative">
                                <Persona alen={item.label} ban={item.ban} />
                                {active && <Underline />}
                            </span>
                        </Link>
                    )
                })}

                <button
                    onClick={toggleTheme}
                    className={cn(
                        'hand min-[400px]:ml-1 sm:ml-2 px-1.5 min-[400px]:px-2 py-2 text-[1rem] !text-muted-foreground hover:!text-foreground transition-[color,opacity] duration-150 whitespace-nowrap',
                        !mounted && 'opacity-0'
                    )}
                    aria-label={dark ? 'Turn the lights on (light theme)' : 'Turn the lights off (dark theme)'}
                >
                    {/* Stacked so the button is as wide as the longer label and never nudges the nav */}
                    <span className="inline-grid">
                        <span className="col-start-1 row-start-1 invisible" aria-hidden="true">
                            lights off
                        </span>
                        <span className="col-start-1 row-start-1">{dark ? 'lights on' : 'lights off'}</span>
                    </span>
                </button>

                <OnlyBan>
                    <button
                        onClick={() => {
                            switchPersona('alen')
                            posthog.capture('persona_switch', { to: 'alen', from: 'nav' })
                        }}
                        className="px-2 py-2 text-[0.8rem] font-bold uppercase tracking-wider text-accent hover:text-foreground transition-colors"
                        title="let alen back in"
                    >
                        alen
                    </button>
                </OnlyBan>

                <button
                    onClick={openCommandBar}
                    className="group ml-0.5 p-1.5 transition-transform duration-150 active:scale-90"
                    aria-label="Finish the sentence: alen is … (press /)"
                    title="alen is … (press /)"
                >
                    <kbd className="grid place-items-center w-7 h-7 rounded-lg ban:rounded-sm bg-card text-[0.85rem] font-bold text-muted-foreground group-hover:text-foreground shadow-[0_1px_0_1px_hsl(var(--border)),0_2px_4px_hsl(var(--foreground)/0.08)] transition-colors">
                        /
                    </kbd>
                </button>
            </nav>
        </header>
    )
}

/**
 * The tab title follows whoever is in: "Alen is working" becomes "Ban is
 * working". Not on /ban ("Alen is Ban" is that page's claim) or /drowning
 * (that claim stays Alen's).
 */
function usePersonaTitle(persona: 'alen' | 'ban') {
    useEffect(() => {
        const [from, to] = persona === 'ban' ? [/\bAlen\b/g, 'Ban'] : [/\bBan\b/g, 'Alen']
        const fix = () => {
            const path = window.location.pathname.replace(/\/$/, '')
            if (persona === 'ban' && (path === '/ban' || path === '/drowning')) return
            const wanted = document.title.replace(from, to)
            if (wanted !== document.title) document.title = wanted
        }
        fix()
        const observer = new MutationObserver(fix)
        observer.observe(document.head, { childList: true, subtree: true, characterData: true })
        return () => observer.disconnect()
    }, [persona])
}

/** Lets code without a router change page (see lib/go.ts) */
function useGoListener() {
    const router = useRouter()
    useEffect(() => {
        const onGo = (e: Event) => router.push((e as CustomEvent<string>).detail)
        window.addEventListener(GO_EVENT, onGo)
        return () => window.removeEventListener(GO_EVENT, onGo)
    }, [router])
}

function Footer() {
    const year = new Date().getFullYear()
    return (
        <footer className="sheet relative z-10 pt-16 pb-10">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-dashed pt-6 text-sm text-muted-foreground">
                <p>
                    <Persona alen={`© ${year} alen yohannan`} ban={`© ${year} ban. all rights seized.`} />
                </p>
                <p className="hand text-[0.95rem] max-sm:hidden">
                    <Persona alen="psst. the stickers come off." ban="don't touch my stickers." />
                </p>
            </div>
        </footer>
    )
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const persona = usePersona()
    usePersonaTitle(persona)
    useGoListener()
    // The adjective pages fill the screen under the nav (see (adjectives)/layout.tsx): no footer
    const onStage = STAGE_ROUTES.some((r) => pathname === r || pathname.startsWith(r + '/'))
    const bare = pathname.startsWith('/lost') || pathname.startsWith('/drowning') || pathname.startsWith('/management')

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen flex flex-col overflow-x-clip">
                <CommandBar />
                <DrownTrigger />
                {!bare && <Navigation />}
                <main className="flex-1 relative z-10">{children}</main>
                {!bare && !onStage && <Footer />}
                <Toaster position="top-right" />
            </div>
        </MotionConfig>
    )
}
