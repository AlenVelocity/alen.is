'use client'

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { MotionConfig } from 'framer-motion'
import { FiMoon, FiSun } from 'react-icons/fi'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'
import { Toaster } from '@/components/ui/sonner'
import { posthog } from '@/components/posthog-provider'
import { CommandBar, openCommandBar } from '@/components/ui/command-bar'
import { DrownTrigger } from '@/components/ui/drown-trigger'
import { Lettering } from '@/components/sticker/lettering'
import { Persona, OnlyBan } from '@/components/persona'
import { usePersona } from '@/hooks/use-persona'
import { getPersona, PERSONA_EVENT, switchPersona } from '@/lib/persona'
import { isMinimalMotion } from '@/lib/motion-pref'
import { GO_EVENT } from '@/lib/go'
import { ART_CREDITS } from '@/data/art-credits'
import { ArtistNames } from '@/components/artist-names'
import { MarkerLine } from '@/components/marker-line'
import { isGuessPath } from '@/lib/slug'
import { useCrumbWord } from '@/lib/crumb-word'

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

/** The three pages a stranger came for. Everything else is in the command bar, and on a phone so are these. */
const NAV_ITEMS = [
    { href: '/working', label: 'working', ban: 'record' },
    { href: '/building', label: 'building', ban: 'schemes' },
    { href: '/writing', label: 'writing', ban: 'statements' }
]

/** Path words that only join the sentence up ("listening to ...", "writing about ...") */
const SKIP_SEGMENTS = new Set(['to', 'about'])

function readable(part: string) {
    try {
        return decodeURIComponent(part)
    } catch {
        // A broken escape in the address: show it as it was typed
        return part
    }
}

const noSubscribe = () => () => {}

/**
 * The 404 page is built once, for /_not-found, so the nav it was built with
 * has no crumbs. While React takes over that page, it renders none either;
 * straight after, it shows the address that was asked for.
 */
function useCrumbsReady(path: string) {
    return useSyncExternalStore(
        noSubscribe,
        () => true,
        () =>
            typeof document === 'undefined' ? path !== '/_not-found' : document.querySelector('[data-crumbs]') !== null
    )
}

/**
 * The end of the address on a phone: a word on a marker line, or on the front
 * page just the line, since nothing is filled in yet. It's the same blank the
 * command bar has, so pressing it opens that. It is the only menu a phone gets.
 */
function Blank({ word }: { word?: string }) {
    return (
        <button
            type="button"
            onClick={() => openCommandBar({ browse: true })}
            aria-haspopup="dialog"
            aria-current={word ? 'page' : undefined}
            aria-label={word ? `${word}, pick another page` : 'Finish the sentence: alen is …'}
            className={cn(
                'grid h-11 grid-cols-[minmax(0,1fr)] content-center justify-items-start text-foreground transition-transform duration-150 active:scale-95 sm:hidden',
                // A blog post's address is longer than the row: it gets cut short, never to nothing
                word && word.length > 12 ? 'min-w-[5.5rem]' : 'min-w-11 shrink-0'
            )}
        >
            <span className={cn('relative max-w-full', !word && 'h-[1.5em] w-20')}>
                <span className="block truncate">{word}</span>
                {/* The key draws it again for each new word */}
                <MarkerLine key={word} />
            </span>
        </button>
    )
}

/**
 * The nav reads like the address: "alen.is / cool", "alen.is / playing /
 * hades-ii". Each step but the last goes back up. A phone has this on every
 * page; from 640px the front page and the main three have the links instead.
 */
function Crumbs({ path, className }: { path: string; className?: string }) {
    const ref = useRef<HTMLDivElement>(null)
    const ready = useCrumbsReady(path)
    // An address that isn't a page is never printed as typed (it might be an
    // insult): the page says which word it showed, and until then it's "…?"
    const guess = isGuessPath(path)
    const guessWord = useCrumbWord(path)
    const parts = path.split('/').filter(Boolean)
    const crumbs = parts
        .map((part, i) => ({
            href: '/' + parts.slice(0, i + 1).join('/'),
            label: guess ? (guessWord ?? '…?') : readable(part)
        }))
        .filter((crumb, i) => i === 0 || !SKIP_SEGMENTS.has(parts[i].toLowerCase()))

    // A long address scrolls sideways; keep the page you're on in view, and
    // fade the start out instead of cutting a letter in half
    const markCut = () => ref.current?.toggleAttribute('data-cut', ref.current.scrollLeft > 2)
    useEffect(() => {
        const el = ref.current
        if (!el) return
        // Measured again when the font arrives or Ban's button takes some of the row
        const sizes = new ResizeObserver(() => {
            el.scrollLeft = el.scrollWidth
            markCut()
        })
        sizes.observe(el)
        if (el.lastElementChild) sizes.observe(el.lastElementChild)
        return () => sizes.disconnect()
    }, [path, ready])

    if (!ready) return <div className={cn('mr-auto', className)} />

    const slash = (
        <span className="text-accent/70" aria-hidden="true">
            /
        </span>
    )

    return (
        <div
            ref={ref}
            data-crumbs
            onScroll={markCut}
            className={cn(
                'no-scrollbar mr-auto flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap pl-1 text-[0.95rem] font-semibold data-[cut]:[mask-image:linear-gradient(to_right,transparent,black_1.5rem)]',
                className
            )}
        >
            {crumbs.length === 0 && (
                <>
                    {slash}
                    <Blank />
                </>
            )}
            {crumbs.map((crumb, i) => {
                const last = i === crumbs.length - 1
                return (
                    <React.Fragment key={crumb.href}>
                        {slash}
                        {last ? (
                            <>
                                <span aria-current="page" className="text-foreground max-sm:hidden">
                                    {crumb.label}
                                </span>
                                <Blank word={crumb.label} />
                            </>
                        ) : (
                            <Link
                                href={crumb.href}
                                className="text-muted-foreground transition-colors hover:text-foreground"
                            >
                                {crumb.label}
                            </Link>
                        )}
                    </React.Fragment>
                )
            })}
        </div>
    )
}

function Navigation() {
    const pathname = usePathname()
    const { resolvedTheme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    /** Ban has just turned the lights back off, and says so where the label was */
    const [refused, setRefused] = useState(false)
    const offAgain = useRef<ReturnType<typeof setTimeout>>(undefined)
    const current = pathname === '/' ? '/' : pathname.replace(/\/$/, '')

    useEffect(() => {
        setMounted(true)
        return () => clearTimeout(offAgain.current)
    }, [])

    const setLights = (next: 'light' | 'dark') => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (!document.startViewTransition || reduce) setTheme(next)
        else document.startViewTransition(() => flushSync(() => setTheme(next)))
    }

    const toggleTheme = () => {
        const next = resolvedTheme === 'dark' ? 'light' : 'dark'
        clearTimeout(offAgain.current)
        setRefused(false)
        setLights(next)
        posthog.capture('theme_toggle', { theme: next })
        if (next !== 'light' || !banRefuses()) return
        offAgain.current = setTimeout(() => {
            // Alen may have been let back in while the lights were on
            if (getPersona() !== 'ban') return
            setLights('dark')
            setRefused(true)
            offAgain.current = setTimeout(() => setRefused(false), 1500)
        }, 800)
    }

    const dark = mounted && resolvedTheme === 'dark'
    // Home and the three main pages get the links; everywhere else, and on a phone, the address
    const onMainPage =
        current === '/' || NAV_ITEMS.some((item) => current === item.href || current.startsWith(item.href + '/'))

    return (
        <header className="relative z-30">
            <nav className="sheet flex items-center gap-1 sm:gap-2 h-[var(--navbar-height)]" aria-label="Main">
                <Link
                    href="/"
                    className={cn(
                        'nav-mark flex shrink-0 items-center -ml-1 px-1 py-1 text-[1.35rem] sm:text-[1.5rem] transition-transform duration-200 ease-[var(--ease-slap)] hover:-rotate-2 hover:scale-[1.04] active:scale-95',
                        onMainPage && 'sm:mr-auto'
                    )}
                    aria-label="alen.is, home"
                >
                    <Lettering alen="alen.is" ban="ban.is" />
                </Link>
                <Crumbs path={current} className={onMainPage ? 'sm:hidden' : undefined} />

                {onMainPage &&
                    NAV_ITEMS.map((item) => {
                        const active = current === item.href || current.startsWith(item.href + '/')
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'relative px-2.5 py-2 text-[0.95rem] font-semibold transition-colors duration-150 max-sm:hidden',
                                    active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                                )}
                            >
                                <span className="relative">
                                    <Persona alen={item.label} ban={item.ban} />
                                    {active && <MarkerLine />}
                                </span>
                            </Link>
                        )
                    })}

                <button
                    onClick={toggleTheme}
                    className={cn(
                        'hand shrink-0 max-sm:grid max-sm:h-11 max-sm:w-11 max-sm:place-items-center max-sm:-mr-3 ban:max-sm:mr-0 sm:ml-2 sm:px-2 sm:py-2 text-[1rem] !text-muted-foreground hover:!text-foreground transition-[color,opacity] duration-150 whitespace-nowrap',
                        !mounted && 'opacity-0'
                    )}
                    aria-label={dark ? 'Turn the lights on (light theme)' : 'Turn the lights off (dark theme)'}
                >
                    {/* A phone has no room for the words: a moon or a sun */}
                    <span className="grid place-items-center w-6 h-6 sm:hidden" aria-hidden="true">
                        {refused ? (
                            'no.'
                        ) : dark ? (
                            <FiSun className="w-[1.05rem] h-[1.05rem]" />
                        ) : (
                            <FiMoon className="w-[1.05rem] h-[1.05rem]" />
                        )}
                    </span>
                    {/* Stacked so the button is as wide as the longer label and never nudges the nav */}
                    <span className="inline-grid max-sm:hidden">
                        <span className="col-start-1 row-start-1 invisible" aria-hidden="true">
                            lights off
                        </span>
                        <span className="col-start-1 row-start-1">
                            {refused ? 'no.' : dark ? 'lights on' : 'lights off'}
                        </span>
                    </span>
                </button>
                <span className="sr-only" role="status">
                    {refused && 'Ban turned the lights back off. Press again and they stay on.'}
                </span>

                <OnlyBan>
                    <button
                        onClick={() => {
                            switchPersona('alen')
                            posthog.capture('persona_switch', { to: 'alen', from: 'nav' })
                        }}
                        className="max-sm:-mr-2 max-sm:py-3 px-2 py-2 text-[0.8rem] font-bold uppercase tracking-wider text-accent hover:text-foreground transition-colors"
                        title="let alen back in"
                    >
                        alen
                    </button>
                </OnlyBan>

                <button
                    onClick={() => openCommandBar()}
                    className="group ml-0.5 p-1.5 transition-transform duration-150 active:scale-90 max-sm:hidden"
                    aria-label="Finish the sentence: alen is …"
                    aria-keyshortcuts="/"
                    title="alen is …"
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
            if (path === '/ban' || path === '/drowning') return
            const wanted = document.title.replace(from, to)
            if (wanted !== document.title) document.title = wanted
        }
        fix()
        const observer = new MutationObserver(fix)
        observer.observe(document.head, { childList: true, subtree: true, characterData: true })
        return () => observer.disconnect()
    }, [persona])
}

/** What the lights were before Ban turned them off */
const LIGHTS_KEY = 'alen-lights'

/**
 * Ban turns the lights off when he gets out, and whoever puts him back gets
 * them the way they were. The button still works while he is in: if they're
 * back on by the time he goes, they're left alone.
 */
function useBanLights() {
    const { theme, resolvedTheme, setTheme } = useTheme()
    useEffect(() => {
        const onSwitch = () => {
            try {
                if (getPersona() === 'ban') {
                    if (resolvedTheme === 'dark') return
                    localStorage.setItem(LIGHTS_KEY, theme ?? 'system')
                    setTheme('dark')
                    return
                }
                const before = localStorage.getItem(LIGHTS_KEY)
                localStorage.removeItem(LIGHTS_KEY)
                if (before && resolvedTheme === 'dark') setTheme(before)
            } catch {
                // No storage: he'd have no way to give them back, so he leaves them alone
            }
        }
        window.addEventListener(PERSONA_EVENT, onSwitch)
        return () => window.removeEventListener(PERSONA_EVENT, onSwitch)
    }, [theme, resolvedTheme, setTheme])
}

const REFUSED_KEY = 'alen-lights-refused'

/**
 * Turn the lights back on while Ban is in and he turns them off again. Once
 * per tab: anyone who asks twice needs them, and gets them. Never with
 * reduced motion, where it would only look broken.
 */
function banRefuses() {
    if (getPersona() !== 'ban' || isMinimalMotion()) return false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    try {
        if (sessionStorage.getItem(REFUSED_KEY)) return false
        sessionStorage.setItem(REFUSED_KEY, '1')
        return true
    } catch {
        return false
    }
}

/** Leave Ban alone in a tab and the tab says so */
function useBanWaits() {
    useEffect(() => {
        let title = ''
        const onChange = () => {
            if (document.hidden && getPersona() === 'ban') {
                title = document.title
                document.title = 'I can wait.'
            } else if (title) {
                document.title = title
                title = ''
            }
        }
        document.addEventListener('visibilitychange', onChange)
        return () => document.removeEventListener('visibilitychange', onChange)
    }, [])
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
            <div className="space-y-1.5 border-t border-dashed pt-6 text-sm text-muted-foreground">
                <p>
                    <Persona alen={`© ${year} alen yohannan`} ban={`© ${year} ban. all rights seized.`} />
                </p>
                {/* Same names and links for both of them: Ban only adds what he did */}
                <p className="text-pretty max-sm:leading-7">
                    <ArtistNames artists={ART_CREDITS.alien} /> drew <Persona alen="me" ban="him" /> as an alien.{' '}
                    <ArtistNames artists={ART_CREDITS.logo} /> drew the logo.
                    <OnlyBan> i only fixed the eyebrows.</OnlyBan>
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
    useBanLights()
    useBanWaits()
    // The adjective pages fill the screen under the nav (see (adjectives)/layout.tsx): no footer
    // alen.is/<anything that isn't a page> is one of them too
    const onStage = STAGE_ROUTES.some((r) => pathname === r || pathname.startsWith(r + '/')) || isGuessPath(pathname)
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
