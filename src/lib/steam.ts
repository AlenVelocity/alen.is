import { z } from 'zod'

// ─── Slugify ─────────────────────────────────────────────────────────────────

export function slugify(name: string): string {
    return name
        .toLowerCase()
        .replace(/[™®©]/g, '') // strip trademark symbols
        .replace(/['']/g, '') // strip smart quotes
        .replace(/[^a-z0-9]+/g, '-') // replace non-alphanumeric with hyphens
        .replace(/-+/g, '-') // collapse multiple hyphens
        .replace(/^-|-$/g, '') // trim leading/trailing hyphens
}

// ─── Playtime formatting ────────────────────────────────────────────────────

/**
 * "2,293 hrs", "54.4 hrs", "1 hr", "36 min". Past 100 hours the decimal stops
 * meaning anything, so it is dropped there. Callers with nothing to show
 * (never played) should say so in words instead of calling this with 0.
 */
export function formatHours(hours: number): string {
    if (hours <= 0) return '0 min'
    if (hours < 1) return `${Math.round(hours * 60)} min`
    if (hours === 1) return '1 hr'
    if (hours >= 100) return `${Math.round(hours).toLocaleString('en-US')} hrs`
    return `${hours} hrs`
}

/** Steam counts in minutes. A tenth of an hour is six of them, so anything under an hour isn't rounded */
export function minutesToHours(minutes: number): number {
    return minutes < 60 ? minutes / 60 : Math.round(minutes / 6) / 10
}

// ─── Unified game type ──────────────────────────────────────────────────────

export type GamePlatform = 'steam' | 'xbox'

export interface GameEntry {
    id: string // appid (steam) or titleId (xbox)
    name: string
    slug: string
    platform: GamePlatform
    playtime_forever_hours: number // 0 for xbox (not available)
    image: string
    achievements?: {
        current: number
        total: number
    }
    lastPlayed?: string
}

// ─── Steam API ──────────────────────────────────────────────────────────────

/** How long a page waits. Steam and OpenXBL both sometimes accept a request and never answer it */
export const STEAM_PATIENCE_MS = 7000
const XBOX_PATIENCE_MS = 10000

const STEAM_API_KEY = process.env.STEAM_API_KEY
const STEAM_ID_64 = process.env.STEAM_ID_64

export interface SteamOwnedGame {
    appid: number
    name: string
    playtime_forever: number
    playtime_forever_hours: number
    img_icon_url?: string
}

export async function fetchOwnedGames(): Promise<SteamOwnedGame[]> {
    if (!STEAM_API_KEY || !STEAM_ID_64) return []

    try {
        const url = `http://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/?key=${STEAM_API_KEY}&steamid=${STEAM_ID_64}&format=json&include_appinfo=true&include_played_free_games=true`
        const response = await fetch(url, {
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(STEAM_PATIENCE_MS)
        })
        if (!response.ok) return []

        const data = await response.json()
        const games = data.response?.games || []

        return games
            .map((game: { appid: number; name: string; playtime_forever: number; img_icon_url?: string }) => ({
                appid: game.appid,
                name: game.name,
                playtime_forever: game.playtime_forever,
                playtime_forever_hours: minutesToHours(game.playtime_forever),
                img_icon_url: game.img_icon_url
            }))
            .sort((a: SteamOwnedGame, b: SteamOwnedGame) => b.playtime_forever - a.playtime_forever)
    } catch {
        return []
    }
}

// ─── Steam art ──────────────────────────────────────────────────────────────

export interface SteamArt {
    /** Vertical library capsule, 300x450 */
    portrait: string
    /** The same at 600x900, for one shown big. A few games don't have it */
    portraitLarge: string
    /** Landscape store header, 460x215 */
    header: string
}

/**
 * One of the hosts Steam's store uses for its pictures, all with the same files
 * at the same paths. The plain `shared.steamstatic.com` took 8 seconds over 24
 * covers that this one sent in 1.2, and `shared.cloudflare` only redirects.
 */
const STEAM_ART = 'https://shared.akamai.steamstatic.com'

/** A game's 32px icon, from the hash Steam lists it under */
export const steamIcon = (appid: number, hash: string | undefined): string | null =>
    hash ? `${STEAM_ART}/community_assets/images/apps/${appid}/${hash}.jpg` : null

/** Where older games keep their art. Newer ones file it under a hash, so for those these are 404s */
const guessedArt = (appid: number): SteamArt => ({
    portrait: `${STEAM_ART}/store_item_assets/steam/apps/${appid}/library_600x900.jpg`,
    portraitLarge: `${STEAM_ART}/store_item_assets/steam/apps/${appid}/library_600x900_2x.jpg`,
    header: `${STEAM_ART}/store_item_assets/steam/apps/${appid}/header.jpg`
})

/** The ids go in the URL, and Steam answers 414 somewhere past 100 of them */
const ART_BATCH = 100

/**
 * The real art URLs for a list of games, from the call Steam's own store pages
 * make (public, no key). Returns a lookup and not a map, so a game Steam says
 * nothing about, or all of them when it doesn't answer, still gets a guess.
 */
export async function fetchSteamArt(appids: number[]): Promise<(appid: number) => SteamArt> {
    // In a fixed order, so the cached response is reused when only the ranking has changed
    const ids = [...new Set(appids)].sort((a, b) => a - b)
    const batches = Array.from({ length: Math.ceil(ids.length / ART_BATCH) }, (_, i) =>
        ids.slice(i * ART_BATCH, (i + 1) * ART_BATCH)
    )

    const found = new Map<number, SteamArt>()
    await Promise.all(
        batches.map(async (batch) => {
            try {
                const query = {
                    ids: batch.map((appid) => ({ appid })),
                    context: { language: 'english', country_code: 'US' },
                    data_request: { include_assets: true }
                }
                const response = await fetch(
                    `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(query))}`,
                    { next: { revalidate: 86400 }, signal: AbortSignal.timeout(STEAM_PATIENCE_MS) }
                )
                if (!response.ok) return

                const data = await response.json()
                for (const item of data.response?.store_items ?? []) {
                    const { asset_url_format: format, library_capsule, library_capsule_2x, header } = item.assets ?? {}
                    if (!format) continue
                    const url = (file: string) =>
                        `${STEAM_ART}/store_item_assets/${format.replace('${FILENAME}', file)}`
                    const guess = guessedArt(item.appid)
                    found.set(item.appid, {
                        portrait: library_capsule ? url(library_capsule) : guess.portrait,
                        portraitLarge: library_capsule_2x ? url(library_capsule_2x) : guess.portraitLarge,
                        header: header ? url(header) : guess.header
                    })
                }
            } catch {
                // The guesses are right for most games
            }
        })
    )

    return (appid) => found.get(appid) ?? guessedArt(appid)
}

// ─── Xbox API ───────────────────────────────────────────────────────────────

/**
 * An Xbox picture scaled to `height` px. Without a size Microsoft sends the
 * upload as it is: 1.5 MB for some covers, 3.7 MB for one achievement icon.
 */
export function xboxArt(url: string, height: number): string {
    return `${url}${url.includes('?') ? '&' : '?'}h=${height}&format=jpg`
}

const OXBL_API_KEY = process.env.OXBL_API_KEY
const XBOX_XUID = process.env.XBOX_XUID

export interface XboxGame {
    titleId: string
    name: string
    currentGamerscore: number
    maxGamerscore: number
    currentAchievements: number
    totalAchievements: number
    lastPlayed?: string
    image?: string
}

export async function fetchXboxGames(): Promise<XboxGame[]> {
    if (!OXBL_API_KEY || !XBOX_XUID) return []

    try {
        const headers = {
            'X-Authorization': OXBL_API_KEY,
            'Content-Type': 'application/json',
            'Accept-Language': 'en-US'
        }

        const response = await fetch(`https://xbl.io/api/v2/achievements/player/${XBOX_XUID}`, {
            headers,
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(XBOX_PATIENCE_MS)
        })
        if (!response.ok) return []

        const data = await response.json()
        const titles = data.content?.titles || []

        return titles.map((game: any) => ({
            titleId: String(game.titleId),
            name: game.name || 'Unknown',
            // OpenXBL nests the score under `achievement`; the top-level fields never existed
            currentGamerscore: game.achievement?.currentGamerscore || 0,
            maxGamerscore: game.achievement?.totalGamerscore || 0,
            currentAchievements: game.achievement?.currentAchievements || 0,
            totalAchievements: game.achievement?.totalAchievements || 0,
            lastPlayed: game.titleHistory?.lastTimePlayed || undefined,
            // OpenXBL hands these out as http links, and the site is on https
            image: game.displayImage?.replace(/^http:/, 'https:') || undefined
        }))
    } catch {
        return []
    }
}

export interface XboxAchievement {
    id: string
    name: string
    description: string
    isUnlocked: boolean
    unlockedDate?: string
    gamerscore: number
    icon?: string
}

export async function fetchXboxGameAchievements(titleId: string): Promise<XboxAchievement[]> {
    if (!OXBL_API_KEY || !XBOX_XUID) return []

    try {
        const headers = {
            'X-Authorization': OXBL_API_KEY,
            'Content-Type': 'application/json',
            'Accept-Language': 'en-US'
        }

        const response = await fetch(`https://xbl.io/api/v2/achievements/title/${titleId}`, {
            headers,
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(XBOX_PATIENCE_MS)
        })
        if (!response.ok) return []

        const data = await response.json()
        const achievements = data.content?.achievements || []

        return achievements.map((a: any) => ({
            id: String(a.id),
            name: a.name || 'Unknown',
            description: a.description || a.lockedDescription || '',
            isUnlocked: a.progressState === 'Achieved',
            unlockedDate: a.progression?.timeUnlocked || undefined,
            gamerscore: a.rewards?.find((r: any) => r.type === 'Gamerscore')?.value
                ? Number(a.rewards.find((r: any) => r.type === 'Gamerscore')?.value)
                : 0,
            // Shown at 40px
            icon: a.mediaAssets?.[0]?.url ? xboxArt(a.mediaAssets[0].url, 120) : undefined
        }))
    } catch {
        return []
    }
}

// ─── Unified game fetching ──────────────────────────────────────────────────

export async function fetchAllGames(): Promise<GameEntry[]> {
    const [steamGames, xboxGames] = await Promise.all([fetchOwnedGames(), fetchXboxGames()])

    const steam: GameEntry[] = steamGames.map((g) => ({
        id: String(g.appid),
        name: g.name,
        slug: slugify(g.name),
        platform: 'steam' as const,
        playtime_forever_hours: g.playtime_forever_hours,
        image: guessedArt(g.appid).header
    }))

    const xbox: GameEntry[] = xboxGames.map((g) => ({
        id: g.titleId,
        name: g.name,
        slug: slugify(g.name),
        platform: 'xbox' as const,
        playtime_forever_hours: 0,
        image: g.image || '',
        achievements: { current: g.currentAchievements, total: g.totalAchievements },
        lastPlayed: g.lastPlayed
    }))

    // Deduplicate — if a game exists on both platforms, prefer Steam (has playtime data)
    const seen = new Set<string>()
    const all: GameEntry[] = []
    for (const game of [...steam, ...xbox]) {
        if (!seen.has(game.slug)) {
            seen.add(game.slug)
            all.push(game)
        }
    }

    return all
}

// ─── Steam Store API (public, no key needed) ────────────────────────────────

const steamStoreDetailsSchema = z.object({
    success: z.boolean(),
    data: z
        .object({
            name: z.string(),
            steam_appid: z.number(),
            short_description: z.string().optional(),
            header_image: z.string().optional(),
            release_date: z
                .object({
                    coming_soon: z.boolean(),
                    date: z.string()
                })
                .optional(),
            genres: z
                .array(
                    z.object({
                        id: z.string(),
                        description: z.string()
                    })
                )
                .optional(),
            screenshots: z
                .array(
                    z.object({
                        id: z.number(),
                        path_thumbnail: z.string(),
                        path_full: z.string()
                    })
                )
                .optional(),
            developers: z.array(z.string()).optional(),
            publishers: z.array(z.string()).optional()
        })
        .optional()
})

export interface SteamGameDetails {
    name: string
    appid: number
    shortDescription: string | null
    headerImage: string | null
    releaseDate: string | null
    genres: string[]
    screenshots: { thumbnail: string; full: string }[]
    developers: string[]
    publishers: string[]
}

export async function fetchGameDetails(appid: number): Promise<SteamGameDetails | null> {
    try {
        const url = `https://store.steampowered.com/api/appdetails?appids=${appid}`
        const response = await fetch(url, { next: { revalidate: 86400 } }) // cache 24hrs
        if (!response.ok) return null

        const data = await response.json()
        const parsed = steamStoreDetailsSchema.parse(data[String(appid)])

        if (!parsed.success || !parsed.data) return null

        return {
            name: parsed.data.name,
            appid: parsed.data.steam_appid,
            shortDescription: parsed.data.short_description || null,
            headerImage: parsed.data.header_image || null,
            releaseDate: parsed.data.release_date?.date || null,
            genres: parsed.data.genres?.map((g) => g.description) || [],
            screenshots: (parsed.data.screenshots || []).slice(0, 4).map((s) => ({
                thumbnail: s.path_thumbnail,
                full: s.path_full
            })),
            developers: parsed.data.developers || [],
            publishers: parsed.data.publishers || []
        }
    } catch {
        return null
    }
}

// ─── Slug resolution ────────────────────────────────────────────────────────

export async function resolveSlug(slug: string): Promise<GameEntry | null> {
    const games = await fetchAllGames()
    const game = games.find((g) => g.slug === slug)
    if (!game) return null
    if (game.platform !== 'steam') return game

    const appid = Number(game.id)
    const artFor = await fetchSteamArt([appid])
    return { ...game, image: artFor(appid).header }
}

// Keep backwards compat
export async function resolveSlugToAppId(
    slug: string
): Promise<{ appid: number; name: string; playtime_forever_hours: number } | null> {
    const game = await resolveSlug(slug)
    if (!game) return null
    return { appid: Number(game.id), name: game.name, playtime_forever_hours: game.playtime_forever_hours }
}
