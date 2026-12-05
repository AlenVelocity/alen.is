import { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import { runGetProjects } from '@/lib/cms-db'
import { asBanProjects } from '@/lib/ban-content'
import { projectDetails } from '@/lib/project-details'
import { FeaturedProject, ProjectRow } from './_components/ProjectCard'

import { constructMetadata } from '@/lib/metadata'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'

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
        <div className="sheet page-in">
            <JsonLd data={projectsSchema} />
            <PageHeader word="building" title="Projects" banTitle="Schemes" eyebrow="things i made">
                <p>
                    <Persona
                        alen="Things I've built, shipped, and sometimes abandoned."
                        ban="Things I got away with. I didn't abandon any of them. I was done."
                    />
                </p>
            </PageHeader>

            {/* ── Featured: a few more lines each, screenshots in the margin ── */}
            {featuredProjects.length > 0 && (
                <section>
                    <SectionTitle alen="the ones i'd show you" ban="big schemes" />
                    {featuredProjects.map((project, index) => (
                        <FeaturedProject
                            key={project.id}
                            project={project}
                            banDescription={banDescriptions.get(project.id)}
                            details={projectDetails(project.id)}
                            lean={index % 2 === 0 ? 1 : -1}
                        />
                    ))}
                </section>
            )}

            {/* ── The rest: rows of text ───────────────────────── */}
            {otherProjects.length > 0 && (
                <section className="mt-16 max-w-[46rem]">
                    <SectionTitle alen="everything else" ban="small schemes" />
                    {otherProjects.map((project) => (
                        <ProjectRow
                            key={project.id}
                            project={project}
                            banDescription={banDescriptions.get(project.id)}
                            details={projectDetails(project.id)}
                        />
                    ))}
                </section>
            )}
        </div>
    )
}

function SectionTitle({ alen, ban }: { alen: string; ban: string }) {
    return (
        <h2 className="display mb-4 text-[1.3rem]">
            <Persona alen={alen} ban={ban} />
        </h2>
    )
}
