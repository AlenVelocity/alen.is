import { ExternalMark } from '@/components/ui/external-mark'
import { Metadata } from 'next'
import Image from 'next/image'
import { PageTransition } from '@/components/ui/page-transition'

import { constructMetadata } from '@/lib/metadata'
import { BeamImage } from '@/components/ui/beam-image'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'
import { Original, SectionHeading } from '@/components/ui/alien-script'

export const metadata: Metadata = constructMetadata({
    title: 'Using',
    description: "The desk and what's on it: the PC build, monitors, audio gear and consoles.",
    slug: 'using',
    ogTitle: 'Alen is Using'
})

type GearItem = {
    name: string
    specs: string
    type: string
    badge?: string
    inactive?: boolean
    href?: string
    image?: string
}

type GearSection = {
    title: string
    items: GearItem[]
}

const gearSections: GearSection[] = [
    {
        title: 'PC Build',
        items: [
            {
                name: 'AMD Ryzen 9 9950X',
                specs: '16C/32T · 5.7GHz Boost',
                type: 'CPU',
                href: 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-9-9950x.html'
            },
            {
                name: 'MSI B850 Gaming Plus WiFi',
                specs: 'AMD B850 · AM5 · DDR5 · ATX',
                type: 'Motherboard',
                href: 'https://www.msi.com/Motherboard/B850-GAMING-PLUS-WIFI'
            },
            {
                name: 'G.Skill RipJaws 5 DDR5',
                specs: '32GB (2×16GB) · 5600MHz',
                type: 'RAM',
                href: 'https://www.gskill.com/product/165/377/1648538953/F5-5600J3636D32GX2-RS5K-F5-5600J3636D32GA2-RS5K'
            },
            {
                name: 'Deepcool LD360',
                specs: '360mm AIO Liquid Cooler',
                type: 'Cooler',
                href: 'https://www.deepcool.com/products/Cooling/cpuliquidcoolers/LD360-Liquid-Cooler-with-a-Multi-Line-Display-1851-1700-AM5/2024/17717.shtml'
            },
            {
                name: 'Colorful RTX 5070',
                specs: '12GB GDDR7X · Gaming OC',
                type: 'GPU',
                href: 'https://www.colorfulgroup.com/en/home/product?mid=102&id=28406f28-c515-4150-902a-66092a882095'
            },
            {
                name: 'Adata XPG Gammix S60',
                specs: '1TB · M.2 NVMe Gen4',
                type: 'SSD',
                href: 'https://www.xpg.com/us/xpg/solid-state-drive-gammix-s60?tab=spec'
            },
            {
                name: 'Deepcool CG530 4F',
                specs: '4 Fans · Mid Tower ATX',
                type: 'Case',
                href: 'https://www.deepcool.com/products/Cases/CG530-Panoramic-Tempered-Glass-Panels-Dual-Chamber-ATX-FISHTANK-Case-with-4-ARGB-PWM-Fans/2024/19604.shtml'
            },
            {
                name: 'Thermaltake Toughpower GF3',
                specs: '850W · 80+ Gold · Full Modular',
                type: 'PSU',
                href: 'https://thermaltakeusa.com/products/toughpower-gf3-850w-gold-tt-premium-edition-ps-tpd-0850fnfagu-4'
            }
        ]
    },
    {
        title: 'Computing',
        items: [
            {
                name: 'MacBook Pro M6',
                specs: 'M6 · 24GB · 1TB',
                type: 'Laptop',
                href: 'https://www.apple.com/macbook-pro/',
                image: '/gear/macbook-pro-m4.png'
            }
        ]
    },
    {
        title: 'Display',
        items: [
            {
                name: 'Alienware AW2726DM',
                specs: 'QD-OLED · QHD 1440p · 240Hz',
                type: 'Monitor',
                href: 'https://www.dell.com/en-us/shop/alienware-27-240hz-qd-oled-gaming-monitor-aw2726dm/apd/210-bvrc/monitors-monitor-accessories',
                badge: 'Primary'
            },
            {
                name: 'Lenovo Legion R27qc-30',
                specs: '27" QHD 1440p · 180Hz · 1500R VA',
                type: 'Monitor',
                href: 'https://www.lenovo.com/us/en/p/accessories-and-software/monitors/gaming/67c6gac2us',
                image: '/gear/lenovo-r27qc.png',
                badge: 'Secondary'
            }
        ]
    },
    {
        title: 'Peripherals',
        items: [
            {
                name: 'Cosmic Byte Phantom TKL',
                specs: 'Hot-swap · Gasket Mount · TKL',
                type: 'Keyboard',
                href: 'https://www.thecosmicbyte.com/product/cosmic-byte-phantom-tkl-gasket-mechanical-wired-swappable-keyboard-with-prelubed-switches/'
            },
            {
                name: 'CybeArt Artemis x Batman',
                specs: 'Batman Edition',
                type: 'Mouse'
            },
            {
                name: 'CybeArt Ghost Mousepad XXL',
                specs: 'XXL',
                type: 'Mousepad'
            },
            {
                name: 'Logitech G304',
                specs: 'Lightspeed Wireless · 12000 DPI',
                type: 'Mouse',
                href: 'https://www.logitechg.com/en-hk/shop/p/g304-lightspeed-wireless-gaming-mouse',
                inactive: true
            }
        ]
    },
    {
        title: 'Mobile',
        items: [
            {
                name: 'Samsung Galaxy Z Fold 7',
                specs: 'Snapdragon 8 Elite · 6.5" + 8" · Android 16',
                type: 'Phone',
                href: 'https://www.samsung.com/us/smartphones/galaxy-z-fold7/',
                image: '/gear/galaxy-z-fold7.png',
                badge: 'Daily Driver'
            }
        ]
    },
    {
        title: 'Audio',
        items: [
            {
                name: 'Moondrop Dawn Pro 2',
                specs: 'Dual CS43198 · Balanced 4.4mm + 3.5mm · 124mW @ 16 ohm',
                type: 'DAC/Amp',
                href: 'https://www.headphonezone.in/products/moondrop-dawn-pro-2',
                badge: 'Primary'
            },
            {
                name: 'JCALLY JM6 Pro 2',
                specs: 'CX31993 · MAX97220 Amp · 3.5mm · 70mW @ 32 ohm',
                type: 'DAC/Amp',
                href: 'https://www.headphonezone.in/products/jcally-jm6pro-2'
            },
            {
                name: '7Hz x Crinacle Divine',
                specs: 'Planar · Crinacle Collab Tuning · 3.5mm Wired',
                type: 'IEM · Wired',
                href: 'https://www.linsoul.com/products/7hz-x-crinacle-divine',
                badge: 'Daily Driver'
            },
            {
                name: 'Simgot EW300 DSP',
                specs: 'Tribrid DD+Planar+PZT · USB-C DSP',
                type: 'IEM · Wired',
                href: 'https://www.headphonezone.in/products/simgot-ew300',
                image: '/gear/simgot-ew300-dsp.png',
                badge: 'Broken'
            },
            {
                name: 'Moondrop Chu 2 DSP',
                specs: '10mm Dynamic · USB-C DSP',
                type: 'IEM · Wired',
                href: 'https://www.headphonezone.in/products/moondrop-chu-ii',
                image: '/gear/moondrop-chu-2-dsp.png',
                badge: 'Broken',
                inactive: true
            },
            {
                name: "HZ Zones × Tangzu Wan'er S.G 2",
                specs: '10mm LCP · 3.5mm Wired',
                type: 'IEM · Wired',
                href: 'https://www.headphonezone.in/products/headphone-zone-x-tangzu-waner-s-g-2',
                image: '/gear/headphone-zone-x-tangzu-waner-s-g-2.png',
                badge: 'Broken',
                inactive: true
            },
            {
                name: '7Hz Salnotes Zero',
                specs: '10mm Dynamic · 3.5mm Wired',
                type: 'IEM · Wired',
                href: 'https://www.linsoul.com/products/7hz-salnotes-zero',
                image: '/gear/7hz-salnotes-zero.png',
                badge: 'Broken',
                inactive: true
            },
            {
                name: 'Realme TechLife Studio H1',
                specs: '40mm Drivers · 43dB ANC',
                type: 'Over-ear · Wireless',
                href: 'https://buy.realme.com/in/goods/729',
                image: '/gear/realme-studio-h1.png',
                inactive: true
            },
            {
                name: 'boAt Airdopes 161',
                specs: 'BT 5.3 · ENx™ ENC',
                type: 'Earbuds · Wireless',
                href: 'https://www.boat-lifestyle.com/products/airdopes-161',
                image: '/gear/boat-airdopes-161.png',
                inactive: true
            }
        ]
    },
    {
        title: 'Gaming',
        items: [
            {
                name: 'Nintendo Switch 2',
                specs: '7.9" 1080p 120Hz · 256GB',
                type: 'Console',
                href: 'https://www.nintendo.com/us/gaming-systems/switch-2/'
            },
            {
                name: 'Meta Quest 3S',
                specs: '128GB · Mixed Reality · XR2 Gen 2',
                type: 'VR Headset',
                href: 'https://www.meta.com/quest/quest-3s/',
                image: '/gear/meta-quest-3s.webp'
            },
            {
                name: 'Sony DualSense 5',
                specs: 'Midnight Black · BT / USB-C',
                type: 'Controller',
                href: 'https://www.playstation.com/en-us/accessories/dualsense-wireless-controller/'
            },
            {
                name: 'GameSir Cyclone 2',
                specs: 'TMR Sticks · Hall Triggers · BT/2.4G',
                type: 'Controller',
                href: 'https://gamesir.com/products/gamesir-cyclone2-black',
                image: '/gear/gamesir-cyclone2.png'
            }
        ]
    }
]

/**
 * What each state in the list above is called by whoever is in. The key is the
 * `badge` value on the item, so the list stays as it is typed. A state that is
 * not here shows as written. `inUse` states are set in the person's colour;
 * the rest are plain.
 */
const STATES: Record<string, { alen: string; ban: string; inUse?: boolean }> = {
    Primary: { alen: 'primary', ban: 'the favourite', inUse: true },
    Secondary: { alen: 'secondary', ban: 'the other one' },
    'Daily Driver': { alen: 'daily driver', ban: 'always on me', inUse: true },
    Broken: { alen: 'broken', ban: 'quit on me' }
}

/** Ban writes in sentence case: "PC Build" is "PC build" to him. The first word stays as typed. */
function sentenceCase(title: string): string {
    const [first, ...rest] = title.split(' ')
    return [first, ...rest.map((word) => word.toLowerCase())].join(' ')
}

/** A thing that is still listed but no longer on the desk, when it has no state of its own */
const SHELVED = { alen: 'not in use', ban: 'benched' }

/**
 * One entry of the glossary: the thing's name as the term, what kind of thing
 * it is after it, and its numbers as the definition. The name is the link, and
 * the link is stretched over the whole entry so the target is the entry.
 */
function GearEntry({ item }: { item: GearItem }) {
    const state = item.badge
        ? (STATES[item.badge] ?? { alen: item.badge.toLowerCase(), ban: item.badge.toLowerCase() })
        : item.inactive
          ? SHELVED
          : null
    const linked = Boolean(item.href)
    const lastSpace = item.name.lastIndexOf(' ')
    const nameHead = item.name.slice(0, lastSpace + 1)
    const nameLast = item.name.slice(lastSpace + 1)

    return (
        <div className="group relative grid grid-cols-[minmax(0,1fr)_auto] content-start items-baseline gap-x-4 gap-y-1 border-t border-border py-3.5">
            <dt
                className={`min-w-0 text-[0.9375rem] font-medium leading-snug ${item.inactive ? 'text-muted-foreground' : ''}`}
            >
                {item.href ? (
                    <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-150 after:absolute after:inset-0 group-hover:text-accent group-hover:decoration-accent group-active:text-accent"
                    >
                        {nameHead}
                        {/* The arrow stays on the line of the last word, so it never wraps alone */}
                        <span className="whitespace-nowrap">
                            {nameLast}
                            <ExternalMark className="ml-1 text-muted-foreground transition-colors duration-150 group-hover:text-accent" />
                        </span>
                    </a>
                ) : (
                    item.name
                )}
            </dt>

            {/* What kind of thing it is */}
            <dd className="mono-label text-muted-foreground">{item.type}</dd>

            {/* Its state, in a word, and its numbers */}
            <dd className="col-span-2 font-data text-xs leading-relaxed text-muted-foreground">
                {state && (
                    <span
                        className={`font-mono-ui text-[0.8125rem] ${'inUse' in state && state.inUse ? 'text-accent' : ''}`}
                    >
                        <Persona alen={state.alen} ban={state.ban} />
                        <span aria-hidden="true">{' · '}</span>
                    </span>
                )}
                {item.specs}
            </dd>

            {/* A photo of the thing, for a pointer or a keyboard. Flat: it is a plate, like the desk. */}
            {item.image && linked && (
                <div
                    className="pointer-events-none absolute bottom-full right-0 z-30 mb-1 hidden h-36 w-36 border border-border bg-card opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100 md:block"
                    aria-hidden="true"
                >
                    <Image src={item.image} alt="" fill sizes="144px" className="object-contain p-3" />
                </div>
            )}
        </div>
    )
}

export default function Using() {
    return (
        <PageTransition>
            <div className="container orig-col max-w-3xl py-10 md:py-14 px-4">
                <PageHeader eyebrow="setup" title="Gear" banTitle="Weapons">
                    <p className="text-sm text-muted-foreground">
                        <Persona
                            alen="The desk and what's on it. Most of it still works."
                            ban="What I do it with. Some of it quit on me."
                        />
                    </p>
                </PageHeader>

                {/* The desk, as a plate: the photograph at the width of the column, and a line under it */}
                <figure className="has-orig mb-14">
                    <Original text="my desk in the dark with the lights off and every screen on" />
                    <div className="relative aspect-[4/3] w-full overflow-hidden border border-border bg-card">
                        <BeamImage
                            src="/images/setup.jpg"
                            alt="My desk in the dark: a vertical monitor, a wide one and the MacBook all showing the same wallpaper, a white keyboard in front, and the PC lit blue on the right."
                            sizes="(min-width: 768px) 768px, 100vw"
                            className="object-cover"
                            quality={90}
                            priority
                        />
                    </div>
                    <figcaption className="mt-3 text-sm text-muted-foreground">
                        <Persona alen="my setup, with the lights off." ban="Where I do it." />
                    </figcaption>
                </figure>

                {/* The glossary: a heading per kind of thing, and under it each thing and what it is */}
                <div className="space-y-12">
                    {gearSections.map((section) => (
                        <section key={section.title}>
                            <SectionHeading
                                alen={section.title.toLowerCase()}
                                ban={sentenceCase(section.title)}
                                className="mb-4"
                            />
                            <dl className="grid gap-x-12 border-b border-border md:grid-cols-2">
                                {section.items.map((item) => (
                                    <GearEntry key={item.name} item={item} />
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </div>
        </PageTransition>
    )
}
