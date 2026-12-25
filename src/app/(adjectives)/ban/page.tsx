import Link from 'next/link'
import { Metadata } from 'next'
import { constructMetadata } from '@/lib/metadata'
import { ArtistNames } from '@/components/artist-names'
import { Persona } from '@/components/persona'
import { Lettering } from '@/components/sticker/lettering'
import { Note } from '@/components/sticker/note'
import { ART_CREDITS } from '@/data/art-credits'
import { LetHimOut, PutHimBack } from './ban-door'
import { BanPoster } from './ban-poster'
import '@/styles/pages/ban.css'

export const metadata: Metadata = {
    ...constructMetadata({
        // Capitalised, unlike the adjective pages: here the word is somebody's name
        title: 'Ban',
        description: 'Alen is Ban? Not right now.',
        slug: 'ban',
        ogTitle: 'Alen is Ban',
        openGraph: { description: 'Not right now.' }
    }),
    // The door to the other one: something to stumble on, not to search for
    robots: { index: false, follow: false }
}

/**
 * alen.is/ban reads "Alen is Ban", and whether that is true depends on who is
 * in.
 *
 * While it's Alen, the page is one big sticker of him with a corner coming
 * up, and somebody else printed on the back. Peel it and that somebody comes
 * through the page (lib/takeover).
 *
 * While it's Ban, his sticker is on the page instead, far too big, and it
 * turns to face you. The only thing on it he doesn't own is the saucer, which
 * is how he goes back.
 */
export default function Ban() {
    return (
        <Persona
            as="div"
            alen={
                <div className="sheet ban-keep page-in">
                    <header>
                        <p className="label text-[0.95rem]">
                            alen is <span className="text-foreground">ban?</span>
                        </p>
                        <h1 className="ban-keep-title">
                            <Lettering alen="not right now" ban="" tilt={-2} />
                        </h1>
                    </header>
                    <div className="ban-keep-sticker">
                        <LetHimOut />
                        <Note arrow="up" arrowSide="after" tilt={-4} arrowWidth={52} className="ban-keep-note">
                            please don&apos;t peel that
                        </Note>
                    </div>
                    <p className="ban-credit">
                        drawn by <ArtistNames artists={ART_CREDITS.alien} />
                    </p>
                </div>
            }
            ban={
                <div className="ban-lair">
                    <BanPoster />
                    <div className="sheet ban-says">
                        <p className="ban-was">
                            <span className="ban-struck">not right now</span>
                        </p>
                        <h1 className="ban-now" tabIndex={-1} data-ban-now>
                            <span>He</span> <span>is</span> <span>now.</span>
                        </h1>
                        <p className="ban-line">
                            He asked you not to peel that. You peeled it. The site is mine, and I turned his lights off.
                        </p>
                        <div className="ban-ways">
                            <Link href="/" className="ban-go">
                                Look around
                            </Link>
                            <div className="ban-way-back">
                                <PutHimBack />
                                <p className="hand ban-way-back-note">
                                    <span className="ban-way-back-alen">press this one</span>
                                    <span>don&apos;t.</span>
                                </p>
                            </div>
                        </div>
                        <p className="ban-credit">
                            Drawn by <ArtistNames artists={ART_CREDITS.alien} />. I only fixed the eyebrows.
                        </p>
                    </div>
                </div>
            }
        />
    )
}
