/** The site's saucer, small enough to sit in a line of text. Inherits currentColor. */
export function Saucer({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 40 20" className={className} fill="none" aria-hidden="true">
            {/* Cockpit dome */}
            <path d="M14 9a6 5.5 0 0 1 12 0z" fill="currentColor" opacity="0.45" />
            {/* Hull */}
            <path d="M2 11.5C7 7.5 33 7.5 38 11.5C33 16 7 16 2 11.5z" fill="currentColor" />
        </svg>
    )
}

/** The ship's own size, in px. The page change draws it at this size; the home page scales it up. */
export const SHIP_W = 130
export const SHIP_H = 50

/**
 * The ship itself, with its pilot in the dome. There is one drawing of it and
 * it is used wherever the ship is more than an icon: parked in the home page's
 * hero, and flying in to change the page (ufo-abduction.tsx). They have to be
 * the same drawing, because on the home page they are the same ship: the one
 * in the hero is the one that goes and does the abducting.
 *
 * Flat and matte, drawn for the size it is actually shown at: a lens-shaped
 * hull with a seam and two panel lines, a dome with the pilot in it (a ring
 * with a nucleus, the same cell his script is made of), five lights along the
 * belly and the emitter the beam comes out of. No glow and no gradients. The
 * outlines do not scale, so they are the same weight at 130px and at twice
 * that. `flicker` sets the lights going, which is for when it is working.
 *
 * `clamped` is the same ship after Ban got to it: drained of colour, lights
 * out, and a wheel clamp on the rim. He does not fly it. He does not let
 * Alen fly it either.
 */
export function SaucerShip({
    className,
    flicker = false,
    clamped = false
}: {
    className?: string
    flicker?: boolean
    clamped?: boolean
}) {
    const light = clamped ? 'hsl(var(--muted-foreground) / 0.55)' : 'hsl(var(--accent))'
    const line = clamped ? 'hsl(var(--muted-foreground) / 0.8)' : 'hsl(var(--foreground) / 0.9)'
    return (
        <svg
            viewBox="0 0 240 92"
            className={`block overflow-visible ${className ?? ''}`}
            fill="none"
            aria-hidden="true"
        >
            {/* Cockpit dome */}
            <path
                d="M84 50a36 31 0 0 1 72 0z"
                fill={clamped ? 'hsl(var(--muted))' : 'hsl(var(--accent) / 0.14)'}
                stroke={light}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
            />
            {/* The pilot: a cell */}
            <circle cx="120" cy="34" r="8.5" stroke={light} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <circle cx="120" cy="34" r="3" fill={light} />
            {/* Hull */}
            <path
                d="M14 62C38 44 202 44 226 62C202 82 38 82 14 62z"
                fill="hsl(var(--card))"
                stroke={line}
                strokeWidth="1.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
            />
            {/* The seam around its middle, and two panel lines */}
            <path
                d="M18 63C50 70 190 70 222 63"
                stroke={line}
                strokeOpacity="0.35"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
            />
            <path
                d="M96 49l-3 9M144 49l3 9"
                stroke={line}
                strokeOpacity="0.3"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
            />
            {/* Running lights. While it is working they flicker one after another. */}
            {[48, 84, 120, 156, 192].map((x, i) => (
                <rect
                    key={x}
                    x={x - 4.5}
                    y={i === 2 ? 70.5 : i % 2 ? 69.5 : 67.5}
                    width="9"
                    height="3.4"
                    rx="1.7"
                    fill={light}
                    style={flicker && !clamped ? { animation: `flicker 1.2s linear ${i * 0.18}s infinite` } : undefined}
                />
            ))}
            {/* The emitter */}
            <ellipse
                cx="120"
                cy="79"
                rx="17"
                ry="3.6"
                fill="hsl(var(--background))"
                stroke={line}
                strokeOpacity="0.6"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
            />
            {/* The wheel clamp: a plate bolted over the rim, and the arm that holds it there */}
            {clamped && (
                <g stroke="hsl(20 10% 9%)" strokeWidth="1.5">
                    <path d="M178 56h30v26h-30z" fill="hsl(var(--signal-fill))" vectorEffect="non-scaling-stroke" />
                    <circle cx="193" cy="69" r="6.5" fill="hsl(20 10% 9%)" stroke="none" />
                    <circle cx="193" cy="69" r="2.2" fill="hsl(var(--signal-fill))" stroke="none" />
                    <path d="M208 62h18v6h-18z" fill="hsl(var(--signal-fill))" vectorEffect="non-scaling-stroke" />
                </g>
            )}
        </svg>
    )
}

/**
 * A tractor beam hanging under a saucer: a cone that fades out downwards.
 * Positioned by the caller; `className` sets the width and height.
 */
export function Beam({ className }: { className?: string }) {
    return (
        <span
            className={className}
            aria-hidden="true"
            style={{
                clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)',
                background: 'linear-gradient(to bottom, hsl(var(--accent) / 0.35), hsl(var(--accent) / 0.04))'
            }}
        />
    )
}
