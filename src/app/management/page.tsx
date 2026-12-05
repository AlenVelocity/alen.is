'use client'

import { useState, useEffect, useMemo, useCallback, memo } from 'react'
import { api } from '@/trpc/react'
import { FiSave, FiTrash2, FiSearch, FiMusic, FiCommand, FiX, FiChevronRight, FiLogOut } from 'react-icons/fi'
import { FaSteam, FaXbox } from 'react-icons/fa'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/ui/page-header'
import { logout } from './login/actions'

// The private panel, in the same language as the rest of the site: flat, ruled
// with solid hairlines, one colour. Nothing here animates; it is a tool.

/** Every text field on the page: a ruled box. Focus gets the site's ring from globals.css */
const FIELD =
    'rounded-sm border border-border bg-background px-3 text-sm placeholder:text-muted-foreground transition-colors duration-150 hover:border-muted-foreground/60'

// ── Debounce hook ──────────────────────────────────────────────────────────────
function useDebounce(value: string, delay: number) {
    const [debounced, setDebounced] = useState(value)
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay)
        return () => clearTimeout(timer)
    }, [value, delay])
    return debounced
}

// ── Review Form (only rendered for a single selected item) ─────────────────────
const ReviewForm = memo(function ReviewForm({
    type,
    entityId,
    name,
    image,
    onClose
}: {
    type: 'GAME' | 'SONG'
    entityId: string
    name: string
    image?: string | null
    onClose: () => void
}) {
    const utils = api.useUtils()
    const { data: review, isLoading } = api.reviews.getReview.useQuery({ entityId, type })

    const [rating, setRating] = useState<number | ''>('')
    const [content, setContent] = useState('')
    const [initialized, setInitialized] = useState(false)

    // Properly sync state from fetched review
    useEffect(() => {
        if (review && !initialized) {
            setRating(review.rating ?? '')
            setContent(review.content)
            setInitialized(true)
        }
    }, [review, initialized])

    const upsertMutation = api.reviews.upsertReview.useMutation({
        onSuccess: () => {
            utils.reviews.getReview.invalidate({ entityId, type })
        }
    })

    const deleteMutation = api.reviews.deleteReview.useMutation({
        onSuccess: () => {
            utils.reviews.getReview.invalidate({ entityId, type })
            setRating('')
            setContent('')
            setInitialized(false)
        }
    })

    const handleSave = useCallback(() => {
        if (!content.trim()) return
        upsertMutation.mutate({
            entityId,
            type,
            name,
            image: image || null,
            rating: rating === '' ? undefined : Number(rating),
            content
        })
    }, [entityId, type, name, image, rating, content, upsertMutation])

    if (isLoading) {
        return (
            <p className="rounded-lg border border-border bg-card p-4 md:p-5 text-sm text-muted-foreground">
                Loading the review for {name}…
            </p>
        )
    }

    return (
        <div>
            <div className="rounded-lg border border-border bg-card p-4 md:p-5">
                <div className="flex flex-col md:flex-row gap-4">
                    {image ? (
                        <img
                            src={image}
                            alt={name}
                            className="w-20 h-20 md:w-24 md:h-24 rounded-sm object-cover border border-border shrink-0"
                        />
                    ) : (
                        <div
                            className="w-20 h-20 md:w-24 md:h-24 rounded-sm bg-muted flex items-center justify-center shrink-0 border border-border"
                            aria-hidden="true"
                        >
                            {type === 'GAME' ? (
                                <FiCommand className="w-7 h-7 text-muted-foreground" />
                            ) : (
                                <FiMusic className="w-7 h-7 text-muted-foreground" />
                            )}
                        </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                            <h3 className="text-base font-semibold tracking-tight pt-2.5">{name}</h3>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={onClose}
                                aria-label={`Close the review for ${name}`}
                                className="-mr-2 -mt-1 shrink-0"
                            >
                                <FiX />
                            </Button>
                        </div>

                        <div className="flex items-center gap-2.5">
                            <label htmlFor="review-rating" className="text-sm text-muted-foreground">
                                Rating, out of 10
                            </label>
                            <input
                                id="review-rating"
                                type="number"
                                min="1"
                                max="10"
                                placeholder="/ 10"
                                value={rating}
                                onChange={(e) => setRating(e.target.value === '' ? '' : parseInt(e.target.value))}
                                className={`${FIELD} h-11 w-24 font-data`}
                            />
                        </div>

                        <label htmlFor="review-content" className="sr-only">
                            Review
                        </label>
                        <textarea
                            id="review-content"
                            placeholder="What's the verdict?"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            className={`${FIELD} w-full py-2.5 min-h-[96px] resize-y leading-relaxed`}
                        />

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Button onClick={handleSave} disabled={upsertMutation.isPending}>
                                <FiSave />
                                {upsertMutation.isPending ? 'Saving…' : review ? 'Update' : 'Publish'}
                            </Button>

                            {review && (
                                <Button
                                    variant="outline"
                                    onClick={() => deleteMutation.mutate({ entityId, type })}
                                    disabled={deleteMutation.isPending}
                                    className="text-destructive hover:text-destructive hover:border-destructive/60 active:border-destructive"
                                >
                                    <FiTrash2 /> {deleteMutation.isPending ? 'Removing…' : 'Remove'}
                                </Button>
                            )}

                            {/* A save or removal that failed says so, in words */}
                            <p className="text-sm text-destructive" role="status">
                                {upsertMutation.isError || deleteMutation.isError
                                    ? 'That did not go through. Try again.'
                                    : null}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
})

// ── Compact list item (no query per item = no re-render cascade) ───────────────
interface ListItem {
    entityId: string
    name: string
    image?: string | null
    subtitle?: string
}

const ItemRow = memo(function ItemRow({
    item,
    isSelected,
    onSelect,
    type
}: {
    item: ListItem
    isSelected: boolean
    onSelect: (item: ListItem) => void
    type: 'GAME' | 'SONG'
}) {
    return (
        // A plain row, ruled underneath. The one that is open is marked in the
        // accent on its left edge and in its name, like the command bar's rows.
        <button
            onClick={() => onSelect(item)}
            aria-pressed={isSelected}
            className={`group w-full min-h-14 flex items-center gap-3 border-b border-border border-l-2 py-2 pl-2.5 pr-1 text-left transition-colors duration-150 active:bg-muted ${isSelected ? 'border-l-accent bg-muted/70' : 'border-l-transparent hover:bg-muted/50'}`}
        >
            {item.image ? (
                <img
                    src={item.image}
                    alt=""
                    className={`${type === 'GAME' ? 'w-20 h-9' : 'w-9 h-9'} rounded-sm object-cover shrink-0 border border-border`}
                />
            ) : (
                <div
                    className={`${type === 'GAME' ? 'w-20 h-9' : 'w-9 h-9'} rounded-sm bg-muted flex items-center justify-center shrink-0 border border-border`}
                    aria-hidden="true"
                >
                    {type === 'GAME' ? (
                        <FiCommand className="w-3.5 h-3.5 text-muted-foreground" />
                    ) : (
                        <FiMusic className="w-3.5 h-3.5 text-muted-foreground" />
                    )}
                </div>
            )}
            <div className="flex-1 min-w-0">
                <p
                    className={`text-sm font-medium truncate transition-colors duration-150 ${isSelected ? 'text-accent' : 'group-hover:text-accent'}`}
                >
                    {item.name}
                </p>
                {item.subtitle && <p className="mono-label text-muted-foreground truncate mt-0.5">{item.subtitle}</p>}
            </div>
            <FiChevronRight
                className={`w-4 h-4 shrink-0 transition-[color,transform] duration-150 ${isSelected ? 'text-accent rotate-90' : 'text-muted-foreground'}`}
                aria-hidden="true"
            />
        </button>
    )
})

// ── Admin Dashboard ────────────────────────────────────────────────────────────
function AdminDashboard() {
    const [tab, setTab] = useState<'GAMES' | 'SONGS'>('GAMES')
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedItem, setSelectedItem] = useState<ListItem | null>(null)
    const [gameSearchPlatform, setGameSearchPlatform] = useState<'steam' | 'xbox'>('steam')
    const debouncedQuery = useDebounce(searchQuery, 300)

    // Only fetch data for the active tab (avoids unnecessary network + renders)
    const { data: gamesData, isLoading: gamesLoading } = api.gaming.getRecentlyPlayed.useQuery(undefined, {
        enabled: tab === 'GAMES'
    })
    const { data: songsData, isLoading: songsLoading } = api.lastfm.getRecentTracks.useQuery(
        { limit: 20 },
        { enabled: tab === 'SONGS' }
    )

    const isSearching = debouncedQuery.length > 1

    // Search queries: only fire when actively searching
    const { data: gameSearchResults, isFetching: gameSearchFetching } = api.gaming.searchGames.useQuery(
        { query: debouncedQuery },
        { enabled: tab === 'GAMES' && isSearching && gameSearchPlatform === 'steam' }
    )
    const { data: xboxSearchResults, isFetching: xboxSearchFetching } = api.gaming.searchXboxGames.useQuery(
        { query: debouncedQuery },
        { enabled: tab === 'GAMES' && isSearching && gameSearchPlatform === 'xbox' }
    )
    const { data: songSearchResults, isFetching: songSearchFetching } = api.lastfm.searchTracks.useQuery(
        { query: debouncedQuery },
        { enabled: tab === 'SONGS' && isSearching }
    )

    // Deduplicated songs list (memoized so it doesn't recompute on every render)
    const uniqueSongs = useMemo(() => {
        if (!songsData?.recentlyPlayed) return []
        const seen = new Set<string>()
        return songsData.recentlyPlayed.filter((song) => {
            const entityId = `${song.artist.replace(/\s+/g, '-').toLowerCase()}-${song.name.replace(/\s+/g, '-').toLowerCase()}`
            if (seen.has(entityId)) return false
            seen.add(entityId)
            return true
        })
    }, [songsData?.recentlyPlayed])

    // Reset on tab change
    const handleTabChange = useCallback((newTab: 'GAMES' | 'SONGS') => {
        setTab(newTab)
        setSearchQuery('')
        setSelectedItem(null)
    }, [])

    const handleSelect = useCallback((item: ListItem) => {
        setSelectedItem((prev) => (prev?.entityId === item.entityId ? null : item))
    }, [])

    // Build the items list for current tab
    const gameItems = useMemo((): ListItem[] => {
        if (!gamesData?.steam) return []
        return gamesData.steam.map((g) => ({
            entityId: g.appid.toString(),
            name: g.name,
            image: g.img_logo_url || g.img_icon_url,
            subtitle: g.playtime_2weeks ? `${Math.round((g.playtime_2weeks / 60) * 10) / 10}h this week` : undefined
        }))
    }, [gamesData])

    const songItems = useMemo((): ListItem[] => {
        return uniqueSongs.map((s) => ({
            entityId: `${s.artist.replace(/\s+/g, '-').toLowerCase()}-${s.name.replace(/\s+/g, '-').toLowerCase()}`,
            name: `${s.artist} - ${s.name}`,
            image: s.image
        }))
    }, [uniqueSongs])

    // Search results as ListItems
    const searchItems = useMemo((): ListItem[] => {
        if (!isSearching) return []
        if (tab === 'GAMES') {
            const results = gameSearchPlatform === 'steam' ? gameSearchResults : xboxSearchResults
            return (results || []).map((g: any) => ({
                entityId: String(g.appid),
                name: g.name,
                image: g.img
            }))
        }
        if (tab === 'SONGS') {
            return (songSearchResults || []).map((t: any) => ({
                entityId: `${t.artist.replace(/\s+/g, '-').toLowerCase()}-${t.name.replace(/\s+/g, '-').toLowerCase()}`,
                name: `${t.artist} - ${t.name}`,
                image: t.image
            }))
        }
        return []
    }, [isSearching, tab, gameSearchPlatform, gameSearchResults, xboxSearchResults, songSearchResults])

    const currentType = tab === 'GAMES' ? ('GAME' as const) : ('SONG' as const)
    const isLoading = tab === 'GAMES' ? gamesLoading : songsLoading
    const isFetchingSearch =
        tab === 'GAMES'
            ? gameSearchPlatform === 'steam'
                ? gameSearchFetching
                : xboxSearchFetching
            : songSearchFetching
    const browseItems = tab === 'GAMES' ? gameItems : songItems

    return (
        <div className="w-full space-y-5">
            {/* ── Games or songs: words on a rule, the open one marked in the accent ── */}
            <div className="flex gap-5 border-b border-border" role="group" aria-label="What to review">
                {(['GAMES', 'SONGS'] as const).map((t) => (
                    <button
                        key={t}
                        onClick={() => handleTabChange(t)}
                        aria-pressed={tab === t}
                        className={`inline-flex min-h-11 items-center gap-1.5 -mb-px border-b-2 px-0.5 text-sm font-medium transition-colors duration-150 ${tab === t ? 'border-accent text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground active:text-foreground'}`}
                    >
                        {t === 'GAMES' ? (
                            <FiCommand className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                            <FiMusic className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {t === 'GAMES' ? 'Games' : 'Songs'}
                    </button>
                ))}
            </div>

            {/* ── Search: stays under the nav while the list scrolls. Solid, so the
                list goes under it and not through it ── */}
            <div className="sticky top-[var(--navbar-height)] z-30 -mx-4 bg-background px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                        <FiSearch
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            type="text"
                            aria-label={
                                tab === 'GAMES'
                                    ? `Search ${gameSearchPlatform === 'steam' ? 'Steam' : 'Xbox'} games`
                                    : 'Search songs on Last.fm'
                            }
                            placeholder={
                                tab === 'GAMES'
                                    ? `Search ${gameSearchPlatform === 'steam' ? 'Steam' : 'Xbox'} games...`
                                    : 'Search songs on Last.fm...'
                            }
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className={`${FIELD} h-11 w-full pl-9 ${searchQuery ? 'pr-11' : ''}`}
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                aria-label="Clear the search"
                                className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground active:text-foreground transition-colors duration-150"
                            >
                                <FiX className="w-4 h-4" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    {/* Which store the game search asks. Says where it is, and a press swaps it */}
                    {tab === 'GAMES' && (
                        <Button
                            variant="outline"
                            onClick={() => setGameSearchPlatform((p) => (p === 'steam' ? 'xbox' : 'steam'))}
                            title={`Switch to ${gameSearchPlatform === 'steam' ? 'Xbox' : 'Steam'} search`}
                            aria-label={`Searching ${gameSearchPlatform === 'steam' ? 'Steam' : 'Xbox'}. Switch to ${gameSearchPlatform === 'steam' ? 'Xbox' : 'Steam'} search`}
                            className="shrink-0 px-3"
                        >
                            {gameSearchPlatform === 'steam' ? <FaSteam /> : <FaXbox />}
                            {gameSearchPlatform === 'steam' ? 'Steam' : 'Xbox'}
                        </Button>
                    )}
                </div>
            </div>

            {/* ── Selected item → Review form (always renders in same position) ── */}
            {selectedItem && (
                <ReviewForm
                    key={selectedItem.entityId}
                    type={currentType}
                    entityId={selectedItem.entityId}
                    name={selectedItem.name}
                    image={selectedItem.image}
                    onClose={() => setSelectedItem(null)}
                />
            )}

            {/* ── Items list ────────────────────────────────────────── */}
            <div className="min-h-[200px]">
                {isSearching ? (
                    // Search results
                    <div>
                        <p className="text-sm text-muted-foreground mb-3" role="status">
                            {searchItems.length > 0
                                ? `${searchItems.length} ${searchItems.length === 1 ? 'result' : 'results'}${isFetchingSearch ? ', still searching…' : ''}`
                                : isFetchingSearch
                                  ? 'Searching…'
                                  : `Nothing found for "${debouncedQuery}".`}
                        </p>
                        <div className="border-t border-border">
                            {searchItems.map((item) => (
                                <ItemRow
                                    key={item.entityId}
                                    item={item}
                                    isSelected={selectedItem?.entityId === item.entityId}
                                    onSelect={handleSelect}
                                    type={currentType}
                                />
                            ))}
                        </div>
                    </div>
                ) : (
                    // Browse recent items
                    <div>
                        <h2 className="section-label mb-4">
                            {tab === 'GAMES' ? 'recently played' : 'recently listened'}
                        </h2>
                        {isLoading ? (
                            <p className="text-sm text-muted-foreground" role="status">
                                Loading…
                            </p>
                        ) : browseItems.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                {tab === 'GAMES'
                                    ? 'Nothing played lately, or Steam is not answering. Search above instead.'
                                    : 'Nothing listened to lately, or Last.fm is not answering. Search above instead.'}
                            </p>
                        ) : (
                            <div className="border-t border-border">
                                {browseItems.map((item) => (
                                    <ItemRow
                                        key={item.entityId}
                                        item={item}
                                        isSelected={selectedItem?.entityId === item.entityId}
                                        onSelect={handleSelect}
                                        type={currentType}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

// ── Page ────────────────────────────────────────────────────────────────────────
export default function AdminPage() {
    return (
        <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
            <PageHeader
                eyebrow="private"
                title="Management"
                aside={
                    <Button variant="outline" onClick={() => logout()} className="shrink-0">
                        <FiLogOut />
                        Log out
                    </Button>
                }
            >
                <p className="text-sm text-muted-foreground">Reviews for games and songs. Pick one, write, publish.</p>
            </PageHeader>
            <AdminDashboard />
        </div>
    )
}
