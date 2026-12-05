'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { SITE_ROUTES } from '@/lib/routes'
import { posthog } from '@/components/posthog-provider'
import { ufoWarp } from '@/components/ui/ufo-abduction'
import { isMinimalMotion, setMinimalMotion } from '@/lib/motion-pref'
import { Persona } from '@/components/persona'

/**
 * "alen.is/…" command bar.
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

export function openCommandBar() {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(OPEN_COMMAND_BAR_EVENT))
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

/** A key, drawn as one: the same small ruled cap the nav uses for `/` */
function Key({ children }: { children: React.ReactNode }) {
    return (
        <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-sm border border-border px-1 font-data text-[0.68rem] leading-none text-foreground">
            {children}
        </kbd>
    )
}

export function CommandBar() {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [activeIndex, setActiveIndex] = useState(0)
    const inputRef = useRef<HTMLInputElement>(null)
    const restoreFocusRef = useRef<HTMLElement | null>(null)

    // Prefix matches rank above substring/description matches so ghost completion stays
    // intuitive. Whatever the visitor typed is always offered as a final "mystery" entry:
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

    // "fx" toggle: persisted minimal-motion preference (skips the UFO warp transition)
    const [minimalFx, setMinimalFx] = useState(false)
    useEffect(() => {
        if (open) setMinimalFx(isMinimalMotion())
    }, [open])
    const toggleFx = () => {
        const next = !minimalFx
        setMinimalFx(next)
        setMinimalMotion(next)
        posthog.capture('minimal_motion_toggled', { minimal: next })
    }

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

    const navigate = useCallback((slug: string) => {
        setOpen(false)
        posthog.capture('command_bar_navigate', { slug })
        // Go by the page transition, which falls back to router.push internally
        ufoWarp(`/${slug}`)
    }, [])

    // Global summon shortcuts: `/`, Ctrl/⌘+K, and the custom event from the navbar trigger
    useEffect(() => {
        const summon = () => {
            restoreFocusRef.current = document.activeElement as HTMLElement | null
            setQuery('')
            setActiveIndex(0)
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
        const onSummonEvent = () => summon()
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener(OPEN_COMMAND_BAR_EVENT, onSummonEvent)
        return () => {
            window.removeEventListener('keydown', onKeyDown)
            window.removeEventListener(OPEN_COMMAND_BAR_EVENT, onSummonEvent)
        }
    }, [open, close])

    // While open: focus the input and lock body scroll behind the overlay
    useEffect(() => {
        if (!open) return
        inputRef.current?.focus()
        const original = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = original
        }
    }, [open])

    // Reset highlight to the top whenever the query changes
    useEffect(() => setActiveIndex(0), [query])

    // Keep the highlighted option visible while arrowing through a long list
    useEffect(() => {
        if (!open || !active) return
        document.getElementById(`cmdbar-opt-${active.slug}`)?.scrollIntoView({ block: 'nearest' })
    }, [open, active, activeIndex])

    const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault()
                setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0))
                break
            case 'ArrowUp':
                e.preventDefault()
                setActiveIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
                break
            case 'Tab':
            case 'ArrowRight':
                // Accept the ghost completion only when the caret is at the end
                if (ghost && inputRef.current?.selectionStart === query.length) {
                    e.preventDefault()
                    setQuery(query + ghost)
                }
                break
            case 'Enter':
                e.preventDefault()
                if (active) navigate(active.slug)
                else if (query.trim()) navigate(query.trim().toLowerCase())
                break
            case 'Escape':
                e.preventDefault()
                close()
                break
        }
    }

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[14dvh] sm:pt-[18dvh]"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Site navigator"
                >
                    {/* Scrim: the page dimmed, flat. Click to dismiss. It fades itself rather
                        than inheriting a fade from the wrapper, so the panel is never see-through */}
                    <motion.div
                        className="absolute inset-0 bg-black/65"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        transition={{ duration: 0.16 }}
                        onClick={close}
                        aria-hidden="true"
                    />

                    {/* Panel. It floats over the page, so like the dialog it has one plain
                        shadow; otherwise a sheet with a ruled edge.
                        Opens fast: it answers a keypress, so it should be there by the time
                        the second key lands. It closes faster still and without moving:
                        Enter starts the page change at once, and a slow fade would sit on
                        top of it */}
                    <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                        className="relative w-full max-w-lg overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-[0_16px_48px_rgb(0_0_0/0.32)]"
                    >
                        {/* The sentence the address makes, as it stands right now: the whole
                            point of the domain, so it is the heading of the panel */}
                        <p
                            className="text-display truncate px-4 pt-4 text-[1.05rem] sm:text-xl select-none"
                            aria-live="polite"
                        >
                            <Persona alen="alen" ban="ban" /> is{' '}
                            <span className="text-accent">{active?.slug ?? (query.trim() || '…')}</span>
                        </p>

                        {/* Input row: fixed "alen.is/" prefix + query + ghost completion */}
                        <div className="flex items-center px-4 border-b border-border">
                            <span className="font-data text-sm text-muted-foreground select-none shrink-0">
                                alen.is/
                            </span>
                            <div className="relative flex-1 min-w-0">
                                {/* The ghost sits behind the input in the same face and size, so the two line up */}
                                <div
                                    className="absolute inset-0 flex items-center font-data text-sm pointer-events-none whitespace-pre"
                                    aria-hidden="true"
                                >
                                    <span className="invisible">{query}</span>
                                    <span className="text-muted-foreground/70">{ghost}</span>
                                </div>
                                <input
                                    ref={inputRef}
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value.replace(/\s/g, '-'))}
                                    onKeyDown={onInputKeyDown}
                                    // The caret is the focus mark here; the bar is one field and it is always focused
                                    className="relative h-12 w-full bg-transparent font-data text-sm text-foreground outline-none focus-visible:outline-none placeholder:text-muted-foreground/70 caret-[hsl(var(--accent))]"
                                    placeholder="finish the sentence"
                                    role="combobox"
                                    aria-expanded={results.length > 0}
                                    aria-controls="cmdbar-listbox"
                                    aria-activedescendant={active ? `cmdbar-opt-${active.slug}` : undefined}
                                    aria-label="Where is Alen? Type a route suffix"
                                    autoComplete="off"
                                    autoCorrect="off"
                                    autoCapitalize="off"
                                    spellCheck={false}
                                />
                            </div>
                        </div>

                        {/* Results: plain rows. The one you are on is marked in the accent,
                            on its left edge and in its address */}
                        <ul
                            id="cmdbar-listbox"
                            role="listbox"
                            aria-label="Destinations"
                            className="max-h-[46dvh] overflow-y-auto overscroll-contain"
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
                                            // No transition: the mark follows the arrow keys, and a
                                            // fade on every step makes the list feel late
                                            'flex min-h-11 cursor-pointer items-baseline gap-x-3 border-l-2 py-2.5 pl-3.5 pr-4 text-sm active:bg-muted',
                                            isActive ? 'border-accent bg-muted/70' : 'border-transparent',
                                            // What the visitor typed, offered last and ruled off from the real pages
                                            route.mystery && 'border-t border-t-border'
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                'font-data shrink-0',
                                                isActive ? 'text-accent' : 'text-foreground',
                                                route.mystery && 'italic'
                                            )}
                                        >
                                            /{route.slug}
                                        </span>
                                        {/* One line where there is room for it; on a phone it wraps rather than lose its end */}
                                        <span className="min-w-0 flex-1 text-muted-foreground sm:truncate">
                                            <Persona alen={route.description} ban={route.ban ?? route.description} />
                                        </span>
                                        <span className="mono-label shrink-0 text-muted-foreground/80 max-sm:hidden">
                                            {route.group}
                                        </span>
                                    </li>
                                )
                            })}
                        </ul>

                        {/* Key hints, drawn as the keys. Keys are no use on a touch screen, so
                            those only show from sm up; the two buttons always do */}
                        <footer className="flex items-center gap-4 border-t border-border px-4 text-xs text-muted-foreground select-none">
                            <span className="hidden sm:inline-flex items-center gap-1.5">
                                <Key>↑↓</Key> navigate
                            </span>
                            <span className="hidden sm:inline-flex items-center gap-1.5">
                                <Key>tab</Key> complete
                            </span>
                            <span className="hidden sm:inline-flex items-center gap-1.5">
                                <Key>↵</Key> <Persona alen="warp" ban="go" />
                            </span>
                            {/* Minimal-motion toggle: skips the page transition, persists in localStorage */}
                            <button
                                onClick={toggleFx}
                                aria-pressed={minimalFx}
                                title="Turn the page transition on or off"
                                className="ml-auto inline-flex min-h-11 items-center gap-1.5 hover:text-foreground active:text-foreground transition-colors duration-150"
                            >
                                fx
                                <span className="font-data text-foreground">{minimalFx ? 'minimal' : 'full'}</span>
                            </button>
                            {/* A button, not just a hint: on touch it is the only way out besides the scrim */}
                            <button
                                onClick={close}
                                className="inline-flex min-h-11 items-center gap-1.5 hover:text-foreground active:text-foreground transition-colors duration-150"
                            >
                                <Key>esc</Key> close
                            </button>
                        </footer>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}
