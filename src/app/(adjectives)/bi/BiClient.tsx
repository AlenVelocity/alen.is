'use client'

import { useEffect, useRef, useState } from 'react'
import { Persona } from '@/components/persona'
import { Sticker } from '@/components/sticker/sticker'
import { Verdict } from '../_components/verdict'

// Bisexual flag colors
const BI_COLORS = {
    pink: '#D60270',
    purple: '#9B4F96',
    blue: '#0038A8'
}

/** When the caption under the answer turns up, in ms after load */
const CAPTION_DELAY_MS = 600

type StripeKey = keyof typeof BI_COLORS

/**
 * Flag-coloured confetti from wherever the visitor clicks. Nothing moves
 * until someone clicks: the page is still until it is touched.
 */
function BiBursts() {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        // Reduced motion: no bursts. The flag and the words are the page
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

        const resize = () => {
            canvas.width = canvas.offsetWidth
            canvas.height = canvas.offsetHeight
        }
        resize()

        type Particle = { x: number; y: number; size: number; color: string; vx: number; vy: number; life: number }
        const colors = [BI_COLORS.pink, BI_COLORS.purple, BI_COLORS.blue]
        const particles: Particle[] = []
        let raf = 0

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i]
                // Fly outward, slow down, fade, then go
                p.x += p.vx
                p.y += p.vy
                p.vx *= 0.96
                p.vy *= 0.96
                p.life -= 0.02
                if (p.life <= 0) {
                    particles.splice(i, 1)
                    continue
                }
                ctx.globalAlpha = 0.8 * p.life
                ctx.fillStyle = p.color
                ctx.beginPath()
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
                ctx.fill()
            }
            ctx.globalAlpha = 1
            // Stop drawing once the last one is gone, so an idle page costs nothing
            raf = particles.length ? requestAnimationFrame(draw) : 0
        }

        const onClick = (e: MouseEvent) => {
            const rect = canvas.getBoundingClientRect()
            const cx = e.clientX - rect.left
            const cy = e.clientY - rect.top
            for (let i = 0; i < 14; i++) {
                const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4
                const force = 1.2 + Math.random() * 2
                particles.push({
                    x: cx,
                    y: cy,
                    size: 1.5 + Math.random() * 2,
                    color: colors[i % 3],
                    vx: Math.cos(angle) * force,
                    vy: Math.sin(angle) * force,
                    life: 1
                })
            }
            if (!raf) raf = requestAnimationFrame(draw)
        }

        window.addEventListener('resize', resize)
        window.addEventListener('click', onClick)
        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener('resize', resize)
            window.removeEventListener('click', onClick)
        }
    }, [])

    return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
}

/**
 * The caption that comes a beat late. The words sit invisibly in the same
 * grid cell from the start to hold their width, so the centred line does not
 * shift when they appear.
 */
function LateCaption({ text, delay }: { text: string; delay: number }) {
    const [shown, setShown] = useState(false)

    useEffect(() => {
        const t = setTimeout(() => setShown(true), delay)
        return () => clearTimeout(t)
    }, [delay])

    return (
        <span className="inline-grid">
            <span className="invisible col-start-1 row-start-1" aria-hidden="true">
                {text}
            </span>
            {shown && <span className="col-start-1 row-start-1 adj-late">{text}</span>}
        </span>
    )
}

/**
 * The one claim the two of them agree on. The flag is a sticker; tap a
 * stripe (or hover it) and the cat comes up from behind it.
 */
export default function Bi() {
    const [selected, setSelected] = useState<StripeKey | null>(null)
    const pick = (key: StripeKey) => setSelected(selected === key ? null : key)

    return (
        <>
            {/* Outside the sheet: the sheet's arrival moves it, which would carry a fixed canvas along */}
            <BiBursts />
            <div className="sheet page-in">
                <div className="adj-page">
                    {/* Ban strikes nothing out here: he agrees */}
                    <Verdict
                        claim="bi"
                        alen="yep"
                        ban="Also yes."
                        banLine={
                            <>
                                alen is <span className="text-foreground">bi</span>
                            </>
                        }
                    />

                    {/* Room above the flag for the cat to come up into */}
                    <div className="pt-28">
                        <div className="bi-toy" data-open={selected !== null}>
                            <div className="bi-cat">
                                <Sticker name="bicat" width={170} movable={false} flipOrder={1} />
                            </div>
                            {/* The stripes keep the flag's 2:1:2 as far as a thumb allows */}
                            <div className="bi-flag">
                                {(['pink', 'purple', 'blue'] as const).map((key) => (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => pick(key)}
                                        aria-pressed={selected === key}
                                        aria-label={`${key} stripe`}
                                        className="bi-stripe"
                                        style={{
                                            height: key === 'purple' ? '2.5rem' : '3.25rem',
                                            backgroundColor: BI_COLORS[key]
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <p className="display text-[1.6rem]">
                            <Persona alen="everyone's cute" ban="Everyone is cute." />
                        </p>
                        {/* The caption waits a beat after the page lands. That pause is the joke's timing */}
                        <p className="hand text-[1.15rem]">
                            <Persona
                                alen={<LateCaption text="(not my fault)" delay={CAPTION_DELAY_MS} />}
                                ban={<LateCaption text="(All my fault.)" delay={CAPTION_DELAY_MS} />}
                            />
                        </p>
                    </div>
                </div>
            </div>
        </>
    )
}
