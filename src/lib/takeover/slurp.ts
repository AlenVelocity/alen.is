import { STICKERS } from '@/components/sticker/catalog'
import type { Snapshot } from './capture'
import {
    BACK_PRINT,
    PROJECT,
    clamp,
    createMesh,
    createProgram,
    createTexture,
    easeIn,
    easeInOut,
    easeOut,
    grid,
    mix,
    span,
    thump
} from './gl'
import { loadImage, openStage } from './stage'
import { BAN_STICKER } from '@/data/ban-sticker'

/**
 * Putting Ban back. The saucer turns up, gets its beam on him, and his whole
 * site comes unstuck from Alen's at the corners, gathers into a noodle, and is
 * slurped up. He is on the end of it, and his head doesn't fit through the
 * hatch. Two tugs, a gulp, and it leaves with him in the dome with the cats.
 *
 * Alen's page is live underneath the entire time, so there is nothing to wait
 * for: a click goes straight through to it.
 */

/** When things happen, in seconds */
const T = {
    hover: 0.5,
    corners: 0.44,
    slurp: 0.84,
    catch: 1.8,
    gone: 2.3,
    leave: 2.6,
    end: 3.15
}

const SHEET_VS = `
in vec2 aUv;
uniform vec2 uHatch; uniform float uReel, uGather, uTime, uShadow, uCurlR; uniform vec4 uCorner; uniform float uLong;
${PROJECT}
out vec2 vP; out vec3 vN; out vec3 vW; out float vIn; out float vFold;

float fold;

// A corner rolled back towards the middle, as far as "by"
vec3 corner(vec3 p, vec2 at, float by) {
    if (by <= 0.) return p;
    vec2 axis = normalize(uView * .5 - at);
    float s = dot(p.xy - at, axis);
    float d = by - s;
    if (d <= 0.) return p;
    float most = 2.7, a = min(d / uCurlR, most), rest = max(d - uCurlR * most, 0.);
    float s2 = by - uCurlR * sin(a) - cos(a) * rest;
    p.xy += axis * (s2 - s);
    p.z += uCurlR * (1. - cos(a)) + sin(a) * rest;
    return p;
}

vec3 bend(vec2 at) {
    vec3 p = vec3(at, 0.);
    p = corner(p, vec2(0., uView.y), uCorner.x);
    p = corner(p, uView, uCorner.y);
    p = corner(p, vec2(0.), uCorner.z);
    p = corner(p, vec2(uView.x, 0.), uCorner.w);

    // Around the hatch: how far down the noodle, and how far round
    vec2 d = p.xy - uHatch;
    float r = length(d);
    float a = atan(d.x, d.y);
    float left = max(r - uReel, 0.);
    float near = 1. - left / uLong;
    float g = clamp(uGather * 1.75 - (1. - near) * .8, 0., 1.);
    g = g * g * (3. - 2. * g);
    float tight = g * .9;
    // It whips about while it's being pulled, most at the loose end
    float whip = sin(left * .011 - uTime * 21.) * .16 * g * smoothstep(0., .5, left / uLong);
    float a2 = a * (1. - tight) + whip;
    vec2 q = uHatch + vec2(sin(a2), cos(a2)) * left;
    // Gathered cloth folds into pleats
    fold = cos(a * 13. + left * .004) * g;
    float pleat = fold * min(left * .16, 46.);
    float lift = p.z * (1. - g) + pleat + g * 40. * smoothstep(0., 120., left);
    // The whole sheet shivers once the beam has it
    lift += sin(at.x * .021 + uTime * 34.) * sin(at.y * .017 - uTime * 27.) * 5. * smoothstep(0., .2, uCorner.x / uView.x) * (1. - g);
    return vec3(q, lift);
}

void main() {
    vec2 at = aUv * uView;
    vec3 p = bend(at);
    vFold = fold;
    vec3 dx = bend(at + vec2(3., 0.)) - p, dy = bend(at + vec2(0., 3.)) - p;
    vec3 n = cross(dx, dy);
    vN = length(n) > 1e-5 ? normalize(n) : vec3(0., 0., 1.);
    vP = at; vW = p;
    vIn = length(p.xy - uHatch);
    if (uShadow > 0.) p = vec3(p.xy + vec2(p.z * .1 + 6., p.z * .3 + 16.), 0.);
    gl_Position = project(p);
    if (uShadow > 0.) gl_Position.z = .5 * gl_Position.w;
}`

const SHEET_FS = `
in vec2 vP; in vec3 vN; in vec3 vW; in float vIn; in float vFold;
uniform vec3 uInside;
uniform sampler2D uPage; uniform vec2 uView; uniform float uShadow, uFar, uLoose;
${BACK_PRINT}
out vec4 o;
void main() {
    if (vIn < 2.) discard;
    if (uShadow > 0.) { o = vec4(0., 0., 0., uShadow); return; }
    vec3 n = normalize(vN);
    bool back = n.z < 0.;
    vec3 col = back ? backPrint(vP) : texture(uPage, vP / uView).rgb;
    // Folded up, every other pleat is the side you couldn't see
    if (!back) col = mix(col, uInside, smoothstep(.05, .3, -vFold));
    if (back) n = -n;
    vec3 light = normalize(vec3(-.35, -.7, .75));
    float lit = max(dot(n, light), 0.) / light.z;
    vec3 eye = normalize(vec3(uView * .5, uFar) - vW);
    float flatness = pow(clamp(n.z, 0., 1.), 70.);
    float shine = pow(max(dot(reflect(-light, n), eye), 0.), 22.) * (1. - flatness);
    col *= mix(clamp(.32 + .68 * lit, .18, 1.2), 1., flatness);
    col += shine * .36;
    // Green light from the saucer on the folds nearest to it
    col += vec3(.1, .95, .62) * uLoose * .3 * exp(-vIn / 260.);
    o = vec4(col, 1.);
}`

const BEAM_VS = `
in vec2 aUv; uniform vec2 uHatch, uReach; uniform vec2 uWide;
${PROJECT}
out vec2 vB;
void main() {
    float w = mix(uWide.x, uWide.y, aUv.y);
    vB = vec2(aUv.x * 2. - 1., aUv.y);
    gl_Position = project(vec3(uHatch.x + (aUv.x - .5) * w, uHatch.y + aUv.y * uReach.y, 0.));
}`

const BEAM_FS = `
in vec2 vB; uniform float uOn, uTime; out vec4 o;
void main() {
    float edge = 1. - smoothstep(.55, 1., abs(vB.x));
    float rings = .82 + .18 * sin(vB.y * 46. + uTime * 30.);
    float a = uOn * edge * rings * (1. - vB.y * .82) * .34;
    // Mostly light, with enough paint in it to show on a white page
    o = vec4(vec3(.3, 1., .74) * a, a * .55);
}`

const SAUCER_VS = `
in vec2 aUv; uniform vec2 uAt, uSize; uniform float uTilt;
${PROJECT}
out vec2 vUv;
void main() {
    vec2 p = (aUv - .5) * uSize;
    float c = cos(uTilt), s = sin(uTilt);
    vUv = aUv;
    gl_Position = project(vec3(uAt + mat2(c, s, -s, c) * p, 0.));
}`

const SAUCER_FS = `
in vec2 vUv; uniform sampler2D uArt; uniform float uGlow, uInk; out vec4 o;
void main() {
    vec4 t = texture(uArt, vUv, -.5);
    if (uInk > 0.) { o = vec4(0., 0., 0., t.a * uInk); return; }
    t.rgb += vec3(.2, .9, .6) * uGlow * smoothstep(.45, 1., vUv.y) * t.a * .35;
    o = t;
}`

export interface SlurpOptions {
    page: Snapshot
    /** The saucer already on the page, if this one is it: its middle, width and tilt */
    parked: { x: number; y: number; width: number; tilt: number } | null
    /** Called once the canvas covers the page: put Alen back under it */
    onCovered: () => void
}

export async function slurp({ page, parked, onCovered }: SlurpOptions) {
    const { width: W, height: H } = page
    const stage = openStage(W, H, { solid: false })
    try {
        const { gl } = stage
        const [saucerArt, sticker] = await Promise.all(['/stickers/ufosheens.webp', BAN_STICKER.back].map(loadImage))
        const pageTex = createTexture(gl, page.canvas)
        const saucerTex = createTexture(gl, saucerArt, { mips: true })
        const himTex = createTexture(gl, sticker, { mips: true })

        const sheetProg = createProgram(gl, SHEET_VS, SHEET_FS)
        const beamProg = createProgram(gl, BEAM_VS, BEAM_FS)
        const saucerProg = createProgram(gl, SAUCER_VS, SAUCER_FS)
        const cloth = grid(150, 150)
        const drawSheet = createMesh(gl, sheetProg, { aUv: 2 }, cloth.data, cloth.index)
        const quad = grid(1, 1)
        const drawBeam = createMesh(gl, beamProg, { aUv: 2 }, quad.data, quad.index)
        const drawSaucer = createMesh(gl, saucerProg, { aUv: 2 }, quad.data, quad.index)

        const shape = STICKERS.ufosheens.h / STICKERS.ufosheens.w
        const big = Math.min(W * 0.62, 380)
        const hover = { x: W / 2, y: Math.max((big * shape) / 2 + 14, H * 0.13) }
        const start = parked ?? { x: W * 0.86, y: -big, width: big * 0.8, tilt: 0.35 }
        const far = Math.max(W, H) * 1.15
        const short = Math.min(W, H)
        // His pages are black with a red back, except /ban, which is red already
        const inside =
            page.paper[0] - page.paper[1] > 0.4 ? ([0.07, 0.04, 0.045] as const) : ([0.88, 0.13, 0.16] as const)
        let covered = false

        const draw = (t: number) => {
            // ── The saucer ──
            const come = easeInOut(span(t, parked ? 0.06 : 0, T.hover))
            const dip = parked ? Math.sin(span(t, 0, 0.12) * Math.PI) * 14 : 0
            const pulling = span(t, T.slurp, T.slurp + 0.2) * (1 - span(t, T.gone, T.gone + 0.08))
            const tug1 = thump(t - T.catch - 0.12, 0.05, 0.05)
            const tug2 = thump(t - T.catch - 0.26, 0.05, 0.05)
            const gulp = t - T.gone
            const go = easeIn(span(t, T.leave, T.end), 2.4)
            const back = Math.sin(span(t, T.leave - 0.16, T.leave + 0.12) * Math.PI)
            const at = {
                x: mix(start.x, hover.x, come) + Math.sin(come * Math.PI) * (parked ? W * 0.12 : -W * 0.05),
                y: mix(start.y, hover.y, come) + dip - Math.sin(come * Math.PI) * (parked ? H * 0.05 : 0)
            }
            at.x += Math.sin(t * 2.6) * 6 * come + Math.sin(t * 91) * 2.6 * pulling
            at.y += Math.sin(t * 3.7) * 5 * come + Math.cos(t * 83) * 2.2 * pulling - (tug1 + tug2 * 1.4) * 34
            at.x += go * W * 0.85 - back * 26
            at.y += -go * (H * 0.5 + big) + back * 12
            // Swallowing: wide, then tall, then itself
            const swallow = gulp > 0 ? Math.exp(-gulp * 7) * Math.sin(gulp * 21 + 0.5) : 0
            const width = mix(start.width, big, come) * (1 + swallow * 0.34 + pulling * 0.03)
            const height = mix(start.width, big, come) * shape * (1 - swallow * 0.26 + go * 0.12)
            const tilt =
                mix(start.tilt, 0, come) +
                Math.sin(come * Math.PI) * (parked ? 0.22 : -0.3) +
                go * 0.5 -
                back * 0.22 +
                (tug1 - tug2) * 0.12
            const hatch = { x: at.x, y: at.y + height * 0.3 }

            // ── The sheet ──
            const long = Math.hypot(Math.max(hatch.x, W - hatch.x), H - hatch.y) * 1.02
            const gather = easeInOut(span(t, T.slurp - 0.06, T.slurp + 0.78))
            const pop = (i: number) => {
                const x = t - T.corners - i * 0.075
                return x <= 0 ? 0 : (1 - Math.exp(-7 * x) * Math.cos(15 * x)) * short * (0.3 + 0.05 * i) * (1 - gather)
            }
            // Reeled in faster and faster, then the end of it catches
            const reel = Math.pow(span(t, T.slurp + 0.22, T.catch), 1.6) * 0.97

            // ── Him, on the end of it ──
            // The same sum as the sheet's loose end, so he hangs off it
            const left = Math.max(long * 0.97 - reel * long, 0)
            const whip = Math.sin(left * 0.011 - t * 21) * 0.16 * gather * clamp(left / long / 0.5)
            const pop1 = span(t, T.slurp + 0.3, T.slurp + 0.5)
            const wedged = t > T.catch - 0.02
            const bonk = thump(t - T.catch, 0.03, 0.09)
            const squeeze = easeIn(span(t, T.catch + 0.3, T.gone), 2)
            const headW = big * 0.5
            const rest = headW * 0.34
            const him = {
                x: hatch.x + Math.sin(whip) * left,
                y: hatch.y + Math.max(Math.cos(whip) * left, rest) - (tug1 + tug2) * 5 - squeeze * headW * 0.75,
                w: headW * easeOut(pop1) * (1 + bonk * 0.16 - (tug1 + tug2) * 0.14) * (1 - squeeze * 0.62),
                h: headW * easeOut(pop1) * (1 - bonk * 0.2 + (tug1 + tug2) * 0.2) * (1 + squeeze * 0.35),
                tilt: wedged ? Math.sin(t * 60) * 0.05 * (1 - squeeze) : -whip * 1.6 + Math.sin(t * 9) * 0.14
            }

            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
            const common = (p: typeof sheetProg) => {
                p.use()
                p.set('uView', W, H)
                p.set('uFar', far)
                p.set('uShake', 0, 0, 0)
            }

            if (t < T.gone) {
                common(sheetProg)
                sheetProg.tex('uPage', 0, pageTex)
                sheetProg.tex('uHead', 1, himTex)
                sheetProg.set('uHatch', hatch.x, hatch.y)
                sheetProg.set('uReel', reel * long)
                sheetProg.set('uGather', gather)
                sheetProg.set('uInside', ...inside)
                sheetProg.set('uLong', long)
                sheetProg.set('uTime', t)
                sheetProg.set('uCurlR', short * 0.055)
                sheetProg.set('uCorner', pop(0), pop(1), pop(2), pop(3))
                sheetProg.set('uLoose', span(t, T.hover, T.slurp))
                gl.enable(gl.DEPTH_TEST)
                // Its shadow on Alen's page, each pixel darkened once
                gl.depthFunc(gl.LESS)
                sheetProg.set('uShadow', 0.2 * span(t, T.corners, T.corners + 0.2))
                if (t > T.corners) drawSheet()
                gl.clear(gl.DEPTH_BUFFER_BIT)
                gl.depthFunc(gl.LEQUAL)
                sheetProg.set('uShadow', 0)
                drawSheet()
                gl.disable(gl.DEPTH_TEST)
            }

            const on = easeOut(span(t, T.hover - 0.08, T.hover + 0.08)) * (1 - span(t, T.gone, T.gone + 0.12))
            if (on > 0) {
                common(beamProg)
                beamProg.set('uHatch', hatch.x, hatch.y)
                beamProg.set('uReach', 0, H - hatch.y + 40)
                beamProg.set('uWide', width * 0.3, mix(W * 0.95, width * 0.9, gather))
                beamProg.set('uOn', on)
                beamProg.set('uTime', t)
                drawBeam()
            }

            common(saucerProg)
            if (pop1 > 0 && t < T.gone) {
                saucerProg.tex('uArt', 0, himTex)
                saucerProg.set('uSize', him.w, him.h)
                saucerProg.set('uTilt', him.tilt)
                saucerProg.set('uGlow', 0)
                saucerProg.set('uInk', 0.16)
                saucerProg.set('uAt', him.x + 6, him.y + 14)
                drawSaucer()
                saucerProg.set('uInk', 0)
                saucerProg.set('uAt', him.x, him.y)
                drawSaucer()
            }
            if (gulp > 0) {
                // The dome is glass: he comes up behind the cats, not happy about it
                const up = 1 - Math.exp(-gulp * 11) * Math.cos(gulp * 15)
                const small = width * 0.17
                const rise = height * (0.02 + 0.21 * up)
                saucerProg.tex('uArt', 0, himTex)
                saucerProg.set('uInk', 0)
                saucerProg.set('uGlow', 0)
                saucerProg.set('uSize', small, small)
                saucerProg.set('uTilt', tilt)
                saucerProg.set('uAt', at.x + Math.sin(tilt) * rise, at.y - Math.cos(tilt) * rise)
                drawSaucer()
            }
            saucerProg.tex('uArt', 0, saucerTex)
            saucerProg.set('uSize', width, height)
            saucerProg.set('uTilt', tilt)
            saucerProg.set('uGlow', on)
            saucerProg.set('uInk', 0.14)
            saucerProg.set('uAt', at.x + 5, at.y + 16 * come + 4)
            drawSaucer()
            saucerProg.set('uInk', 0)
            saucerProg.set('uAt', at.x, at.y)
            drawSaucer()

            if (!covered && t > 0.02) {
                covered = true
                onCovered()
            }
        }

        if ('vibrate' in navigator) navigator.vibrate?.([0, T.catch * 1000, 30, 110, 40, 140, 90])
        await stage.play(T.end, draw)
    } finally {
        stage.close()
    }
}
