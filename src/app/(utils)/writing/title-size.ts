/**
 * A post title can be three words or a whole sentence, and the display faces
 * are heavy (Alen's is also wide), so the size steps down as the title gets
 * longer. Ban's face is condensed and takes a size more at every step.
 *
 * `page` is the title of the post itself; `lead` is the newest post on the
 * index, one step under it.
 */
export function titleSize(title: string, role: 'page' | 'lead'): string {
    const length = title.length
    if (role === 'page') {
        if (length <= 36) return 'text-[1.75rem] md:text-[2.5rem] ban:text-[2.5rem] ban:md:text-[3.5rem]'
        if (length <= 72)
            return 'text-[1.4375rem] md:text-[2rem] !leading-[1.1] ban:text-[2rem] ban:md:text-[2.75rem] ban:!leading-[1.02]'
        return 'text-[1.1875rem] md:text-[1.625rem] !leading-[1.2] ban:text-[1.625rem] ban:md:text-[2.25rem] ban:!leading-[1.05]'
    }
    if (length <= 36) return 'text-[1.5rem] md:text-[2rem] ban:text-[2.125rem] ban:md:text-[2.75rem]'
    if (length <= 72)
        return 'text-[1.25rem] md:text-[1.625rem] !leading-[1.12] ban:text-[1.75rem] ban:md:text-[2.25rem] ban:!leading-[1.02]'
    return 'text-[1.125rem] md:text-[1.5rem] !leading-[1.2] ban:text-[1.5rem] ban:md:text-[1.875rem] ban:!leading-[1.06]'
}
