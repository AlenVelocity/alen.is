'use client'

import { useEffect, useRef } from 'react'
import { PERSONA_EVENT } from '@/lib/persona'

/**
 * Where the visitor ends up after the abduction: low orbit. The one full-bleed
 * picture on the site, and it is drawn the way the ship is drawn: flat and
 * matte. The page colour for space, hard dots for stars drifting past at three
 * depths, and the planet along the bottom edge as a flat disc with flat land
 * on it and one ruled line for its edge, turning slowly. No nebula, no glow,
 * no grain, and every colour comes from the palette in use, so it is the same
 * drawing by day, by night, and (drained to grey) for Ban.
 *
 * Raw WebGL on purpose: one triangle and a short fragment shader. The land is
 * the only part a canvas could not do as cheaply, and it does not justify a 3D
 * library. Nothing is drawn while it is not showing.
 *
 * `visible` fades the whole thing through a uniform rather than CSS opacity,
 * so the stars keep drifting while it arrives and leaves. Under reduced motion
 * it is a still: no drift, no turning, and it is simply there or not.
 */

const VERT = `
attribute vec2 aPos;
void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const FRAG = `
precision highp float;

uniform vec2  uRes;
/** Device pixels per CSS pixel, so a line is the same weight on every screen */
uniform float uDpr;
uniform float uTime;
/** 0 = fully transparent, 1 = full orbit view */
uniform float uFade;
uniform vec3  uBg;
uniform vec3  uStar;
uniform vec3  uSea;
uniform vec3  uLand;
uniform vec3  uLine;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.02;
        a *= 0.5;
    }
    return v;
}

/** Three depths of stars. Nearer ones are bigger, brighter and pass faster. Hard dots. */
float starfield(vec2 p, float time, float px, float aa) {
    float acc = 0.0;
    for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float scale = 7.0 + fi * 9.0;
        vec2 gv = p * scale + vec2(time * (0.016 - fi * 0.004) * scale, fi * 23.4);
        vec2 id = floor(gv);
        vec2 f = fract(gv) - 0.5;
        float h = hash(id + fi * 41.0);
        // Only a sparse fraction of cells hold a star
        float present = step(0.88, h);
        vec2 off = (vec2(hash(id + 3.1), hash(id + 8.7)) - 0.5) * 0.6;
        float d = length(f - off) / scale;
        float r = px * (1.6 - fi * 0.4);
        acc = max(acc, present * (1.0 - fi * 0.3) * smoothstep(r + aa, r - aa, d));
    }
    return acc;
}

void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float aspect = uRes.x / uRes.y;
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    // One CSS pixel and one device pixel, in the same units as p
    float px = uDpr / uRes.y;
    float aa = 1.0 / uRes.y;

    vec3 col = mix(uBg, uStar, starfield(p, uTime, px, aa));

    /* ── The planet, along the bottom ────────────────────────────────── */
    vec2 centre = vec2(0.0, -1.5);
    float radius = 1.22;
    float d = length(p - centre);

    if (d < radius + px * 2.0) {
        // Land: noise cut off hard, so it is two flat colours and an edge.
        // It turns about the middle of the disc, which slides it along the
        // horizon, and it is squeezed toward the edge the way a globe is.
        vec2 sp = (p - centre) / radius;
        float a = uTime * 0.012;
        vec2 q = vec2(sp.x * cos(a) - sp.y * sin(a), sp.x * sin(a) + sp.y * cos(a));
        float z = sqrt(max(1.0 - dot(sp, sp), 0.0));
        float surf = fbm(q / (0.42 + z) * 3.1 + 11.0);
        vec3 planet = mix(uSea, uLand, smoothstep(0.515, 0.525, surf));

        float disc = smoothstep(radius + aa, radius - aa, d);
        col = mix(col, planet, disc);

        // Its edge: one ruled line, a pixel and a half wide
        float line = smoothstep(px * 0.75 + aa, px * 0.75 - aa * 0.5, abs(d - radius));
        col = mix(col, uLine, line);
    }

    gl_FragColor = vec4(col, uFade);
}
`

function compile(gl: WebGLRenderingContext, type: number, src: string) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('[space-shader]', gl.getShaderInfoLog(shader))
        gl.deleteShader(shader)
        return null
    }
    return shader
}

type Rgb = [number, number, number]

/** A token's bare "h s% l%" triple as 0..1 rgb */
function tokenRgb(style: CSSStyleDeclaration, name: string): Rgb {
    const [h, s, l] = style
        .getPropertyValue(name)
        .trim()
        .split(/\s+/)
        .map((part) => parseFloat(part))
    const sat = (s || 0) / 100
    const light = (l || 0) / 100
    const chroma = sat * Math.min(light, 1 - light)
    const channel = (n: number) => {
        const k = (n + (h || 0) / 30) % 12
        return light - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    }
    return [channel(0), channel(8), channel(4)]
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
]

/**
 * The drawing's five colours, from whichever palette is in use. Alen's planet
 * is his green. Ban's has no colour in it: it is Alen's planet, drained.
 */
function readColours() {
    const root = document.documentElement
    const style = getComputedStyle(root)
    const bg = tokenRgb(style, '--background')
    const fg = tokenRgb(style, '--foreground')
    const ink = root.dataset.persona === 'ban' ? fg : tokenRgb(style, '--accent')
    return {
        bg,
        star: mix(bg, fg, 0.62),
        sea: mix(bg, ink, 0.1),
        land: mix(bg, ink, 0.3),
        line: ink
    }
}

export function SpaceShader({ visible }: { visible: boolean }) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const visibleRef = useRef(visible)

    // The render loop reads this ref, so toggling never restarts WebGL
    useEffect(() => {
        visibleRef.current = visible
    }, [visible])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false })
        if (!gl) return

        const vs = compile(gl, gl.VERTEX_SHADER, VERT)
        const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
        if (!vs || !fs) return

        const program = gl.createProgram()
        if (!program) return
        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('[space-shader]', gl.getProgramInfoLog(program))
            return
        }
        gl.useProgram(program)

        // Full-screen triangle
        const buffer = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        const aPos = gl.getAttribLocation(program, 'aPos')
        gl.enableVertexAttribArray(aPos)
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

        const uRes = gl.getUniformLocation(program, 'uRes')
        const uDpr = gl.getUniformLocation(program, 'uDpr')
        const uTime = gl.getUniformLocation(program, 'uTime')
        const uFade = gl.getUniformLocation(program, 'uFade')
        const uniforms = {
            bg: gl.getUniformLocation(program, 'uBg'),
            star: gl.getUniformLocation(program, 'uStar'),
            sea: gl.getUniformLocation(program, 'uSea'),
            land: gl.getUniformLocation(program, 'uLand'),
            line: gl.getUniformLocation(program, 'uLine')
        }

        // The colours follow the theme (the `dark` class on <html>) and the person
        const paint = () => {
            const colours = readColours()
            for (const key of Object.keys(uniforms) as (keyof typeof uniforms)[]) {
                gl.uniform3f(uniforms[key], ...colours[key])
            }
        }
        paint()
        const observer = new MutationObserver(paint)
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
        window.addEventListener(PERSONA_EVENT, paint)

        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        gl.clearColor(0, 0, 0, 0)

        // Hard edges want real pixels, but not three times as many on a phone
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const resize = () => {
            const w = Math.floor(canvas.clientWidth * dpr)
            const h = Math.floor(canvas.clientHeight * dpr)
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
                gl.viewport(0, 0, w, h)
            }
            gl.uniform2f(uRes, canvas.width, canvas.height)
            gl.uniform1f(uDpr, dpr)
        }
        resize()
        window.addEventListener('resize', resize)

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let raf = 0
        let fade = 0
        let last = performance.now()
        const start = last

        const render = (now: number) => {
            raf = requestAnimationFrame(render)
            const dt = Math.min((now - last) / 1000, 0.1)
            last = now

            // Arrive quickly (orbit has to be there as the page is beamed back
            // down) but leave more gently. Reduced motion: there, or not.
            const target = visibleRef.current ? 1 : 0
            if (reduced) fade = target
            else fade += (target - fade) * (1 - Math.exp(-dt * (target > fade ? 6.5 : 2.2)))

            // Nothing to draw and nothing fading: clear once and skip the GPU work
            if (fade < 0.002 && target === 0) {
                if (fade !== 0) {
                    fade = 0
                    gl.clear(gl.COLOR_BUFFER_BIT)
                }
                return
            }
            if (document.hidden) return

            resize()
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.uniform1f(uTime, reduced ? 12.0 : (now - start) / 1000)
            gl.uniform1f(uFade, fade)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        raf = requestAnimationFrame(render)

        return () => {
            cancelAnimationFrame(raf)
            observer.disconnect()
            window.removeEventListener(PERSONA_EVENT, paint)
            window.removeEventListener('resize', resize)
            gl.deleteProgram(program)
            gl.deleteShader(vs)
            gl.deleteShader(fs)
            gl.deleteBuffer(buffer)
        }
    }, [])

    return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none z-0" aria-hidden="true" />
}
