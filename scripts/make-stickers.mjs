// Bakes Alen's pictures into die-cut stickers: the picture, a white border
// that follows its outline, and a transparent background. Run with
// `node scripts/make-stickers.mjs` after adding a picture to the list below.
// Output goes to public/stickers/<name>.webp. The drop shadow is CSS, so it
// can lift when a sticker is picked up.
import { createRequire } from 'module'
import { mkdirSync } from 'fs'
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
    }
]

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
 */
async function banPrint(png, { paper: paperFrom = [0.66, 0.86], keepRed = false } = {}) {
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
        const toRed = smooth(0.16, 0.34, l)
        const toPaper = smooth(paperFrom[0], paperFrom[1], l)
        for (let c = 0; c < 3; c++) {
            const base = ink[c] + (red[c] - ink[c]) * toRed
            data[i + c] = Math.round(base + (paper[c] - base) * toPaper)
        }
    }
    return sharp(data, { raw: info }).png().toBuffer()
}

/** The artwork's alpha grown by `by` px, softened and cut back to a clean edge */
async function grow(png, by) {
    return (
        sharp(png)
            .extractChannel('alpha')
            .threshold(24)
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
async function withBorder(art, border, colour, keyline = 0, keylineColour = '#e5242b') {
    const pad = border + keyline + 4
    const padded = await sharp(art)
        .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer()
    if (border === 0) return padded
    const layers = [{ input: await fill(padded, await grow(padded, border), colour) }, { input: padded }]
    if (keyline) layers.unshift({ input: await fill(padded, await grow(padded, border + keyline), keylineColour) })
    const meta = await sharp(padded).metadata()
    return sharp({
        create: { width: meta.width, height: meta.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
    })
        .composite(layers)
        .png()
        .toBuffer()
}

async function write(buffer, file) {
    await sharp(buffer).trim({ threshold: 0 }).webp({ quality: 88, alphaQuality: 100 }).toFile(file)
    const m = await sharp(file).metadata()
    console.log(`${file}: ${m.width}x${m.height}`)
}

async function bake({ name, src, banSrc, banPaper, size, border, shape }) {
    const art = await cutOut(src, size, shape)
    const banArt = banSrc ? await cutOut(banSrc, size, shape) : art
    mkdirSync('public/stickers/ban', { recursive: true })
    await write(await withBorder(art, border, '#ffffff'), `public/stickers/${name}.webp`)
    // Ban's are black vinyl, so they get a border even where Alen's has none
    await write(
        await withBorder(
            await banPrint(banArt, { paper: banPaper, keepRed: !!banSrc }),
            Math.max(border, 12),
            '#0b0a0a',
            3
        ),
        `public/stickers/ban/${name}.webp`
    )
}

const only = process.argv.slice(2)
for (const s of STICKERS) if (!only.length || only.includes(s.name)) await bake(s)
