import type React from 'react'
import { Gabarito, Mochiy_Pop_One, Shantell_Sans, Dela_Gothic_One, Archivo, JetBrains_Mono } from 'next/font/google'
import localFont from 'next/font/local'
import ClientLayout from './ClientLayout'
import { PERSONA_BOOT_SCRIPT } from '@/lib/persona'
import { TRPCReactProvider } from '@/trpc/react'
import { ThemeProvider } from '@/components/theme-provider'
import { PostHogProvider } from '@/components/posthog-provider'
import { Databuddy } from '@databuddy/sdk'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import '@/styles/legacy.css'
import '@/styles/stickers.css'

// Alen's lettering: the round pop face of his old "Alen Velocity" logo.
// next/font only ships its Latin; the few katakana the site prints come from
// a subset cut from Google Fonts (src/fonts/mochiy-kana.woff2).
const mochiy = Mochiy_Pop_One({ variable: '--font-mochiy', subsets: ['latin'], weight: '400' })
const mochiyKana = localFont({
    variable: '--font-mochiy-kana',
    src: '../fonts/mochiy-kana.woff2',
    display: 'swap'
})

// Reading text, for both of them: round, plain, good at small sizes
const gabarito = Gabarito({ variable: '--font-gabarito', subsets: ['latin'] })

// The handwriting in the margin
const shantell = Shantell_Sans({
    variable: '--font-shantell',
    subsets: ['latin'],
    axes: ['BNCE', 'INFM']
})

// Code blocks in posts
const jetbrainsMono = JetBrains_Mono({ variable: '--font-jetbrains-mono', subsets: ['latin'], weight: ['400', '600'] })

// Ban's: the hard, square counterpart of Alen's round face, and a narrow
// grotesk for his text. Not preloaded: nobody needs them until he is in.
const dela = Dela_Gothic_One({ variable: '--font-dela', subsets: ['latin'], weight: '400', preload: false })
const delaKana = localFont({
    variable: '--font-dela-kana',
    src: '../fonts/dela-kana.woff2',
    display: 'swap',
    preload: false
})
const archivo = Archivo({ variable: '--font-archivo', subsets: ['latin'], axes: ['wdth'], preload: false })

const FONT_VARIABLES = [mochiy, mochiyKana, gabarito, shantell, jetbrainsMono, dela, delaKana, archivo]
    .map((f) => f.variable)
    .join(' ')

export const metadata = {
    title: {
        default: "Alen's Personal Website",
        template: 'Alen is %s'
    },
    description: 'Human* and creator of cool stuff',
    metadataBase: new URL('https://alen.is'),
    manifest: '/manifest.json',
    applicationName: 'Alen.is',
    appleWebApp: {
        capable: true,
        title: 'Alen.is',
        statusBarStyle: 'default'
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-video-preview': -1,
            'max-snippet': -1
        }
    },
    alternates: {
        canonical: '/'
    },
    keywords: [
        'Alen Yohannan',
        'developer',
        'engineer',
        'Frappe',
        'web development',
        'NextJS',
        'TypeScript',
        'Rust',
        'AI',
        'LLM'
    ],
    authors: [{ name: 'Alen Yohannan' }],
    creator: 'Alen Yohannan',
    publisher: 'Alen Yohannan',
    openGraph: {
        type: 'website',
        locale: 'en_US',
        url: 'https://alen.is',
        title: 'Alen.is',
        description: 'Human* and creator of cool stuff',
        siteName: 'Alen Yohannan'
        // og:image comes from src/app/opengraph-image.tsx (next/og)
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Alen.is',
        description: 'Human* and creator of cool stuff'
    }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        // The font variables sit on <html>, not <body>: globals.css builds
        // --font-display / --font-ui out of them on :root, and a custom property
        // can only see variables defined on its own element or above it
        <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={FONT_VARIABLES}>
            <head>
                {/* Decides who is in (Alen or Ban) before anything paints. See lib/persona.ts.
                    In <head>, not <body>: posthog-js inserts its loader before the first
                    script in <body>, which would land in front of this one mid-hydration. */}
                <script dangerouslySetInnerHTML={{ __html: PERSONA_BOOT_SCRIPT }} />
            </head>
            <body>
                <PostHogProvider>
                    <TRPCReactProvider>
                        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                            <ClientLayout>{children}</ClientLayout>
                        </ThemeProvider>
                    </TRPCReactProvider>
                </PostHogProvider>
                <Databuddy
                    clientId="zqwjrmeJFRJrzTzszsnvV"
                    trackHashChanges={true}
                    trackInteractions={true}
                    trackEngagement={true}
                    enableBatching={true}
                />
                <Analytics />
            </body>
        </html>
    )
}
