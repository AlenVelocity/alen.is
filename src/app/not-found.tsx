'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Persona } from '@/components/persona'
import { Lettering } from '@/components/sticker/lettering'
import { Note } from '@/components/sticker/note'
import { openCommandBar } from '@/components/ui/command-bar'
import '@/styles/pages/not-found.css'

/** Longer than this and the sentence is cut short with an ellipsis */
const MAX_CHARS = 42

/**
 * The address read out loud, the way every page on the site reads:
 * alen.is/nope-not-here is "alen is nope not here".
 */
function asSentence(pathname: string) {
    let path = pathname
    try {
        path = decodeURIComponent(pathname)
    } catch {
        // A broken escape in the address: read it as it was typed
    }
    const words = path
        .replace(/[/_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
    if (words.length <= MAX_CHARS) return words
    // Cut at the last whole word that fits
    const cut = words.slice(0, MAX_CHARS + 1)
    return `${cut.slice(0, cut.lastIndexOf(' ')).trimEnd()}…`
}

/**
 * Any address with no page. The sheet has a die-cut hole where a sticker
 * used to be: the sentence the address makes, and then the admission that
 * whatever it says, he isn't here.
 *
 * The address is read after mount, not during render: the 404 is
 * prerendered once for every missing address, so the server can't know it.
 * Until then the sentence has a blank in it, which is also true.
 */
export default function NotFound() {
    const [path, setPath] = useState<string | null>(null)

    useEffect(() => {
        setPath(window.location.pathname)
    }, [])

    const words = path ? asSentence(path) : ''
    const shown = path ? path.replace(/\/$/, '') || '/' : ''

    return (
        <div className="sheet page-in">
            <section className="notfound relative grid gap-10 pt-8 md:grid-cols-[minmax(0,1fr)_240px] md:items-center md:pt-20">
                <div className="min-w-0">
                    <p className="label mb-1">alen is</p>
                    <h1 className="text-[clamp(2.4rem,8vw,4.25rem)] leading-[1.15] [overflow-wrap:anywhere]">
                        <Lettering
                            alen={words || '___'}
                            ban={words ? <span className="ban-struck">{words}</span> : '___'}
                            tilt={-1.5}
                        />
                    </h1>
                    <p className="hand mt-5 text-[1.45rem] -rotate-2">
                        <Persona alen="…not here, tho." ban="not here. i checked." />
                    </p>

                    <p className="mt-8 max-w-[34rem] text-[1.08rem] leading-[1.65] text-foreground/80">
                        <Persona
                            alen={
                                <>
                                    there&apos;s no page at <span className="data text-foreground">alen.is{shown}</span>
                                    . the sentence doesn&apos;t end that way. yet.
                                </>
                            }
                            ban={
                                <>
                                    Nothing at <span className="data text-foreground">alen.is{shown}</span>. He never
                                    finished that sentence.
                                </>
                            }
                        />
                    </p>

                    <ul className="mt-6 flex flex-wrap gap-x-6 font-semibold">
                        <li>
                            <Link href="/" className="inline-block py-2.5">
                                <span className="ink-link">
                                    <Persona alen="go home" ban="Home" />
                                </span>
                            </Link>
                        </li>
                        <li>
                            <button type="button" onClick={() => openCommandBar()} className="inline-block py-2.5">
                                <span className="ink-link">
                                    <Persona alen="finish it another way" ban="Try another word" />
                                </span>
                                <kbd
                                    className="data ml-2 text-sm text-muted-foreground max-sm:hidden"
                                    aria-hidden="true"
                                >
                                    /
                                </kbd>
                            </button>
                        </li>
                        <li>
                            <Link href="/lost" className="inline-block py-2.5">
                                <span className="ink-link">
                                    <Persona alen="or get lost" ban="Get lost" />
                                </span>
                            </Link>
                        </li>
                    </ul>
                </div>

                {/* The backing paper where a sticker was: the alien's outline, peeled off */}
                <div className="relative w-[110px] md:mx-auto md:w-[200px] max-md:order-first max-md:mb-10 max-md:ml-auto max-md:mr-10">
                    <div className="notfound-hole-wrap">
                        <div
                            className="notfound-hole"
                            role="img"
                            aria-label="an empty spot on the sticker sheet, shaped like the watermelon alien"
                        />
                    </div>
                    <Note
                        arrow="up"
                        arrowSide="above"
                        tilt={-4}
                        arrowWidth={48}
                        className="absolute -bottom-12 left-1/2 whitespace-nowrap"
                    >
                        <Persona alen="he left too" ban="mine now." />
                    </Note>
                </div>
            </section>
        </div>
    )
}
