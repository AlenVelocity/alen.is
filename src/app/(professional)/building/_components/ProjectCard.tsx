import Link from 'next/link'
import { ExternalMark } from '@/components/ui/external-mark'
import { techName } from '@/components/ui/tech-badge'
import { Persona } from '@/components/persona'
import { cn } from '@/lib/utils'
import type { ProjectDetails } from '@/lib/project-details'
import { ART, type ArtName } from './art'
import { ProjectSticker } from './project-sticker'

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
    banDescription?: React.ReactNode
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
            {details.facts && <span className="data text-foreground/80">{details.facts.join(', ')}</span>}
            <SideLinks details={details} />
        </p>
    )
}

/** A tiny die-cut label, the same kind that sits on the corner of the small stickers */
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

/** The scribble in the margin, then the other links */
function Margin({
    details,
    lean = -1.5,
    children
}: {
    details: ProjectDetails
    lean?: number
    children?: React.ReactNode
}) {
    if (!details.facts && !details.repo && !details.writeup && !children) return null
    return (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
            {details.facts && (
                <span className="hand inline-block text-[1.08rem]" style={{ rotate: `${lean}deg` }}>
                    {details.facts.join(', ')}
                </span>
            )}
            <SideLinks details={details} />
            {children}
        </p>
    )
}

interface FeaturedProps extends ProjectRowProps {
    /** The toy, or a still sticker */
    children: React.ReactNode
    /** The picture beside the words, from md up. Otherwise the words go under it. */
    beside?: boolean
    /** Another link in the row under the words */
    more?: React.ReactNode
    lean?: number
    className?: string
}

/**
 * One of the big ones: something to press, then the name, one line and the
 * facts. Only the words are the link here, because the picture is a button.
 */
export function FeaturedProject({
    project,
    banDescription,
    details,
    children,
    beside,
    more,
    lean,
    className
}: FeaturedProps) {
    return (
        <article className={cn('featured', beside && 'is-beside', className)}>
            {children}
            <div className="featured-words group relative min-w-0">
                <h3 className="display min-w-0 text-[1.45rem] transition-colors duration-150 group-hover:text-accent">
                    <Title project={project} offline={details.offline}>
                        {project.title}
                    </Title>
                </h3>
                <p className="data mt-1 text-sm text-muted-foreground">
                    <Kind project={project} offline={details.offline} />, {project.period}
                </p>
                <p className="mt-2 text-[1.02rem] leading-[1.55] text-foreground/85">
                    <Persona alen={project.description} ban={banDescription ?? project.description} />
                </p>
                <Stack technologies={project.technologies} className="mt-1.5" />
                <Margin details={details} lean={lean}>
                    {more}
                </Margin>
            </div>
        </article>
    )
}

/** The other link a featured project can have, above its stretched title link */
export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={SIDE_LINK}>
            {children}
        </a>
    )
}

/** Stuck on by hand */
const TILTS = [-4, 3.5, 2.5, -3, -2.5, 4]

/** A featured project without a toy: a small sticker of its screenshot next to the words. */
export function SmallProject({ project, banDescription, details, index }: ProjectRowProps & { index: number }) {
    const tilt = TILTS[index % TILTS.length]
    const name = project.id.replace(/-\d{4}$/, '')
    return (
        <article className="small-project group relative">
            <ProjectSticker
                art={name in ART ? (name as ArtName) : undefined}
                image={project.image}
                tilt={tilt}
                href={details.offline ? undefined : project.link}
                badge={<Kind project={project} offline={details.offline} />}
                flipOrder={index % 4}
            />
            <div className="min-w-0">
                <h3 className="display min-w-0 text-[1.15rem] transition-colors duration-150 group-hover:text-accent">
                    <Title project={project} offline={details.offline}>
                        {project.title}
                    </Title>
                </h3>
                <p className="data mt-1 text-sm text-muted-foreground">{project.period}</p>
                <p className="mt-1 text-[0.98rem] leading-[1.5] text-foreground/85">
                    <Persona alen={project.description} ban={banDescription ?? project.description} />
                </p>
                <Stack technologies={project.technologies} className="mt-1" />
                <Margin details={details} lean={tilt < 0 ? 1.5 : -1.5} />
            </div>
        </article>
    )
}
