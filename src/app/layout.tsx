import type React from 'react'
import { Unbounded, Atkinson_Hyperlegible_Next, Martian_Mono, Archivo } from 'next/font/google'
import ClientLayout from './ClientLayout'
import { PERSONA_BOOT_SCRIPT } from '@/lib/persona'
import { TRPCReactProvider } from '@/trpc/react'
import { ThemeProvider } from '@/components/theme-provider'
import { PostHogProvider } from '@/components/posthog-provider'
import { Databuddy } from '@databuddy/sdk'
import { Analytics } from '@vercel/analytics/next'
import { AlienSprite } from '@/components/ui/alien-script'
import './globals.css'
// Order matters: these come after the base and each owns one area
import '@/styles/original.css'
import '@/styles/hero.css'
import '@/styles/image-reveal.css'
import '@/styles/abduction.css'
import '@/styles/drowning.css'
import '@/styles/ban.css'

// Alen's type. Unbounded for headings: wide and round, the nearest thing in
// type to the rings his own script is built from. Atkinson Hyperlegible for
// reading: a face designed so no two letters can be mistaken for each other,
// which is what someone learning our alphabet would pick.
const unbounded = Unbounded({
    variable: '--font-unbounded',
    subsets: ['latin'],
    weight: ['500', '600', '700']
})

const atkinson = Atkinson_Hyperlegible_Next({
    variable: '--font-atkinson',
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    style: ['normal', 'italic']
})

// Monospace is for data only: dates, counts, code, keys. Set narrow.
const martianMono = Martian_Mono({
    variable: '--font-martian-mono',
    subsets: ['latin'],
    axes: ['wdth']
})

// Ban's type: one family, condensed and heavy for his posters, plain for
// reading. Not preloaded, so nobody downloads it until Ban is actually in.
const archivo = Archivo({
    variable: '--font-archivo',
    subsets: ['latin'],
    axes: ['wdth'],
    style: ['normal', 'italic'],
    preload: false
})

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
        <html
            lang="en"
            suppressHydrationWarning
            data-scroll-behavior="smooth"
            className={`${unbounded.variable} ${atkinson.variable} ${martianMono.variable} ${archivo.variable}`}
        >
            <head>
                {/* Decides who is in (Alen or Ban) before anything paints. See lib/persona.ts.
                    In <head>, not <body>: posthog-js inserts its loader before the first
                    script in <body>, which would land in front of this one mid-hydration. */}
                <script dangerouslySetInnerHTML={{ __html: PERSONA_BOOT_SCRIPT }} />
            </head>
            <body className="font-mono-ui">
                {/* His sixteen glyphs, drawn once. Every glyph on the page is a <use> of these. */}
                <AlienSprite />
                {/* Images ship hidden so they can beam in; without JavaScript they just show */}
                <noscript>
                    <style>{`.beam-image img { opacity: 1 !important; }`}</style>
                </noscript>
                <PostHogProvider>
                    <TRPCReactProvider>
                        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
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
