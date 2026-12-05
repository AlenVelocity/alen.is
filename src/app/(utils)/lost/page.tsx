'use client'

import { useEffect, useRef, useState, useCallback, useImperativeHandle, forwardRef } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { TbChevronDown } from 'react-icons/tb'
import { cn } from '@/lib/utils'
import { posthog } from '@/components/posthog-provider'
import { Persona, OnlyAlen, OnlyBan } from '@/components/persona'
import { Original } from '@/components/ui/alien-script'
import { Saucer } from '@/components/ui/saucer'
import { PERSONA_EVENT, switchPersona } from '@/lib/persona'

/**
 * /lost, which the 404 page links to (not-found.tsx). It is
 * an interactive Conway's Game of Life drawn in whichever palette is in use:
 * draw cells (or seed a random soup), hit run, and watch the colony evolve.
 *
 * The board is the page. The chrome is two matte bars, the same bar as the
 * site's nav (which this page hides): one across the top with the way home,
 * one across the bottom with the three controls and the count. While the
 * colony runs the top one gets out of the way.
 */

const CELL_SIZE = 16
const SPEED = 120 // ms between generations
const SEED_DENSITY = 0.12 // fraction of cells alive after pressing seed

interface Palette {
    background: string
    cell: string
    /** Alen's cells are round, like something alive. Ban's are square, like ink in a box. */
    round: boolean
}

/**
 * The canvas cannot use CSS variables, so the colours are read off <html> and
 * handed to it. The tokens hold bare "h s% l%" triples, which is what lets an
 * alpha be added here. Four palettes come out of this: Alen and Ban, each in
 * light and dark.
 */
function readPalette(): Palette {
    const root = document.documentElement
    const style = getComputedStyle(root)
    const accent = style.getPropertyValue('--accent').trim()
    const background = style.getPropertyValue('--background').trim()
    // A light page needs a little more ink for the same weight
    const isDark = root.classList.contains('dark')
    return {
        background: `hsl(${background})`,
        cell: `hsl(${accent} / ${isDark ? 0.85 : 0.9})`,
        round: root.dataset.persona !== 'ban'
    }
}

// Create empty grid
function createEmptyGrid(rows: number, cols: number): boolean[][] {
    return Array.from({ length: rows }, () => Array.from({ length: cols }, () => false))
}

function countPopulation(grid: boolean[][]): number {
    let n = 0
    for (const row of grid) for (const cell of row) if (cell) n++
    return n
}

// Count live neighbors (toroidal wrap)
function countNeighbors(grid: boolean[][], row: number, col: number): number {
    const rows = grid.length
    const cols = grid[0].length
    let count = 0

    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            if (i === 0 && j === 0) continue
            const newRow = (row + i + rows) % rows
            const newCol = (col + j + cols) % cols
            if (grid[newRow][newCol]) count++
        }
    }
    return count
}

// Compute next generation
function nextGeneration(grid: boolean[][]): boolean[][] {
    return grid.map((row, i) =>
        row.map((cell, j) => {
            const neighbors = countNeighbors(grid, i, j)
            if (cell) {
                return neighbors === 2 || neighbors === 3
            }
            return neighbors === 3
        })
    )
}

export interface GameOfLifeRef {
    redraw: () => void
    resetGeneration: () => void
}

const GameOfLife = forwardRef<
    GameOfLifeRef,
    {
        isPlaying: boolean
        gridRef: React.MutableRefObject<boolean[][] | null>
        onCellToggle: (row: number, col: number) => void
        onStats: (gen: number, pop: number) => void
    }
>(function GameOfLife({ isPlaying, gridRef, onCellToggle, onStats }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const animationRef = useRef<number | null>(null)
    const lastUpdateRef = useRef<number>(0)
    const paletteRef = useRef<Palette | null>(null)
    const isDrawingRef = useRef(false)
    const isPanningRef = useRef(false)
    const panStartRef = useRef({ x: 0, y: 0 })
    const [offset, setOffset] = useState({ x: 0, y: 0 })
    const offsetRef = useRef({ x: 0, y: 0 })
    const generationRef = useRef(0)
    const onStatsRef = useRef(onStats)

    useEffect(() => {
        onStatsRef.current = onStats
    }, [onStats])

    // Keep offsetRef in sync with offset state
    useEffect(() => {
        offsetRef.current = offset
    }, [offset])

    const draw = useCallback(() => {
        const canvas = canvasRef.current
        const ctx = canvas?.getContext('2d')
        const grid = gridRef.current

        if (!canvas || !ctx || !grid) return

        // CSS pixels: the backing store is devicePixelRatio times larger (see resize)
        const w = canvas.clientWidth
        const h = canvas.clientHeight

        // Page background and the colony in the accent. There are no grid lines:
        // the board used to be ruled like graph paper, which was the same grid the
        // rest of the site lost. The cells line up on their own.
        // Read once and kept until the theme or the person changes (see below).
        const palette = (paletteRef.current ??= readPalette())
        ctx.fillStyle = palette.background
        ctx.fillRect(0, 0, w, h)

        const currentOffset = offsetRef.current

        // Draw cells with offset. One path for the whole colony, filled once.
        ctx.fillStyle = palette.cell
        ctx.beginPath()
        const half = CELL_SIZE / 2
        grid.forEach((row, i) => {
            row.forEach((cell, j) => {
                if (cell) {
                    const x = j * CELL_SIZE + currentOffset.x
                    const y = i * CELL_SIZE + currentOffset.y
                    // Only draw if visible
                    if (x + CELL_SIZE > 0 && x < w && y + CELL_SIZE > 0 && y < h) {
                        if (palette.round) {
                            ctx.moveTo(x + half + half - 1.5, y + half)
                            ctx.arc(x + half, y + half, half - 1.5, 0, Math.PI * 2)
                        } else {
                            ctx.rect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2)
                        }
                    }
                }
            })
        })
        ctx.fill()

        // The count for the bottom bar
        onStatsRef.current(generationRef.current, countPopulation(grid))
    }, [gridRef])

    // The colours change when the theme does (the `dark` class on <html>) and when
    // the other person takes over (PERSONA_EVENT). Either way: read them again and
    // repaint. The theme is watched on the element, not through next-themes' state,
    // so the class is certain to be on <html> by the time this runs.
    useEffect(() => {
        const repaint = () => {
            paletteRef.current = readPalette()
            draw()
        }
        repaint()
        const observer = new MutationObserver(repaint)
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
        window.addEventListener(PERSONA_EVENT, repaint)
        return () => {
            observer.disconnect()
            window.removeEventListener(PERSONA_EVENT, repaint)
        }
    }, [draw])

    // Expose imperative controls to the parent
    useImperativeHandle(
        ref,
        () => ({
            redraw: () => draw(),
            resetGeneration: () => {
                generationRef.current = 0
            }
        }),
        [draw]
    )

    const animate = useCallback(
        (timestamp: number) => {
            if (!isPlaying) return

            if (timestamp - lastUpdateRef.current >= SPEED) {
                if (gridRef.current) {
                    gridRef.current = nextGeneration(gridRef.current)
                    generationRef.current += 1
                    draw()
                }
                lastUpdateRef.current = timestamp
            }

            animationRef.current = requestAnimationFrame(animate)
        },
        [isPlaying, draw, gridRef]
    )

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const resize = () => {
            // Backing store at device resolution so cells stay crisp on HiDPI screens;
            // everything else keeps working in CSS pixels through the context transform
            const dpr = window.devicePixelRatio || 1
            canvas.width = Math.round(window.innerWidth * dpr)
            canvas.height = Math.round(window.innerHeight * dpr)
            canvas.style.width = `${window.innerWidth}px`
            canvas.style.height = `${window.innerHeight}px`
            canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0)

            const cols = Math.ceil(window.innerWidth / CELL_SIZE) + 20
            const rows = Math.ceil(window.innerHeight / CELL_SIZE) + 20

            const oldGrid = gridRef.current
            if (!oldGrid || oldGrid.length !== rows || oldGrid[0]?.length !== cols) {
                const newGrid = createEmptyGrid(rows, cols)
                // Copy existing cells to new grid
                if (oldGrid) {
                    for (let i = 0; i < Math.min(oldGrid.length, rows); i++) {
                        for (let j = 0; j < Math.min(oldGrid[0].length, cols); j++) {
                            newGrid[i][j] = oldGrid[i][j]
                        }
                    }
                }
                gridRef.current = newGrid
            }
            draw()
        }

        resize()
        window.addEventListener('resize', resize)

        return () => {
            window.removeEventListener('resize', resize)
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current)
            }
        }
    }, [draw, gridRef])

    useEffect(() => {
        if (isPlaying) {
            animationRef.current = requestAnimationFrame(animate)
        } else if (animationRef.current) {
            cancelAnimationFrame(animationRef.current)
        }

        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current)
            }
        }
    }, [isPlaying, animate])

    useEffect(() => {
        draw()
    }, [draw, offset])

    const screenToGrid = (clientX: number, clientY: number) => {
        const rect = canvasRef.current?.getBoundingClientRect()
        if (!rect) return { row: -1, col: -1 }
        const col = Math.floor((clientX - rect.left - offsetRef.current.x) / CELL_SIZE)
        const row = Math.floor((clientY - rect.top - offsetRef.current.y) / CELL_SIZE)
        return { row, col }
    }

    const handleMouseDown = (e: React.MouseEvent) => {
        // Right-click or middle-click for panning
        if (e.button === 2 || e.button === 1) {
            e.preventDefault()
            isPanningRef.current = true
            panStartRef.current = { x: e.clientX - offsetRef.current.x, y: e.clientY - offsetRef.current.y }
            return
        }

        // Left-click for drawing (only when not playing)
        if (isPlaying) return
        isDrawingRef.current = true
        const { row, col } = screenToGrid(e.clientX, e.clientY)
        onCellToggle(row, col)
        draw()
    }

    const handleMouseMove = (e: React.MouseEvent) => {
        // Panning
        if (isPanningRef.current) {
            const newOffset = {
                x: e.clientX - panStartRef.current.x,
                y: e.clientY - panStartRef.current.y
            }
            offsetRef.current = newOffset
            setOffset(newOffset)
            draw()
            return
        }

        // Drawing
        if (!isDrawingRef.current || isPlaying) return
        const { row, col } = screenToGrid(e.clientX, e.clientY)
        if (!gridRef.current) return
        if (row >= 0 && row < gridRef.current.length && col >= 0 && col < gridRef.current[0].length) {
            if (!gridRef.current[row][col]) {
                gridRef.current[row][col] = true
                draw()
            }
        }
    }

    const handleMouseUp = () => {
        isDrawingRef.current = false
        isPanningRef.current = false
    }

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault()
    }

    return (
        <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onContextMenu={handleContextMenu}
            className={cn('fixed inset-0 z-0', !isPlaying && 'cursor-crosshair')}
        />
    )
})

/** A word in one of the bars: the same size and behaviour as the site nav's own */
const BAR_BUTTON =
    'inline-flex items-center h-11 px-2 text-[0.9rem] whitespace-nowrap text-muted-foreground hover:text-foreground transition-[color,scale] duration-150 ease-out active:[scale:0.96]'

/**
 * The top bar: the site nav's bar, rebuilt here because the real one is not on
 * this page. The saucer, the address, the theme, and (for Ban) the way back.
 * While the colony runs it slides up out of the way and leaves a small tab
 * that brings it back.
 */
function TopBar({ hidden, onShow }: { hidden: boolean; onShow: () => void }) {
    const { resolvedTheme: theme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    return (
        <>
            <header
                // `inert` while it is away: nothing off screen should take the keyboard
                inert={hidden}
                className={cn(
                    // site-nav, nav-link, nav-name, nav-back-*: the site nav's own class names,
                    // so whatever Ban sticks on that bar (styles/ban.css) is stuck on this one too
                    'site-nav fixed top-0 inset-x-0 z-50 bg-background border-b border-border transition-transform duration-200 ease-out',
                    hidden && '-translate-y-full'
                )}
            >
                <div className="mx-auto flex h-[3.25rem] max-w-3xl items-center gap-2 px-4 text-[0.9rem]">
                    <Link
                        href="/"
                        className="nav-link flex h-[3.25rem] items-center gap-2 font-semibold text-foreground whitespace-nowrap"
                    >
                        <OnlyAlen>
                            <Saucer className="w-6 text-accent" />
                        </OnlyAlen>
                        <span className="nav-name">
                            <Persona alen="alen.is" ban="ban.is" />
                        </span>
                    </Link>
                    <span className="text-accent/80" aria-hidden="true">
                        /
                    </span>
                    <span className="text-accent" aria-current="page">
                        lost
                    </span>

                    <div className="ml-auto flex shrink-0 items-center gap-1">
                        {/* The site nav is hidden on this page, so the way back from Ban is offered here too */}
                        <OnlyBan>
                            <button
                                type="button"
                                onClick={() => {
                                    switchPersona('alen')
                                    posthog.capture('persona_switch', { to: 'alen', from: 'lost' })
                                }}
                                className={cn('nav-back-alen', BAR_BUTTON)}
                                aria-label="Switch back to Alen"
                                title="Let Alen back in"
                            >
                                <span className="nav-back-tag">alen</span>
                            </button>
                        </OnlyBan>
                        <button
                            type="button"
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className={cn(BAR_BUTTON, !mounted && 'opacity-0 pointer-events-none')}
                            aria-label="Toggle theme"
                        >
                            {/* Gated on `mounted`: the server cannot know the theme */}
                            {mounted && theme === 'light' ? 'dark' : 'light'}
                        </button>
                    </div>
                </div>
            </header>

            {/* What is left of the bar while the colony runs: a tab in the corner */}
            <button
                type="button"
                onClick={onShow}
                inert={!hidden}
                className={cn(
                    'fixed left-4 top-0 z-40 grid h-11 w-11 place-items-center rounded-b-sm border border-t-0 border-border bg-background text-muted-foreground hover:text-accent transition-[color,opacity] duration-150 ease-out',
                    hidden ? 'opacity-100 delay-150' : 'opacity-0 pointer-events-none'
                )}
                aria-label="Show the bar"
            >
                <TbChevronDown className="w-4 h-4" aria-hidden="true" />
            </button>
        </>
    )
}

export default function Lost() {
    const [isPlaying, setIsPlaying] = useState(false)
    const [isNavCollapsed, setIsNavCollapsed] = useState(false)
    const [showQuote, setShowQuote] = useState(true)
    const [hasDrawn, setHasDrawn] = useState(false)
    const [stats, setStats] = useState({ gen: 0, pop: 0 })
    const gridRef = useRef<boolean[][] | null>(null)
    const gameRef = useRef<GameOfLifeRef>(null)
    const collapseTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

    useEffect(() => () => clearTimeout(collapseTimerRef.current), [])

    const handleStats = useCallback((gen: number, pop: number) => {
        setStats((prev) => (prev.gen === gen && prev.pop === pop ? prev : { gen, pop }))
    }, [])

    const handleCellToggle = (row: number, col: number) => {
        if (!gridRef.current) return
        if (row >= 0 && row < gridRef.current.length && col >= 0 && col < gridRef.current[0].length) {
            gridRef.current[row][col] = !gridRef.current[row][col]
            if (!hasDrawn) {
                setHasDrawn(true)
                setShowQuote(false)
            }
        }
    }

    const handlePlay = () => {
        setIsPlaying(true)
        setShowQuote(false)
        clearTimeout(collapseTimerRef.current)
        collapseTimerRef.current = setTimeout(() => setIsNavCollapsed(true), 300)
        posthog.capture('game_started', { game: 'game_of_life' })
    }

    const handlePause = () => {
        // A pause inside the 300ms window would otherwise still collapse the nav afterwards
        clearTimeout(collapseTimerRef.current)
        setIsPlaying(false)
        setIsNavCollapsed(false)
    }

    /** Spray a random soup across the whole grid: instant chaos, no drawing required */
    const handleSeed = () => {
        const grid = gridRef.current
        if (!grid) return
        for (let i = 0; i < grid.length; i++) {
            for (let j = 0; j < grid[0].length; j++) {
                grid[i][j] = Math.random() < SEED_DENSITY
            }
        }
        setHasDrawn(true)
        setShowQuote(false)
        gameRef.current?.resetGeneration()
        gameRef.current?.redraw()
        posthog.capture('game_seeded', { game: 'game_of_life' })
    }

    const handleClear = () => {
        if (gridRef.current) {
            const rows = gridRef.current.length
            const cols = gridRef.current[0].length
            gridRef.current = createEmptyGrid(rows, cols)
            setIsPlaying(false)
            setIsNavCollapsed(false)
            setHasDrawn(false)
            setShowQuote(true)
            posthog.capture('game_cleared', { game: 'game_of_life' })
            gameRef.current?.resetGeneration()
            gameRef.current?.redraw()
        }
    }

    return (
        <div className="fixed inset-0 overflow-hidden">
            <GameOfLife
                ref={gameRef}
                isPlaying={isPlaying}
                gridRef={gridRef}
                onCellToggle={handleCellToggle}
                onStats={handleStats}
            />

            <TopBar hidden={isNavCollapsed} onShow={() => setIsNavCollapsed(false)} />

            {/* The words. They are in the server's HTML and simply there on arrival, in the
                page's own column. They go the moment the visitor starts on the board
                underneath (which they never block: no pointer events), and "clear" brings
                them back. */}
            {showQuote && (
                <div className="fixed inset-x-0 top-[3.25rem] bottom-14 z-10 flex items-center pointer-events-none">
                    <div className="orig-col mx-auto w-full max-w-3xl px-4 pb-[6vh]">
                        <div className="has-orig mb-6">
                            <Original text="not all those who wander are lost" kind="h" />
                            <h1 className="text-display text-[1.7rem] sm:text-4xl md:text-[2.9rem] max-w-[17ch] ban:text-5xl ban:sm:text-6xl ban:md:text-7xl">
                                <Persona
                                    alen={<>&ldquo;Not all those who wander are lost.&rdquo;</>}
                                    ban="He's lost. I know exactly where I am."
                                />
                            </h1>
                            {/* Ban quotes nobody, so his line stands without a name under it */}
                            <OnlyAlen as="div">
                                <p className="mt-3 text-sm text-muted-foreground">j.r.r. tolkien</p>
                            </OnlyAlen>
                        </div>
                        <div className="has-orig">
                            <Original text="404 nothing here this is conways game of life draw some cells or press seed" />
                            <p className="text-foreground/85 leading-normal max-w-[40ch]">
                                <Persona alen="404. nothing here" ban="No page here. I checked." />
                                <br />
                                <Persona
                                    alen="this is conway's game of life. draw some cells, or press seed"
                                    ban="This is Conway's Game of Life. Draw cells or press seed. I'm not cleaning up after them."
                                />
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* The bottom bar: the three controls, and the count. One row of words on a
                matte bar; the one that runs the thing is in the accent. */}
            <div className="fixed bottom-0 inset-x-0 z-50 bg-background border-t border-border">
                <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-4">
                    <button
                        type="button"
                        onClick={isPlaying ? handlePause : handlePlay}
                        className="inline-flex items-center justify-center h-9 min-w-[4.75rem] ban:min-w-[5.25rem] px-3.5 mr-1 text-[0.9rem] font-medium whitespace-nowrap rounded-sm border border-accent text-accent hover:bg-accent hover:text-accent-foreground transition-[color,background-color,scale] duration-150 ease-out active:[scale:0.97] relative after:absolute after:-inset-y-1 after:inset-x-0"
                    >
                        {isPlaying ? <Persona alen="pause" ban="catch" /> : <Persona alen="run" ban="let go" />}
                    </button>
                    <button type="button" onClick={handleSeed} className={BAR_BUTTON}>
                        seed
                    </button>
                    <button type="button" onClick={handleClear} className={BAR_BUTTON}>
                        <Persona alen="clear" ban="wipe" />
                    </button>

                    {/* The count. A running colony is live, so its word takes the signal colour.
                        Not announced: it changes eight times a second. */}
                    <p
                        className="ml-auto flex items-baseline gap-x-2.5 mono-label text-muted-foreground select-none"
                        aria-live="off"
                    >
                        <span className={cn('max-[420px]:hidden', isPlaying && 'text-signal')}>
                            {isPlaying ? (
                                <Persona alen="running" ban="loose" />
                            ) : (
                                <Persona alen="paused" ban="caught" />
                            )}
                        </span>
                        <span>gen {stats.gen}</span>
                        <span>pop {stats.pop}</span>
                    </p>
                </div>
            </div>
        </div>
    )
}
