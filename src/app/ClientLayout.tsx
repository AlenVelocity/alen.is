'use client'

import React, { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Toaster } from '@/components/ui/sonner'
import { useTheme } from 'next-themes'
import { FiArrowUp } from 'react-icons/fi'
import { motion, AnimatePresence, MotionConfig } from 'framer-motion'
import { posthog } from '@/components/posthog-provider'
import { ReadingLamp } from '@/components/ui/reading-lamp'
import { Saucer } from '@/components/ui/saucer'
import { CommandBar, openCommandBar } from '@/components/ui/command-bar'
import { UfoAbduction } from '@/components/ui/ufo-abduction'
import { DrownTrigger } from '@/components/ui/drown-trigger'
import { CurrentCrumb } from '@/components/ui/typed-crumb'
import { Persona, OnlyAlen, OnlyBan } from '@/components/persona'
import { usePersona } from '@/hooks/use-persona'
import { switchPersona } from '@/lib/persona'

// NAV ITEMS. `ban` is what the same link is called while Ban is in.
const NAV_ITEMS = [
    { href: '/', label: 'alen.is', ban: 'ban.is' },
    { href: '/working', label: 'exp', ban: 'record' },
    { href: '/building', label: 'projects', ban: 'schemes' }
]

function humanize(slug: string) {
    return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

const SKIP_SEGMENTS = new Set(['to'])

function getBreadcrumbs(currentPath: string) {
    if (currentPath === '/') return []
    const parts = currentPath.split('/').filter(Boolean)
    const breadcrumbs = [{ href: '/', label: 'alen.is', page: true }]
    let href = ''
    for (let i = 0; i < parts.length; i++) {
        href += '/' + parts[i]
        if (SKIP_SEGMENTS.has(parts[i].toLowerCase())) continue
        const navMatch = NAV_ITEMS.find((nav) => nav.href.replace(/^\/|\/$/, '') === parts[i].replace(/^\/|\/$/, ''))
        let label
        if (navMatch && navMatch.label !== 'alen.is') {
            label = navMatch.label
        } else {
            label = decodeURIComponent(parts[i])
        }
        // Only the first level is a page of its own. Deeper words on the way to a
        // page (`about` in /writing/about/x, the artist in /listening/to/x/y)
        // are part of the sentence and lead nowhere, so they are not links
        breadcrumbs.push({ href, label, page: i === 0 || i === parts.length - 1 })
    }
    return breadcrumbs
}

function Navigation() {
    const pathname = usePathname()
    const { resolvedTheme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)
    const [scrolled, setScrolled] = useState(false)

    const currentPath = pathname === '/' ? '/' : pathname.replace(/\/$/, '')
    const isMainNav = NAV_ITEMS.some((item) => item.href === currentPath)
    const breadcrumbs = getBreadcrumbs(currentPath)

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        // setScrolled bails out when the value is unchanged, so this only re-renders at the threshold
        const handleScroll = () => setScrolled(window.scrollY > 50)
        handleScroll() // a restored scroll position shouldn't start with the full nav
        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    const toggleTheme = () => {
        const newTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (!document.startViewTransition || reduceMotion) {
            setTheme(newTheme)
        } else {
            // next-themes applies the class in an effect; flushSync makes it land inside
            // the callback, otherwise the "new" snapshot is taken before anything changed
            document.startViewTransition(() => flushSync(() => setTheme(newTheme)))
        }
        posthog.capture('theme_toggle', { theme: newTheme })
    }

    // An explicit `behavior` beats the reduced-motion rule in globals.css, so ask here
    const scrollToTop = () =>
        window.scrollTo({
            top: 0,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        })

    return (
        // A matte bar across the top, ruled underneath. Nothing blurred, nothing
        // floating: the page slides under a solid thing. Ban's is the same bar
        // with his own names for the pages stuck over Alen's on red label tape
        // (.nav-name, under LABEL TAPE in styles/ban.css).
        <header className="site-nav fixed top-0 inset-x-0 z-50">
            <div className="mx-auto flex h-[var(--navbar-height)] max-w-3xl items-center gap-2 px-4">
                {isMainNav ? (
                    <nav aria-label="Main" className="flex min-w-0 items-center gap-5 max-sm:gap-4 ban:max-sm:gap-2.5">
                        {NAV_ITEMS.map((item) => {
                            const isActive = currentPath === item.href
                            const isHome = item.href === '/'
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={isActive ? 'page' : undefined}
                                    className={cn(
                                        'nav-link relative flex h-[var(--navbar-height)] items-center gap-2 text-[0.9rem] whitespace-nowrap transition-colors duration-150',
                                        isHome ? 'font-semibold text-foreground' : 'font-medium',
                                        isActive
                                            ? 'text-foreground'
                                            : !isHome && 'text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    {/* His ship, small, parked by the name */}
                                    {isHome && (
                                        <OnlyAlen>
                                            <Saucer className="w-6 text-accent" />
                                        </OnlyAlen>
                                    )}
                                    <span className="nav-name">
                                        <Persona alen={item.label} ban={item.ban} />
                                    </span>
                                    {/* The page you are on is underlined on the bar's own rule. One
                                        line shared by all three links (layoutId), so it slides to
                                        the new one instead of blinking in place. Ban's is heavier
                                        and grey: the tape is already red. */}
                                    {isActive && (
                                        <motion.span
                                            layoutId="nav-underline"
                                            className="absolute inset-x-0 -bottom-px h-0.5 bg-accent ban:h-[3px] ban:bg-foreground"
                                            transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                                            aria-hidden="true"
                                        />
                                    )}
                                </Link>
                            )
                        })}
                    </nav>
                ) : (
                    // Home is always in view and the current page keeps what room is left
                    // (it ends in an ellipsis when it has to). On a phone the pages in
                    // between fold into one "…" so home is never pushed off the bar
                    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[0.9rem]">
                        {breadcrumbs.map((crumb, i) => {
                            const isLast = i === breadcrumbs.length - 1
                            const isMiddle = i !== 0 && !isLast
                            return (
                                <React.Fragment key={crumb.href}>
                                    {i === 1 && breadcrumbs.length > 2 && (
                                        <span className="shrink-0 text-muted-foreground sm:hidden" aria-hidden="true">
                                            <span className="text-accent/80">/</span> …
                                        </span>
                                    )}
                                    {i !== 0 && (
                                        <span className={cn('shrink-0 text-accent/80', isMiddle && 'hidden sm:inline')}>
                                            /
                                        </span>
                                    )}
                                    {!crumb.page ? (
                                        <span className="hidden shrink-0 whitespace-nowrap text-muted-foreground sm:inline">
                                            {crumb.label}
                                        </span>
                                    ) : !isLast ? (
                                        <Link
                                            href={crumb.href}
                                            className={cn(
                                                'nav-link h-[var(--navbar-height)] shrink-0 items-center gap-2 whitespace-nowrap text-muted-foreground hover:text-foreground transition-colors duration-150',
                                                i === 0 ? 'flex font-semibold text-foreground' : 'hidden sm:flex'
                                            )}
                                        >
                                            {i === 0 ? (
                                                <>
                                                    <OnlyAlen>
                                                        <Saucer className="w-6 text-accent" />
                                                    </OnlyAlen>
                                                    <span className="nav-name">
                                                        <Persona alen={crumb.label} ban="ban.is" />
                                                    </span>
                                                </>
                                            ) : (
                                                crumb.label
                                            )}
                                        </Link>
                                    ) : (
                                        <CurrentCrumb text={crumb.label} className="min-w-0 truncate" />
                                    )}
                                </React.Fragment>
                            )
                        })}
                    </nav>
                )}

                <div className="ml-auto flex shrink-0 items-center gap-1">
                    {/* Only once the page has been scrolled, so it answers something the visitor did */}
                    <AnimatePresence initial={false}>
                        {scrolled && (
                            <motion.button
                                key="scroll-top"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.15 }}
                                onClick={scrollToTop}
                                className="grid h-9 w-8 place-items-center text-muted-foreground hover:text-foreground transition-[color,scale] duration-150 ease-out active:[scale:0.94]"
                                aria-label="Scroll to top"
                            >
                                <FiArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </motion.button>
                        )}
                    </AnimatePresence>

                    {/* Only while Ban is in: the way back. Nothing in the nav leads to him. */}
                    <OnlyBan>
                        <button
                            onClick={() => {
                                switchPersona('alen')
                                posthog.capture('persona_switch', { to: 'alen', from: 'nav' })
                            }}
                            className="nav-back-alen h-9 px-2 ban:max-sm:px-1 text-[0.9rem] text-muted-foreground hover:text-foreground transition-[color,scale] duration-150 ease-out active:[scale:0.96] whitespace-nowrap"
                            aria-label="Switch back to Alen"
                            title="Let Alen back in"
                        >
                            <span className="nav-back-tag">alen</span>
                        </button>
                    </OnlyBan>

                    {/* Theme toggle, as a word. Both words are in the box, stacked, so it is
                        as wide as the wider one and never nudges what is beside it. */}
                    <button
                        onClick={toggleTheme}
                        className={cn(
                            'h-9 px-2 text-[0.9rem] text-muted-foreground hover:text-foreground transition-[color,scale] duration-150 ease-out active:[scale:0.96] whitespace-nowrap',
                            !mounted && 'opacity-0 pointer-events-none'
                        )}
                        aria-label="Toggle theme"
                    >
                        {/* Gated on `mounted`: the server cannot know the theme, and a label
                            that differs on the first client render fails hydration and
                            makes React rebuild the whole document */}
                        <span className="inline-grid text-center">
                            <span className="col-start-1 row-start-1 invisible" aria-hidden="true">
                                light
                            </span>
                            <span className="col-start-1 row-start-1">
                                {mounted && resolvedTheme === 'light' ? 'dark' : 'light'}
                            </span>
                        </span>
                    </button>

                    {/* Command bar trigger: the "alen.is/…" warp drive (also opens with / or Ctrl+K) */}
                    <button
                        onClick={openCommandBar}
                        className="group/key grid h-9 w-8 place-items-center transition-[scale] duration-150 ease-out active:[scale:0.94]"
                        aria-label="Open site navigator (press / or Ctrl+K)"
                        title="alen.is/… (press / to open)"
                    >
                        {/* Drawn as the key you press to open it */}
                        <kbd className="grid place-items-center w-6 h-6 rounded-md border border-border text-[0.72rem] leading-none font-data text-muted-foreground group-hover/key:text-foreground group-hover/key:border-muted-foreground/60 transition-colors duration-150">
                            /
                        </kbd>
                    </button>
                </div>
            </div>
        </header>
    )
}

/**
 * The tab title follows whoever is in: "Alen is working" becomes "Ban is working".
 * Not on /ban, where "Alen is Ban" is the claim the page is about, and only
 * becomes true once Ban is in. "Ban is Ban" would answer nothing.
 */
function usePersonaTitle(persona: 'alen' | 'ban') {
    useEffect(() => {
        const [from, to] = persona === 'ban' ? [/\bAlen\b/g, 'Ban'] : [/\bBan\b/g, 'Alen']
        const fix = () => {
            const path = window.location.pathname.replace(/\/$/, '')
            // Nor on /drowning: that claim stays Alen's. Ban doesn't drown, and
            // "Ban is drowning" in the tab would say he does.
            if (persona === 'ban' && (path === '/ban' || path === '/drowning')) return
            const wanted = document.title.replace(from, to)
            if (wanted !== document.title) document.title = wanted
        }
        fix()
        // Next rewrites <title> on every navigation, so keep correcting it
        const observer = new MutationObserver(fix)
        observer.observe(document.head, { childList: true, subtree: true, characterData: true })
        return () => observer.disconnect()
    }, [persona])
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const persona = usePersona()
    usePersonaTitle(persona)
    const showNavbar = !pathname.startsWith('/lost')
    const showFooter = pathname === '/' || pathname.startsWith('/working') || pathname.startsWith('/building')

    return (
        // reducedMotion="user": framer-motion drops transform/layout animation for visitors
        // who ask for reduced motion (the CSS side of that lives in globals.css)
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen flex flex-col">
                <ReadingLamp />
                <CommandBar />
                <UfoAbduction />
                <DrownTrigger />
                {showNavbar && <Navigation />}
                {/* overflow-x-clip: the home page's saucer hangs past the column, and Ban's
                    sheets are pasted on a little crooked, so a corner can poke out. Either
                    would give a phone a sideways scroll. `clip` and not `hidden`, which
                    would make main a scroll container. */}
                <main className={cn('flex-1 relative z-10 overflow-x-clip', showNavbar && 'pt-[var(--navbar-height)]')}>
                    {children}
                </main>
                {showFooter && (
                    <footer className="relative z-10 border-t border-border py-8">
                        <div className="container max-w-3xl">
                            <p className="text-sm text-muted-foreground">
                                <Persona
                                    alen={`© ${new Date().getFullYear()} alen yohannan`}
                                    ban={`© ${new Date().getFullYear()} Ban. All rights seized.`}
                                />
                            </p>
                        </div>
                    </footer>
                )}
                <Toaster position="top-right" />
            </div>
        </MotionConfig>
    )
}
