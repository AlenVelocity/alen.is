import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/*
 * Link previews, drawn like the site: a plain sheet, the words lettered as a
 * mint sticker with a thick white border, and one of Alen's own stickers.
 * Always Alen's: crawlers and link previews never meet Ban.
 *
 * Colours are Alen's light tokens from globals.css, as hex, since the image
 * renderer has no CSS variables. The fonts in src/assets/og are Latin-only
 * subsets of the site's faces (the renderer needs TTF, not woff2).
 */
const SHEET = '#f2f4f7' // --background 210 20% 96%
const INK = '#141b2a' // --foreground 222 31% 11%
const MUTED = '#545e6f' // --muted-foreground 219 14% 38%
const MINT = '#00c29a' // --mint 167 100% 38%
const ACCENT = '#007a60' // --accent 167 100% 24%
const HAND = '#00846a' // --hand 167 100% 26%
const VINYL = '#ffffff' // --vinyl

export const OG_SIZE = { width: 1200, height: 630 }

const ASSETS = join(process.cwd(), 'src/assets/og')

async function loadAssets() {
    const [mochiy, gabarito, shantell, alien, saucer] = await Promise.all([
        readFile(join(ASSETS, 'mochiy-latin.ttf')),
        readFile(join(ASSETS, 'gabarito-latin-600.ttf')),
        readFile(join(ASSETS, 'shantell-latin-500.ttf')),
        readFile(join(ASSETS, 'aliensheen.png')),
        readFile(join(ASSETS, 'ufosheens.png'))
    ])
    return {
        fonts: [
            { name: 'Mochiy', data: mochiy, weight: 400 as const, style: 'normal' as const },
            { name: 'Gabarito', data: gabarito, weight: 600 as const, style: 'normal' as const },
            { name: 'Shantell', data: shantell, weight: 500 as const, style: 'normal' as const }
        ],
        alien: `data:image/png;base64,${alien.toString('base64')}`,
        saucer: `data:image/png;base64,${saucer.toString('base64')}`
    }
}

/**
 * The lettering: mint letters on a white vinyl border. The renderer draws a
 * stroke centred on the outline and has no paint-order, so the border is a
 * second copy of the words underneath, stroked twice as wide.
 */
function Lettering({ text, size, tilt = -1.5 }: { text: string; size: number; tilt?: number }) {
    const face = {
        fontFamily: 'Mochiy',
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: -size * 0.01,
        whiteSpace: 'nowrap' as const
    }
    return (
        <div style={{ display: 'flex', position: 'relative', transform: `rotate(${tilt}deg)` }}>
            <div
                style={{
                    ...face,
                    display: 'flex',
                    color: VINYL,
                    WebkitTextStroke: `${Math.round(size * 0.3)}px ${VINYL}`,
                    textShadow: '0 10px 18px rgba(20, 26, 38, 0.16)'
                }}
            >
                {text}
            </div>
            <div style={{ ...face, display: 'flex', position: 'absolute', left: 0, top: 0, color: MINT }}>{text}</div>
        </div>
    )
}

/**
 * Lettering is drawn one line at a time (the two copies must break in the
 * same place), so a long phrase is split by hand at the space nearest its
 * middle. The home card's name always goes on two lines, like the hero.
 */
function splitLines(text: string): string[] {
    if (text.length <= 10 || !text.includes(' ')) return [text]
    const mid = text.length / 2
    let best = -1
    for (let i = 0; i < text.length; i++) {
        if (text[i] === ' ' && (best === -1 || Math.abs(i - mid) < Math.abs(best - mid))) best = i
    }
    return [text.slice(0, best), text.slice(best + 1)]
}

export type OgKind = 'page' | 'adjective' | 'professional' | 'unconfirmed'

/**
 * The site's card. With a word it reads the URL out loud: "alen is" small,
 * then the word lettered, the way every page header does. Adjectives are a
 * claim, so they get a question mark. Without a word it's the home page: his
 * name, and the watermelon alien.
 *
 * Only real pages get their word on a card. Anything else (alen.is/<a guess>)
 * gets the one generic card, "alen is …?" and "unconfirmed.", whatever was
 * asked: a link to alen.is/<insult> must not unfurl into a picture of it.
 */
export async function renderOgImage(word?: string, kind: OgKind = 'page') {
    const { fonts, alien, saucer } = await loadAssets()

    if (kind === 'unconfirmed') word = '…'
    const text = word ? `${word}${kind === 'adjective' || kind === 'unconfirmed' ? '?' : ''}` : "Hi, I'm Alen"
    const lines = splitLines(text)
    // Mochiy runs about 0.7em a letter. Leave room for the sticker on the right.
    const longest = Math.max(...lines.map((l) => l.length))
    const size = word ? Math.min(150, Math.floor(720 / (0.7 * longest))) : 118

    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    position: 'relative',
                    backgroundColor: SHEET,
                    fontFamily: 'Gabarito'
                }}
            >
                <div
                    style={{
                        position: 'absolute',
                        left: 96,
                        top: 0,
                        bottom: 0,
                        width: 760,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center'
                    }}
                >
                    {word && (
                        <div style={{ display: 'flex', fontSize: 40, color: MUTED, marginBottom: 14 }}>alen is</div>
                    )}
                    <div
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: size * 0.12 }}
                    >
                        {lines.map((line, i) => (
                            <Lettering key={i} text={line} size={size} />
                        ))}
                    </div>
                    {kind === 'unconfirmed' && (
                        <div
                            style={{
                                display: 'flex',
                                marginTop: 30,
                                fontFamily: 'Shantell',
                                fontSize: 38,
                                color: HAND,
                                transform: 'rotate(-2deg)'
                            }}
                        >
                            unconfirmed.
                        </div>
                    )}
                    {!word && (
                        <div style={{ display: 'flex', marginTop: 34, fontSize: 36, color: INK }}>
                            I build cool stuff.
                        </div>
                    )}
                </div>

                {/* One sticker: the alien on the home card, the saucer on the rest */}
                {word ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={saucer}
                        width={300}
                        height={154}
                        alt=""
                        style={{ position: 'absolute', right: 70, top: 70, transform: 'rotate(-7deg)' }}
                    />
                ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={alien}
                        width={300}
                        height={347}
                        alt=""
                        style={{ position: 'absolute', right: 110, top: 128, transform: 'rotate(7deg)' }}
                    />
                )}

                <div
                    style={{
                        position: 'absolute',
                        left: 96,
                        bottom: 56,
                        display: 'flex',
                        fontSize: 28,
                        color: MUTED
                    }}
                >
                    alen.is{word && kind !== 'unconfirmed' ? `/${word.replace(/ /g, '-')}` : ''}
                </div>
            </div>
        ),
        { ...OG_SIZE, fonts }
    )
}

export interface BlogOgInput {
    title: string
    date: string
    readingMinutes: number
    tags: string[]
    entryNumber: string
}

/**
 * A post's card: "alen is writing" small, the title in the display face
 * (plain, not lettered: a long title in vinyl is unreadable), and when it
 * was written. The saucer sits in the corner.
 */
export async function renderBlogOgImage({ title, date, readingMinutes, tags }: BlogOgInput) {
    const { fonts, saucer } = await loadAssets()

    const titleSize = title.length > 80 ? 48 : title.length > 56 ? 56 : title.length > 32 ? 66 : 80
    const meta = [date, `${readingMinutes} min read`, tags.slice(0, 3).join(', ')].filter(Boolean)

    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    position: 'relative',
                    backgroundColor: SHEET,
                    fontFamily: 'Gabarito',
                    padding: '0 96px'
                }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={saucer}
                    width={240}
                    height={123}
                    alt=""
                    style={{ position: 'absolute', right: 64, top: 52, transform: 'rotate(-7deg)' }}
                />

                <div style={{ display: 'flex', alignItems: 'center', fontSize: 34, color: MUTED, marginBottom: 26 }}>
                    alen is
                    <div style={{ display: 'flex', marginLeft: 14 }}>
                        <Lettering text="writing" size={52} tilt={-2} />
                    </div>
                </div>

                <div
                    style={{
                        display: 'flex',
                        fontFamily: 'Mochiy',
                        fontSize: titleSize,
                        lineHeight: 1.18,
                        color: INK,
                        maxWidth: 960
                    }}
                >
                    {title}
                </div>

                <div style={{ display: 'flex', gap: 36, marginTop: 34, fontSize: 30, color: ACCENT }}>
                    {meta.map((part) => (
                        <div key={part}>{part}</div>
                    ))}
                </div>
            </div>
        ),
        { ...OG_SIZE, fonts }
    )
}
