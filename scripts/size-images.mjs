// Saves Alen's pictures at the size the site shows them. Next's image optimizer
// is off (see `images` in next.config.mjs), so what sits in public/ is what
// gets downloaded, and a 1.8 MB product shot in a 128px box is 1.8 MB.
//
// Run `node scripts/size-images.mjs` after adding a picture to public/gear, and
// point the page at the .webp it makes. The originals stay where they are.
import { createRequire } from 'module'
import { readdirSync } from 'fs'
const require = createRequire(import.meta.url)
let sharp
try {
    sharp = require('sharp')
} catch {
    // pnpm keeps sharp inside .pnpm when it is only a dependency of next
    const dir = readdirSync('node_modules/.pnpm').find((d) => d.startsWith('sharp@'))
    sharp = require(`../node_modules/.pnpm/${dir}/node_modules/sharp`)
}

/** Widths are three times the size on the page, for phone screens */
const pictures = [
    // The hover preview on /using: 128px
    ...readdirSync('public/gear')
        .filter((file) => /\.(png|jpe?g)$/.test(file))
        .map((file) => ({ src: `public/gear/${file}`, width: 384 })),
    // The Wrapped card on /listening: 252px
    { src: 'public/images/sumika-wrapped.png', width: 756 }
]

for (const { src, width } of pictures) {
    const out = src.replace(/\.\w+$/, '.webp')
    const { size, height } = await sharp(src)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 85, alphaQuality: 100 })
        .toFile(out)
    console.log(`${out}: ${width}x${height}, ${Math.round(size / 1024)} KB`)
}
