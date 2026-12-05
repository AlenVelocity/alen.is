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
    { name: 'setup', src: 'public/images/setup.jpg', size: 1400, border: 22, shape: 'round' }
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
async function banPrint(png) {
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const ink = [18, 10, 11]
    const red = [229, 36, 43]
    const paper = [246, 238, 232]
    for (let i = 0; i < data.length; i += 4) {
        const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
        // Posterised into three bands with a short blend between them
        const t = Math.min(1, Math.max(0, (l - 0.18) / 0.5))
        const from = t < 0.5 ? ink : red
        const to = t < 0.5 ? red : paper
        const k = t < 0.5 ? Math.min(1, t * 2.6) : Math.min(1, (t - 0.5) * 2.6)
        for (let c = 0; c < 3; c++) data[i + c] = Math.round(from[c] + (to[c] - from[c]) * k)
    }
    return sharp(data, { raw: info }).png().toBuffer()
}

async function withBorder(art, border, colour) {
    const pad = border + 4
    const padded = await sharp(art)
        .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer()
    if (border === 0) return padded
    const meta = await sharp(padded).metadata()
    // The border: the artwork's alpha, grown by `border`, softened and cut
    // back to a clean edge, then filled
    const grown = await sharp(padded)
        .extractChannel('alpha')
        .threshold(24)
        // sharp's morphology grows the dark side, so growing the light shape
        // is an erode
        .erode(border)
        .blur(1.2)
        .threshold(128)
        .blur(0.6)
        .toColourspace('b-w')
        .png()
        .toBuffer()
    const backing = await sharp({ create: { width: meta.width, height: meta.height, channels: 3, background: colour } })
        .joinChannel(grown)
        .png()
        .toBuffer()
    return sharp(backing)
        .composite([{ input: padded }])
        .png()
        .toBuffer()
}

async function write(buffer, file) {
    await sharp(buffer).trim({ threshold: 0 }).webp({ quality: 88, alphaQuality: 100 }).toFile(file)
    const m = await sharp(file).metadata()
    console.log(`${file}: ${m.width}x${m.height}`)
}

async function bake({ name, src, size, border, shape }) {
    const art = await cutOut(src, size, shape)
    mkdirSync('public/stickers/ban', { recursive: true })
    await write(await withBorder(art, border, '#ffffff'), `public/stickers/${name}.webp`)
    // Ban's are black vinyl, so they get a border even where Alen's has none
    await write(
        await withBorder(await banPrint(art), Math.max(border, 12), '#0b0a0a'),
        `public/stickers/ban/${name}.webp`
    )
}

for (const s of STICKERS) await bake(s)
