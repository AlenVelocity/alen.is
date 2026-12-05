import { ExternalMark } from '@/components/ui/external-mark'
import { Metadata } from 'next'
import { PageTransition } from '@/components/ui/page-transition'
import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { SectionHeading } from '@/components/ui/alien-script'
import { Persona } from '@/components/persona'

export const metadata: Metadata = constructMetadata({
    title: 'Thankful',
    description: "Things and people I'm glad about.",
    slug: 'thankful',
    ogTitle: 'Alen is Thankful'
})

type Gratitude = {
    /** Who or what */
    name: string
    /** Why. One line is plenty. */
    note?: string
    /** Optional link, e.g. someone's site or a project */
    link?: string
}

type GratitudeSection = {
    title: string
    /** What Ban calls the same section. Falls back to `title`. */
    ban?: string
    items: Gratitude[]
}

/**
 * Fill these in whenever. Sections render only when they have items, so you
 * can add one entry at a time and the page stays presentable throughout.
 *
 * Example:
 *   { title: 'People', items: [{ name: 'Someone', note: 'talked me out of a bad rewrite' }] }
 */
const gratitudeSections: GratitudeSection[] = [
    { title: 'People', ban: 'People I owe', items: [] },
    { title: 'Things', items: [] },
    { title: 'Moments', items: [] }
]

function GratitudeRow({ item }: { item: Gratitude }) {
    // Who on the left, why on the right, the way /working sets when beside what.
    // On a phone the reason goes under the name.
    return (
        <li className="grid gap-x-8 gap-y-1 sm:grid-cols-[14rem_1fr] py-3.5 border-b border-border">
            <span className="text-sm font-medium">
                {item.link ? (
                    <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        // py-3 -my-3: a thumb-sized target that takes no more room than the name
                        className="inline-flex items-center gap-1.5 py-3 -my-3 underline decoration-accent/40 decoration-1 underline-offset-4 hover:text-accent hover:decoration-accent active:text-accent transition-colors duration-150"
                    >
                        {item.name}
                        <ExternalMark className="text-muted-foreground" />
                        <span className="sr-only">(opens in a new tab)</span>
                    </a>
                ) : (
                    item.name
                )}
            </span>
            {item.note && <span className="text-sm text-muted-foreground leading-relaxed">{item.note}</span>}
        </li>
    )
}

export default function Thankful() {
    const sectionsWithItems = gratitudeSections.filter((section) => section.items.length > 0)

    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                {/* Header */}
                <PageHeader eyebrow="keeping track" title="Thankful" banTitle="Debts">
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="Things and people I'm glad about. Adding to this as I go."
                            ban="Everyone and everything I owe. He calls it being thankful."
                        />
                    </p>
                </PageHeader>

                {/* Sections */}
                {sectionsWithItems.length > 0 ? (
                    <div className="space-y-14">
                        {sectionsWithItems.map((section) => (
                            <section key={section.title}>
                                <SectionHeading
                                    alen={section.title.toLowerCase()}
                                    ban={(section.ban ?? section.title).toLowerCase()}
                                    className="mb-4"
                                />
                                <ul className="border-t border-border">
                                    {section.items.map((item) => (
                                        <GratitudeRow key={item.name} item={item} />
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                ) : (
                    <EmptyState original="still counting">
                        <Persona alen="still counting" ban="Nothing owed. I checked." />
                    </EmptyState>
                )}
            </div>
        </PageTransition>
    )
}
