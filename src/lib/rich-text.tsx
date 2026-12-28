import type { ReactNode } from 'react'
import { InkLink } from '@/components/ui/link-button'
import { DiscordCopy } from '@/components/ui/discord-copy'

/**
 * The CMS's small link syntax: `[words](url)` is a link and
 * `[words]{COPY:name}` copies a Discord name. Everything else is text.
 */
export function richText(text: string): ReactNode[] {
    const parts: ReactNode[] = []
    let at = 0
    const re = /\[([^\]]+)\](?:\(([^)]+)\)|\{COPY:([^}]+)\})/g
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
        const [whole, words, url, discord] = m
        if (m.index > at) parts.push(text.slice(at, m.index))
        parts.push(
            discord ? (
                <DiscordCopy key={m.index} username={discord}>
                    {words}
                </DiscordCopy>
            ) : (
                <InkLink key={m.index} href={url!}>
                    {words}
                </InkLink>
            )
        )
        at = m.index + whole.length
    }
    if (at < text.length) parts.push(text.slice(at))
    return parts
}

/** One word leaned on, the way you'd say it: `*was*`. Used by Ban's lines on /building. */
export function stressed(text: string): ReactNode {
    const parts = text.split(/\*([^*]+)\*/)
    if (parts.length === 1) return text
    return parts.map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
}
