/**
 * The one button on /ban and /evil, as each of them has it. Plain strings, in
 * a file of their own so both the server page and the client door can use them.
 */

/** Alen's: a ruled box around a few plain words */
export const DOOR_BUTTON =
    'inline-flex items-center justify-center min-h-11 px-5 text-sm font-medium border border-border rounded-sm text-foreground hover:text-accent hover:border-accent transition-[color,border-color,scale] duration-150 ease-out active:[scale:0.97]'

/**
 * Ban's: filled, because he does not ask. It sits on his paper, where the
 * colour roles are ink and paper (see BanSheet), so this comes out as ink
 * with paper letters and goes red under a pointer.
 */
export const DOOR_BUTTON_BAN =
    'text-display inline-flex items-center justify-center min-h-11 px-5 text-xl border border-foreground bg-foreground text-background hover:bg-accent hover:border-accent transition-[background-color,border-color,scale] duration-150 ease-out active:[scale:0.97]'
