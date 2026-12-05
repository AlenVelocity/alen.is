import { Metadata } from 'next'
import { list } from '@vercel/blob'
import { PageTransition } from '@/components/ui/page-transition'

import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
import { Original, SectionHeading } from '@/components/ui/alien-script'
import { Persona } from '@/components/persona'

export const metadata: Metadata = constructMetadata({
    title: 'Sharing',
    description: 'Files I needed a link for, hosted on this site.',
    slug: 'sharing',
    ogTitle: 'Alen is Sharing'
})

// Re-list the blob store at most once a minute
export const revalidate = 60

/**
 * /sharing lists the Vercel Blob store. /sharing/<filename> is rewritten to
 * the blob's public CDN URL in next.config.mjs, so links stay on this domain.
 */

interface SharedFile {
    name: string
    ext: string
    size: number
    uploadedAt: Date
}

async function getSharedFiles(): Promise<SharedFile[]> {
    try {
        const { blobs } = await list()
        return blobs
            .map((blob) => {
                const ext = blob.pathname.split('.').length > 1 ? blob.pathname.split('.').pop()!.toLowerCase() : 'file'
                return { name: blob.pathname, ext, size: blob.size, uploadedAt: blob.uploadedAt }
            })
            .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())
    } catch {
        // No BLOB_READ_WRITE_TOKEN (e.g. local dev without the token in .env.local)
        return []
    }
}

function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
})

function FileRow({ file }: { file: SharedFile }) {
    const href = `/sharing/${file.name.split('/').map(encodeURIComponent).join('/')}`

    // Two links in a row, so each one answers the pointer for itself and the row does not.
    // The first is the whole left side (name and what it is), the second is a ruled button.
    return (
        <li className="flex items-center gap-4 border-b border-border">
            <a href={href} className="group flex-1 min-w-0 py-3.5">
                <span className="block text-sm font-medium break-all group-hover:text-accent group-active:text-accent transition-colors duration-150">
                    {file.name}
                </span>
                <span className="block mono-label text-muted-foreground mt-1">
                    {file.ext}
                    <span className="mx-1.5">·</span>
                    {formatSize(file.size)}
                    <span className="mx-1.5">·</span>
                    {dateFormat.format(file.uploadedAt)}
                </span>
            </a>

            <a
                href={`${href}?download=1`}
                aria-label={`Download ${file.name}`}
                className="inline-flex items-center min-h-11 px-3 text-xs border border-border rounded-sm shrink-0 hover:text-accent hover:border-accent/60 active:[scale:0.97] transition-[color,border-color,scale] duration-150 ease-out"
            >
                <Persona alen="download" ban="take it" />
            </a>
        </li>
    )
}

export default async function Sharing() {
    const files = await getSharedFiles()

    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                {/* Header */}
                <PageHeader eyebrow="file drop" title="Sharing" banTitle="Loot">
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="Files I needed a link for. Open one, or download it."
                            ban="Files I left lying around. Help yourself, nobody is counting."
                        />
                    </p>
                </PageHeader>

                {files.length > 0 ? (
                    <section>
                        <div className="has-orig flex flex-wrap items-baseline justify-between gap-x-4 mb-4">
                            <Original
                                text={`files ${files.map((file) => file.name).join(' ')}`}
                                kind="h"
                                className="basis-full"
                            />
                            <SectionHeading bare alen="files" ban="the pile" />
                            <span className="mono-label text-muted-foreground shrink-0">newest first</span>
                        </div>
                        <ul className="border-t border-border">
                            {files.map((file) => (
                                <FileRow key={file.name} file={file} />
                            ))}
                        </ul>
                    </section>
                ) : (
                    <EmptyState original="nothing shared">
                        <Persona alen="nothing shared right now" ban="Nothing to take. Someone got here first." />
                    </EmptyState>
                )}
            </div>
        </PageTransition>
    )
}
