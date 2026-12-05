import type { ReactNode } from 'react'
import { Original } from './alien-script'
import { BanSheet } from './ban-sheet'
import { Persona } from '@/components/persona'

interface PageHeaderProps {
    /** The small line that goes with the title. A few words, in Alen's voice. */
    eyebrow: string
    title: string
    /**
     * Ban's name for this page. While he is in it replaces the title, set
     * like a poster, with Alen's title struck out above it.
     */
    banTitle?: string
    /** Rendered inside the h1 after the title, for the equalizer on /listening */
    titleExtra?: ReactNode
    /** One sentence under the title */
    children?: ReactNode
    /** An action on the right, like the resume download */
    aside?: ReactNode
}

/**
 * The header every content page shares: title, a small line after it, one
 * sentence under it, optional action. The small line follows the title on the
 * same line (and drops under it when there is no room), so the title is the
 * first thing on the page.
 *
 * Alen's title is there from the first frame, with his original of it beside
 * it (in the margin on a wide screen, as a line above it on a narrow one).
 * The page's column needs the class `orig-col` or `orig-col-wide` for that.
 *
 * Ban's is the same header with a sheet of his paper pasted over it
 * (BanSheet): his name for the page in his heavy condensed face, Alen's
 * struck out above it. The sheet's top right corner peels to show the title
 * Alen had. The two boxes the sheet adds change nothing for Alen: the outer
 * one fills the header's row, and the inner one is the row the title and the
 * action were always laid out in.
 */
export function PageHeader({ eyebrow, title, banTitle, titleExtra, children, aside }: PageHeaderProps) {
    return (
        <div className="page-header has-orig flex flex-wrap gap-y-4 mb-10">
            <Original text={`${title} ${eyebrow}`} kind="h" className="basis-full" />
            <BanSheet
                seed={`header ${title}`}
                under={title.toLowerCase()}
                underNote={eyebrow}
                corner="tr"
                className="basis-full min-w-0"
                sheetClassName="flex flex-wrap items-end justify-between gap-x-6 gap-y-4"
            >
                <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-2.5 ban:flex-col-reverse ban:flex-nowrap ban:items-start ban:gap-y-2 ban:mb-3">
                        <h1 className="text-display text-[2rem] md:text-[2.5rem] flex items-center gap-4 ban:text-[3.5rem] ban:md:text-[5rem]">
                            <Persona alen={title} ban={`${banTitle ?? title}.`} />
                            {titleExtra}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            <Persona
                                alen={eyebrow}
                                ban={banTitle ? <span className="struck">{title.toLowerCase()}</span> : eyebrow}
                            />
                        </p>
                    </div>
                    {children}
                </div>
                {aside}
            </BanSheet>
        </div>
    )
}
