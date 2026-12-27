// Bakes Alen's pictures into die-cut stickers: the picture, a white border
// that follows its outline, and a transparent background. Run with
// `node scripts/make-stickers.mjs` after adding a picture to the list below.
// Output goes to public/stickers/<name>.webp. The drop shadow is CSS, so it
// can lift when a sticker is picked up.
import { createRequire } from 'module'
import { mkdirSync } from 'fs'
import { dirname } from 'path'
const require = createRequire(import.meta.url)
let sharp
try {
    sharp = require('sharp')
} catch {
    // pnpm keeps sharp inside .pnpm when it is only a dependency of next
    const { readdirSync } = require('fs')
    const dir = readdirSync('node_modules/.pnpm').find((d) => d.startsWith('sharp@'))
    sharp = require(`../node_modules/.pnpm/${dir}/node_modules/sharp`)
}

/**
 * name: output file name
 * src: source picture
 * size: longest side of the artwork before the border, in px
 * border: white border width, in px
 * shape: 'cut' follows the artwork's own outline (needs transparency),
 *        'circle' and 'round' crop an opaque photo first
 * banSrc: Ban's own version of the picture, when there is one. It still goes
 *         through his print, so it matches his other stickers.
 * banSize: Ban's size, when he is shown bigger than Alen is
 * printed: banSrc is already in his inks, so it skips his print
 * enlarge: the sticker is bigger than its picture, so scale it up with care
 * thin: things narrower than this many px (whiskers) stay in the picture, but
 *       the cut doesn't follow them out
 *
 * Pass names to bake only those: `node scripts/make-stickers.mjs alienme`
 */
const STICKERS = [
    { name: 'aliensheen', src: 'public/aliensheen.webp', size: 480, border: 16, shape: 'cut' },
    { name: 'ufosheens', src: 'public/ufosheens.png', size: 560, border: 16, shape: 'cut' },
    { name: 'pusheen', src: 'public/pusheen.png', size: 400, border: 14, shape: 'cut' },
    { name: 'naho', src: 'public/images/naho.png', size: 440, border: 14, shape: 'cut' },
    { name: 'logo', src: 'public/logo.png', size: 900, border: 0, shape: 'cut' },
    { name: 'rakko', src: 'public/images/me-rakko.jpg', size: 520, border: 18, shape: 'circle' },
    { name: 'rinu', src: 'public/images/rinu-cool.webp', size: 460, border: 16, shape: 'round' },
    { name: 'bicat', src: 'public/bicat.jpg', size: 560, border: 16, shape: 'round' },
    { name: 'setup', src: 'public/images/setup.jpg', size: 1400, border: 22, shape: 'round' },
    { name: 'shelf', src: 'public/images/shelf.jpg', size: 1000, border: 18, shape: 'round' },
    // Drawn by Aneth, Diana and Aarin for his birthday. Ban's versions have the red antenna and the eyebrows
    {
        name: 'alienme',
        src: 'public/images/alien-me.png',
        banSrc: 'public/images/alien-me-evil.png',
        // A paler print, so his red antenna shows against the background
        banPaper: [0.5, 0.7],
        size: 560,
        border: 16,
        shape: 'round'
    },
    {
        name: 'alienme-head',
        src: 'public/images/alien-me-head.png',
        banSrc: 'public/images/alien-me-head-evil.png',
        size: 400,
        border: 14,
        shape: 'round'
    },
    // The same sticker for /ban and the takeover. The drawing is 505px across and
    // Ban's side fills most of a retina screen
    {
        name: 'alienme-head-big',
        src: 'public/images/alien-me-head.png',
        banSrc: 'public/images/alien-me-head-evil.png',
        size: 1200,
        banSize: 2400,
        enlarge: true,
        border: 42,
        shape: 'round'
    },
    // The projects on /building, cut out of the projects themselves. Where each
    // piece came from is in art/projects/README.md
    {
        name: 'projects/meow-cloud',
        // The letters made paper, or they would print as black as the shadows between the clouds
        banSrc: 'art/projects/meow-cloud-ban.webp',
        src: 'art/projects/meow-cloud.webp',
        size: 1280,
        border: 13,
        shape: 'cut',
        quality: 80
    },
    {
        name: 'projects/meow-cat',
        src: 'art/projects/meow-cat.webp',
        size: 430,
        border: 12,
        shape: 'cut',
        quality: 80,
        thin: 4
    },
    {
        name: 'projects/meow-tv',
        src: 'art/projects/meow-tv.webp',
        banPaper: [0.74, 0.95],
        size: 792,
        border: 12,
        shape: 'cut',
        quality: 80
    },
    {
        name: 'projects/meow-box',
        src: 'art/projects/meow-box.webp',
        size: 640,
        border: 12,
        shape: 'cut',
        quality: 80,
        thin: 4
    },
    {
        name: 'projects/fling-pocket',
        src: 'art/projects/fling-pocket.svg',
        size: 1100,
        border: 12,
        shape: 'cut',
        quality: 80
    },
    ...['csv', 'pdf', 'wave', 'vinyl', 'film'].map((print) => ({
        name: `projects/fling-${print}`,
        src: `art/projects/fling-${print}.webp`,
        size: 418,
        border: 10,
        shape: 'cut',
        quality: 80
    })),
    {
        name: 'projects/loop',
        banSrc: 'art/projects/loop-ban.svg',
        printed: true,
        src: 'art/projects/loop.svg',
        size: 760,
        border: 28,
        shape: 'cut',
        quality: 80
    },
    { name: 'projects/wand', src: 'art/projects/wand.webp', size: 940, border: 12, shape: 'cut', quality: 80 },
    { name: 'projects/cube', src: 'art/projects/cube.svg', size: 560, border: 13, shape: 'cut', quality: 80 },
    ...['valdle', 'infinity', 'wa-sticker-formatter', 'kalidokit', 'whatsapp-botto', 't2chat'].map((shot) => ({
        name: `projects/${shot}`,
        src: `public/projects/${shot}.jpg`,
        size: 440,
        border: 11,
        shape: 'round',
        quality: 80
    }))
]

/**
 * A small drawing made bigger without going soft. Plain scaling blurs every
 * line and keeps the pixel steps of the small one. This irons the grain out of
 * the flat parts, smooths the steps away and tightens the lines again. It
 * never goes darker or lighter than the drawing already is around that spot,
 * so there are no halos and nothing is in it that wasn't drawn.
 */
async function enlarge(src, size) {
    const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const { width: w, height: h, channels } = info
    const by = size / Math.max(w, h)
    const [W, H] = [Math.round(w * by), Math.round(h * by)]
    const drawn = [0, 1, 2].map((c) => Float32Array.from({ length: w * h }, (_, i) => data[i * channels + c]))
    const out = Buffer.alloc(W * H * 3)
    iron(drawn, w, h).forEach((px, c) => {
        const [smooth, around, darkest, lightest] = [
            soften(px, w, h, 0.75),
            soften(px, w, h, 1.7),
            reach(px, w, h, Math.min),
            reach(px, w, h, Math.max)
        ].map((small) => scaleUp(small, w, h, W, H))
        for (let i = 0; i < smooth.length; i++) {
            const tight = smooth[i] + (smooth[i] - around[i]) * 2.2
            const v = Math.min(lightest[i], Math.max(darkest[i], tight))
            // Rounded up or down by a fine fixed pattern, so a slow fade doesn't turn into stripes
            const grain = (52.9829189 * ((0.06711056 * (i % W) + 0.00583715 * Math.floor(i / W)) % 1)) % 1
            out[i * 3 + c] = Math.floor(v + grain)
        }
    })
    return sharp(out, { raw: { width: W, height: H, channels: 3 } })
        .png()
        .toBuffer()
}

/** A blur that only mixes colours that are nearly the same (a bilateral filter), so lines stay out of it */
function iron(planes, w, h) {
    const [far, near, r] = [2.4, 9, 6]
    const out = planes.map((p) => new Float32Array(p.length))
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const at = y * w + x
            const sum = [0, 0, 0]
            let all = 0
            for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++)
                for (let i = Math.max(0, x - r); i <= Math.min(w - 1, x + r); i++) {
                    const to = j * w + i
                    const off = planes.reduce((d, p) => d + (p[to] - p[at]) ** 2, 0)
                    const k = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (2 * far * far) - off / (2 * near * near))
                    all += k
                    planes.forEach((p, c) => (sum[c] += p[to] * k))
                }
            out.forEach((p, c) => (p[at] = sum[c] / all))
        }
    return out
}

/** Every pixel swapped for the darkest or lightest within two of it */
function reach(px, w, h, pick) {
    return px.map((v, at) => {
        const x = at % w
        const y = (at - x) / w
        for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++)
            for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) v = pick(v, px[j * w + i])
        return v
    })
}

/** A Gaussian blur, in fractions: rounding to 8 bits here shows up as bands in the print */
function soften(px, w, h, sigma) {
    const r = Math.ceil(sigma * 3)
    const taps = Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)))
    const sum = taps.reduce((a, b) => a + b, 0)
    const pass = (from, dx, dy) =>
        from.map((_, at) => {
            const x = at % w
            const y = (at - x) / w
            let v = 0
            for (let k = -r; k <= r; k++) {
                const X = Math.min(w - 1, Math.max(0, x + k * dx))
                const Y = Math.min(h - 1, Math.max(0, y + k * dy))
                v += from[Y * w + X] * taps[k + r]
            }
            return v / sum
        })
    return pass(pass(px, 1, 0), 0, 1)
}

/** Cubic (B-spline) scaling, one direction and then the other */
function scaleUp(px, w, h, W, H) {
    const taps = (n, N) =>
        Array.from({ length: N }, (_, i) => {
            const at = ((i + 0.5) * n) / N - 0.5
            const from = Math.floor(at)
            const t = at - from
            const weights = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3]
            return weights.map((k, j) => [Math.min(n - 1, Math.max(0, from - 1 + j)), k / 6])
        })
    const wide = new Float32Array(W * h)
    taps(w, W).forEach((ks, x) => {
        for (let y = 0; y < h; y++) for (const [i, k] of ks) wide[y * W + x] += px[y * w + i] * k
    })
    const out = new Float32Array(W * H)
    taps(h, H).forEach((ks, y) => {
        for (const [j, k] of ks) for (let x = 0; x < W; x++) out[y * W + x] += wide[j * W + x] * k
    })
    return out
}

async function cutOut(src, size, shape) {
    const img = sharp(src).resize(size, size, { fit: 'inside' }).ensureAlpha()
    if (shape === 'cut') return img.png().toBuffer()
    const { width, height } = await img.metadata().then(async () => {
        const b = await img.clone().png().toBuffer()
        return sharp(b).metadata()
    })
    const r = shape === 'circle' ? Math.min(width, height) / 2 : Math.round(Math.min(width, height) * 0.06)
    const mask =
        shape === 'circle'
            ? `<svg width="${width}" height="${height}"><circle cx="${width / 2}" cy="${height / 2}" r="${r}" fill="#fff"/></svg>`
            : `<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${r}" fill="#fff"/></svg>`
    return img
        .composite([{ input: Buffer.from(mask), blend: 'dest-in' }])
        .png()
        .toBuffer()
}

/**
 * Ban's side of a sticker: the same picture printed in three inks (black,
 * his red, the paper), the way a cheap one-colour re-print comes out
 */
/**
 * paper: where the highlights start turning to paper (lower = more paper).
 * keepRed: anything already strongly red in the picture stays red, so a red
 * detail Ban drew in himself isn't lost in the print.
 * crisp: black stops where red starts, for a print big enough to see the join.
 */
async function banPrint(png, { paper: paperFrom = [0.66, 0.86], keepRed = false, crisp = false } = {}) {
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const ink = [18, 10, 11]
    const red = [229, 36, 43]
    const paper = [246, 238, 232]
    const lum = (i) => (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255

    // Each picture is levelled first (its own 3rd to 97th percentile of
    // brightness becomes black to white), so a pale drawing doesn't print as
    // blank paper and a night photo doesn't print as solid ink
    const seen = []
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) seen.push(lum(i))
    seen.sort((a, b) => a - b)
    const lo = seen[Math.floor(seen.length * 0.03)] ?? 0
    const hi = seen[Math.floor(seen.length * 0.97)] ?? 1
    const span = Math.max(0.15, hi - lo)

    const smooth = (a, b, x) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
        return t * t * (3 - 2 * t)
    }
    for (let i = 0; i < data.length; i += 4) {
        if (keepRed && data[i] > 150 && data[i] - Math.max(data[i + 1], data[i + 2]) > 70) {
            data[i] = red[0]
            data[i + 1] = red[1]
            data[i + 2] = red[2]
            continue
        }
        const l = Math.min(1, Math.max(0, (lum(i) - lo) / span))
        // Three inks: shadows in black, the middle in red, highlights in paper.
        // The red band is wide on purpose: it is Ban's colour, not an accent.
        const toRed = crisp ? smooth(0.21, 0.29, l) : smooth(0.16, 0.34, l)
        const toPaper = smooth(paperFrom[0], paperFrom[1], l)
        for (let c = 0; c < 3; c++) {
            const base = ink[c] + (red[c] - ink[c]) * toRed
            data[i + c] = Math.round(base + (paper[c] - base) * toPaper)
        }
    }
    return sharp(data, { raw: info }).png().toBuffer()
}

/** The artwork's alpha grown by `by` px, softened and cut back to a clean edge */
async function grow(png, by, thin = 0) {
    let shape = await sharp(png).extractChannel('alpha').threshold(24).png().toBuffer()
    // Shrunk and grown back: whatever was narrower than that is gone from the shape
    if (thin)
        shape = await sharp(await sharp(shape).dilate(thin).png().toBuffer())
            .erode(thin)
            .png()
            .toBuffer()
    return (
        sharp(shape)
            // sharp's morphology grows the dark side, so growing the light shape
            // is an erode
            .erode(by)
            .blur(1.2)
            .threshold(128)
            .blur(0.6)
            .toColourspace('b-w')
            .png()
            .toBuffer()
    )
}

async function fill(png, mask, colour) {
    const meta = await sharp(png).metadata()
    return sharp({ create: { width: meta.width, height: meta.height, channels: 3, background: colour } })
        .joinChannel(mask)
        .png()
        .toBuffer()
}

/**
 * The die-cut: a border of `colour` around the artwork's shape. `keyline`
 * adds a thin second edge outside it (Ban's red line round his black vinyl,
 * so the cut still shows on a black page).
 */
async function withBorder(art, border, colour, keyline = 0, thin = 0, keylineColour = '#e5242b') {
    const pad = border + keyline + 4
    const padded = await sharp(art)
        .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer()
    if (border === 0) return padded
    const edge = await grow(padded, border, thin)
    const vinyl = await fill(padded, edge, colour)
    // A whisker that reaches past the vinyl is cut off with it
    const picture = thin
        ? await sharp(padded)
              .composite([{ input: vinyl, blend: 'dest-in' }])
              .png()
              .toBuffer()
        : padded
    const layers = [{ input: vinyl }, { input: picture }]
    if (keyline)
        layers.unshift({ input: await fill(padded, await grow(padded, border + keyline, thin), keylineColour) })
    const meta = await sharp(padded).metadata()
    return sharp({
        create: { width: meta.width, height: meta.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
    })
        .composite(layers)
        .png()
        .toBuffer()
}

async function write(buffer, file, quality = 88) {
    await sharp(buffer).trim({ threshold: 0 }).webp({ quality, alphaQuality: 100 }).toFile(file)
    const m = await sharp(file).metadata()
    console.log(`${file}: ${m.width}x${m.height}`)
}

async function bake({
    name,
    src,
    banSrc,
    banPaper,
    size,
    banSize = size,
    enlarge: small,
    border,
    shape,
    thin,
    quality,
    printed
}) {
    const cut = async (from, to) => cutOut(small ? await enlarge(from, to) : from, to, shape)
    const art = await cut(src, size)
    const banArt = banSrc || banSize !== size ? await cut(banSrc ?? src, banSize) : art
    const bigger = banSize / size
    mkdirSync(dirname(`public/stickers/ban/${name}`), { recursive: true })
    mkdirSync(dirname(`public/stickers/${name}`), { recursive: true })
    await write(await withBorder(art, border, '#ffffff', 0, thin), `public/stickers/${name}.webp`, quality)
    // Ban's are black vinyl, so they get a border even where Alen's has none
    await write(
        await withBorder(
            printed
                ? banArt
                : await banPrint(banArt, {
                      paper: banPaper,
                      keepRed: !!banSrc && !name.startsWith('projects/'),
                      crisp: small
                  }),
            Math.round(Math.max(border, 12) * bigger),
            '#0b0a0a',
            Math.round(3 * bigger),
            thin
        ),
        `public/stickers/ban/${name}.webp`,
        quality
    )
}

const only = process.argv.slice(2)
// Several at once. A folder name bakes everything in it: `node scripts/make-stickers.mjs projects`
const wanted = STICKERS.filter(({ name }) => !only.length || only.some((o) => o === name || name.startsWith(`${o}/`)))
await Promise.all(
    [0, 1, 2, 3].map(async (lane) => {
        for (let i = lane; i < wanted.length; i += 4) await bake(wanted[i])
    })
)
