import 'server-only'

/**
 * Words the catch-all page never letters. alen.is/<word> gets screenshotted,
 * so slurs, sexual words and anything about death or self-harm get the
 * generic page instead. Plain insults ("stupid", "ugly") are left alone on
 * purpose: "alen is stupid? unconfirmed." is the joke working.
 *
 * Server only, so the list never ships to the browser.
 */

/**
 * Matched anywhere in the address, hyphens removed, so "f-a-g-g-o-t" and
 * "xxfaggotxx" are caught. Only words that don't hide inside ordinary ones.
 */
const ANYWHERE = [
    'nigger',
    'nigga',
    'faggot',
    'retard',
    'tranny',
    'shemale',
    'cunt',
    'fuck',
    'rapist',
    'pedophil',
    'paedophil',
    'molest',
    'whore',
    'porn',
    'wetback',
    'raghead',
    'towelhead',
    'killyourself',
    'suicid',
    'hitler'
]

/**
 * Matched as whole words only (one hyphen-separated part, or the whole
 * address squashed together): these turn up inside harmless words
 * ("spicy", "grape", "peacock", "classic").
 */
const WHOLE = [
    // slurs
    'fag',
    'fags',
    'fagot',
    'dyke',
    'dykes',
    'tard',
    'spaz',
    'spastic',
    'mong',
    'mongoloid',
    'negro',
    'coon',
    'coons',
    'chink',
    'gook',
    'spic',
    'kike',
    'paki',
    'beaner',
    'gyppo',
    'niger',
    'nazi',
    // sexual
    'slut',
    'sluts',
    'twat',
    'cock',
    'dick',
    'pussy',
    'penis',
    'vagina',
    'cum',
    'horny',
    'rape',
    'raped',
    'rapes',
    'raping',
    'pedo',
    'paedo',
    'incest',
    'nude',
    'nudes',
    'naked',
    // abuse
    'bitch',
    'bastard',
    'ass',
    'asshole',
    'shit',
    'wanker',
    'prick',
    // death and self-harm
    'kys',
    'kms',
    'dead',
    'die',
    'dies',
    'died',
    'dying',
    'death',
    'kill',
    'killed',
    'murdered',
    'hanged'
]

/** Numbers standing in for letters: "f4gg0t" */
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g' }

const unleet = (s: string) => s.replace(/[0-9]/g, (d) => LEET[d] ?? d)

/**
 * A word that also matches itself stretched ("fuuuck", "asss") but never
 * shortened: each run of a letter may grow, not shrink. So "as" isn't "ass",
 * "niggle" isn't a slur and "nigeria" isn't either.
 */
function stretchy(word: string): string {
    return (word.match(/(.)\1*/g) ?? []).map((run) => `${run[0]}{${run.length},}`).join('')
}

const ANYWHERE_RE = new RegExp(ANYWHERE.map(stretchy).join('|'))
const WHOLE_RE = new RegExp(`^(?:${WHOLE.map(stretchy).join('|')})$`)

/** True if the (already cleaned) slug should never be lettered */
export function isBlocked(slug: string): boolean {
    const parts = unleet(slug).split('-').filter(Boolean)
    const joined = parts.join('')
    if (ANYWHERE_RE.test(joined) || WHOLE_RE.test(joined)) return true
    return parts.some((p) => WHOLE_RE.test(p))
}
