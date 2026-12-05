'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Persona } from '@/components/persona'
import { AlienGlyph, Original, glyphIndex } from '@/components/ui/alien-script'
import { ToyPage, ToyTitle } from '../_components/toy'

/**
 * The flag's own colours. They are the only colours on the site that are not
 * the person's accent, and they stay on the flag (and on what a click throws
 * off it): a flag is a picture of a thing, not decoration.
 */
const BI_COLORS = {
    pink: '#D60270',
    purple: '#9B4F96',
    blue: '#0038A8'
}
const FLAG = [BI_COLORS.pink, BI_COLORS.purple, BI_COLORS.blue]

/** When the caption under the heading arrives, in ms after load */
const CAPTION_DELAY_MS = 600
/** How long each frame of his script shows before the English, in ms */
const FRAME_MS = 70
const FRAMES = 2

const BURST_DOTS = 12

/**
 * A click anywhere on the page throws a handful of flag-coloured dots out from
 * where it landed. Each dot is an element with one CSS animation (`.toy-burst`
 * in toys.css) that takes itself away when it ends, so nothing runs between
 * clicks. Reduced motion: no dots.
 */
function useClickBurst() {
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

        const onClick = (event: MouseEvent) => {
            // A keyboard "click" has no place on the screen to burst from
            if (event.detail === 0) return
            for (let i = 0; i < BURST_DOTS; i++) {
                const angle = (Math.PI * 2 * i) / BURST_DOTS + Math.random() * 0.4
                const reach = 36 + Math.random() * 56
                const dot = document.createElement('span')
                dot.className = 'toy-burst'
                dot.style.left = `${event.clientX}px`
                dot.style.top = `${event.clientY}px`
                dot.style.background = FLAG[i % 3]
                dot.style.setProperty('--dx', `${(Math.cos(angle) * reach).toFixed(1)}px`)
                dot.style.setProperty('--dy', `${(Math.sin(angle) * reach).toFixed(1)}px`)
                dot.addEventListener('animationend', () => dot.remove(), { once: true })
                document.body.appendChild(dot)
            }
        }
        window.addEventListener('click', onClick)
        return () => {
            window.removeEventListener('click', onClick)
            document.querySelectorAll('.toy-burst').forEach((dot) => dot.remove())
        }
    }, [])
}

/**
 * The caption that comes a beat late: that pause is the joke's timing.
 * Alen's arrives the way "person" turns into "alien" on the home page: two
 * frames of his script, hard cuts, then the English. Ban's is simply there
 * after the beat. Under reduced motion both are.
 *
 * The words sit invisibly in the same grid cell from the start to hold their
 * place, so nothing shifts when they appear.
 */
function LateCaption({ text, delay, script = false }: { text: string; delay: number; script?: boolean }) {
    /** null: not yet. A number: that frame of script. 'text': the English. */
    const [stage, setStage] = useState<number | 'text' | null>(null)

    useEffect(() => {
        const plain = !script || window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const timers: ReturnType<typeof setTimeout>[] = []
        if (plain) {
            timers.push(setTimeout(() => setStage('text'), delay))
        } else {
            for (let f = 0; f < FRAMES; f++) timers.push(setTimeout(() => setStage(f), delay + f * FRAME_MS))
            timers.push(setTimeout(() => setStage('text'), delay + FRAMES * FRAME_MS))
        }
        return () => timers.forEach(clearTimeout)
    }, [delay, script])

    const letters = [...text.replace(/[^a-z]/gi, '')]

    return (
        <span className="inline-grid">
            <span className={cn('col-start-1 row-start-1', stage !== 'text' && 'invisible')}>{text}</span>
            {typeof stage === 'number' && (
                <span className="col-start-1 row-start-1 flex items-center gap-[0.14em] text-accent" aria-hidden="true">
                    {letters.map((char, i) => (
                        <AlienGlyph key={i} index={glyphIndex(char, i + stage * 5)} className="w-[0.8em] h-[0.8em]" />
                    ))}
                </span>
            )}
        </span>
    )
}

export default function Bi() {
    const [showCat, setShowCat] = useState(false)
    useClickBurst()

    return (
        <ToyPage>
            {/* The flag: three flat stripes, 2:1:2, cut to the shape of the picture under
                it. Point at it and it turns into the cat. A phone has no hover, so
                pressing it keeps the cat there (and pressing again puts the flag back);
                the keyboard gets it on focus. */}
            <button
                type="button"
                onClick={() => setShowCat((shown) => !shown)}
                aria-pressed={showCat}
                aria-label="the bi flag. press to see the cat"
                className="group relative block w-60 sm:w-72 aspect-[208/165] mb-8 overflow-hidden rounded-sm transition-[scale] duration-150 ease-out active:[scale:0.98]"
            >
                <span className="absolute inset-0 flex flex-col" aria-hidden="true">
                    <span className="flex-[2]" style={{ background: BI_COLORS.pink }} />
                    <span className="flex-1" style={{ background: BI_COLORS.purple }} />
                    <span className="flex-[2]" style={{ background: BI_COLORS.blue }} />
                </span>
                <Image
                    src="/bicat.jpg"
                    alt="Orange cat tinted in bi flag colours"
                    width={208}
                    height={165}
                    sizes="288px"
                    className={cn(
                        'absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-200 ease-out group-hover:opacity-100 group-focus-visible:opacity-100',
                        showCat && 'opacity-100'
                    )}
                />
            </button>

            {/* This is the one claim the two of them agree on, so Ban strikes nothing out */}
            <ToyTitle
                original="everyones cute"
                small={<Persona alen="yep" ban="Also yes." />}
                size="text-[2.1rem] sm:text-5xl md:text-[4rem] ban:text-6xl ban:sm:text-7xl ban:md:text-[6.5rem]"
                className="mb-3"
            >
                <Persona alen="everyone's cute" ban="Everyone is cute." />
            </ToyTitle>

            <div className="has-orig">
                <Original text="not my fault" />
                <p className="text-lg sm:text-xl text-muted-foreground">
                    <Persona
                        alen={<LateCaption text="(not my fault)" delay={CAPTION_DELAY_MS} script />}
                        ban={<LateCaption text="(All my fault.)" delay={CAPTION_DELAY_MS} />}
                    />
                </p>
            </div>
        </ToyPage>
    )
}
