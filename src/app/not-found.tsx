import type { Metadata } from 'next'
import { connection } from 'next/server'
import Link from 'next/link'
import { PageTransition } from '@/components/ui/page-transition'
import { PageHeader } from '@/components/ui/page-header'
import { LinkButton } from '@/components/ui/link-button'
import { buttonVariants } from '@/components/ui/button'
import { AlienGlyph, scriptLines } from '@/components/ui/alien-script'
import { Persona } from '@/components/persona'

// Reads "Alen is not on this planet" in the tab. Next marks a 404 noindex by itself.
export const metadata: Metadata = {
    title: 'not on this planet',
    description: 'There is no page at this address.'
}

/** What was at the address: two lines of his writing, and no English for them */
const LEFT_BEHIND = scriptLines('nothing was ever kept at this address try another one', 2, 11)

/**
 * The 404. Every other page here is his writing with a translation beside it.
 * This one is the other way round: the writing is all there is, set large
 * where the page would be, and the English can only say that it does not
 * translate. Ban's page shows the same lines drained, as it does everywhere,
 * and says so more bluntly.
 *
 * It answers with a real 404 (it used to redirect to /lost, which is a page
 * that exists). /lost is still there and linked from here.
 */
export default async function NotFound() {
    // Rendered per request, not once at build time. A prebuilt 404 has the nav's
    // breadcrumb baked in for an address nobody asked for (`/_not-found`), and
    // the browser then disagrees with it about where it is.
    await connection()
    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                <PageHeader eyebrow="404" title="Not on this planet" banTitle="Wrong address">
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="this page was not found on this planet. i checked two others to be sure."
                            ban="There is no page at this address. He says he checked other planets. He didn't."
                        />
                    </p>
                </PageHeader>

                <div className="border-y border-border py-8 md:py-10">
                    <div className="text-[var(--orig-lit)]" aria-hidden="true">
                        {LEFT_BEHIND.map((line, l) => (
                            <div key={l} className="flex gap-[0.3rem] md:gap-[0.4rem] mt-3 first:mt-0">
                                {line.map((index, g) =>
                                    index === null ? (
                                        <span key={g} className="w-3 md:w-4 shrink-0" />
                                    ) : (
                                        <AlienGlyph key={g} index={index} className="w-5 h-5 md:w-7 md:h-7 shrink-0" />
                                    )
                                )}
                            </div>
                        ))}
                    </div>
                    <p className="text-foreground/85 leading-[1.65] max-w-[52ch] mt-6">
                        <Persona
                            alen="this is all that was at the address. it doesn't translate."
                            ban="This is all he left here. Nobody can read it. That includes him."
                        />
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-8">
                    <Link href="/" className={buttonVariants({ variant: 'outline' })}>
                        <Persona alen="go home" ban="Back to the front" />
                    </Link>
                    <LinkButton href="/lost" className="py-3 text-sm">
                        <Persona alen="or get lost properly" ban="Or stay lost" />
                    </LinkButton>
                </div>
            </div>
        </PageTransition>
    )
}
