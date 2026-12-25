/** The little WebGL2 the takeover needs: programs, meshes, textures. No library. */

export type GL = WebGL2RenderingContext

export interface Program {
    use(): void
    /** Set a uniform by name: a number, or 2 to 4 numbers */
    set(name: string, ...v: number[]): void
    /** Point a sampler at a texture */
    tex(name: string, unit: number, texture: WebGLTexture): void
    id: WebGLProgram
}

export function createProgram(gl: GL, vs: string, fs: string): Program {
    const id = gl.createProgram()!
    for (const [type, src] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs]
    ] as const) {
        const shader = gl.createShader(type)!
        gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${src}`)
        gl.compileShader(shader)
        gl.attachShader(id, shader)
        gl.deleteShader(shader)
    }
    gl.linkProgram(id)
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
        const why = (gl.getAttachedShaders(id) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n')
        throw new Error(`takeover shader: ${gl.getProgramInfoLog(id)} ${why}`)
    }
    const places = new Map<string, WebGLUniformLocation | null>()
    const at = (name: string) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(id, name))
        return places.get(name)!
    }
    return {
        id,
        use: () => gl.useProgram(id),
        set(name, ...v) {
            if (v.length === 1) gl.uniform1f(at(name), v[0])
            else if (v.length === 2) gl.uniform2f(at(name), v[0], v[1])
            else if (v.length === 3) gl.uniform3f(at(name), v[0], v[1], v[2])
            else gl.uniform4f(at(name), v[0], v[1], v[2], v[3])
        },
        tex(name, unit, texture) {
            gl.activeTexture(gl.TEXTURE0 + unit)
            gl.bindTexture(gl.TEXTURE_2D, texture)
            gl.uniform1i(at(name), unit)
        }
    }
}

/** Interleaved floats plus an index: `layout` is attribute name to size, in order */
export function createMesh(gl: GL, program: Program, layout: Record<string, number>, data: number[], index: number[]) {
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    const stride = Object.values(layout).reduce((a, b) => a + b, 0) * 4
    let offset = 0
    for (const [name, size] of Object.entries(layout)) {
        const loc = gl.getAttribLocation(program.id, name)
        if (loc >= 0) {
            gl.enableVertexAttribArray(loc)
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset)
        }
        offset += size * 4
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    return () => {
        gl.bindVertexArray(vao)
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0)
    }
}

/** A flat grid of `cols` by `rows` cells, x and y from 0 to 1 */
export function grid(cols: number, rows: number) {
    const data: number[] = []
    const index: number[] = []
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) data.push(x / cols, y / rows)
    for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
            const a = y * (cols + 1) + x
            index.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1)
        }
    return { data, index }
}

export function createTexture(gl: GL, source: TexImageSource, { mips = false } = {}) {
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    if (mips) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return texture
}

/** One number per pixel, smooth enough to take slopes from */
export function createHeightTexture(gl: GL, data: Float32Array, w: number, h: number) {
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data)
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR)
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)
    return texture
}

/**
 * Shared by every vertex shader here. Positions are in CSS pixels from the top
 * left of the window, z towards the viewer, and z = 0 lands exactly on the
 * pixel it names: that is what lets the canvas swap places with the page.
 */
export const PROJECT = `
uniform vec2 uView;
uniform float uFar;   // how far away the viewer's eye is, px
uniform vec3 uShake;  // x, y, roll
vec4 project(vec3 p) {
    vec2 q = p.xy - uView * .5;
    float c = cos(uShake.z), s = sin(uShake.z);
    q = mat2(c, s, -s, c) * q + uShake.xy;
    float w = (uFar - p.z) / uFar;
    return vec4(q / (uView * .5) * vec2(1., -1.), 1.0253 * w - .10127, w);
}
`

export const NOISE = `
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
`

/** What is on the back of the page: his sticker, over and over, on black vinyl */
export const BACK_PRINT = `
uniform sampler2D uHead;
vec3 backPrint(vec2 px) {
    vec2 cell = vec2(92., 84.);
    vec2 g = px / cell;
    g.x += .5 * mod(floor(g.y), 2.);
    vec2 f = (fract(g) - .5) * 1.24 + .5;
    vec4 t = textureGrad(uHead, f, dFdx(px / cell) * 1.24, dFdy(px / cell) * 1.24);
    float in01 = step(0., f.x) * step(f.x, 1.) * step(0., f.y) * step(f.y, 1.);
    return mix(vec3(.045, .036, .038), t.rgb / max(t.a, .001), t.a * in01);
}
`

// ── Time ──────────────────────────────────────────────────────────────────
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** 0 before `from`, 1 after `to` */
export const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const easeOut = (x: number, p = 3) => 1 - Math.pow(1 - x, p)
export const easeIn = (x: number, p = 3) => Math.pow(x, p)
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
/** Goes past the end and settles: `t` in seconds since it was let go */
export const spring = (t: number, hz: number, damp: number) =>
    t <= 0 ? 0 : 1 - Math.exp(-damp * t) * Math.cos(2 * Math.PI * hz * t)
/** A hit: up at once, then dying away */
export const thump = (t: number, attack: number, decay: number) =>
    t <= 0 ? 0 : t < attack ? easeOut(t / attack) : Math.exp(-(t - attack) / decay)
