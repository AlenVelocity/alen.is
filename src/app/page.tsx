import { Suspense } from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import type { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import { Persona } from '@/components/persona'
import { Lettering } from '@/components/sticker/lettering'
import { PeelWord } from '@/components/sticker/peel-word'
import { Note } from '@/components/sticker/note'
import { Sticker } from '@/components/sticker/sticker'
import { Signature } from '@/components/ui/signature'
import { runGetPersonalInfo, runGetSocialLinks } from '@/lib/cms-db'
import { asBanPersonalInfo } from '@/lib/ban-content'
import { getAllPosts } from '@/lib/blog'
import { richText } from '@/lib/rich-text'
import { cn } from '@/lib/utils'
import { HeroStickers } from './_components/hero-stickers'
import { LooseCorner } from './_components/loose-corner'
import { TryAnything } from './_components/try-anything'
import { CurrentlyListening, CurrentlyListeningSkeleton } from './_components/CurrentlyListening'

export async function generateMetadata(): Promise<Metadata> {
    const personalInfo = await runGetPersonalInfo()
    return {
        title: personalInfo.meta_title,
        description: personalInfo.meta_description,
        openGraph: {
            title: personalInfo.meta_title,
            description: personalInfo.meta_description,
            url: 'https://alen.is'
        },
        alternates: { canonical: '/' }
    }
}

/** What each hero link is called, in Alen's words and in Ban's, by social link id */
const LINK_WORDS: Record<string, { alen: string; ban: string }> = {
    email: { alen: 'email', ban: 'Email' },
    linkedin: { alen: 'linkedin', ban: 'LinkedIn' },
    github: { alen: 'github', ban: 'GitHub' },
    meeting: { alen: 'book a call', ban: 'A word' },
    whatsapp: { alen: 'whatsapp', ban: 'WhatsApp' }
}

/** Ban's title crosses Alen's name out: "~~Alen~~ Ban." in his personal-info.json */
function struck(text: string) {
    return text.split(/~~(.+?)~~/g).map((part, i) =>
        i % 2 === 1 ? (
            <span key={i} className="ban-struck">
                {part}
            </span>
        ) : (
            part
        )
    )
}

/**
 * The asterisk after "human" in the hero, pointing at the footnote at the
 * bottom. `clear` steps it past the peel label, whose edge overhangs its box.
 */
function FootnoteMark({ clear }: { clear?: boolean }) {
    return (
        <a
            href="#human-footnote"
            className={cn(
                clear ? 'ml-[0.42em]' : 'ml-0.5',
                'align-super text-[0.8em] font-bold text-[hsl(var(--accent))] hover:text-foreground'
            )}
            aria-label="footnote"
        >
            *
        </a>
    )
}

function SectionTitle({ alen, ban }: { alen: string; ban: string }) {
    return (
        <h2 className="display text-[1.3rem] mb-5">
            <Persona alen={alen} ban={ban} />
        </h2>
    )
}

/**
 * The front of the sheet. Who he is in one line and five links, then the
 * two stickers that are him, then plain reading: about, what's playing,
 * writing, how to say hi.
 */
export default async function Home() {
    const [personalInfo, socialLinks] = await Promise.all([runGetPersonalInfo(), runGetSocialLinks()])
    const banInfo = asBanPersonalInfo(personalInfo)
    const recentPosts = getAllPosts().slice(0, 3)

    // Structured data stays Alen's, like the metadata: crawlers never meet Ban
    const personSchema = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: personalInfo.meta_title,
        url: 'https://alen.is',
        image: 'https://alen.is/opengraph-image',
        jobTitle: personalInfo.job_title,
        worksFor: { '@type': 'Organization', name: personalInfo.company },
        sameAs: [
            'https://github.com/AlenVelocity',
            'https://www.linkedin.com/in/alen-%F0%9F%8E%B6-yohannan-6794a81ba/'
        ],
        knowsAbout: personalInfo.skills
    }

    const heroLinks = ['email', 'linkedin', 'github', 'meeting', 'whatsapp']
        .map((id) => socialLinks.find((l) => l.id === id))
        .filter((l): l is NonNullable<typeof l> => Boolean(l))

    return (
        <div className="sheet page-in">
            <JsonLd data={personSchema} />

            {/* ── Hero ─────────────────────────────────────────────────── */}
            <section className="home-hero">
                <div className="home-hero-copy">
                    <h1 className="text-[clamp(3.1rem,10vw,6.25rem)]">
                        <Lettering
                            alen={
                                <span className="block" data-loose="">
                                    {personalInfo.hero_title}
                                </span>
                            }
                            ban={struck(banInfo.hero_title)}
                            tilt={-1.5}
                            flipOrder={0}
                            over={<LooseCorner />}
                        />
                    </h1>

                    <p className="mt-7 text-[1.35rem] leading-snug font-medium">
                        <Persona
                            alen={richText(personalInfo.hero_description)}
                            ban={richText(banInfo.hero_description)}
                        />
                    </p>
                    <p className="mt-2 text-[1.1rem] text-muted-foreground">
                        <Persona
                            alen={
                                <>
                                    {/* The label's edge overhangs its word, so the comma steps clear of it */}
                                    <span className="mr-[0.3em]">engineer, builder,</span>{' '}
                                    <PeelWord label="human" under="alien" id="home-human" href="/human" />
                                    <FootnoteMark clear />
                                </>
                            }
                            ban={
                                <>
                                    Engineer. Builder. Person of interest.
                                    <FootnoteMark />
                                </>
                            }
                        />
                    </p>

                    <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[1.02rem] font-semibold">
                        {heroLinks.map((link) => {
                            const words = LINK_WORDS[link.id] ?? { alen: link.name, ban: link.name }
                            const external = link.url.startsWith('http')
                            return (
                                <li key={link.id}>
                                    <a
                                        href={link.url}
                                        target={external ? '_blank' : undefined}
                                        rel={external ? 'noopener noreferrer' : undefined}
                                        className="ink-link inline-block py-1"
                                    >
                                        <Persona alen={words.alen} ban={words.ban} />
                                    </a>
                                </li>
                            )
                        })}
                    </ul>

                    <TryAnything />
                </div>

                <div className="home-hero-stickers">
                    <HeroStickers />
                </div>
            </section>

            {/* ── About ────────────────────────────────────────────────── */}
            <section className="home-about relative mt-20 md:mt-28">
                <div className="column">
                    <SectionTitle alen="about" ban="the accused" />
                    <div className="space-y-4 text-[1.08rem] leading-[1.7] text-foreground/85">
                        <p>
                            <Persona
                                alen={richText(personalInfo.about_me_paragraph_1)}
                                ban={richText(banInfo.about_me_paragraph_1)}
                            />
                        </p>
                        <p>
                            <Persona
                                alen={richText(personalInfo.about_me_paragraph_2)}
                                ban={richText(banInfo.about_me_paragraph_2)}
                            />
                        </p>
                    </div>
                    <Signature name={personalInfo.signature_name} banName={banInfo.signature_name} />
                </div>

                {/* The desk, in the margin beside the sentence that links to it */}
                <div className="home-desk hidden lg:block absolute right-0 top-14 w-[300px]">
                    <Sticker name="setup" width={300} tilt={3} flipOrder={3} />
                    <Note arrow="up" arrowSide="below" tilt={-3} className="absolute -bottom-14 left-4" arrowWidth={56}>
                        <Persona alen="where it all happens" ban="my desk now" />
                    </Note>
                </div>
            </section>

            {/* ── Listening: streamed, and absent when Last.fm has nothing ── */}
            <Suspense fallback={<CurrentlyListeningSkeleton />}>
                <CurrentlyListening />
            </Suspense>

            {/* ── Writing ──────────────────────────────────────────────── */}
            {recentPosts.length > 0 && (
                <section className="column mt-16">
                    <div className="flex items-baseline justify-between">
                        <SectionTitle alen="writing" ban="statements" />
                        <Link
                            href="/writing"
                            className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <Persona alen="all of it" ban="all statements" />
                        </Link>
                    </div>
                    <ul className="-mt-1">
                        {recentPosts.map((post) => (
                            <li key={post.slug}>
                                <Link href={`/writing/about/${post.slug}`} className="group block py-3">
                                    <span className="font-semibold text-pretty group-hover:text-[hsl(var(--accent))] transition-colors">
                                        {post.title}
                                    </span>
                                    <span className="data mt-0.5 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                                        <span>{format(new Date(post.date), 'MMM d, yyyy')}</span>
                                        <span>{post.readingMinutes} min read</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {/* ── Contact ──────────────────────────────────────────────── */}
            <section className="relative mt-16">
                <div className="column">
                    <SectionTitle alen="say hi" ban="where to find me" />
                    <p className="text-[1.08rem] leading-[1.7] text-foreground/85">
                        <Persona
                            alen={richText(personalInfo.contact_description)}
                            ban={richText(banInfo.contact_description)}
                        />
                    </p>
                </div>

                {/* His friends' drawing of him: under the words on a phone, with the
                    note beside it; in the margin like the desk above on a wide screen */}
                <div className="column mt-8 flex items-center gap-3 lg:absolute lg:right-8 lg:-top-6 lg:mt-0 lg:w-[180px] lg:flex-col lg:gap-0 lg:p-0">
                    <Sticker
                        name="alienme-head"
                        width={140}
                        tilt={-5}
                        flipOrder={4}
                        className="max-w-[112px] shrink-0 lg:max-w-none"
                    />
                    <Note arrow="left" arrowSide="before" tilt={-3} arrowWidth={36} className="lg:hidden">
                        <Persona alen="my friends drew me" ban="i fixed the eyebrows" />
                    </Note>
                    <Note
                        arrow="up"
                        arrowSide="before"
                        tilt={3}
                        arrowWidth={40}
                        className="mt-2 ml-8 whitespace-nowrap max-lg:hidden"
                    >
                        <Persona alen="my friends drew me" ban="i fixed the eyebrows" />
                    </Note>
                </div>
            </section>

            {/* The asterisk on "human", paid off: the share text says "Human*" too */}
            <p id="human-footnote" className="column mt-16 text-sm text-muted-foreground">
                <Persona
                    alen={
                        <>
                            *mostly. see{' '}
                            <Link href="/alien" className="ink-link">
                                alen.is/alien
                            </Link>
                        </>
                    }
                    ban={
                        <>
                            *Ask him about{' '}
                            <Link href="/alien" className="ink-link">
                                alen.is/alien
                            </Link>
                            .
                        </>
                    }
                />
            </p>
        </div>
    )
}
