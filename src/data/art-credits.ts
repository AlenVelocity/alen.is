/** The friends who made the art on the site, each with the page they want linked */
const aneth = { name: 'Aneth', url: 'https://x.com/anethdiru' }
const diana = { name: 'Diana', url: 'https://x.com/Lunawakiii' }
const aarin = { name: 'Aarin', url: 'https://x.com/Nyaughh_' }
const bilal = { name: 'Bilal', url: 'https://x.com/BilalKureshi6' }

export type Artist = { name: string; url: string }

/** Who drew what. Shown in the footer of every page, and beside the drawing on /alien. */
export const ART_CREDITS: Record<'alien' | 'logo', readonly Artist[]> = {
    /** Alen as an alien (the `alienme` stickers): a birthday present */
    alien: [aarin, diana, aneth],
    /** The "Alen Velocity" logo (the `logo` sticker) */
    logo: [bilal]
}
