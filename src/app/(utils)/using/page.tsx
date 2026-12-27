import { ExternalMark } from '@/components/ui/external-mark'
import { Metadata } from 'next'
import Image from 'next/image'
import { TbArrowDown } from 'react-icons/tb'

import { constructMetadata } from '@/lib/metadata'
import { Sticker } from '@/components/sticker/sticker'
import { PageHeader } from '@/components/ui/page-header'
import { Persona } from '@/components/persona'

export const metadata: Metadata = constructMetadata({
    title: 'Using',
    description: "The desk and what's on it: the PC build, monitors, audio gear and consoles.",
    slug: 'using',
    ogTitle: 'Alen is Using'
})

type GearItem = {
    name: string
    /** The numbers, lowercase and comma-separated. Left out when the name already says it */
    specs?: string
    type: string
    badge?: string
    inactive?: boolean
    href?: string
    image?: string
}

type GearSection = {
    title: string
    id?: string
    aside?: { alen: string; ban: string }
    items: GearItem[]
}

const gearSections: GearSection[] = [
    {
        title: 'Computing',
        items: [
            {
                name: 'MacBook Pro M6',
                specs: '24GB, 1TB',
                type: 'Laptop',
                href: 'https://www.apple.com/macbook-pro/',
                image: '/gear/macbook-pro-m4.webp'
            },
            {
                name: 'Custom PC',
                specs: 'Ryzen 9 9950X, RTX 5070, 32GB DDR5. Full parts below',
                type: 'Desktop',
                href: '#pc-build'
            }
        ]
    },
    {
        title: 'Audio',
        items: [
            {
                name: 'Edifier MR4',
                specs: '42W RMS, 4" woofer, 1" silk dome, TRS/RCA/AUX in',
                type: 'Studio Monitors',
                href: 'https://www.edifier.com/global/p/studio-monitors/mr4'
            },
            {
                name: '7Hz x Crinacle Divine',
                specs: 'Planar, tuned with Crinacle',
                type: 'Wired IEM',
                href: 'https://www.linsoul.com/products/7hz-x-crinacle-divine',
                badge: 'Daily Driver'
            },
            {
                name: 'Hatsune Miku × Moondrop Mirage',
                specs: 'True wireless, adaptive ANC',
                type: 'Earbuds',
                href: 'https://shenzhenaudio.com/products/hatsune-miku-x-moondrop-mirage-true-wireless-headphone-tws',
                image: '/gear/moondrop-mirage-miku.webp'
            },
            {
                name: 'Moondrop Dawn Pro 2',
                specs: 'Dual CS43198, 4.4mm and 3.5mm, 124mW into 16Ω',
                type: 'DAC/Amp',
                href: 'https://www.headphonezone.in/products/moondrop-dawn-pro-2',
                badge: 'Primary'
            },
            {
                name: 'JCALLY JM6 Pro 2',
                specs: 'CX31993 and MAX97220, 3.5mm, 70mW into 32Ω',
                type: 'DAC/Amp',
                href: 'https://www.headphonezone.in/products/jcally-jm6pro-2'
            }
        ]
    },
    {
        title: 'Mobile',
        items: [
            {
                name: 'Samsung Galaxy Z Fold 7',
                specs: '6.5" folded, 8" open, Snapdragon 8 Elite',
                type: 'Foldable',
                href: 'https://www.samsung.com/us/smartphones/galaxy-z-fold7/',
                image: '/gear/galaxy-z-fold7.webp',
                badge: 'Daily Driver'
            },
            {
                name: 'Vivo Y20',
                specs: 'Stays at home for Termux and sleep YouTube',
                type: 'Phone',
                href: 'https://www.vivo.com/in/products/y20'
            }
        ]
    },
    {
        title: 'Gaming',
        items: [
            {
                name: 'Nintendo Switch 2',
                specs: '7.9" 1080p at 120Hz, 256GB',
                type: 'Console',
                href: 'https://www.nintendo.com/us/gaming-systems/switch-2/'
            },
            {
                name: 'Meta Quest 3S',
                specs: '128GB, mixed reality, XR2 Gen 2',
                type: 'VR Headset',
                href: 'https://www.meta.com/quest/quest-3s/',
                image: '/gear/meta-quest-3s.webp'
            },
            {
                name: 'Sony DualSense 5',
                specs: 'Midnight Black, Bluetooth or USB-C',
                type: 'Controller',
                href: 'https://www.playstation.com/en-us/accessories/dualsense-wireless-controller/'
            },
            {
                name: 'GameSir Cyclone 2',
                specs: 'TMR sticks, Hall triggers, Bluetooth or 2.4G',
                type: 'Controller',
                href: 'https://gamesir.com/products/gamesir-cyclone2-black',
                image: '/gear/gamesir-cyclone2.webp'
            }
        ]
    },
    {
        title: 'Display',
        items: [
            {
                name: 'Alienware AW2726DM',
                specs: '27" QD-OLED, 1440p at 240Hz',
                type: 'Monitor',
                href: 'https://www.dell.com/en-us/shop/alienware-27-240hz-qd-oled-gaming-monitor-aw2726dm/apd/210-bvrc/monitors-monitor-accessories',
                badge: 'Primary'
            },
            {
                name: 'Lenovo Legion R27qc-30',
                specs: '27" 1500R VA, 1440p at 180Hz',
                type: 'Monitor',
                href: 'https://www.lenovo.com/us/en/p/accessories-and-software/monitors/gaming/67c6gac2us',
                image: '/gear/lenovo-r27qc.webp'
            }
        ]
    },
    {
        title: 'Peripherals',
        items: [
            {
                name: 'Cosmic Byte Phantom TKL',
                specs: 'Hot-swap, gasket mount',
                type: 'Keyboard',
                href: 'https://www.thecosmicbyte.com/product/cosmic-byte-phantom-tkl-gasket-mechanical-wired-swappable-keyboard-with-prelubed-switches/'
            },
            {
                name: 'CybeArt Artemis x Batman',
                type: 'Mouse'
            },
            {
                name: 'CybeArt Ghost Mousepad XXL',
                type: 'Mousepad'
            }
        ]
    },
    {
        title: 'PC Build',
        id: 'pc-build',
        items: [
            {
                name: 'AMD Ryzen 9 9950X',
                specs: '16 cores, 32 threads, 5.7GHz boost',
                type: 'CPU',
                href: 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-9-9950x.html'
            },
            {
                name: 'MSI B850 Gaming Plus WiFi',
                specs: 'AM5, DDR5, ATX',
                type: 'Motherboard',
                href: 'https://www.msi.com/Motherboard/B850-GAMING-PLUS-WIFI'
            },
            {
                name: 'G.Skill RipJaws 5 DDR5',
                specs: '32GB (2×16GB) at 5600MHz',
                type: 'RAM',
                href: 'https://www.gskill.com/product/165/377/1648538953/F5-5600J3636D32GX2-RS5K-F5-5600J3636D32GA2-RS5K'
            },
            {
                name: 'Deepcool LD360',
                specs: '360mm AIO',
                type: 'Cooler',
                href: 'https://www.deepcool.com/products/Cooling/cpuliquidcoolers/LD360-Liquid-Cooler-with-a-Multi-Line-Display-1851-1700-AM5/2024/17717.shtml'
            },
            {
                name: 'Colorful RTX 5070',
                specs: '12GB GDDR7X, Gaming OC',
                type: 'GPU',
                href: 'https://www.colorfulgroup.com/en/home/product?mid=102&id=28406f28-c515-4150-902a-66092a882095'
            },
            {
                name: 'Adata XPG Gammix S60',
                specs: '1TB, NVMe Gen4',
                type: 'SSD',
                href: 'https://www.xpg.com/us/xpg/solid-state-drive-gammix-s60?tab=spec'
            },
            {
                name: 'Deepcool CG530 4F',
                specs: '4 fans, mid tower ATX',
                type: 'Case',
                href: 'https://www.deepcool.com/products/Cases/CG530-Panoramic-Tempered-Glass-Panels-Dual-Chamber-ATX-FISHTANK-Case-with-4-ARGB-PWM-Fans/2024/19604.shtml'
            },
            {
                name: 'Thermaltake Toughpower GF3',
                specs: '850W, 80+ Gold, fully modular',
                type: 'PSU',
                href: 'https://thermaltakeusa.com/products/toughpower-gf3-850w-gold-tt-premium-edition-ps-tpd-0850fnfagu-4'
            }
        ]
    },
    {
        title: 'The Drawer',
        aside: { alen: 'old, replaced, or dead', ban: "didn't make the cut" },
        items: [
            {
                name: 'Simgot EW300 DSP',
                specs: 'Dynamic, planar and PZT drivers, USB-C DSP',
                type: 'Wired IEM',
                href: 'https://www.headphonezone.in/products/simgot-ew300',
                image: '/gear/simgot-ew300-dsp.webp',
                badge: 'Broken',
                inactive: true
            },
            {
                name: 'Moondrop Chu 2 DSP',
                specs: '10mm dynamic, USB-C DSP',
                type: 'Wired IEM',
                href: 'https://www.headphonezone.in/products/moondrop-chu-ii',
                image: '/gear/moondrop-chu-2-dsp.webp',
                badge: 'Broken',
                inactive: true
            },
            {
                name: "HZ Zones × Tangzu Wan'er S.G 2",
                specs: '10mm LCP',
                type: 'Wired IEM',
                href: 'https://www.headphonezone.in/products/headphone-zone-x-tangzu-waner-s-g-2',
                image: '/gear/headphone-zone-x-tangzu-waner-s-g-2.webp',
                badge: 'Broken',
                inactive: true
            },
            {
                name: '7Hz Salnotes Zero',
                specs: '10mm dynamic',
                type: 'Wired IEM',
                href: 'https://www.linsoul.com/products/7hz-salnotes-zero',
                image: '/gear/7hz-salnotes-zero.webp',
                badge: 'Broken',
                inactive: true
            },
            {
                name: 'Realme TechLife Studio H1',
                specs: 'Wireless, 40mm drivers, 43dB ANC',
                type: 'Headphones',
                href: 'https://buy.realme.com/in/goods/729',
                image: '/gear/realme-studio-h1.webp',
                inactive: true
            },
            {
                name: 'boAt Airdopes 161',
                specs: 'True wireless, Bluetooth 5.3, ENC',
                type: 'Earbuds',
                href: 'https://www.boat-lifestyle.com/products/airdopes-161',
                image: '/gear/boat-airdopes-161.webp',
                inactive: true
            },
            {
                name: 'Logitech G304',
                specs: 'Lightspeed wireless',
                type: 'Mouse',
                href: 'https://www.logitechg.com/en-hk/shop/p/g304-lightspeed-wireless-gaming-mouse',
                inactive: true
            }
        ]
    }
]

const STATE_IN_USE = 'text-accent'
const STATE_PLAIN = 'text-muted-foreground'

/**
 * What each badge in the list above is called by whoever is in, and its
 * colour. The key is the `badge` value on the item, so the list stays as it
 * is typed. A badge that is not here shows as written, in the plain colour.
 */
const BADGES: Record<string, { alen: string; ban: string; tone: string }> = {
    Primary: { alen: 'primary', ban: 'the favourite', tone: STATE_IN_USE },
    'Daily Driver': { alen: 'daily driver', ban: 'always on me', tone: STATE_IN_USE },
    Broken: { alen: 'broken', ban: 'quit on me', tone: 'text-destructive' }
}

function GearRow({ item }: { item: GearItem }) {
    const badge = item.badge
        ? (BADGES[item.badge] ?? {
              alen: item.badge.toLowerCase(),
              ban: item.badge.toLowerCase(),
              tone: STATE_PLAIN
          })
        : null
    const isAnchor = Boolean(item.href?.startsWith('#'))

    const rowClassName =
        'group relative grid gap-x-6 gap-y-0.5 border-t border-border/70 py-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]'

    // Inactive rows lose the ink on their name, so the whole row is grey. It is a colour and not
    // an opacity: the small print is 6:1 as it is, so much dimmer and it can't be read, and row
    // opacity would also dim the hover preview, which should always show the item at full strength
    const nameTone = item.inactive ? 'text-muted-foreground' : item.href ? 'group-hover:text-accent' : ''

    const content = (
        <>
            {/* What kind of thing it is */}
            <span className="label sm:pt-[0.2rem]">{item.type}</span>

            {/* The thing, with its numbers underneath */}
            <div className="min-w-0">
                <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    {/* Only a row that goes somewhere answers the pointer */}
                    <span className={`font-semibold transition-colors duration-150 ${nameTone}`}>
                        {item.name}
                        {item.href &&
                            (isAnchor ? (
                                <TbArrowDown
                                    className="ml-1 inline-block h-[1em] w-[1em] align-[-0.125em] text-[0.85em] text-muted-foreground"
                                    aria-hidden="true"
                                />
                            ) : (
                                <ExternalMark className="ml-1 text-[0.85em] text-muted-foreground" />
                            ))}
                    </span>
                    {badge && (
                        <span className={`label shrink-0 ${badge.tone}`}>
                            <Persona alen={badge.alen} ban={badge.ban} />
                        </span>
                    )}
                </p>
                {item.specs && <p className="data mt-0.5 text-sm text-muted-foreground">{item.specs}</p>}
            </div>

            {/* Product photo, on hover or keyboard focus, stuck on like a sticker. It fades and does not move */}
            {item.image && (
                <div
                    className="pointer-events-none absolute right-0 bottom-full z-30 mb-1 hidden opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
                    aria-hidden="true"
                >
                    <div className="relative h-32 w-32 rotate-3 overflow-hidden rounded-[14px] bg-[hsl(var(--vinyl))] ring-[3px] ring-[hsl(var(--vinyl))] [filter:var(--sticker-shadow)] ban:rounded-[3px]">
                        <Image src={item.image} alt="" fill sizes="128px" className="object-contain p-3" />
                    </div>
                </div>
            )}
        </>
    )

    if (item.href) {
        if (isAnchor) {
            return (
                <a href={item.href} className={rowClassName}>
                    {content}
                </a>
            )
        }
        return (
            <a href={item.href} target="_blank" rel="noopener noreferrer" className={rowClassName}>
                {content}
            </a>
        )
    }

    return <div className={rowClassName}>{content}</div>
}

export default function Using() {
    return (
        <div className="sheet page-in">
            <PageHeader word="using" title="Gear" banTitle="Weapons">
                <p>
                    <Persona
                        alen="The desk and what's on it. Most of it still works."
                        ban="What I do it with. Some of it quit on me."
                    />
                </p>
            </PageHeader>

            <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,40rem)_1fr]">
                {/* Two pictures: the desk, and the shelf beside it with the IEMs'
                    boxes under the figures. Side by side above the list on a phone;
                    stacked in the margin (and staying put) on a wide screen */}
                <div className="flex items-start justify-center lg:order-2 lg:block">
                    <div className="flex items-start justify-center lg:sticky lg:top-24 lg:flex-col lg:items-center">
                        <Sticker
                            name="setup"
                            width={340}
                            tilt={2.5}
                            flipOrder={1}
                            className="max-w-[48vw] lg:max-w-none"
                            alt="My desk in the dark: a vertical monitor, a wide one and the MacBook all showing the same wallpaper, a white keyboard in front, and the PC lit blue on the right."
                        />
                        <Sticker
                            name="shelf"
                            width={300}
                            tilt={-3}
                            flipOrder={2}
                            className="-ml-3 mt-6 max-w-[44vw] lg:ml-6 lg:-mt-4 lg:max-w-none"
                        />
                    </div>
                </div>

                <div className="min-w-0 space-y-12">
                    {gearSections.map((section) => (
                        <section
                            key={section.title}
                            id={section.id}
                            className={section.id ? 'scroll-mt-24' : undefined}
                        >
                            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                                <h2 className="display text-[1.3rem]">
                                    <Persona alen={section.title.toLowerCase()} ban={section.title} />
                                </h2>
                                {section.aside && (
                                    <p className="hand -rotate-2 text-[1.05rem]">
                                        <Persona alen={section.aside.alen} ban={section.aside.ban} />
                                    </p>
                                )}
                            </div>
                            <div>
                                {section.items.map((item) => (
                                    <GearRow key={item.name} item={item} />
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    )
}
