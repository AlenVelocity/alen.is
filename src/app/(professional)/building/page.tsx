import { Metadata } from 'next'
import JsonLd from '@/components/JsonLd'
import { runGetProjects } from '@/lib/cms-db'
import { asBanProjects } from '@/lib/ban-content'
import { stressed } from '@/lib/rich-text'
import { projectDetails } from '@/lib/project-details'
import { FeaturedProject, MoreLink, ProjectRow, SmallProject, type Project } from './_components/ProjectCard'
import { ProjectSticker } from './_components/project-sticker'
import { MeowscriptToy } from './_components/toys/meowscript'
import { FlingToy } from './_components/toys/fling'
import { LoopToy } from './_components/toys/loop'
import { AloudToy } from './_components/toys/aloud'

import { constructMetadata } from '@/lib/metadata'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'
import { BORROWED } from '@/data/building-credits'
import '@/styles/pages/building.css'

export const metadata: Metadata = constructMetadata({
    title: 'building',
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

/** The ones with a picture of their own on the page. Everything else that's featured is a small sticker. */
const BIG = ['meowscript-2023', 'fling-2026', 'loop-2026', 'aloud-2026', 'wand-2026', 'everycube-2026']

export default async function Building() {
    const allProjects = await runGetProjects()
    const featuredProjects = allProjects.filter((project) => project.featured)
    const otherProjects = allProjects.filter((project) => !project.featured)
    const dead = allProjects.filter((project) => projectDetails(project.id).offline).length
    // What Ban says each project is. The rest of a project is fact and stays shared
    const banDescriptions = new Map(
        asBanProjects(allProjects).map((project) => [project.id, stressed(project.description)])
    )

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

    const [meowscript, fling, loop, aloud, wand, cube] = BIG.map((id) => featuredProjects.find((p) => p.id === id))
    const smallProjects = featuredProjects.filter((project) => !BIG.includes(project.id))
    const entry = (project: Project) => ({
        project,
        banDescription: banDescriptions.get(project.id),
        details: projectDetails(project.id)
    })

    let row = 0

    return (
        <div className="sheet page-in">
            <JsonLd data={projectsSchema} />
            <PageHeader
                word="building"
                title="Projects"
                banTitle="Schemes"
                eyebrow={`${allProjects.length} so far. ${dead} didn't make it`}
                banEyebrow={`${allProjects.length}. the ${dead} that died had it coming`}
            />

            {/* ── Featured: the big ones are toys, the rest small stickers ── */}
            {featuredProjects.length > 0 && (
                <section>
                    <div className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <SectionTitle alen="the ones i'd show you" ban="big schemes" />
                        <p className="hand -rotate-2 text-[1.05rem]">
                            <Persona alen="(press things)" ban="(hands off)" />
                        </p>
                    </div>

                    <div className="toybox">
                        {meowscript && (
                            <FeaturedProject {...entry(meowscript)} beside>
                                <MeowscriptToy />
                            </FeaturedProject>
                        )}
                        {fling && (
                            // Beside its words if there is nobody to share the row with
                            <FeaturedProject {...entry(fling)} beside={!loop} className="at-left">
                                <FlingToy />
                            </FeaturedProject>
                        )}
                        {loop && (
                            <FeaturedProject
                                {...entry(loop)}
                                beside={!fling}
                                className="at-right"
                                more={<MoreLink href="https://loop.alen.is/sketches">sketchbook</MoreLink>}
                            >
                                <LoopToy />
                            </FeaturedProject>
                        )}
                        {aloud && (
                            <FeaturedProject {...entry(aloud)} className="is-wide">
                                <AloudToy />
                            </FeaturedProject>
                        )}
                        {wand && (
                            <FeaturedProject {...entry(wand)} beside={!cube} className="at-left">
                                <ProjectSticker
                                    art="wand"
                                    tilt={-3}
                                    href={wand.link}
                                    flipOrder={2}
                                    className="still-wand"
                                />
                            </FeaturedProject>
                        )}
                        {cube && (
                            <FeaturedProject {...entry(cube)} beside={!wand} className="at-right">
                                <ProjectSticker
                                    art="cube"
                                    tilt={4}
                                    href={cube.link}
                                    flipOrder={3}
                                    className="still-cube"
                                />
                            </FeaturedProject>
                        )}
                    </div>

                    {smallProjects.length > 0 && (
                        <div className="mt-20 grid gap-x-12 gap-y-12 md:grid-cols-2">
                            {smallProjects.map((project, index) => (
                                <SmallProject key={project.id} {...entry(project)} index={index} />
                            ))}
                        </div>
                    )}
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
                                        <ProjectRow key={project.id} {...entry(project)} index={row++} />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Pictures on this page that somebody else made */}
            <p className="mt-16 max-w-[40rem] text-sm leading-[1.7] text-muted-foreground">
                {BORROWED.map(({ what, by, licence }, i) => (
                    <span key={what}>
                        {i > 0 && ' '}
                        {what} by{' '}
                        {by.map((person, j) => (
                            <span key={person.name}>
                                {j > 0 && (j === by.length - 1 ? ' and ' : ', ')}
                                <a href={person.url} target="_blank" rel="noopener noreferrer" className="ink-link">
                                    {person.name}
                                </a>
                            </span>
                        ))}{' '}
                        ({licence}).
                    </span>
                ))}{' '}
                Cut out and printed as stickers here.
            </p>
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
