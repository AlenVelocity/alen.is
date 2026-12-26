import type { ReactNode } from 'react'
import { Persona } from '@/components/persona'
import { Lettering } from '@/components/sticker/lettering'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
    /**
     * A few words in Alen's voice, written in the margin beside the title. Leave
     * it out when the sentence underneath already says the same thing.
     */
    eyebrow?: string
    /** Ban's margin note, if he'd say something else */
    banEyebrow?: string
    /** What the page is. Only used when `word` is not given. */
    title: string
    /** The word that finishes "alen is ___" for this URL (defaults to the title) */
    word?: string
    /** Ban's name for the page. He prints it in his type, over Alen's word. */
    banTitle?: string
    /** Rendered after the title, for the equalizer on /listening */
    titleExtra?: ReactNode
    /** One sentence under the title */
    children?: ReactNode
    /** An action on the right, like the resume download */
    aside?: ReactNode
    /** A sticker (or anything) in the right margin beside the title, from md up */
    sticker?: ReactNode
    className?: string
}

/**
 * The top of every content page: the URL read out loud. A small "alen is",
 * then the word that finishes the sentence, lettered like a sticker, with a
 * note in the margin. Ban prints his own name for the page over it.
 */
export function PageHeader({
    eyebrow,
    banEyebrow,
    title,
    word,
    banTitle,
    titleExtra,
    children,
    aside,
    sticker,
    className
}: PageHeaderProps) {
    const alenWord = (word ?? title).toLowerCase()
    return (
        <header className={cn('page-header relative mb-12 pt-8 md:pt-14', className)}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                <div className="min-w-0">
                    <p className="label mb-1 text-muted-foreground">
                        <Persona alen="alen is" ban={<span className="ban-struck">{alenWord}</span>} />
                    </p>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <h1 className="text-[clamp(2.6rem,9vw,4.25rem)] leading-none">
                            <Lettering
                                className="block"
                                alen={alenWord}
                                ban={banTitle ?? title}
                                tilt={-1.5}
                                flipOrder={0}
                            />
                        </h1>
                        {titleExtra}
                        {eyebrow && (
                            <p className="hand text-[1.2rem] -rotate-2 translate-y-1">
                                <Persona alen={eyebrow} ban={banEyebrow ?? eyebrow} />
                            </p>
                        )}
                    </div>
                    {children && (
                        <div className="mt-5 max-w-[40rem] text-[1.08rem] leading-[1.65] text-foreground/80">
                            {children}
                        </div>
                    )}
                </div>
                {aside}
            </div>
            {sticker && <div className="page-header-sticker hidden md:block absolute right-0 top-4">{sticker}</div>}
        </header>
    )
}
