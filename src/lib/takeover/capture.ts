/**
 * A picture of the page as it is on screen right now, so the takeover can
 * bend, tear and throw the real thing instead of a drawing of it.
 *
 * The browser has no "screenshot this" call, but it will draw an SVG, and an
 * SVG can hold HTML. So: copy the DOM into one, put the site's own
 * stylesheets, the fonts in use and the pictures on screen inside it as data
 * (an SVG drawn as an image can't fetch anything), and draw that to a canvas.
 * Everything here is same-origin, so the canvas stays readable by WebGL.
 */

const XHTML = 'http://www.w3.org/1999/xhtml'

/** Files already turned into data: URLs, kept for the way back */
const inlined = new Map<string, Promise<string | null>>()

function inline(url: string): Promise<string | null> {
    let hit = inlined.get(url)
    if (!hit) {
        hit = fetch(url)
            .then((r) => (r.ok ? r.blob() : Promise.reject()))
            .then(
                (blob) =>
                    new Promise<string>((resolve, reject) => {
                        const reader = new FileReader()
                        reader.onload = () => resolve(reader.result as string)
                        reader.onerror = reject
                        reader.readAsDataURL(blob)
                    })
            )
            // Another site's picture that won't let itself be read: left out
            .catch(() => null)
        inlined.set(url, hit)
    }
    return hit
}

const unquote = (s: string) => s.replace(/["']/g, '').trim()

/** One @font-face kept only if the page has actually loaded it, with its file inside it */
async function inlineFonts(css: string, base: string) {
    const loaded = new Set<string>()
    document.fonts.forEach((f) => {
        if (f.status === 'loaded') loaded.add(unquote(f.family) + '|' + rangeKey(f.unicodeRange))
    })
    const faces = css.match(/@font-face\s*{[^}]*}/g) ?? []
    const kept = await Promise.all(
        faces.map(async (face) => {
            const family = unquote(face.match(/font-family:\s*([^;}]+)/)?.[1] ?? '')
            const range = face.match(/unicode-range:\s*([^;}]+)/i)?.[1] ?? 'U+0-10FFFF'
            const src = face.match(/url\(([^)]+)\)/)?.[1]
            if (!src || !loaded.has(family + '|' + rangeKey(range))) return ''
            const data = await inline(new URL(unquote(src), base).href)
            return data ? face.replace(/src:\s*[^;}]+/, `src:url(${data})`) : ''
        })
    )
    return css.replace(/@font-face\s*{[^}]*}/g, '') + kept.join('')
}

/** Browsers write the same unicode-range differently ("U+0000-00FF", "U+0-FF"): compare where it starts and how many parts it has */
function rangeKey(range: string) {
    const parts = range.split(',')
    const first = parts[0].trim().replace(/^u\+/i, '').split('-')[0]
    return `${parseInt(first.replace(/\?/g, '0'), 16) || 0}/${parts.length}`
}

let styles: { key: string; css: Promise<string> } | null = null

/** Every stylesheet on the page as one string, fonts inside. Kept until the set of sheets or fonts changes. */
function collectStyles() {
    const sheets = [...document.styleSheets]
    let fonts = 0
    document.fonts.forEach((f) => (fonts += f.status === 'loaded' ? 1 : 0))
    const key = sheets.map((s) => s.href ?? 'inline').join('|') + fonts
    if (styles?.key === key) return styles.css
    const css = Promise.all(
        sheets.map(async (sheet) => {
            try {
                if (sheet.href) {
                    if (new URL(sheet.href).origin !== location.origin) return ''
                    const text = await fetch(sheet.href, { cache: 'force-cache' }).then((r) => r.text())
                    return inlineFonts(text, sheet.href)
                }
                return [...sheet.cssRules].map((r) => r.cssText).join('\n')
            } catch {
                return ''
            }
        })
    ).then((all) => all.join('\n'))
    styles = { key, css }
    return css
}

/** Never part of the picture */
const SKIP = 'script, noscript, style, link, iframe, video, nextjs-portal, [data-takeover], [data-sonner-toaster]'

/**
 * The body, copied. Whole sections that are off screen are swapped for an
 * empty box of the same height, so a long page costs the same as a short one.
 */
async function copyBody(vw: number, vh: number) {
    const jobs: Promise<void>[] = []

    const copy = (node: Node): Node | null => {
        if (node.nodeType === Node.TEXT_NODE) return node.cloneNode()
        if (!(node instanceof Element) || node.matches(SKIP)) return null
        const rect = node.getBoundingClientRect()

        if (node.tagName === 'SECTION' && (rect.top > vh + 100 || rect.bottom < -100)) {
            const box = document.createElementNS(XHTML, 'div')
            box.setAttribute('class', node.getAttribute('class') ?? '')
            box.setAttribute('style', `height:${(node as HTMLElement).offsetHeight}px;overflow:hidden`)
            return box
        }

        const out = node.cloneNode(false) as Element
        if (node instanceof HTMLImageElement) {
            for (const a of ['srcset', 'sizes', 'loading', 'decoding', 'fetchpriority']) out.removeAttribute(a)
            const url = node.currentSrc || node.src
            const seen =
                rect.width > 0 && rect.bottom > -50 && rect.top < vh + 50 && rect.right > -50 && rect.left < vw + 50
            // An empty picture keeps its box but shows no broken-image mark
            out.setAttribute('src', 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==')
            if (url && seen && node.complete && getComputedStyle(node).visibility !== 'hidden')
                jobs.push(inline(url).then((data) => void (data && out.setAttribute('src', data))))
            return out
        }
        for (const kid of node.childNodes) {
            const copied = copy(kid)
            if (copied) out.appendChild(copied)
        }
        // A box scrolled inside the page (the adjective pages on a short phone)
        if (node !== document.body && node.scrollTop > 0) {
            const shift = document.createElementNS(XHTML, 'div')
            shift.setAttribute('style', `position:relative;top:${-node.scrollTop}px`)
            shift.append(...out.childNodes)
            out.append(shift)
        }
        return out
    }

    const body = copy(document.body) as HTMLElement
    await Promise.all(jobs)
    return body
}

/** Animations at their end state, nothing part-way, no caret or focus ring */
const FREEZE = `
*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important}
:focus-visible{outline:none!important}
body{margin:0;width:100%}
`

export interface Snapshot {
    canvas: HTMLCanvasElement
    /** CSS size of the picture */
    width: number
    height: number
    /** The page's own background, for paper torn off it */
    paper: [number, number, number]
}

/** Rejects if the browser can't do it. The caller has a plainer switch to fall back on. */
export async function capturePage(maxDpr = 2): Promise<Snapshot> {
    const root = document.documentElement
    const width = root.clientWidth
    const height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
    const background = getComputedStyle(document.body).backgroundColor

    const [css, body] = await Promise.all([collectStyles(), copyBody(width, height)])
    // Scrolled with a margin rather than a transform, so anything fixed stays put
    body.setAttribute('style', `${body.getAttribute('style') ?? ''};margin-top:${-window.scrollY}px;overflow:visible`)

    const markup = new XMLSerializer().serializeToString(body)
    const attrs = ['class', 'style', 'data-persona', 'lang']
        .map((a) => [a, root.getAttribute(a)] as const)
        .filter(([, v]) => v)
        .map(([a, v]) => `${a}="${v!.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`)
        .join(' ')
    const svg =
        // The root's own classes go on the SVG too: :root rules build the font
        // stacks out of variables those classes set, and here :root is the SVG
        `<svg xmlns="http://www.w3.org/2000/svg" ${attrs} width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
        `<foreignObject x="0" y="0" width="${width}" height="${height}">` +
        // An <html> that isn't the root still matches the stylesheets' html[...] rules
        `<html xmlns="${XHTML}" ${attrs}><head><style>${(css + FREEZE).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style></head>` +
        `${markup}</html></foreignObject></svg>`

    const img = new Image()
    img.width = width
    img.height = height
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    await img.decode()

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d', { willReadFrequently: false })!
    const paint = () => {
        ctx.fillStyle = background
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    }
    paint()
    // Safari says the image is ready before the fonts and pictures inside it are
    if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
        for (let i = 0; i < 3; i++) {
            await new Promise((r) => setTimeout(r, 60))
            paint()
        }
    }

    const [r, g, b] = (background.match(/[\d.]+/g) ?? ['255', '255', '255']).map(Number)
    return { canvas, width, height, paper: [r / 255, g / 255, b / 255] }
}
