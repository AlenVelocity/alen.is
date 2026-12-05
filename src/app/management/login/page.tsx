'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Lettering } from '@/components/sticker/lettering'
import { checkUsername, checkPassword } from './actions'

export default function LoginPage() {
    const [step, setStep] = useState<1 | 2>(1)
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')

    const handleNext = async (e: React.FormEvent) => {
        e.preventDefault()
        if (step === 1) {
            const res = await checkUsername(username)
            if (res?.success) {
                setStep(2)
            }
        } else {
            await checkPassword(password)
        }
    }

    return (
        <div className="flex min-h-[100dvh] items-center justify-center bg-background p-4">
            {/* Straight on the sheet, no card: the page header's shape, then the form */}
            <div className="page-in w-full max-w-sm">
                <p className="label mb-1">alen is</p>
                <p className="mb-10 text-[2.6rem] leading-none" aria-hidden="true">
                    <Lettering alen="managing" tilt={-1.5} />
                </p>

                <form onSubmit={handleNext} className="space-y-8">
                    <div className="space-y-1">
                        <h1 className="display text-[1.3rem]">{step === 1 ? 'Sign in' : 'Enter password'}</h1>
                        <p className="text-muted-foreground">
                            {step === 1 ? 'Enter your username to continue.' : `Continuing as ${username}.`}
                        </p>
                    </div>

                    <div className="relative h-[68px]">
                        <AnimatePresence mode="wait">
                            {step === 1 && (
                                <motion.div
                                    key="step1"
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 10 }}
                                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                                    className="absolute inset-0"
                                >
                                    <label htmlFor="username" className="sr-only">
                                        Username
                                    </label>
                                    <input
                                        id="username"
                                        autoFocus
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        placeholder="Username"
                                        className="flex h-12 w-full rounded-xl ban:rounded-sm border border-border bg-card px-4 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-0 transition-colors"
                                    />
                                </motion.div>
                            )}

                            {step === 2 && (
                                <motion.div
                                    key="step2"
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                                    className="absolute inset-0"
                                >
                                    <label htmlFor="password" className="sr-only">
                                        Password
                                    </label>
                                    <input
                                        id="password"
                                        autoFocus
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Password"
                                        className="flex h-12 w-full rounded-xl ban:rounded-sm border border-border bg-card px-4 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-0 transition-colors font-mono"
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <button
                        type="submit"
                        className="flex h-12 w-full items-center justify-center rounded-xl ban:rounded-sm bg-accent font-semibold text-accent-foreground transition-[opacity,scale] hover:opacity-90 active:scale-[0.98]"
                    >
                        {step === 1 ? 'Continue' : 'Sign in'}
                    </button>
                </form>
            </div>
        </div>
    )
}
