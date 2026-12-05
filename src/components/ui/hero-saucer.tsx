import { OnlyAlen, OnlyBan } from '@/components/persona'
import { SaucerShip } from './saucer'

/**
 * The ship, parked at the top of the home page with its beam on and the
 * contact links hanging in it.
 *
 * It is the same drawing as the ship that changes the page (SaucerShip), and
 * on this page it is the same ship: when you leave, this one lifts off and
 * does the abducting, and when you come back it flies down and parks here
 * again (ufo-abduction.tsx measures `.hero-saucer-ship` to do that, and the
 * `ufo-hero-away` rules in styles/hero.css hide this copy while the flying
 * one is out).
 *
 * Two things move, both slowly: it bobs, and motes drift up the beam. Each is
 * a transform or an opacity on its own layer. Decorative: the links in the
 * beam are the content.
 *
 * While Ban is in it is the same ship in the same spot, and it is going
 * nowhere: drained of colour, beam off, a wheel clamp on the rim and a ticket
 * stuck to it. His copy is not called `.hero-saucer-ship`, so the page change
 * never mistakes it for one that can fly.
 */
export function HeroSaucer({ className }: { className?: string }) {
    return (
        <div className={`hero-saucer ${className ?? ''}`}>
            <OnlyAlen as="div">
                {/* The beam: a flat cone with a narrower one inside it */}
                <div className="hero-saucer-beam" aria-hidden="true">
                    <div />
                </div>
                {/* Motes being drawn up the beam */}
                <div className="hero-saucer-motes" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                </div>

                <div className="hero-saucer-ship" aria-hidden="true">
                    <SaucerShip className="w-full h-auto" />
                </div>
            </OnlyAlen>
            <OnlyBan as="div">
                <div className="relative">
                    <SaucerShip className="w-full h-auto" clamped />
                    <p className="ban-ticket">
                        <b>Parked in my spot.</b>
                        Vehicle clamped. Release fee: ask nicely. You won&apos;t.
                    </p>
                </div>
            </OnlyBan>
        </div>
    )
}
