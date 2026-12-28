/**
 * Ban's reprint for pictures that aren't ours to bake: album covers, game
 * covers. The same three inks as scripts/make-stickers.mjs (black, red,
 * paper), as an SVG filter. Put one on the page and give the pictures the
 * class `reprint`; it only shows while he is in.
 */
export function BanInk() {
    return (
        <svg width="0" height="0" className="absolute" aria-hidden="true">
            <filter id="ban-ink" colorInterpolationFilters="sRGB">
                <feColorMatrix
                    type="matrix"
                    values=".38 .67 .15 0 -.06  .38 .67 .15 0 -.06  .38 .67 .15 0 -.06  0 0 0 1 0"
                />
                <feComponentTransfer>
                    <feFuncR type="table" tableValues=".07 .55 .84 .96" />
                    <feFuncG type="table" tableValues=".04 .07 .13 .92" />
                    <feFuncB type="table" tableValues=".045 .09 .16 .89" />
                </feComponentTransfer>
            </filter>
        </svg>
    )
}
