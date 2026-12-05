import type { ReactNode } from 'react'

/**
 * A word Ban sprayed out. The word is still there under the paint (it is a
 * <del>, so a screen reader can say it was removed); the paint is three
 * strokes of his red, roughened by a filter so the edges are a spray can's
 * and not a pen's: a wide thin mist, the line itself, and two drips.
 *
 * The line is drawn across once, when the page arrives (`.ban-sprayed` in
 * styles/ban.css). Used once on the whole site, over "Alen" on the home page,
 * so the filter ids are plain.
 */
export function Sprayed({ children }: { children: ReactNode }) {
    const line = 'M6 34C40 20 70 44 104 28S168 18 194 30'
    return (
        <del className="ban-sprayed">
            {children}
            <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <defs>
                    <filter id="ban-spray" x="-10%" y="-40%" width="120%" height="180%">
                        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
                        <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" result="rough" />
                        <feGaussianBlur in="rough" stdDeviation="0.6" />
                    </filter>
                    <filter id="ban-mist" x="-20%" y="-60%" width="140%" height="220%">
                        <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="3" result="noise" />
                        {/* Alpha from the noise: most of the mist is holes */}
                        <feColorMatrix
                            in="noise"
                            type="matrix"
                            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.5"
                            result="holes"
                        />
                        <feComposite in="SourceGraphic" in2="holes" operator="in" />
                    </filter>
                </defs>
                <path d={line} strokeWidth="22" filter="url(#ban-mist)" opacity="0.5" />
                <path d={line} strokeWidth="13" filter="url(#ban-spray)" />
                <path d="M58 34v14M142 26v18" strokeWidth="3" filter="url(#ban-spray)" />
            </svg>
        </del>
    )
}

/**
 * A line of Ban's marker under something he added: a boast of his own, never
 * a fact (a name, a date, a number, a link). Sparingly: once or twice a page.
 * Does nothing while Alen is in. See `.ban-marker` in styles/ban.css.
 */
export function Marker({ children }: { children: ReactNode }) {
    return <span className="ban-marker">{children}</span>
}
