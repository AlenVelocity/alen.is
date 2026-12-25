import { BAN_STICKER } from '@/data/ban-sticker'
import type { Snapshot } from './capture'
import {
    BACK_PRINT,
    NOISE,
    PROJECT,
    clamp,
    createHeightTexture,
    createMesh,
    createProgram,
    createTexture,
    easeIn,
    easeInOut,
    easeOut,
    grid,
    mix,
    span,
    spring,
    thump
} from './gl'
import { loadImage, openStage } from './stage'

/**
 * Letting Ban out. He knocks twice from behind the page, leans on it until his
 * face shows through, then it tears and his sticker comes out of the hole. It
 * looks left, right and at you, comes at the screen, and slaps down.
 *
 * The last frame is it lying exactly where /ban puts it, so taking the canvas
 * away changes nothing.
 */

/** When things happen, in seconds */
const T = {
    knock1: 0.06,
    knock2: 0.4,
    lean: 0.78,
    burst: 1.5,
    look: 1.95,
    lunge: 2.38,
    land: 2.68,
    end: 2.98
}

// ── The page: a flower of torn strips that starts out whole ────────────────
const PAGE_VS = `
in vec2 aP; in vec2 aAxis; in float aEdge; in vec4 aRnd;
uniform vec2 uC; uniform float uKnock; uniform vec2 uKnockAt; uniform float uKnockR;
uniform float uLean; uniform vec4 uFace;      // face rect: x, y, w, h
uniform float uOpen, uCurl, uFly, uTime;
uniform sampler2D uHeight;
${PROJECT}
out vec2 vP; out float vEdge; out float vS; out float vFront; out vec3 vN; out vec3 vW; out vec4 vRnd; out float vTorn;
void main() {
    vec2 d = aP - uC;
    float s = dot(d, aAxis);
    vec2 across = d - s * aAxis;
    float far = max(length(d), 1.);

    // Pressed from behind
    vec2 k = aP - uKnockAt;
    float hit = uKnock * exp(-dot(k, k) / (2. * uKnockR * uKnockR));
    float face = texture(uHeight, clamp((aP - uFace.xy) / uFace.zw, 0., 1.)).r * uLean;
    float lift = (hit + face) * (1. - smoothstep(0., .25, uOpen));
    vec3 n = normalize(vec3(k / (uKnockR * uKnockR) * hit, 1.));

    // Torn: each strip rolls back over itself from the hole outwards
    float front = uOpen * (.86 + .28 * aRnd.x);
    float rho = 46. + 34. * aRnd.y;
    float torn = max(front - s, 0.);
    float z = lift;
    if (torn > 0.) {
        float most = uCurl * (.9 + .22 * aRnd.z);
        float a = min(torn / rho, most);
        float rest = max(torn - rho * most, 0.);
        s = front - rho * sin(a) - cos(a) * rest;
        z += rho * (1. - cos(a)) + sin(a) * rest;
        n = normalize(vec3(aAxis * sin(a), cos(a)));
        // It flutters a little at the loose end
        z += sin(uTime * 13. + aRnd.x * 40. + torn * .012) * min(torn * .05, 14.) * (1. - uFly);
    }
    vec3 p = vec3(uC + aAxis * s + across, z);

    // And then it is thrown past the viewer
    if (uFly > 0.) {
        float f = max(uFly - aRnd.w * .16, 0.) / .84;
        float turn = f * (1.6 + 2.4 * aRnd.y);
        vec3 pivot = vec3(uC + aAxis * front, 0.);
        vec3 q = p - pivot;
        float qs = dot(q.xy, aAxis);
        vec2 qa = q.xy - qs * aAxis;
        float c = cos(turn), sn = sin(turn);
        q = vec3(aAxis * (qs * c + q.z * sn) + qa, q.z * c - qs * sn);
        n = normalize(vec3(aAxis * (dot(n.xy, aAxis) * c + n.z * sn), n.z * c - dot(n.xy, aAxis) * sn));
        p = pivot + q + vec3(aAxis * f * f * uView.x * (.55 + .5 * aRnd.x), f * f * uFar * (.75 + .5 * aRnd.z));
    }
    vP = aP; vEdge = aEdge; vS = dot(d, aAxis); vFront = front; vN = n; vW = p; vRnd = aRnd;
    vTorn = smoothstep(front + 90., front - 30., vS) * step(.001, uOpen);
    gl_Position = project(p);
}`

const PAGE_FS = `
in vec2 vP; in float vEdge; in float vS; in float vFront; in vec3 vN; in vec3 vW; in vec4 vRnd; in float vTorn;
uniform sampler2D uPage; uniform sampler2D uHeight;
uniform vec2 uView; uniform vec4 uFace; uniform float uLean, uCrack, uFar, uOpen, uFly; uniform vec2 uC;
uniform vec3 uPaper;
${NOISE}
${BACK_PRINT}
out vec4 o;
void main() {
    vec2 uv = vP / uView;
    vec2 px = fwidth(uv);
    // The window's edge is the sheet's edge
    vec2 inside = smoothstep(-px, px, uv) * smoothstep(-px, px, 1. - uv);
    float a = inside.x * inside.y;

    // Fibres along the tear: the strip's edge eaten away by a few pixels
    float ragged = noise(vP * .16 + vRnd.x * 60.) * 5. + noise(vP * .7) * 2.2;
    float cut = vEdge - ragged * vTorn;
    a *= mix(1., smoothstep(-.6, .8, cut), step(.001, vTorn));
    if (a < .01) discard;

    vec3 col = texture(uPage, uv).rgb;
    vec3 n = normalize(vN);
    float shine = 0.;

    // His face under it: light the bumps, and his red showing where the sheet is stretched thin
    float lean = uLean * (1. - smoothstep(0., .2, uOpen));
    vec2 f = (vP - uFace.xy) / uFace.zw;
    if (lean > .5 && f.x > 0. && f.y > 0. && f.x < 1. && f.y < 1.) {
        vec2 e = 1.6 / vec2(textureSize(uHeight, 0));
        float h = texture(uHeight, f).r;
        float dx = texture(uHeight, f + vec2(e.x, 0)).r - texture(uHeight, f - vec2(e.x, 0)).r;
        float dy = texture(uHeight, f + vec2(0, e.y)).r - texture(uHeight, f - vec2(0, e.y)).r;
        n = normalize(vec3(-vec2(dx, dy) / (2. * e * uFace.zw) * lean, 1.));
        col = mix(col, vec3(.86, .1, .13), smoothstep(.25, 1.1, h) * min(lean / 210., 1.) * .62);
    }

    // The hairline cracks before it goes
    float reach = uCrack * (.7 + .6 * vRnd.z);
    float split = smoothstep(reach, reach - 70., length(vP - uC)) * step(1., uCrack);
    float hair = 1. - smoothstep(.6, 2.4 + 2. * noise(vP * .1), vEdge);
    col = mix(col, vec3(.16, .01, .02), hair * split * (1. - vTorn));

    bool back = !gl_FrontFacing;
    if (back) { n = -n; col = backPrint(vP); }

    // The torn edge shows the paper inside
    float rim = (1. - smoothstep(1.5, 4.5 + 5. * noise(vP * .09), cut)) * vTorn;
    col = mix(col, uPaper * (.9 + .1 * noise(vP * 1.3)), rim);

    vec3 light = normalize(vec3(-.45, -.62, .75));
    float lit = max(dot(n, light), 0.) / light.z;
    vec3 eye = normalize(vec3(uView * .5, uFar) - vW);
    shine = pow(max(dot(reflect(-light, n), eye), 0.), 26.) * (1. - pow(clamp(n.z, 0., 1.), 60.));
    col *= mix(1., clamp(.34 + .66 * lit, .2, 1.18), 1. - pow(clamp(n.z, 0., 1.), 90.));
    col += shine * (back ? .55 : .42);

    // The rolled-back strip shades the sheet it is lying over
    float over = vS - vFront;
    if (uOpen > 1. && !back && over > 0.) col *= 1. - .42 * exp(-over / 70.) * (1. - uFly);
    o = vec4(col, 1.) * a;
}`

// ── Behind it: red, with lines rushing out from where he is ────────────────
const BACK_VS = `
in vec2 aUv; out vec2 vP; uniform vec2 uView;
void main() { vP = aUv * uView; gl_Position = vec4(aUv * vec2(2., -2.) + vec2(-1., 1.), .9999, 1.); }`

const BACK_FS = `
in vec2 vP; uniform vec2 uView, uC; uniform vec3 uRed; uniform float uLines, uTime, uCalm; out vec4 o;
${NOISE}
void main() {
    vec2 d = vP - uC; float r = length(d) / length(uView);
    float a = atan(d.y, d.x) / 6.28318 * 74. + uTime * .5;
    float i = floor(a), f = abs(fract(a) - .5);
    float n = hash(mod(i, 74.) + 3.), w = hash(mod(i, 74.) + 41.);
    float from = mix(.13 + .3 * n, 1.4, uLines);
    float ink = smoothstep(from, from + .5, r) * (.12 + .4 * w);
    float edge = fwidth(a) * .75;
    float line = smoothstep(ink + edge, ink - edge, f) * step(from, r);
    vec3 col = mix(uRed * mix(.5, 1., smoothstep(0., .45, r)), uRed, uCalm);
    o = vec4(mix(col, vec3(.07, .04, .043), line), 1.);
}`

// ── Him: a sheet of vinyl with his picture on it, so it bends ───────────────
const HEAD_VS = `
in vec2 aUv; uniform vec2 uAt; uniform vec2 uSize; uniform float uZ, uBend, uWave, uTime; uniform vec3 uTurn;
${PROJECT}
out vec2 vUv; out vec3 vN;
vec3 sheet(vec2 uv) {
    vec2 c = uv - .5;
    // Bowed across one diagonal, and shivering while it moves
    float d = c.x * .8 + c.y * .6;
    float z = -d * d * uBend * uSize.x + sin(d * 11. - uTime * 23.) * uWave * uSize.x * (.3 + length(c));
    return vec3(c * uSize, z);
}
vec3 turn(vec3 p) {
    float cy = cos(uTurn.x), sy = sin(uTurn.x), cx = cos(uTurn.y), sx = sin(uTurn.y), cz = cos(uTurn.z), sz = sin(uTurn.z);
    p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);
    p = vec3(p.x, p.y * cx - p.z * sx, p.z * cx + p.y * sx);
    p.xy = mat2(cz, sz, -sz, cz) * p.xy;
    return p;
}
void main() {
    vec3 p = sheet(aUv);
    vN = turn(normalize(cross(sheet(aUv + vec2(.01, 0.)) - p, sheet(aUv + vec2(0., .01)) - p)));
    vUv = aUv;
    gl_Position = project(turn(p) + vec3(uAt, uZ));
}`

const HEAD_FS = `
in vec2 vUv; in vec3 vN; uniform sampler2D uHead; uniform float uDim, uGloss; out vec4 o;
void main() {
    vec4 t = texture(uHead, vUv, -.5);
    // Past its edge there is nothing, and nothing must not hide the torn page behind it
    if (t.a < .04) discard;
    vec3 n = normalize(vN), light = normalize(vec3(-.45, -.62, .75));
    float lit = clamp(.42 + .62 * max(dot(n, light), 0.) / light.z, .6, 1.06);
    float shine = pow(max(dot(reflect(-light, n), vec3(0., 0., 1.)), 0.), 18.);
    t.rgb = t.rgb * mix(1., lit, uGloss) * uDim + shine * .28 * uGloss * t.a;
    o = t;
}`

// ── Scraps of the page thrown off when it goes ─────────────────────────────
const SCRAP_VS = `
in vec2 aLocal; in vec4 aRnd; in vec2 aFrom; uniform vec2 uC; uniform float uT;
${PROJECT}
out vec2 vP; out vec3 vN; out vec2 vL; out float vR;
void main() {
    float t = max(uT - aRnd.w * .05, 0.);
    float a = aRnd.x * 6.28318;
    float go = (1. - exp(-t * 3.4)) * (.28 + .75 * aRnd.y);
    vec3 at = vec3(uC + aFrom + vec2(cos(a), sin(a)) * go * length(uView) * .62, 0.);
    at.y += 620. * t * t; at.z = 40. + go * uFar * (.15 + .75 * aRnd.z);
    vec3 axis = normalize(vec3(cos(a * 3.), sin(a * 5.), .4));
    float w = t * (7. + 16. * aRnd.z) + a;
    vec3 l = vec3(aLocal, 0.);
    l = l * cos(w) + cross(axis, l) * sin(w) + axis * dot(axis, l) * (1. - cos(w));
    vN = vec3(0, 0, 1) * cos(w) + cross(axis, vec3(0, 0, 1)) * sin(w) + axis * axis.z * (1. - cos(w));
    vP = uC + aFrom * 2.4 + aLocal; vL = aLocal; vR = aRnd.y;
    gl_Position = project(at + l * step(.0001, t));
}`

const SCRAP_FS = `
in vec2 vP; in vec3 vN; in vec2 vL; in float vR; uniform sampler2D uPage; uniform vec2 uView; uniform vec3 uPaper; out vec4 o;
void main() {
    vec3 col = gl_FrontFacing ? texture(uPage, vP / uView).rgb : vec3(.05, .04, .042);
    if (!gl_FrontFacing && vR > .55) col = vec3(.86, .12, .15);
    col *= .62 + .42 * abs(normalize(vN).z);
    o = vec4(col, 1.);
}`

/** Where his head is in the picture, as fractions of it */
const HEAD = { x: 0.5, y: 0.53, rx: 0.43, ry: 0.41 }

/** The strips: every wedge gets its own copy of the jagged line it shares with its neighbour */
function petals(cx: number, cy: number, w: number, h: number, rand: () => number) {
    // Fewer and calmer on a phone, where eleven would come out as string
    const small = Math.min(w, h) < 600
    const PETALS = small ? 7 : 11
    const jag = small ? 0.55 : 1
    const layout = { aP: 2, aAxis: 2, aEdge: 1, aRnd: 4 }
    const data: number[] = []
    const index: number[] = []
    const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.15
    const cols = 14
    const rows = 90
    const step = (Math.PI * 2) / PETALS
    const lines = Array.from({ length: PETALS }, (_, i) => {
        const angle = i * step + (rand() - 0.5) * step * 0.55
        // A tear wanders: short sharp turns on top of a slow drift
        const off: number[] = []
        let drift = 0
        for (let k = 0; k <= rows; k++) {
            drift += (rand() - 0.5) * 13 * jag
            drift *= 0.94
            off.push(drift + (rand() - 0.5) * 9 * jag)
        }
        return { angle, off }
    })
    const radius = (k: number) => far * Math.pow(k / rows, 1.35)
    const edgeAngle = (i: number, k: number) => {
        const line = lines[((i % PETALS) + PETALS) % PETALS]
        const r = radius(k)
        return line.angle + (i >= PETALS ? Math.PI * 2 : 0) + (line.off[k] * Math.min(1, r / 60)) / Math.max(r, 14)
    }
    for (let i = 0; i < PETALS; i++) {
        const mid = (lines[i].angle + lines[(i + 1) % PETALS].angle + (i + 1 === PETALS ? Math.PI * 2 : 0)) / 2
        const rnd = [rand(), rand(), rand(), rand()]
        const base = data.length / 9
        for (let k = 0; k <= rows; k++) {
            const r = radius(k)
            const from = edgeAngle(i, k)
            const to = edgeAngle(i + 1, k)
            for (let j = 0; j <= cols; j++) {
                const a = mix(from, to, j / cols)
                const edge = Math.min(j, cols - j) * ((to - from) / cols) * r
                data.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(mid), Math.sin(mid), edge, ...rnd)
            }
        }
        for (let k = 0; k < rows; k++)
            for (let j = 0; j < cols; j++) {
                const a = base + k * (cols + 1) + j
                const b = a + cols + 1
                index.push(a, a + 1, b, a + 1, b + 1, b)
            }
    }
    return { layout, data, index, far }
}

/**
 * His face as a height map, for the moment it is pressed into the back of the
 * page: a dome where his head is, with the hair, brows, glasses and moustache
 * standing out of it. Only ever read as bumps; the picture itself isn't drawn.
 */
function relief(sticker: HTMLImageElement) {
    const w = 256
    const h = w
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    // Inside the vinyl border
    const from = sticker.naturalWidth * BAN_STICKER.border
    const size = sticker.naturalWidth - from * 2
    ctx.drawImage(sticker, from, from, size, size, 0, 0, w, h)
    const px = ctx.getImageData(0, 0, w, h).data
    const shape = new Float32Array(w * h)
    const ink = new Float32Array(w * h)
    for (let i = 0; i < shape.length; i++) {
        const x = ((i % w) / w - HEAD.x) / HEAD.rx
        const y = (Math.floor(i / w) / h - HEAD.y) / HEAD.ry
        // Rounded all the way down, so it reads as a head and not as a plate
        shape[i] = clamp(1.12 - (x * x + y * y)) ** 0.7
        // Black stands out furthest, his red lines a little
        const light = (0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]) / 255
        ink[i] = shape[i] * clamp(1.05 - light * 1.15)
    }
    const blur = (src: Float32Array, r: number) => {
        let a = src
        for (let pass = 0; pass < 3; pass++) {
            for (const [step, across, len, count] of [
                [1, w, w, h],
                [w, 1, h, w]
            ]) {
                const out = new Float32Array(a.length)
                for (let line = 0; line < count; line++) {
                    let sum = 0
                    const at = (i: number) => (i < 0 || i >= len ? 0 : a[line * across + i * step])
                    for (let i = -r; i <= r; i++) sum += at(i)
                    for (let i = 0; i < len; i++) {
                        out[line * across + i * step] = sum / (2 * r + 1)
                        sum += at(i + r + 1) - at(i - r)
                    }
                }
                a = out
            }
        }
        return a
    }
    const wide = blur(shape, 17)
    const near = blur(shape, 5)
    const lines = blur(ink, 2)
    const out = new Float32Array(shape.length)
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x
            const v = Math.pow(clamp(wide[i] * 1.15), 1.6) * 0.72 * (0.5 + 0.5 * near[i]) + lines[i] * near[i] * 0.2
            // Flat by the edge of the map, or the edge would show as a line in the page
            const edge = Math.min(x, w - 1 - x, y, h - 1 - y)
            out[i] = v * clamp(edge / 16) ** 2
        }
    return { data: out, w, h }
}

/** The same "random" every time, so a good tear stays a good tear */
function seeded(seed: number) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

export interface BurstOptions {
    page: Snapshot
    /** Where he knocks: the middle of the sticker he was behind */
    from: { x: number; y: number }
    /** Called once the canvas covers the page. Switch the page under it, and say where he should end up. */
    onCovered: () => Promise<{ x: number; y: number; width: number; tilt: number; red: [number, number, number] }>
    /** Where the visitor is pointing, in window pixels, to look at */
    pointer: () => { x: number; y: number } | null
}

export async function burst({ page, from, onCovered, pointer }: BurstOptions) {
    const { width: W, height: H } = page
    const stage = openStage(W, H, { solid: true })
    try {
        const { gl } = stage
        const sticker = await loadImage(BAN_STICKER.back)
        const rand = seeded(20)

        const pageTex = createTexture(gl, page.canvas)
        const headTex = createTexture(gl, sticker, { mips: true })
        const map = relief(sticker)
        const heightTex = createHeightTexture(gl, map.data, map.w, map.h)

        const pageProg = createProgram(gl, PAGE_VS, PAGE_FS)
        const backProg = createProgram(gl, BACK_VS, BACK_FS)
        const headProg = createProgram(gl, HEAD_VS, HEAD_FS)
        const scrapProg = createProgram(gl, SCRAP_VS, SCRAP_FS)

        const strips = petals(from.x, from.y, W, H, rand)
        const drawPage = createMesh(gl, pageProg, strips.layout, strips.data, strips.index)
        const quad = grid(1, 1)
        const drawBack = createMesh(gl, backProg, { aUv: 2 }, quad.data, quad.index)
        const face = grid(48, 48)
        const drawHead = createMesh(gl, headProg, { aUv: 2 }, face.data, face.index)
        const bits: number[] = []
        const order: number[] = []
        for (let i = 0; i < 90; i++) {
            const rnd = [rand(), rand(), rand(), rand()]
            const at = [(rand() - 0.5) * 150, (rand() - 0.5) * 150]
            const big = 7 + 30 * rand() ** 3
            const turn = rand() * 6.28
            for (let c = 0; c < 3; c++) {
                const a = turn + c * 2.09 + (rand() - 0.5) * 1.1
                const r = big * (0.6 + 0.7 * rand())
                bits.push(Math.cos(a) * r, Math.sin(a) * r, ...rnd, ...at)
                order.push(i * 3 + c)
            }
        }
        const drawBits = createMesh(gl, scrapProg, { aLocal: 2, aRnd: 4, aFrom: 2 }, bits, order)

        const far = Math.max(W, H) * 1.15
        // Big enough to fill the hole, whatever shape the window is
        const outW = Math.min(H * 0.78, W * 0.86)
        const leanW = Math.min(H * 0.74, W * 0.92)
        // Just wider than he is, so the torn page stays around him
        const hole = outW * 0.68
        // He leans where the sticker is, but not off the edge of the window
        const lean = {
            x: clamp(from.x, Math.min(leanW * 0.44, W / 2), Math.max(W - leanW * 0.44, W / 2)),
            y: clamp(from.y, Math.min(leanW * 0.42, H / 2), Math.max(H - leanW * 0.42, H / 2))
        }
        const out = { x: mix(lean.x, W / 2, 0.45), y: mix(lean.y, H / 2, 0.6) }
        let home: Awaited<ReturnType<typeof onCovered>> | null = null
        const covered = { asked: false }
        const look = { x: 0, y: 0 }
        let before = 0

        const draw = (t: number) => {
            const dt = Math.min(t - before, 0.05)
            before = t

            // ── Where everything is ──
            const k1 = thump(t - T.knock1, 0.05, 0.075)
            const k2 = thump(t - T.knock2, 0.05, 0.085)
            const push = easeInOut(span(t, T.lean, T.lean + 0.34))
            const strain = span(t, T.lean + 0.3, T.burst)
            const tremble = strain * (Math.sin(t * 71) + Math.sin(t * 113)) * 5
            const leanBy = (push * 150 + easeIn(strain, 2) * 90 + tremble) * (W < 600 ? 0.62 : 1)
            const since = t - T.burst
            const open = since <= 0 ? 0 : hole * spring(since, 1.15, 6.4)
            const curl = since <= 0 ? 0.6 : mix(0.9, 2.52, spring(since, 1.5, 6))
            const fly = easeIn(span(t, T.lunge, T.land + 0.2), 1.7)

            const lunge = easeIn(span(t, T.lunge, T.land), 2.6)
            // The spring dies away, but he has to be dead still and exactly in place at the end
            const landing =
                1 - (1 - spring(t - T.land, 1.7, 13)) * (1 - easeInOut(span(t, T.land + 0.08, T.end - 0.06)))
            const goal = home ?? { x: W / 2, y: H / 2, width: outW, tilt: 0, red: [0.898, 0.141, 0.169] as const }

            // Out of the hole, a sway, then everything at once
            const outBy = since <= 0 ? 0 : spring(since, 1.5, 6.2)
            const inHole = { z: mix(-760, 40, outBy), w: mix(leanW, outW, clamp(outBy)) }
            const big = far * 0.52
            const z = t < T.land ? mix(inHole.z, big, lunge) : mix(big, 0, landing)
            const settle = t < T.land ? 0 : landing
            const at = {
                x: mix(mix(lean.x, out.x, clamp(outBy)), goal.x, Math.max(settle, lunge * 0.55)),
                y: mix(mix(lean.y, out.y, clamp(outBy)), goal.y, Math.max(settle, lunge * 0.55))
            }
            const w = mix(inHole.w, goal.width, Math.max(settle, lunge * 0.5))
            const sway = clamp(outBy) * (1 - span(t, T.lunge, T.land))

            const shake =
                thump(t - T.knock1, 0.02, 0.07) * 5 +
                thump(t - T.knock2, 0.02, 0.08) * 9 +
                strain * (since < 0 ? 2.5 : 0) +
                thump(since, 0.03, 0.16) * 20 +
                thump(t - T.land, 0.02, 0.12) * 26
            const still = t > T.end - 0.06 ? 0 : 1
            const sx = Math.sin(t * 97) * shake * still
            const sy = Math.cos(t * 83) * shake * still
            const roll = Math.sin(t * 61) * shake * 0.0006 * still

            // ── Which way it is facing: left, right, then you ──
            const to = pointer() ?? { x: W / 2, y: H / 2 }
            const dx = to.x - at.x
            const dy = to.y - at.y
            const you = Math.atan2(dy, dx)
            const much = Math.min(1, Math.hypot(dx, dy) / (w * 0.3))
            let tx = Math.cos(you) * much
            let ty = Math.sin(you) * much
            if (t < T.look) [tx, ty] = [-1, -0.15]
            else if (t < T.look + 0.17) [tx, ty] = [1, 0.1]
            const quick = 1 - Math.exp(-dt * 17)
            look.x += (tx - look.x) * quick
            look.y += (ty - look.y) * quick

            // ── Draw ──
            gl.enable(gl.DEPTH_TEST)
            gl.depthFunc(gl.LEQUAL)
            gl.clearColor(...page.paper, 1)
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

            const common = (p: typeof pageProg) => {
                p.use()
                p.set('uView', W, H)
                p.set('uFar', far)
                p.set('uShake', sx, sy, roll)
            }

            if (since > 0) {
                gl.depthMask(false)
                backProg.use()
                backProg.set('uView', W, H)
                backProg.set('uC', at.x, at.y)
                backProg.set('uRed', ...goal.red)
                backProg.set('uTime', t)
                backProg.set('uLines', easeIn(span(t, T.lunge, T.land), 2))
                backProg.set('uCalm', span(t, T.lunge, T.land))
                drawBack()
                gl.depthMask(true)

                common(headProg)
                headProg.tex('uHead', 0, headTex)
                headProg.set('uAt', at.x, at.y)
                headProg.set('uSize', w, w)
                headProg.set('uZ', z)
                headProg.set('uTime', t)
                // Loose vinyl in the air, flat the moment it is down
                const loose = clamp(1 - span(t, T.land - 0.02, T.land + 0.12))
                headProg.set('uBend', loose * (0.34 + 0.5 * lunge))
                headProg.set('uWave', loose * 0.016)
                headProg.set('uGloss', loose)
                headProg.set(
                    'uTurn',
                    sway * look.x * 0.5,
                    sway * look.y * -0.22,
                    mix(sway * (Math.sin((t - T.burst) * 4.1 + 0.6) * 0.1 + look.x * 0.07), goal.tilt, settle)
                )
                headProg.set('uDim', mix(0.55, 1, clamp(outBy * 1.2)))
                drawHead()
            }

            if (t < T.land + 0.25) {
                common(pageProg)
                pageProg.tex('uPage', 0, pageTex)
                pageProg.tex('uHead', 1, headTex)
                pageProg.tex('uHeight', 2, heightTex)
                pageProg.set('uC', from.x, from.y)
                const second = t > T.knock2
                pageProg.set('uKnock', (second ? k2 * 105 : k1 * 74) * (W < 600 ? 0.7 : 1))
                pageProg.set('uKnockAt', from.x + (second ? 34 : -46), from.y + (second ? -18 : 26))
                pageProg.set('uKnockR', second ? 96 : 74)
                pageProg.set('uLean', leanBy * push)
                pageProg.set('uFace', lean.x - leanW / 2, lean.y - leanW / 2, leanW, leanW)
                pageProg.set('uOpen', open)
                pageProg.set('uCurl', curl)
                pageProg.set('uFly', fly)
                pageProg.set('uTime', t)
                pageProg.set(
                    'uCrack',
                    span(t, T.knock2, T.knock2 + 0.06) * 60 + push * 90 + easeIn(strain, 2) * strips.far * 0.42
                )
                pageProg.set('uPaper', 0.955, 0.945, 0.93)
                drawPage()
            }

            if (since > 0 && since < 1.6) {
                common(scrapProg)
                scrapProg.tex('uPage', 0, pageTex)
                scrapProg.set('uC', from.x, from.y)
                scrapProg.set('uT', since)
                scrapProg.set('uPaper', ...page.paper)
                drawBits()
            }

            // The first frame is the page as it was. Once it's up, change what is under it
            if (!covered.asked && t > 0.02) {
                covered.asked = true
                onCovered().then((rect) => (home = rect))
            }
        }

        if ('vibrate' in navigator) {
            // Two knocks and a crash, on the phones that can
            const gap = (a: number, b: number) => Math.round((b - a) * 1000)
            navigator.vibrate?.([
                0,
                gap(0, T.knock1),
                40,
                gap(T.knock1, T.knock2) - 40,
                60,
                gap(T.knock2, T.burst) - 60,
                160
            ])
        }
        await stage.play(T.end, draw)
    } finally {
        stage.close()
    }
}
