import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
    const url = req.nextUrl

    // alen.is/SLEEPY is alen.is/sleepy, and /COOL is the real /cool. One
    // address per answer; the query (?as=ban) comes along.
    if (!url.pathname.startsWith('/management')) {
        const lower = url.pathname.toLowerCase()
        if (lower === url.pathname) return NextResponse.next()
        const next = url.clone()
        next.pathname = lower
        return NextResponse.redirect(next, 308)
    }

    // Don't protect the login route
    if (url.pathname.startsWith('/management/login')) {
        return NextResponse.next()
    }

    // Check for the admin session cookie
    const sessionCookie = req.cookies.get('admin_session')

    if (!sessionCookie || sessionCookie.value !== 'authenticated') {
        return NextResponse.redirect(new URL('/management/login', req.url))
    }

    return NextResponse.next()
}

// Specify the paths where the middleware should run
export const config = {
    matcher: [
        '/management/:path*',
        // A single segment with a capital letter in it (and no dot: files are left alone)
        '/:slug([^/.]*[A-Z][^/.]*)',
        '/:slug([^/.]*[A-Z][^/.]*)/'
    ]
}
