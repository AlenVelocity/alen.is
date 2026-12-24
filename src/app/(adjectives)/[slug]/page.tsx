import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { Persona } from '@/components/persona'
import { CrumbWord } from '@/lib/crumb-word'
import { cleanSlug, safeDecode, segmentKind, slugHash } from '@/lib/slug'
import { isBlocked } from '@/lib/slug-blocklist'
import { ILLEGIBLE, ONWARD, UNCONFIRMED, UNCONFIRMED_SHARE } from '@/data/unconfirmed'
import { cn } from '@/lib/utils'
import { Verdict } from '../_components/verdict'

type Props = { params: Promise<{ slug: string }> }

// Nothing is built ahead: each address is rendered the first time someone
// asks for it, then kept
export const dynamicParams = true
export function generateStaticParams() {
    return []
}

/**
 * The share text never repeats the address: a link to alen.is/<insult> must
 * not unfurl into a card that says it. Every one of these pages shares the
 * same "alen is …?" card, and search engines are asked to skip them.
 */
export const metadata: Metadata = {
    title: '…?',
    description: UNCONFIRMED_SHARE.description,
    robots: { index: false, follow: true },
    openGraph: {
        title: UNCONFIRMED_SHARE.title,
        description: UNCONFIRMED_SHARE.description,
        images: [{ url: '/api/og/?card=unconfirmed', width: 1200, height: 630, alt: UNCONFIRMED_SHARE.title }]
    },
    twitter: { title: UNCONFIRMED_SHARE.title, description: UNCONFIRMED_SHARE.description }
}

/**
 * Whether an answer needs the smaller lettering: a whole sentence, or one
 * word too wide for a phone at the big size ("unconfirmed.", "investigation.")
 */
function needsRoom(answer: string) {
    return answer.length > 20 || Math.max(...answer.split(' ').map((word) => word.length)) > 11
}

/**
 * alen.is/<anything that isn't a page>: "alen is sleepy?" Neither of them
 * confirms it. Alen dodges, Ban is shadier about it, and the same address
 * always gets the same answer. Addresses that can't be shown (too long, odd
 * characters, or on the blocklist) get one generic page that never says
 * what was asked.
 */
export default async function Unconfirmed({ params }: Props) {
    const { slug: raw } = await params
    const segment = safeDecode(raw)
    // Real pages never reach here; what does is a missing file or a reserved name
    if (segmentKind(segment) !== 'guess') notFound()

    const clean = cleanSlug(segment)
    const word = clean && !isBlocked(clean) ? clean.replace(/-/g, ' ') : null
    const hash = slugHash(clean ?? segment)
    const answer = word ? UNCONFIRMED[hash % UNCONFIRMED.length] : ILLEGIBLE
    const claim = word ? `${word}?` : '…?'

    // Two real pages to go on to, different ones for different addresses
    const first = hash % ONWARD.length
    const second = (first + 1 + ((hash >>> 8) % (ONWARD.length - 1))) % ONWARD.length
    const onward = [ONWARD[first], ONWARD[second]]

    const links = (sep: string) =>
        onward.map((slug, i) => (
            <span key={slug}>
                {i > 0 && sep}
                <Link href={`/${slug}`} className="ink-link">
                    {slug}
                </Link>
            </span>
        ))

    return (
        <div className="sheet page-in" data-unconfirmed="">
            <CrumbWord word={word ?? '…?'} />
            <div
                className={cn(
                    'adj-page',
                    needsRoom(answer.alen) && 'adj-long-alen',
                    needsRoom(answer.ban) && 'adj-long-ban'
                )}
            >
                {/* Ban doesn't cross Alen's answer out here: that would read as a yes */}
                <Verdict
                    claim={claim}
                    alen={answer.alen}
                    ban={answer.ban}
                    banLine={
                        <>
                            alen is <span className="text-foreground">{claim}</span>
                        </>
                    }
                />

                <p className="adj-say">
                    <Persona alen={<>meanwhile, alen is {links(' and ')}.</>} ban={<>Real pages: {links(', ')}.</>} />
                </p>
            </div>
        </div>
    )
}
