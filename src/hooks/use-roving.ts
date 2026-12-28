'use client'

import { useCallback, useRef, useState, type KeyboardEvent } from 'react'

/**
 * One tab stop for a crowd of small buttons or links: Tab goes to the one last used and
 * the arrow keys move from there. `perRow` says how many sit in a row, so up
 * and down land on the button above or below; without it they act as left and
 * right.
 */
export function useRoving(count: number, perRow?: () => number) {
    const [active, setActive] = useState(0)
    const buttons = useRef<(HTMLElement | null)[]>([])

    const onKeyDown = (event: KeyboardEvent) => {
        const row = perRow?.() ?? 1
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: row, ArrowUp: -row }[event.key]
        const from = buttons.current.indexOf(document.activeElement as HTMLElement)
        if (!step || from < 0) return
        event.preventDefault()
        const to = from + step
        if (to < 0 || to >= count) return
        setActive(to)
        buttons.current[to]?.focus()
    }

    const item = useCallback(
        (index: number) => ({
            ref: (node: HTMLElement | null) => {
                buttons.current[index] = node
            },
            tabIndex: index === active ? 0 : -1
        }),
        [active]
    )

    return { item, onKeyDown, setActive, buttons }
}
