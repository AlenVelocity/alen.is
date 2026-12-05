import { ExternalMark } from '@/components/ui/external-mark'
import { Sticker } from '@/components/sticker/sticker'
import { constructMetadata } from '@/lib/metadata'
import { FiDownload } from 'react-icons/fi'
import { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import { runGetExperiences } from '@/lib/cms-db'
import { asBanExperiences } from '@/lib/ban-content'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'

// ─── Period parsing ──────────────────────────────────────────────────────────
// Periods are free text in the CMS ("July 2025 - January 2026", "Dec 2021 - Sep 2022",
// "2026 - Present"). Month names, full or abbreviated, resolve to the first of the
// month; "Present" resolves to today; a bare year is a start we can't measure from.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parsePeriodDate(raw: string | undefined): { date: Date; exact: boolean } | null {
    const text = (raw ?? '').trim().toLowerCase()
    if (!text) return null
    if (text === 'present' || text === 'now') return { date: new Date(), exact: true }
    const monthYear = text.match(/^([a-z]+)\.?\s+(\d{4})$/)
    if (monthYear) {
        const month = MONTHS.indexOf(monthYear[1].slice(0, 3))
        if (month >= 0) return { date: new Date(Number(monthYear[2]), month, 1), exact: true }
    }
    const yearOnly = text.match(/^(\d{4})$/)
    if (yearOnly) return { date: new Date(Number(yearOnly[1]), 0, 1), exact: false }
    return null
}

/** "Jul 2025" from "July 2025", "now" from "Present", a bare year as is */
function shortDate(raw: string | undefined): string {
    const text = (raw ?? '').trim()
    if (!text) return ''
    if (/^(present|now)$/i.test(text)) return 'now'
    const parsed = parsePeriodDate(text)
    if (!parsed) return text
    if (!parsed.exact) return String(parsed.date.getFullYear())
    return `${MONTH_LABELS[parsed.date.getMonth()]} ${parsed.date.getFullYear()}`
}

/** The rail reads "Jul 2025 – Jan 2026" or "2026 – now" */
function shortPeriod(period: string): string {
    const [startRaw, endRaw] = period.split(' - ')
    return `${shortDate(startRaw)} – ${shortDate(endRaw ?? 'present')}`
}

/** "7 mo", "1 yr 2 mo", "5 yrs". Counts the start and end months inclusively, the way a CV does. */
function formatDuration(period: string): string | null {
    const [startRaw, endRaw] = period.split(' - ')
    const start = parsePeriodDate(startRaw)
    const end = parsePeriodDate(endRaw ?? 'present')
    if (!start?.exact || !end) return null
    const months =
        (end.date.getFullYear() - start.date.getFullYear()) * 12 + (end.date.getMonth() - start.date.getMonth()) + 1
    if (months < 1) return null
    const years = Math.floor(months / 12)
    const rest = months % 12
    if (years === 0) return `${months} mo`
    const yearPart = `${years} ${years === 1 ? 'yr' : 'yrs'}`
    return rest > 0 ? `${yearPart} ${rest} mo` : yearPart
}

/** What happened at a job, one line each. Rendered once per person inside <Persona>. */
function Bullets({ items }: { items: string[] }) {
    return (
        <ul className="mt-3 space-y-1.5">
            {items.map((item, i) => (
                <li
                    key={i}
                    className="relative pl-4 text-[0.98rem] leading-[1.6] text-foreground/80 break-words before:absolute before:left-0 before:top-[0.8em] before:h-[2px] before:w-2 before:rounded-full before:bg-muted-foreground/50"
                >
                    {item}
                </li>
            ))}
        </ul>
    )
}

export const metadata: Metadata = constructMetadata({
    title: 'working',
    description: "Alen's work history as a software engineer, newest first.",
    slug: 'working',
    ogTitle: 'Alen is Working',
    noCanonical: true, // It has /experience canonical
    openGraph: { description: "Alen's work history as a software engineer, newest first." }
})

metadata.alternates = { canonical: '/experience' }

export default async function Experience() {
    const experiences = await runGetExperiences()
    // The same jobs in the same order, with Ban's telling laid over them
    const banExperiences = asBanExperiences(experiences)

    // Structured data stays Alen's, like the metadata: crawlers never meet Ban
    const experienceSchema = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: experiences.map((experience, index) => ({
            '@type': 'WorkExperience',
            position: index + 1,
            name: experience.position,
            description: experience.description.join('. '),
            worksFor: { '@type': 'Organization', name: experience.company },
            startDate: experience.period.split(' - ')[0],
            endDate: experience.period.split(' - ')[1] || 'Present',
            jobLocation: { '@type': 'Place', address: experience.location }
        }))
    }

    return (
        <div className="sheet page-in">
            <JsonLd data={experienceSchema} />
            <PageHeader
                word="working"
                title="Experience"
                banTitle="Record"
                eyebrow="where i've been"
                aside={
                    <a
                        href="/Alen_Resume.pdf"
                        download
                        className="group inline-flex min-h-10 items-center gap-2 font-semibold"
                    >
                        <FiDownload className="h-4 w-4 text-accent" aria-hidden="true" />
                        <span className="ink-link">
                            <Persona alen="resume" ban="Take the resume" />
                        </span>
                        <span className="label">pdf</span>
                    </a>
                }
                sticker={<Sticker name="logo" width={150} tilt={4} flipOrder={1} />}
            >
                <p>
                    <Persona
                        alen="Where I've worked, newest first."
                        ban="Everyone who's paid me. They got their money's worth."
                    />
                </p>
            </PageHeader>

            {/* One job per block: who and when on the first line, what and where on the
                second, then what got done. Nothing else sits in a recruiter's way. */}
            <ol className="max-w-[46rem]">
                {experiences.map((experience, index) => {
                    const duration = formatDuration(experience.period)
                    // Each job renders once. Only what Ban tells differently is doubled
                    const ban = banExperiences[index]
                    const where =
                        experience.location.toLowerCase() === experience.workType
                            ? experience.workType
                            : `${experience.location} · ${experience.workType}`
                    return (
                        <li key={experience.id} className="border-t border-border/70 py-7 first:border-t-0 first:pt-0">
                            <article>
                                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                                    <h2 className="display text-[1.4rem]">
                                        {experience.link ? (
                                            <a
                                                href={experience.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="hover:text-accent transition-colors duration-150"
                                            >
                                                {experience.company}
                                                <ExternalMark className="ml-1 text-[0.7em] text-muted-foreground" />
                                            </a>
                                        ) : (
                                            experience.company
                                        )}
                                    </h2>
                                    {/* The current job is live state, so its dates take the signal
                                        colour and a dot. Nothing pulses: it is a CV, not a beacon */}
                                    <p
                                        className={`data text-[0.95rem] inline-flex items-center gap-2 ${
                                            experience.current ? 'text-signal font-semibold' : 'text-muted-foreground'
                                        }`}
                                    >
                                        {experience.current && (
                                            <span
                                                className="h-2 w-2 shrink-0 rounded-full ban:rounded-none bg-signal"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span>
                                            {shortPeriod(experience.period)}
                                            {duration && (
                                                <span className="font-normal text-muted-foreground"> · {duration}</span>
                                            )}
                                        </span>
                                    </p>
                                </div>
                                <p className="mt-1 font-semibold">
                                    {ban.position === experience.position ? (
                                        experience.position
                                    ) : (
                                        <Persona alen={experience.position} ban={ban.position} />
                                    )}
                                    <span className="font-normal text-muted-foreground"> · {where}</span>
                                </p>
                                <Persona
                                    as="div"
                                    alen={<Bullets items={experience.description} />}
                                    ban={<Bullets items={ban.description} />}
                                />
                            </article>
                        </li>
                    )
                })}
            </ol>
        </div>
    )
}
