import { GL } from './gl'

/**
 * The sheet of glass the takeover is drawn on: a canvas over the whole window,
 * exactly the size of the captured page. It owns the clock and the clean-up,
 * and lets go early if someone taps, clicks or presses a key.
 */
export interface Stage {
    gl: GL
    canvas: HTMLCanvasElement
    width: number
    height: number
    /** Runs `draw(seconds)` every frame until it is `length` seconds in, or skipped */
    play(length: number, draw: (t: number) => void): Promise<void>
    close(): void
}

export function openStage(width: number, height: number, { solid }: { solid: boolean }): Stage {
    const canvas = document.createElement('canvas')
    canvas.dataset.takeover = ''
    canvas.setAttribute('aria-hidden', 'true')
    Object.assign(canvas.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: `${width}px`,
        height: `${height}px`,
        zIndex: '2147483000',
        // The way back is over a page that already works: let clicks through
        pointerEvents: solid ? 'auto' : 'none',
        touchAction: 'none'
    })
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    const size = () => {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
    }
    size()
    const gl = canvas.getContext('webgl2', {
        alpha: !solid,
        antialias: true,
        premultipliedAlpha: true,
        powerPreference: 'high-performance'
    })
    if (!gl) throw new Error('takeover: no WebGL2')

    let stop: (() => void) | null = null
    let closed = false
    const skip = (e: Event) => {
        if (e instanceof KeyboardEvent && (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.key === 'Shift'))
            return
        if (e.cancelable && solid) e.preventDefault()
        stop?.()
    }

    return {
        gl,
        canvas,
        width,
        height,
        play(length, draw) {
            return new Promise((resolve, reject) => {
                let raf = 0
                let start = 0
                let last = 0
                let slow = 0
                let frames = 0
                const end = () => {
                    cancelAnimationFrame(raf)
                    clearTimeout(late)
                    stop = null
                    window.removeEventListener('keydown', skip, true)
                    window.removeEventListener('pointerdown', skip, true)
                    canvas.removeEventListener('webglcontextlost', lost)
                    resolve()
                }
                const lost = () => end()
                const frame = (now: number) => {
                    if (!start) start = last = now
                    // A machine that can't keep up gets fewer pixels, not fewer frames
                    frames++
                    if (frames > 3 && frames < 40) slow += now - last > 26 ? 1 : 0
                    if (slow > 7 && dpr > 1) {
                        dpr = Math.max(1, dpr * 0.6)
                        slow = 0
                        frames = 0
                        size()
                    }
                    last = now
                    const t = (now - start) / 1000
                    if (t >= length) return end()
                    try {
                        gl.viewport(0, 0, canvas.width, canvas.height)
                        draw(t)
                    } catch (error) {
                        end()
                        return reject(error)
                    }
                    if (!canvas.isConnected && !closed) document.body.appendChild(canvas)
                    raf = requestAnimationFrame(frame)
                }
                stop = end
                window.addEventListener('keydown', skip, true)
                window.addEventListener('pointerdown', skip, true)
                canvas.addEventListener('webglcontextlost', lost)
                raf = requestAnimationFrame(frame)
                // It can't end itself if the frames stop coming, and it's in front of everything
                const late = setTimeout(end, (length + 3) * 1000)
            })
        },
        close() {
            closed = true
            canvas.remove()
            // Browsers allow a handful of these at a time, so hand it back now
            gl.getExtension('WEBGL_lose_context')?.loseContext()
        }
    }
}

/** Rejects if it can't be had, or not soon: iOS can leave a decode hanging */
export function loadImage(src: string): Promise<HTMLImageElement> {
    const img = new Image()
    img.src = src
    return new Promise((resolve, reject) => {
        const late = setTimeout(() => reject(new Error(`takeover: ${src} took too long`)), 3000)
        img.decode()
            .then(() => resolve(img), reject)
            .finally(() => clearTimeout(late))
    })
}
