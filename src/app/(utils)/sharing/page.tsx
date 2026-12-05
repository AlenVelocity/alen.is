import { Metadata } from 'next'
import { list } from '@vercel/blob'
import { format } from 'date-fns'

import { constructMetadata } from '@/lib/metadata'
import { EmptyState } from '@/components/ui/empty-state'
import { PageHeader } from '@/components/ui/page-header'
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

function FileRow({ file }: { file: SharedFile }) {
    const href = `/sharing/${file.name.split('/').map(encodeURIComponent).join('/')}`

    // Two links in a row, so each one answers the pointer for itself and the row does not
    return (
        <li className="flex items-center gap-x-4 py-2 border-b border-border/60 last:border-b-0">
            <a href={href} className="group min-w-0 flex-1 py-1.5">
                <span className="block font-semibold break-all group-hover:text-[hsl(var(--accent))] transition-colors">
                    {file.name}
                </span>
                <span className="block mt-0.5 text-sm text-muted-foreground">
                    <span className="label">{file.ext}</span>
                    <span className="mx-1.5" aria-hidden="true">
                        ·
                    </span>
                    <span className="data">{formatSize(file.size)}</span>
                    <span className="mx-1.5" aria-hidden="true">
                        ·
                    </span>
                    <span className="data">{format(file.uploadedAt, 'MMM d, yyyy')}</span>
                </span>
            </a>

            <a
                href={`${href}?download=1`}
                aria-label={`Download ${file.name}`}
                className="hand shrink-0 inline-flex min-h-11 items-center px-1 text-[1.05rem] hover:underline decoration-wavy underline-offset-4"
            >
                <Persona alen="download" ban="take it" />
            </a>
        </li>
    )
}

export default async function Sharing() {
    const files = await getSharedFiles()

    return (
        <div className="sheet page-in">
            <PageHeader word="sharing" title="Sharing" banTitle="Loot" eyebrow="file drop">
                <Persona
                    alen="Files I needed a link for. Open one, or download it."
                    ban="Files I left lying around. Help yourself, nobody is counting."
                />
            </PageHeader>

            {files.length > 0 ? (
                <ul className="column">
                    {files.map((file) => (
                        <FileRow key={file.name} file={file} />
                    ))}
                </ul>
            ) : (
                <EmptyState>
                    <Persona
                        alen="nothing shared right now. when i need a link for a file, it shows up here."
                        ban="Nothing to take. Someone got here first."
                    />
                </EmptyState>
            )}
        </div>
    )
}
