'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { checkUsername, checkPassword } from './actions'

const FIELD =
    'h-12 w-full rounded-sm border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-150 hover:border-muted-foreground/60'

/**
 * The way in to /management. Two steps in one ruled sheet: a name, then a
 * password. A wrong answer at either step is sent to /lost by the server
 * action, so there is no error to show here.
 */
export default function LoginPage() {
    const [step, setStep] = useState<1 | 2>(1)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [pending, setPending] = useState(false)

    const handleNext = async (e: React.FormEvent) => {
        e.preventDefault()
        setPending(true)
        try {
            if (step === 1) {
                const res = await checkUsername(username)
                if (res?.success) {
                    setStep(2)
                }
            } else {
                await checkPassword(password)
            }
        } finally {
            setPending(false)
        }
    }

    return (
        <div className="flex min-h-[calc(100dvh-var(--navbar-height))] items-center justify-center px-4 py-10">
            <form
                onSubmit={handleNext}
                className="w-full max-w-sm rounded-lg border border-border bg-card p-6 sm:p-8"
                aria-busy={pending}
            >
                <p className="mono-label text-muted-foreground mb-3">step {step} of 2</p>
                <h1 className="text-display text-2xl mb-2">{step === 1 ? 'Sign in' : 'Password'}</h1>
                <p className="text-sm text-muted-foreground mb-6">
                    {step === 1 ? 'Enter your username to continue.' : `Continuing as ${username}.`}
                </p>

                {/* One field at a time. `key` remounts the input on the second step, so
                    autoFocus runs again and the password field takes the caret */}
                {step === 1 ? (
                    <div key="step1">
                        <label htmlFor="username" className="block text-sm font-medium mb-2">
                            Username
                        </label>
                        <input
                            id="username"
                            name="username"
                            autoFocus
                            type="text"
                            autoComplete="username"
                            autoCapitalize="off"
                            spellCheck={false}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className={FIELD}
                        />
                    </div>
                ) : (
                    <div key="step2">
                        <label htmlFor="password" className="block text-sm font-medium mb-2">
                            Password
                        </label>
                        <input
                            id="password"
                            name="password"
                            autoFocus
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`${FIELD} font-data`}
                        />
                    </div>
                )}

                <Button type="submit" disabled={pending} className="mt-6 w-full">
                    {pending ? 'Checking…' : step === 1 ? 'Continue' : 'Sign in'}
                </Button>
            </form>
        </div>
    )
}
