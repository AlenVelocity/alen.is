import { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import { runGetProjects } from '@/lib/cms-db'
import { asBanProjects } from '@/lib/ban-content'
import { projectDetails } from '@/lib/project-details'
import { FeaturedProject, ProjectRow, type Project } from './_components/ProjectCard'

import { constructMetadata } from '@/lib/metadata'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'
import { Note } from '@/components/sticker/note'

export const metadata: Metadata = constructMetadata({
    title: 'Projects',
    description: "Things I've built, shipped and sometimes abandoned",
    slug: 'building',
    ogTitle: 'Alen is Building'
})

/** "May 2021" → a number that sorts newest first. Unparseable periods sink to the bottom. */
const when = (period: string) => {
    const t = Date.parse(`1 ${period.trim()}`)
    return Number.isNaN(t) ? 0 : t
}

/** The drawer, sorted into years, newest year first and newest first inside each */
function byYear(projects: Project[]) {
    const years = new Map<string, Project[]>()
    for (const project of [...projects].sort((a, b) => when(b.period) - when(a.period))) {
        const year = project.period.trim().split(' ').pop() ?? ''
        years.set(year, [...(years.get(year) ?? []), project])
    }
    return [...years.entries()]
}

/** Every year heading tilts its own way, like they were written in at different times */
const YEAR_TILTS = [-4, 3, -2, 4, -3, 2]

export default async function Building() {
    const allProjects = await runGetProjects()
    const featuredProjects = allProjects.filter((project) => project.featured)
    const otherProjects = allProjects.filter((project) => !project.featured)
    const dead = allProjects.filter((project) => projectDetails(project.id).offline).length
    // What Ban says each project is. The rest of a project is fact and stays shared
    const banDescriptions = new Map(asBanProjects(allProjects).map((project) => [project.id, project.description]))

    // Structured data stays Alen's, like the metadata: crawlers never meet Ban
    const projectsSchema = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: allProjects.map((project, index) => ({
            '@type': 'SoftwareSourceCode',
            position: index + 1,
            name: project.title,
            description: project.description,
            codeRepository: project.link,
            programmingLanguage: project.technologies.join(', '),
            dateCreated: project.period
        }))
    }

    let row = 0

    return (
        <div className="sheet page-in">
            <JsonLd data={projectsSchema} />
            <PageHeader
                word="building"
                title="Projects"
                banTitle="Schemes"
                eyebrow="things i made"
                aside={
                    <Note arrow="left" arrowSide="before" tilt={-4} arrowWidth={48} className="text-[1.15rem]">
                        <Persona
                            alen={`${allProjects.length} so far. ${dead} didn't make it`}
                            ban={`${allProjects.length}. the ${dead} that died had it coming`}
                        />
                    </Note>
                }
            >
                <p>
                    <Persona
                        alen="Things I've built, shipped, and sometimes abandoned."
                        ban="Things I got away with. I didn't abandon any of them. I was done."
                    />
                </p>
            </PageHeader>

            {/* ── Featured: a sheet of screenshot stickers, stuck on unevenly ── */}
            {featuredProjects.length > 0 && (
                <section>
                    <div className="mb-10 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <SectionTitle alen="the ones i'd show you" ban="big schemes" />
                        <p className="hand hidden -rotate-2 text-[1.05rem] [@media(hover:hover)_and_(pointer:fine)]:block">
                            <Persona alen="(they peel off. try one)" ban="(hands off)" />
                        </p>
                    </div>
                    <div className="grid gap-x-14 gap-y-16 md:grid-cols-2 md:pb-24 md:[&>*:nth-child(even)]:translate-y-24">
                        {featuredProjects.map((project, index) => (
                            <FeaturedProject
                                key={project.id}
                                project={project}
                                banDescription={banDescriptions.get(project.id)}
                                details={projectDetails(project.id)}
                                index={index}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* ── The rest: the drawer, by year ─────────────────── */}
            {otherProjects.length > 0 && (
                <section className="mt-24 max-w-[52rem]">
                    <div className="mb-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <SectionTitle alen="everything else" ban="small schemes" />
                        <p className="hand -rotate-2 text-[1.05rem]">
                            <Persona alen="the drawer. small, old, a few dead" ban="the alibis" />
                        </p>
                    </div>
                    <div className="space-y-6">
                        {byYear(otherProjects).map(([year, projects], yearIndex) => (
                            <div
                                key={year}
                                className="grid border-t-2 border-dashed border-border pt-4 md:grid-cols-[7.5rem_minmax(0,1fr)] md:gap-x-8"
                            >
                                <h3
                                    className="lettering mb-2 self-start justify-self-start text-[2.2rem] leading-none md:sticky md:top-24 md:mb-0 md:pt-3"
                                    style={{ rotate: `${YEAR_TILTS[yearIndex % YEAR_TILTS.length]}deg` }}
                                >
                                    {year}
                                </h3>
                                <div className="divide-y divide-border/60">
                                    {projects.map((project) => (
                                        <ProjectRow
                                            key={project.id}
                                            project={project}
                                            banDescription={banDescriptions.get(project.id)}
                                            details={projectDetails(project.id)}
                                            index={row++}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    )
}

function SectionTitle({ alen, ban }: { alen: string; ban: string }) {
    return (
        <h2 className="display text-[1.3rem]">
            <Persona alen={alen} ban={ban} />
        </h2>
    )
}
