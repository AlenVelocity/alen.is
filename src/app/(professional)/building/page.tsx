import { PageTransition } from '@/components/ui/page-transition'
import { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import { runGetProjects } from '@/lib/cms-db'
import { asBanProjects } from '@/lib/ban-content'
import { projectDetails } from '@/lib/project-details'
import { ProjectIndexRow, ProjectPlate } from './_components/project-plate'

import { constructMetadata } from '@/lib/metadata'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'
import { SectionHeading } from '@/components/ui/alien-script'

export const metadata: Metadata = constructMetadata({
    title: 'Projects',
    description: "Things I've built, shipped and sometimes abandoned",
    slug: 'building',
    ogTitle: 'Alen is Building'
})

export default async function Building() {
    const allProjects = await runGetProjects()
    const featuredProjects = allProjects.filter((project) => project.featured)
    const otherProjects = allProjects.filter((project) => !project.featured)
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

    return (
        <PageTransition>
            <JsonLd data={projectsSchema} />
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                {/* ── Header ───────────────────────────────────── */}
                <PageHeader eyebrow="work" title="Projects" banTitle="Schemes">
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="Things I've built, shipped, and sometimes abandoned."
                            ban="Things I got away with. I didn't abandon any of them. I was done."
                        />
                    </p>
                </PageHeader>

                {allProjects.length === 0 && (
                    <p className="border-t border-border py-8 text-sm text-muted-foreground">
                        <Persona alen="Nothing to show right now." ban="Nothing here. I moved it." />
                    </p>
                )}

                {/* ── Featured: one wide plate each ─────────────── */}
                {featuredProjects.length > 0 && (
                    <section className="mb-16">
                        <SectionHeading alen="featured" ban="big schemes" className="mb-4" />
                        <div className="border-t border-border">
                            {featuredProjects.map((project) => (
                                <ProjectPlate
                                    key={project.id}
                                    project={project}
                                    banDescription={banDescriptions.get(project.id)}
                                    details={projectDetails(project.id)}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* ── Everything else: an index, a line each ────── */}
                {otherProjects.length > 0 && (
                    <section>
                        <SectionHeading alen="everything else" ban="small schemes" className="mb-4" />
                        <div className="border-t border-border">
                            {otherProjects.map((project) => (
                                <ProjectIndexRow
                                    key={project.id}
                                    project={project}
                                    banDescription={banDescriptions.get(project.id)}
                                    details={projectDetails(project.id)}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </PageTransition>
    )
}
