/** Plays in a row before a track earns the spinning ring */
export const RING_FROM = 3
/** From here the ring's sweep turns into stripes */
export const LOUD_FROM = 20

/**
 * How many times in a row `currentTrack` has come round. `recentlyPlayed` is
 * newest first and must not include `currentTrack` itself (Last.fm lists the
 * playing track separately), or the count comes out one too high.
 */
export function calculateFrequency(
    currentTrack: { name: string; artist: string } | null,
    recentlyPlayed: { name: string; artist: string }[]
) {
    if (!currentTrack) return 1
    let frequency = 1
    for (const track of recentlyPlayed) {
        if (
            track.name.toLowerCase() === currentTrack.name.toLowerCase() &&
            track.artist.toLowerCase() === currentTrack.artist.toLowerCase()
        ) {
            frequency++
        } else {
            break
        }
    }
    return frequency
}

/**
 * What a streak is called, by each of them. Checked top down: the first tier
 * the count reaches wins. Alen confesses a little more at each step. Ban
 * blames the neighbours and the hardware.
 */
const TIERS: { from: number; alen: string; ban: string }[] = [
    { from: 50, alen: "i'm in love", ban: 'I admit nothing.' },
    { from: 25, alen: 'addicted', ban: 'The skip button is broken.' },
    { from: LOUD_FROM, alen: 'unhealthy', ban: 'The neighbours know the words.' },
    { from: 15, alen: 'obsessed', ban: "It's the only song now." },
    { from: 10, alen: "can't get enough", ban: 'Nobody else gets a turn.' },
    { from: 7, alen: 'heavy rotation', ban: 'Still this one.' },
    { from: 5, alen: 'running it back', ban: 'Again. On purpose.' },
    { from: RING_FROM, alen: 'on repeat', ban: 'Again.' }
]

/**
 * The label and the ring for a track, given how many times it has come round.
 *
 * `subtitle` is Alen's label and `banSubtitle` is Ban's for the same state:
 * render the pair through <Persona>. `minimal` keeps both to the plain
 * "now playing" however long the streak is (the home card).
 */
export function getStreakInfo(nowPlayingFrequency: number, isNowPlaying: boolean, minimal: boolean = false) {
    let subtitle = isNowPlaying ? 'now playing' : 'recently played'
    let banSubtitle = isNowPlaying ? 'Playing now.' : 'Played earlier.'

    if (isNowPlaying && !minimal) {
        const tier = TIERS.find((t) => nowPlayingFrequency >= t.from)
        if (tier) {
            subtitle = tier.alen
            banSubtitle = tier.ban
        }
    }

    // Every ring is drawn in the palette's own colours, so it changes hands with the
    // rest of the page. A short streak is one sweep of the accent. From LOUD_FROM it
    // turns into a barber pole, with thinner stripes the longer this goes on
    let borderGradient =
        'conic-gradient(from 0deg, transparent 0%, transparent 40%, hsl(var(--accent)) 60%, hsl(var(--foreground)) 80%, transparent 100%)'

    if (nowPlayingFrequency >= LOUD_FROM) {
        const stripe = nowPlayingFrequency >= 50 ? 10 : nowPlayingFrequency >= 25 ? 18 : 30
        borderGradient = `repeating-conic-gradient(hsl(var(--mint)) 0deg ${stripe}deg, hsl(var(--vinyl)) ${stripe}deg ${stripe * 2}deg)`
    }

    return { subtitle, banSubtitle, borderGradient }
}
