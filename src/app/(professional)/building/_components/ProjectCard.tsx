import Link from 'next/link'
import { ExternalMark } from '@/components/ui/external-mark'
import { techName } from '@/components/ui/tech-badge'
import { Persona } from '@/components/persona'
import { cn } from '@/lib/utils'
import type { ProjectDetails } from '@/lib/project-details'
import { ScreenshotSticker } from './screenshot-sticker'

export interface Project {
    id: string
    title: string
    description: string
    technologies: string[]
    link: string
    type: string
    period: string
    order: number
    featured: boolean
    image?: string | null
}

interface ProjectRowProps {
    project: Project
    /** What Ban says this project is. Falls back to Alen's description. */
    banDescription?: string
    /** Extras that ship with the code: a repo link, a few hard facts, a write-up */
    details: ProjectDetails
}

const getTypeLabel = (type: string) => {
    switch (type) {
        case 'GitHub':
            return 'repo'
        case 'NPM':
            return 'package'
        case 'Bot':
            return 'bot'
        case 'App':
            return 'app'
        default:
            return 'site'
    }
}

/** What kind of thing it is, or that it is gone. Both people agree on the kind. */
function Kind({ project, offline }: { project: Project; offline?: boolean }) {
    if (offline) return <Persona alen="offline" ban="gone" />
    return <>{getTypeLabel(project.type)}</>
}

/** "December 2024" is too wide for a phone row; the year alone still places it */
const yearOf = (period: string) => period.trim().split(' ').pop()

/**
 * A project's name, which is also its main link. The link is stretched over
 * the whole entry (after:inset-0 on a relative parent), so a click anywhere
 * opens the project. It is done this way because an entry can also hold a
 * second link (its source, a write-up), and an anchor cannot sit inside
 * another anchor. A project whose site is gone has a name and no link.
 */
function Title({ project, offline, children }: { project: Project; offline?: boolean; children: React.ReactNode }) {
    if (offline) return <>{children}</>
    return (
        <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-ring"
        >
            {children}
            <ExternalMark className="ml-1 opacity-60" />
        </a>
    )
}

/** The stack, in words. Icons were a row of logos nobody could read at that size */
function Stack({ technologies, className }: { technologies: string[]; className?: string }) {
    if (technologies.length === 0) return null
    return <p className={cn('text-sm text-muted-foreground', className)}>{technologies.map(techName).join(', ')}</p>
}

const SIDE_LINK = 'ink-link relative z-10 -my-2 inline-block py-2 font-semibold'

/** The second and third links, above the stretched title link (z-10) so they stay clickable */
function SideLinks({ details }: { details: ProjectDetails }) {
    return (
        <>
            {details.writeup && (
                <Link href={details.writeup} className={SIDE_LINK}>
                    <Persona alen="write-up" ban="statement" />
                </Link>
            )}
            {details.repo && (
                <a href={details.repo} target="_blank" rel="noopener noreferrer" className={SIDE_LINK}>
                    source
                </a>
            )}
        </>
    )
}

/**
 * The line under a drawer entry: the numbers worth saying, then the other
 * links. Renders nothing for a project with no extras.
 */
function Extras({ details, className }: { details: ProjectDetails; className?: string }) {
    if (!details.facts && !details.repo && !details.writeup) return null
    return (
        <p className={cn('flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm', className)}>
            {details.facts && <span className="data text-foreground/80">{details.facts.join(' · ')}</span>}
            <SideLinks details={details} />
        </p>
    )
}

/** A tiny die-cut label, the same kind that sits on the corner of each screenshot */
function KindLabel({ project, offline, tilt }: { project: Project; offline?: boolean; tilt: number }) {
    return (
        <span
            className={cn('kind-label lettering shrink-0 text-[0.8rem]', offline && 'is-offline')}
            style={{ '--tilt': `${tilt}deg` } as React.CSSProperties}
        >
            <Kind project={project} offline={offline} />
        </span>
    )
}

/** One of the rest, in the drawer under its year */
export function ProjectRow({ project, banDescription, details, index }: ProjectRowProps & { index: number }) {
    return (
        <article className="group relative py-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h4 className="min-w-0 text-[1.08rem] font-semibold transition-colors duration-150 group-hover:text-accent">
                    <Title project={project} offline={details.offline}>
                        {project.title}
                    </Title>
                </h4>
                <KindLabel project={project} offline={details.offline} tilt={index % 2 === 0 ? -5 : 4} />
            </div>

            {/* A name alone does not say what the thing is */}
            <p className="mt-1 text-[0.98rem] leading-[1.6] text-foreground/75">
                <Persona alen={project.description} ban={banDescription ?? project.description} />
            </p>

            <Extras details={details} className="mt-1.5" />
        </article>
    )
}

/** Stuck on by hand: each screenshot at its own angle, the labels on alternating corners */
const TILTS = [-3, 2.5, 1.5, -2.5, -2, 3, 2, -1.5, -3, 2]

interface FeaturedProps extends ProjectRowProps {
    index: number
}

/**
 * A project worth showing: its screenshot as a sticker you can pick up, the
 * name and one line under it, and its numbers scribbled in the margin.
 */
export function FeaturedProject({ project, banDescription, details, index }: FeaturedProps) {
    const tilt = TILTS[index % TILTS.length]
    return (
        <article className="group relative flex flex-col">
            {project.image && (
                <ScreenshotSticker
                    src={project.image}
                    alt={`${project.title}, a screenshot`}
                    tilt={tilt}
                    href={details.offline ? undefined : project.link}
                    badge={<Kind project={project} offline={details.offline} />}
                    badgeSide={tilt < 0 ? 'right' : 'left'}
                    className="mx-auto w-[calc(100%-1.5rem)] md:mx-0 md:w-[88%]"
                />
            )}

            <div className="mt-7 min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="display min-w-0 text-[1.45rem] transition-colors duration-150 group-hover:text-accent">
                        <Title project={project} offline={details.offline}>
                            {project.title}
                        </Title>
                    </h3>
                    <span className="data shrink-0 text-sm text-muted-foreground">
                        <span className="sm:hidden">{yearOf(project.period)}</span>
                        <span className="hidden sm:inline">{project.period}</span>
                    </span>
                </div>

                <p className="mt-1.5 text-[1.02rem] leading-[1.6] text-foreground/85">
                    <Persona alen={project.description} ban={banDescription ?? project.description} />
                </p>

                <Stack technologies={project.technologies} className="mt-1.5" />

                {(details.facts || details.repo || details.writeup) && (
                    <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                        {details.facts && (
                            // Scribbled next to it, the way you'd brag in the margin
                            <span
                                className="hand inline-block text-[1.08rem]"
                                style={{ rotate: `${tilt < 0 ? 1.5 : -1.5}deg` }}
                            >
                                {details.facts.join(', ')}
                            </span>
                        )}
                        <SideLinks details={details} />
                    </p>
                )}
            </div>
        </article>
    )
}
