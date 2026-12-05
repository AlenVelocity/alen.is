import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ExternalMark } from '@/components/ui/external-mark'
import { Original } from '@/components/ui/alien-script'
import { TechLine } from '@/components/ui/tech-badge'
import { Persona } from '@/components/persona'
import type { ProjectDetails } from '@/lib/project-details'

interface Project {
    id: string
    title: string
    description: string
    technologies: string[]
    link: string
    period: string
    image?: string | null
}

interface ProjectProps {
    project: Project
    /** What Ban says this project is. Falls back to Alen's description. */
    banDescription?: string
    /** Extras that ship with the code: a repo link, a few hard facts, a write-up */
    details: ProjectDetails
}

const hostOf = (url: string) => {
    try {
        return new URL(url).hostname.replace(/^www\./, '')
    } catch {
        return ''
    }
}

/** What the main link opens, in one word. Read off the address, so it cannot be wrong about it. */
function destinationOf(link: string): 'source' | 'npm' | 'live' {
    const host = hostOf(link)
    if (host === 'github.com') return 'source'
    if (host === 'npmjs.com') return 'npm'
    return 'live'
}

/**
 * What to call the second repository. Normally it is simply the source. When
 * the main link is already a repository, "source" twice says nothing, so the
 * second one goes by its own name.
 */
function repoLabel(project: Project, repo: string): string {
    if (destinationOf(project.link) !== 'source') return 'source'
    return repo.replace(/\/+$/, '').split('/').pop() ?? 'source'
}

/** "December 2024" is too wide beside a name on a phone; the year alone still places it */
const yearOf = (period: string) => period.trim().split(' ').pop()

const TEXT_LINK =
    'underline decoration-accent/40 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-accent hover:decoration-accent active:text-accent/70'

/** A link that leaves the site: the word, then the same drawn arrow every outside link ends with */
function OutLink({
    href,
    label,
    className,
    children
}: {
    href: string
    label: string
    className: string
    children: ReactNode
}) {
    return (
        <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={className}>
            {children}
            <ExternalMark className="ml-1 text-muted-foreground" />
        </a>
    )
}

/**
 * A featured project: one wide row of the column. Its name in the display
 * face, what it is in a sentence or two, what it is made of as a line of
 * words, the numbers worth saying, and where to go. No box around it; a
 * hairline under it. Alen's original of the description hangs in the margin.
 */
export function ProjectPlate({ project, banDescription, details }: ProjectProps) {
    const destination = destinationOf(project.link)
    const plateLink = `inline-flex min-h-11 items-center text-sm font-medium ${TEXT_LINK}`

    return (
        <article className="border-b border-border pb-5 pt-8 md:pb-6 md:pt-9">
            {/* The padding sits outside this block so the original lines up with the name */}
            <div className="has-orig">
                <Original text={project.description} />

                <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-display min-w-0 break-words text-[1.375rem] sm:text-2xl md:text-[1.75rem] ban:text-3xl ban:md:text-4xl">
                        {details.offline ? (
                            project.title
                        ) : (
                            <a
                                href={project.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="transition-colors duration-150 hover:text-accent active:text-accent/70"
                            >
                                {project.title}
                            </a>
                        )}
                    </h3>
                    <p className="mono-label shrink-0 text-muted-foreground">
                        <span className="sm:hidden">{yearOf(project.period)}</span>
                        <span className="hidden sm:inline">{project.period}</span>
                    </p>
                </div>

                <div
                    className={project.image ? 'mt-4 grid gap-x-8 gap-y-4 md:grid-cols-[minmax(0,1fr)_17rem]' : 'mt-3'}
                >
                    <div className="min-w-0">
                        <p className="max-w-[38rem] text-[0.9375rem] leading-relaxed text-foreground/85">
                            <Persona alen={project.description} ban={banDescription ?? project.description} />
                        </p>

                        <TechLine technologies={project.technologies} className="mt-4 text-muted-foreground" />

                        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6">
                            <p className="flex flex-wrap items-center gap-x-5">
                                {details.offline ? (
                                    <span className="inline-flex min-h-11 items-center text-sm text-muted-foreground">
                                        <Persona alen="offline" ban="gone" />
                                    </span>
                                ) : (
                                    <OutLink
                                        href={project.link}
                                        label={`${destination}: ${project.title}`}
                                        className={plateLink}
                                    >
                                        {destination}
                                    </OutLink>
                                )}
                                {details.repo && (
                                    <OutLink
                                        href={details.repo}
                                        label={`${repoLabel(project, details.repo)}: ${project.title}`}
                                        className={plateLink}
                                    >
                                        {repoLabel(project, details.repo)}
                                    </OutLink>
                                )}
                                {details.writeup && (
                                    <Link href={details.writeup} className={plateLink}>
                                        <Persona alen="write-up" ban="statement" />
                                    </Link>
                                )}
                            </p>
                            {details.facts && (
                                <p className="mono-label py-1 text-foreground/85">{details.facts.join(' · ')}</p>
                            )}
                        </div>
                    </div>

                    {project.image && (
                        <div className="relative order-first aspect-[16/9] overflow-hidden rounded-sm border border-border md:order-none md:mt-1.5">
                            <Image
                                src={project.image}
                                alt={`The banner ${project.title} ships with`}
                                fill
                                sizes="(min-width: 768px) 17rem, 100vw"
                                className="object-cover ban:grayscale"
                            />
                        </div>
                    )}
                </div>
            </div>
        </article>
    )
}

/**
 * Everything that is not featured: one line of an index. Name, what it is,
 * the year, and where the name goes. The name's link is stretched over the
 * whole row (after:inset-0), so the row is the target on a phone; a second
 * link, when there is one, sits above it (z-10) and stays its own target.
 * A project whose site is gone has a name and no link.
 */
export function ProjectIndexRow({ project, banDescription, details }: ProjectProps) {
    const destination = destinationOf(project.link)
    const quietLink = `relative z-10 -my-3.5 inline-flex items-center py-3.5 ${TEXT_LINK}`

    return (
        <article className="group relative grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-5 gap-y-1 border-b border-border py-3.5 md:grid-cols-[11.5rem_minmax(0,1fr)_auto]">
            <h3 className="font-mono-ui min-w-0 break-words text-sm font-medium transition-colors duration-150 group-focus-within:text-accent group-hover:text-accent">
                {details.offline ? (
                    project.title
                ) : (
                    <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
                    >
                        {project.title}
                    </a>
                )}
            </h3>

            <p className="mono-label flex items-baseline text-muted-foreground md:col-start-3 md:row-start-1">
                <span className="w-9">{yearOf(project.period)}</span>
                <span className="w-[4.25rem] text-right">
                    {details.offline ? (
                        <Persona alen="offline" ban="gone" />
                    ) : (
                        <>
                            {destination}
                            <ExternalMark className="ml-1" />
                        </>
                    )}
                </span>
            </p>

            <div className="col-span-2 min-w-0 md:col-span-1 md:col-start-2 md:row-start-1">
                <p className="text-sm leading-relaxed text-muted-foreground">
                    <Persona alen={project.description} ban={banDescription ?? project.description} />
                </p>
                {(details.facts || details.repo || details.writeup) && (
                    <p className="mono-label mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        {details.facts && <span className="text-foreground/85">{details.facts.join(' · ')}</span>}
                        {details.repo && (
                            <OutLink
                                href={details.repo}
                                label={`${repoLabel(project, details.repo)}: ${project.title}`}
                                className={quietLink}
                            >
                                {repoLabel(project, details.repo)}
                            </OutLink>
                        )}
                        {details.writeup && (
                            <Link href={details.writeup} className={quietLink}>
                                <Persona alen="write-up" ban="statement" />
                            </Link>
                        )}
                    </p>
                )}
            </div>
        </article>
    )
}
