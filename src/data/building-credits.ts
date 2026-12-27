/**
 * What the stickers on /building borrowed, from MeowScript's site and Fling's.
 * CC BY asks for the name, the licence and that it was changed; the page says
 * all three, and names the CC0 ones too. Where each file came from is in
 * art/projects/README.md.
 */
export const BORROWED: readonly { what: string; by: readonly { name: string; url: string }[]; licence: string }[] = [
    {
        what: 'The cat is',
        by: [{ name: 'Omabuarts Studio', url: 'https://sketchfab.com/omabuarts' }],
        licence: 'CC BY 4.0'
    },
    {
        what: 'The clouds are',
        by: [
            { name: 'gallanonim', url: 'https://sketchfab.com/gallanonim' },
            { name: 'lavakongen', url: 'https://sketchfab.com/lavakongen' }
        ],
        licence: 'CC BY 4.0'
    },
    {
        what: 'The box is',
        by: [{ name: 'AbyssFoxDev', url: 'https://sketchfab.com/AbyssFoxDev' }],
        licence: 'CC BY 4.0'
    },
    {
        what: 'The TV is',
        by: [{ name: 'Gabriel Radić', url: 'https://polyhaven.com/a/Television_01' }],
        licence: 'CC0'
    },
    {
        what: 'The wave is',
        by: [{ name: 'Hokusai', url: 'https://www.metmuseum.org/art/collection/search/45434' }],
        licence: 'from The Met, CC0'
    }
]
