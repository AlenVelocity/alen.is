'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { SITE_ROUTES } from '@/lib/routes'
import { posthog } from '@/components/posthog-provider'
import { go } from '@/lib/go'
import { Persona } from '@/components/persona'
import { typedToPath } from '@/lib/slug'
import { MarkerLine } from '@/components/marker-line'

/**
 * "alen is …": the command bar. Every page on the site finishes that sentence,
 * so instead of a menu the visitor finishes it.
 *
 * The domain reads as a sentence ("alen is cool", "alen is coding"), so instead
 * of a conventional menu this bar lets visitors finish the sentence themselves:
 * summon it with `/` or Ctrl/⌘+K, type a suffix (with ghost autocomplete), and
 * warp to that context. Implements the WAI-ARIA combobox pattern: the input is
 * a combobox controlling a listbox, with aria-activedescendant tracking the
 * highlighted option so screen readers follow keyboard navigation.
 */

/** Custom event other components (e.g. the navbar trigger) dispatch to summon the bar */
export const OPEN_COMMAND_BAR_EVENT = 'alen:open-command-bar'

/**
 * `browse` is for whoever came for the list (the nav on a phone): on a
 * touchscreen the keyboard stays down, where it would cover half the pages,
 * until they press the blank. Everyone else lands in the blank, ready to type.
 */
export function openCommandBar({ browse = false }: { browse?: boolean } = {}) {
    if (typeof window !== 'undefined')
        window.dispatchEvent(new CustomEvent(OPEN_COMMAND_BAR_EVENT, { detail: { browse } }))
}

/** The page someone is on, as a row in the list. -1 when it isn't in it */
function currentRow() {
    const slug = window.location.pathname.split('/')[1]
    return SITE_ROUTES.findIndex((r) => r.slug === slug)
}

/** True when the keystroke originated inside an editable element, where `/` means typing, not summoning */
function isTypingTarget(el: EventTarget | null) {
    if (!(el instanceof HTMLElement)) return false
    return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable
}

/** A listed route, or the visitor's own typed guess (`mystery`) offered at the end of the list */
interface CommandResult {
    slug: string
    description: string
    /** The line while Ban is in */
    ban?: string
    group: string
    mystery?: boolean
}

export function CommandBar() {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [activeIndex, setActiveIndex] = useState(0)
    const [browsing, setBrowsing] = useState(false)
    const panelRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const restoreFocusRef = useRef<HTMLElement | null>(null)

    // Prefix matches rank above substring/description matches so ghost completion stays
    // intuitive. Whatever the visitor typed is always offered as a final "mystery" entry —
    // it might be a page, it might not; the list won't spoil which.
    const results = useMemo<CommandResult[]>(() => {
        const q = query.trim().toLowerCase()
        if (!q) return SITE_ROUTES
        const starts = SITE_ROUTES.filter((r) => r.slug.startsWith(q))
        const rest = SITE_ROUTES.filter(
            (r) => !r.slug.startsWith(q) && (r.slug.includes(q) || r.description.toLowerCase().includes(q))
        )
        const matches: CommandResult[] = [...starts, ...rest]
        if (!matches.some((r) => r.slug === q)) {
            matches.push({
                slug: q,
                description: 'could be a page, could be nothing. one way to find out',
                ban: 'go on, try it',
                group: '???',
                mystery: true
            })
        }
        return matches
    }, [query])

    // Ghost autocomplete: the untyped remainder of the best prefix match, accepted with Tab or →
    const ghost = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return ''
        const best = results[0]
        return best && best.slug.startsWith(q) ? best.slug.slice(q.length) : ''
    }, [query, results])

    const active = results[activeIndex]

    const close = useCallback(() => {
        setOpen(false)
        restoreFocusRef.current?.focus?.()
    }, [])

    // A listed page goes straight there. A typed guess goes through
    // typedToPath, so "sleepy?" or "a/b" still lands on one page: the
    // catch-all one, which decides what to say about it.
    const navigate = useCallback((slug: string) => {
        const href = SITE_ROUTES.some((r) => r.slug === slug) ? `/${slug}` : typedToPath(slug)
        if (!href) return
        setOpen(false)
        posthog.capture('command_bar_navigate', { slug })
        go(href)
    }, [])

    // Global summon shortcuts: `/`, Ctrl/⌘+K, and the custom event from the navbar trigger
    useEffect(() => {
        const summon = (browse = false) => {
            const byFinger = browse && window.matchMedia('(pointer: coarse)').matches
            restoreFocusRef.current = document.activeElement as HTMLElement | null
            setQuery('')
            setBrowsing(byFinger)
            // Typing starts on the first match; looking through starts where they are
            setActiveIndex(byFinger ? currentRow() : 0)
            setOpen(true)
        }
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault()
                if (open) close()
                else summon()
                return
            }
            if (e.key === '/' && !open && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)) {
                e.preventDefault()
                summon()
            }
        }
        const onSummonEvent = (e: Event) => summon((e as CustomEvent<{ browse: boolean }>).detail.browse)
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener(OPEN_COMMAND_BAR_EVENT, onSummonEvent)
        return () => {
            window.removeEventListener('keydown', onKeyDown)
            window.removeEventListener(OPEN_COMMAND_BAR_EVENT, onSummonEvent)
        }
    }, [open, close])

    // While open: focus the input (or the card, to keep a phone's keyboard down)
    // and lock body scroll behind the overlay
    useEffect(() => {
        if (!open) return
        if (browsing) panelRef.current?.focus({ preventScroll: true })
        else inputRef.current?.focus()
        const original = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = original
        }
    }, [open, browsing])

    /** New words in the blank put the highlight back on the best match */
    const write = (words: string) => {
        setQuery(words)
        setActiveIndex(0)
    }

    // Keep the highlighted option visible while arrowing through a long list
    useEffect(() => {
        if (!open || !active) return
        document.getElementById(`cmdbar-opt-${active.slug}`)?.scrollIntoView({ block: 'nearest' })
    }, [open, active, activeIndex])

    const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault()
                setActiveIndex((i) => (i + 1) % results.length)
                break
            case 'ArrowUp':
                e.preventDefault()
                setActiveIndex((i) => (i <= 0 ? results.length : i) - 1)
                break
            case 'Tab':
            case 'ArrowRight':
                // Accept the ghost completion only when the caret is at the end
                if (ghost && inputRef.current?.selectionStart === query.length) {
                    e.preventDefault()
                    write(query + ghost)
                }
                break
            case 'Enter':
                e.preventDefault()
                if (active) navigate(active.slug)
                else if (query.trim()) navigate(query.trim().toLowerCase())
                break
        }
    }

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[14dvh] max-sm:pt-[var(--navbar-height)]"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Finish the sentence"
                    onKeyDown={(e) => {
                        if (e.key !== 'Escape') return
                        e.preventDefault()
                        close()
                    }}
                >
                    <motion.div
                        className="absolute inset-0 bg-background/75"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        transition={{ duration: 0.16 }}
                        onClick={close}
                        aria-hidden="true"
                    />

                    {/* A label stuck on the sheet: pressed on with a small overshoot, and
                        gone at once on Enter so the page change isn't waiting on it */}
                    <motion.div
                        ref={panelRef}
                        tabIndex={-1}
                        initial={{ opacity: 0, scale: 1.06, rotate: -1.5 }}
                        animate={{ opacity: 1, scale: 1, rotate: -0.6 }}
                        exit={{ opacity: 0, transition: { duration: 0.08 } }}
                        transition={{ type: 'spring', stiffness: 700, damping: 32 }}
                        className="relative w-full max-w-lg outline-none focus-visible:outline-none rounded-2xl ban:rounded-sm bg-card shadow-[0_0_0_1px_hsl(var(--border)),0_24px_48px_-12px_rgb(10_14_30/0.35)] overflow-hidden"
                    >
                        <label className="flex items-baseline gap-3 px-5 pt-5 pb-4 cursor-text" htmlFor="cmdbar-input">
                            <span className="display text-[1.6rem] sm:text-[1.9rem] shrink-0 select-none">
                                <Persona alen="alen" ban="ban" /> is
                            </span>
                            <span className="relative flex-1 min-w-0">
                                <span
                                    className="absolute inset-0 flex items-baseline display text-[1.6rem] sm:text-[1.9rem] pointer-events-none whitespace-pre overflow-hidden"
                                    aria-hidden="true"
                                >
                                    <span className="invisible">{query}</span>
                                    <span className="text-muted-foreground/45">{ghost}</span>
                                </span>
                                <input
                                    id="cmdbar-input"
                                    ref={inputRef}
                                    value={query}
                                    onChange={(e) => write(e.target.value.replace(/\s/g, '-'))}
                                    onKeyDown={onInputKeyDown}
                                    className="relative w-full bg-transparent display text-[1.6rem] sm:text-[1.9rem] text-[hsl(var(--accent))] outline-none focus-visible:outline-none placeholder:text-muted-foreground/40 max-sm:placeholder:text-transparent"
                                    placeholder="…"
                                    role="combobox"
                                    aria-expanded={results.length > 0}
                                    aria-controls="cmdbar-listbox"
                                    aria-activedescendant={active ? `cmdbar-opt-${active.slug}` : undefined}
                                    aria-label="Alen is… type a word"
                                    autoComplete="off"
                                    autoCorrect="off"
                                    autoCapitalize="off"
                                    spellCheck={false}
                                />
                                {/* The same blank as the one in a phone's nav */}
                                <MarkerLine className="sm:hidden" />
                            </span>
                        </label>

                        <ul
                            id="cmdbar-listbox"
                            role="listbox"
                            aria-label="Pages"
                            className="max-h-[42dvh] max-sm:max-h-[60dvh] overflow-y-auto border-t border-dashed px-2 py-2"
                        >
                            {results.map((route, i) => {
                                const isActive = i === activeIndex
                                return (
                                    <li
                                        key={route.slug}
                                        id={`cmdbar-opt-${route.slug}`}
                                        role="option"
                                        aria-selected={isActive}
                                        onMouseMove={() => setActiveIndex(i)}
                                        onClick={() => navigate(route.slug)}
                                        className={cn(
                                            'flex items-baseline gap-3 rounded-lg ban:rounded-none px-3 py-2 max-sm:py-2.5 cursor-pointer',
                                            isActive ? 'bg-muted' : '',
                                            route.mystery && 'mt-1'
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'font-semibold shrink-0',
                                                isActive ? 'text-[hsl(var(--accent))]' : 'text-foreground'
                                            )}
                                        >
                                            {route.mystery ? `${route.slug}?` : route.slug}
                                        </span>
                                        <span className="text-sm text-muted-foreground truncate flex-1">
                                            <Persona alen={route.description} ban={route.ban ?? route.description} />
                                        </span>
                                    </li>
                                )
                            })}
                        </ul>

                        <footer className="flex items-center gap-4 px-5 py-2.5 border-t border-dashed text-xs text-muted-foreground select-none">
                            <span className="hidden sm:inline">↑↓ pick</span>
                            <span className="hidden sm:inline">tab finish the word</span>
                            <span className="hidden sm:inline">↵ go</span>
                            <button
                                onClick={close}
                                className="ml-auto max-sm:-my-2.5 max-sm:-mr-5 max-sm:px-5 max-sm:py-3.5 hover:text-foreground transition-colors"
                            >
                                <span className="hidden sm:inline">esc </span>close
                            </button>
                        </footer>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
