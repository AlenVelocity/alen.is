'use client'

import Image, { type ImageProps } from 'next/image'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import { isMinimalMotion } from '@/lib/motion-pref'
import { glyphIndex } from './alien-script'

type BeamImageProps = Omit<ImageProps, 'fill' | 'onLoad'>

/** The band never needs more glyphs than this, however wide the picture is */
const MAX_GLYPHS = 64

/** His words are short. The band is cut into runs of these lengths, like the lines in the margin. */
const WORD_LENGTHS = [3, 5, 2, 4, 4, 3, 5]

/**
 * The line of script in the band: glyphs in short words, `null` for the space
 * between two words. It comes from the picture's own description, so a picture
 * always resolves out of the same line, and no two glyphs alike sit side by side.
 */
function bandLine(seed: string, count: number): (number | null)[] {
    const text = seed.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'alen'
    const out: (number | null)[] = []
    let word = text.length % WORD_LENGTHS.length
    let left = WORD_LENGTHS[word]
    let previous = -1
    for (let i = 0; i < count; i++) {
        if (left === 0) {
            out.push(null)
            word = (word + 1) % WORD_LENGTHS.length
            left = WORD_LENGTHS[word]
        }
        let index = glyphIndex(text[i % text.length], i)
        if (index === previous) index = (index + 5) % 16
        previous = index
        out.push(index)
        left--
    }
    return out
}

/**
 * A `fill` image that resolves out of his writing instead of popping in. While
 * it loads, the frame is a flat tile. When it is loaded and on screen, a single
 * line of his script passes down the frame once and the picture is there behind
 * it. Ban has no script: his is a redaction bar pulled off sideways. Must sit
 * in a positioned container, like any `fill` image.
 *
 * This component only decides when; the pass itself is CSS keyed off
 * `data-phase` (styles/image-reveal.css): one sheet moved with a transform.
 *
 * A picture that was already there when the page woke up (cached, or loaded
 * before hydration) is shown with no pass, and so is every picture under
 * reduced motion or the site's minimal-motion setting. Server HTML ships the
 * image hidden; a <noscript> rule in the root layout and a timed rule in the
 * stylesheet both show it again, so no picture ever depends on this running.
 */
export function BeamImage({ className, onError, ...props }: BeamImageProps) {
    const boxRef = useRef<HTMLDivElement>(null)
    const imgRef = useRef<HTMLImageElement>(null)
    const [phase, setPhase] = useState<'hidden' | 'beaming' | 'done'>('hidden')
    // How many glyphs fit across the frame, and how big they are. Measured once, as the pass starts.
    const [band, setBand] = useState<{ count: number; size: number }>({ count: 0, size: 12 })
    const loadedRef = useRef(false)
    const visibleRef = useRef(false)
    const startedRef = useRef(false)

    const maybeStart = useCallback(() => {
        if (startedRef.current || !loadedRef.current || !visibleRef.current) return
        startedRef.current = true
        const width = boxRef.current?.clientWidth ?? 0
        // A cover the size of a thumbnail gets small glyphs, a photograph larger ones
        const size = Math.round(Math.max(8, Math.min(14, width * 0.07)))
        // Glyph plus gap is 1.3 sizes, and about one in five places is a space between words
        setBand({ count: Math.min(MAX_GLYPHS, Math.ceil(width / (size * 1.45))), size })
        setPhase('beaming')
    }, [])

    useEffect(() => {
        if (isMinimalMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setPhase('done')
            return
        }
        // Already here when the page woke up: nothing to resolve
        const img = imgRef.current
        if (img && img.complete && img.naturalWidth > 0) {
            startedRef.current = true
            setPhase('done')
            return
        }
        const box = boxRef.current
        if (!box) return
        const io = new IntersectionObserver(
            (entries) => {
                if (!entries.some((e) => e.isIntersecting)) return
                visibleRef.current = true
                maybeStart()
                io.disconnect()
            },
            { rootMargin: '48px' }
        )
        io.observe(box)
        return () => io.disconnect()
    }, [maybeStart])

    // The pass normally ends itself via onAnimationEnd. A hidden tab never runs
    // the animation, so this makes sure the picture does not wait on one forever.
    useEffect(() => {
        if (phase !== 'beaming') return
        const id = setTimeout(() => setPhase('done'), 900)
        return () => clearTimeout(id)
    }, [phase])

    const seed = `${props.alt ?? ''}${typeof props.src === 'string' ? props.src : ''}`

    return (
        <div ref={boxRef} className="beam-image absolute inset-0" data-phase={phase}>
            <Image
                ref={imgRef}
                {...props}
                fill
                className={cn(className)}
                onLoad={() => {
                    loadedRef.current = true
                    maybeStart()
                }}
                onError={(event) => {
                    setPhase('done')
                    onError?.(event)
                }}
            />
            {phase === 'beaming' && (
                <span
                    className="beam-sheet"
                    style={{ '--beam-g': `${band.size}px` } as CSSProperties}
                    onAnimationEnd={() => setPhase('done')}
                    aria-hidden="true"
                >
                    <span className="beam-band">
                        {bandLine(seed, band.count).map((index, i) =>
                            index === null ? (
                                <span key={i} className="beam-gap" />
                            ) : (
                                <svg key={i} className="beam-g">
                                    <use href={`#ag${index}`} />
                                </svg>
                            )
                        )}
                    </span>
                </span>
            )}
        </div>
    )
}
