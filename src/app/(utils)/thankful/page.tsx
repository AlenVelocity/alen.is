import { Metadata } from 'next'
import { InkLink } from '@/components/ui/link-button'
import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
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
    const name = <span className="font-semibold">{item.name}</span>
    return (
        <li className="py-3">
            {item.link ? <InkLink href={item.link}>{name}</InkLink> : name}
            {item.note && <span className="block mt-0.5 text-foreground/70">{item.note}</span>}
        </li>
    )
}

export default function Thankful() {
    const sectionsWithItems = gratitudeSections.filter((section) => section.items.length > 0)

    return (
        <div className="sheet page-in">
            <PageHeader word="thankful" title="Thankful" banTitle="Debts" eyebrow="keeping track">
                <Persona
                    alen="Things and people I'm glad about. Adding to this as I go."
                    ban="Everyone and everything I owe. He calls it being thankful."
                />
            </PageHeader>

            {sectionsWithItems.length > 0 ? (
                <div className="column space-y-14">
                    {sectionsWithItems.map((section) => (
                        <section key={section.title}>
                            <h2 className="display text-[1.3rem] mb-2">
                                <Persona alen={section.title.toLowerCase()} ban={section.ban ?? section.title} />
                            </h2>
                            <ul>
                                {section.items.map((item) => (
                                    <GratitudeRow key={item.name} item={item} />
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            ) : (
                <EmptyState>
                    <Persona
                        alen="still counting. people, things and moments i'm glad about go here."
                        ban="Nothing owed. I checked."
                    />
                </EmptyState>
            )}
        </div>
    )
}
