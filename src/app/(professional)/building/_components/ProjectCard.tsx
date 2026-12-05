import Image from 'next/image'
import Link from 'next/link'
import { ExternalMark } from '@/components/ui/external-mark'
import { techName } from '@/components/ui/tech-badge'
import { Persona } from '@/components/persona'
import { cn } from '@/lib/utils'
import type { ProjectDetails } from '@/lib/project-details'

interface Project {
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
        </a>
    )
}

/** Where the main link goes, or that it no longer goes anywhere */
function Destination({ project, offline }: { project: Project; offline?: boolean }) {
    if (offline) return <Persona alen="offline" ban="gone" />
    return (
        <>
            {getTypeLabel(project.type)}
            <ExternalMark className="ml-0.5" />
        </>
    )
}

/** When it was made, and what kind of thing the main link opens */
function Meta({ project, offline }: { project: Project; offline?: boolean }) {
    return (
        <span className="data shrink-0 text-sm text-muted-foreground">
            <span className="sm:hidden">{yearOf(project.period)}</span>
            <span className="hidden sm:inline">{project.period}</span>
            <span aria-hidden="true"> · </span>
            <Destination project={project} offline={offline} />
        </span>
    )
}

/** The stack, in words. Icons were a row of logos nobody could read at that size */
function Stack({ technologies, className }: { technologies: string[]; className?: string }) {
    if (technologies.length === 0) return null
    return <p className={cn('text-sm text-muted-foreground', className)}>{technologies.map(techName).join(', ')}</p>
}

const SIDE_LINK = 'ink-link relative z-10 -my-2 inline-block py-2 font-semibold'

/**
 * The line under a description: the numbers worth saying, then the second and
 * third links. The links sit above the stretched title link (z-10) so they
 * stay clickable. Renders nothing for a project with no extras.
 */
function Extras({ details, className }: { details: ProjectDetails; className?: string }) {
    if (!details.facts && !details.repo && !details.writeup) return null
    return (
        <p className={cn('flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm', className)}>
            {details.facts && <span className="data text-foreground/80">{details.facts.join(' · ')}</span>}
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
        </p>
    )
}

/** One of the rest: a row of text, a hairline under it */
export function ProjectRow({ project, banDescription, details }: ProjectRowProps) {
    return (
        <article className="group relative border-t border-border/70 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                <h3 className="min-w-0 font-semibold transition-colors duration-150 group-hover:text-accent">
                    <Title project={project} offline={details.offline}>
                        {project.title}
                    </Title>
                </h3>
                <Meta project={project} offline={details.offline} />
            </div>

            {/* A name alone does not say what the thing is */}
            <p className="mt-1 text-[0.98rem] leading-[1.6] text-foreground/75">
                <Persona alen={project.description} ban={banDescription ?? project.description} />
            </p>

            <Extras details={details} className="mt-1.5" />
        </article>
    )
}

interface FeaturedProps extends ProjectRowProps {
    /** Which way its screenshot leans, and which side it sits on. Alternates down the list. */
    lean: 1 | -1
}

/**
 * A project worth a few more lines: bigger name, the stack, and, when there is
 * one, a screenshot stuck in the margin beside it like a sticker.
 */
export function FeaturedProject({ project, banDescription, details, lean }: FeaturedProps) {
    const left = Boolean(project.image) && lean === -1
    return (
        <article
            className={cn(
                'group relative grid gap-x-12 gap-y-5 pb-7',
                // On a wide screen the pictures take turns on either side, so the
                // list reads as stickers stuck around it rather than a column of
                // thumbnails. The words keep the same width either way.
                left ? 'lg:grid-cols-[1fr_minmax(0,46rem)]' : 'lg:grid-cols-[minmax(0,46rem)_1fr]'
            )}
        >
            {/* The hairline runs under the words only, so the margin stays the screenshot's */}
            <div className="min-w-0 border-t border-border/70 pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="display min-w-0 text-[1.4rem] transition-colors duration-150 group-hover:text-accent">
                        <Title project={project} offline={details.offline}>
                            {project.title}
                        </Title>
                    </h3>
                    <Meta project={project} offline={details.offline} />
                </div>

                <p className="mt-2 text-[1.02rem] leading-[1.65] text-foreground/85">
                    <Persona alen={project.description} ban={banDescription ?? project.description} />
                </p>

                <Stack technologies={project.technologies} className="mt-2" />
                <Extras details={details} className="mt-2" />
            </div>

            {project.image && (
                <div className={cn('flex justify-center', left ? 'lg:order-first lg:justify-end' : 'lg:block')}>
                    {/* Content, not decoration: a picture of the thing, given the sticker's edge */}
                    <Image
                        src={project.image}
                        alt={`${project.title}, a screenshot`}
                        width={600}
                        height={330}
                        sizes="300px"
                        className="h-auto w-[min(100%,300px)] rounded-[10px] ring-[3px] ring-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] ban:rounded-[3px] lg:mt-7 lg:w-[260px]"
                        style={{ rotate: `${lean * 2.5}deg` }}
                    />
                </div>
            )}
        </article>
    )
}
