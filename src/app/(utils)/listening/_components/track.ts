import { parse } from 'date-fns'
import { encodeTrackParam } from '@/lib/lastfm'

/**
 * What the three places that show a scrobble share: where a track's page
 * lives, and how long ago it was played.
 */

/** Percent-encoded on top of the slug, so a "/" or "?" in a name stays inside its path segment */
export function trackHref(track: { artist: string; name: string }) {
    const segment = (value: string) => encodeURIComponent(encodeTrackParam(value))
    return `/listening/to/${segment(track.artist)}/${segment(track.name)}`
}

/** Minutes since a scrobble, from Last.fm's "dd MMM yyyy, HH:mm" UTC stamp. Null while a track is still playing */
function minutesSince(date: string | null | undefined): number | null {
    if (!date) return null
    const utcDate = parse(date, 'dd MMM yyyy, HH:mm', new Date())
    if (Number.isNaN(utcDate.getTime())) return null
    const localDate = new Date(utcDate.getTime() - utcDate.getTimezoneOffset() * 60000)
    return Math.max(0, Math.round((Date.now() - localDate.getTime()) / 60000))
}

const UNITS: { minutes: number; short: string; long: string }[] = [
    { minutes: 525600, short: 'y', long: 'year' },
    { minutes: 43200, short: 'mo', long: 'month' },
    { minutes: 10080, short: 'w', long: 'week' },
    { minutes: 1440, short: 'd', long: 'day' },
    { minutes: 60, short: 'h', long: 'hour' },
    { minutes: 1, short: 'm', long: 'minute' }
]

/**
 * "2h ago" for a row, "2 hours ago" for a sentence. Empty when the stamp is
 * missing or unreadable, so the caller can leave the time out.
 */
export function playedAgo(date: string | null | undefined, form: 'short' | 'long' = 'short'): string {
    const minutes = minutesSince(date)
    if (minutes === null) return ''
    if (minutes < 1) return 'just now'
    const unit = UNITS.find((u) => minutes >= u.minutes) ?? UNITS[UNITS.length - 1]
    const count = Math.floor(minutes / unit.minutes)
    return form === 'short' ? `${count}${unit.short} ago` : `${count} ${unit.long}${count === 1 ? '' : 's'} ago`
}

/** "1 play", "57 plays" */
export function playCount(count: number): string {
    return `${count} ${count === 1 ? 'play' : 'plays'}`
}
