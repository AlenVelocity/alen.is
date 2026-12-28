'use client'

import { useEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'

const EMBED = 'https://embed.music.apple.com/in/playlist/writers-room/pl.u-gxblgd1Tb9VXoJA'

/**
 * Apple's player follows the system's colours and not the site's, so it is
 * told which to use. Changing them reloads it, so once somebody has pressed
 * something in there it is left alone: the lights shouldn't stop their music.
 */
export function Playlist() {
    const { resolvedTheme } = useTheme()
    const [theme, setTheme] = useState<string>()
    const frame = useRef<HTMLIFrameElement>(null)
    const inUse = useRef(false)

    useEffect(() => {
        // Pressing something inside a frame is only visible from out here as the page losing focus to it
        const onBlur = () => {
            if (frame.current && document.activeElement === frame.current) inUse.current = true
        }
        window.addEventListener('blur', onBlur)
        return () => window.removeEventListener('blur', onBlur)
    }, [])

    useEffect(() => {
        if (!inUse.current) setTheme(resolvedTheme)
    }, [resolvedTheme])

    return (
        <div className="h-[175px] rounded-[10px] ban:rounded-[2px] overflow-hidden bg-muted">
            {theme && (
                <iframe
                    ref={frame}
                    allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
                    height="175"
                    loading="lazy"
                    className="block w-full border-0"
                    sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
                    src={`${EMBED}?theme=${theme === 'dark' ? 'dark' : 'light'}`}
                    title="Apple Music playlist: writers room"
                />
            )}
        </div>
    )
}
