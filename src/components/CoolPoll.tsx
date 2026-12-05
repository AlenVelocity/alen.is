'use client'

import { useState, useEffect } from 'react'
import { api } from '@/trpc/react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { posthog } from '@/components/posthog-provider'
import { Persona } from '@/components/persona'
import { cn } from '@/lib/utils'
import '@/styles/toys.css'

interface PollData {
    positive: number
    negative: number
}

interface VoteData {
    hasVoted: boolean
    timestamp: number | null
    vote?: 'positive' | 'negative'
}

interface CoolPollProps {
    /** null when the server could not read the count. The poll then asks again from the browser. */
    initialData: PollData | null
}

const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000

/** One plain line, for when there is something to say instead of (or under) the poll */
const NOTE = 'text-muted-foreground'

/**
 * The poll holds this much height in every state (asking, counting, no count,
 * result), so nothing above it moves when one turns into another.
 */
const BOX = 'w-full min-h-[13.5rem] sm:min-h-[15rem]'

/** One of the two answers: half the column, the word in the bottom corner */
const ANSWER =
    'group flex items-end h-32 sm:h-40 px-4 pb-3 sm:px-5 sm:pb-4 text-left text-[2.6rem] sm:text-6xl ban:text-6xl ban:sm:text-7xl transition-[color,background-color] duration-150 ease-out focus-visible:relative focus-visible:z-10'

/**
 * The yes/no poll on /cool. Alen asked, so he reads the count as an answer.
 * Ban did not ask: to him the poll changes nothing, a "no" is just wrong,
 * and a count that goes against him means the poll is broken.
 *
 * Two flat slabs to answer with. Once answered they become one bar, split
 * where the count splits: "yes" in the accent, "no" is what is left of the
 * track. One colour, and the real numbers under it.
 */
export default function CoolPoll({ initialData }: CoolPollProps) {
    const [voteData, setVoteData] = useLocalStorage<VoteData>('coolPollVoted', {
        hasVoted: false,
        timestamp: null
    })
    const [optimisticData, setOptimisticData] = useState<PollData | null>(null)
    const [voteFailed, setVoteFailed] = useState(false)
    // The stored vote is only read after mount. Hold the poll hidden until then so
    // returning voters don't see the vote buttons flash before their results
    const [ready, setReady] = useState(false)
    useEffect(() => setReady(true), [])
    const utils = api.useUtils()

    const hasVoteExpired = voteData.timestamp && Date.now() - voteData.timestamp > WEEK_IN_MS
    const canVote = !voteData.hasVoted || hasVoteExpired

    useEffect(() => {
        if (hasVoteExpired) {
            setVoteData({ hasVoted: false, timestamp: null })
        }
    }, [hasVoteExpired, setVoteData])

    const { data: serverData, isError } = api.poll.getCoolPoll.useQuery(undefined, {
        initialData: initialData ?? undefined
    })

    const { mutate: vote } = api.poll.coolVote.useMutation({
        onSuccess: () => void utils.poll.getCoolPoll.invalidate(),
        // The vote never landed: take it back off the count and let them vote again
        onError: () => {
            setOptimisticData(null)
            setVoteData({ hasVoted: false, timestamp: null })
            setVoteFailed(true)
        }
    })

    const pollData = optimisticData || serverData

    // No count yet (the server could not read it and the browser is asking), or none at all.
    // The box the answers would be in is still drawn, with the reason in it.
    if (!pollData) {
        return (
            <div className={BOX}>
                <div className="flex items-end h-32 sm:h-40 px-4 pb-3 sm:px-5 sm:pb-4 border border-border rounded-sm">
                    <p className={NOTE} role="status">
                        {isError ? (
                            <Persona alen="can't reach the poll right now." ban="The poll is down. I'm still cool." />
                        ) : (
                            <Persona alen="counting the votes" ban="Counting." />
                        )}
                    </p>
                </div>
            </div>
        )
    }

    const totalVotes = pollData.positive + pollData.negative
    const positivePercentage = totalVotes > 0 ? (pollData.positive / totalVotes) * 100 : 50
    const negativePercentage = totalVotes > 0 ? (pollData.negative / totalVotes) * 100 : 50

    const handleVote = (option: 'positive' | 'negative') => {
        if (!canVote) return
        setVoteFailed(false)
        setOptimisticData({
            positive: pollData.positive + (option === 'positive' ? 1 : 0),
            negative: pollData.negative + (option === 'negative' ? 1 : 0)
        })
        setVoteData({ hasVoted: true, timestamp: Date.now(), vote: option })
        vote({ option })
        posthog.capture('poll_vote', { poll: 'cool', vote: option === 'positive' ? 'yes' : 'no' })
    }

    /** What each of them makes of the count. Same numbers, two readings. */
    const getVerdict = (): { alen: string; ban: string } => {
        const isClose = Math.abs(positivePercentage - negativePercentage) < 5
        const yesLeads = positivePercentage > negativePercentage

        if (!voteData.vote) {
            return yesLeads
                ? { alen: 'the people have spoken.', ban: "Didn't need the poll." }
                : { alen: 'people are split.', ban: 'The poll is broken.' }
        }
        if (isClose) {
            return { alen: "it's close.", ban: "It's not close." }
        }
        if (voteData.vote === 'positive') {
            return yesLeads
                ? { alen: 'glad you think so.', ban: 'Correct.' }
                : { alen: "thanks. you're outnumbered tho.", ban: 'Correct. The poll is broken.' }
        }
        return yesLeads ? { alen: 'ok. noted.', ban: 'Wrong.' } : { alen: 'fair enough.', ban: 'The poll is broken.' }
    }
    const verdict = getVerdict()

    return (
        <div className={cn(BOX, !ready && 'invisible')}>
            {canVote ? (
                <>
                    <div className="grid grid-cols-2 border border-border rounded-sm divide-x divide-border">
                        <button
                            type="button"
                            onClick={() => handleVote('positive')}
                            className={cn(
                                ANSWER,
                                'text-accent hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground'
                            )}
                        >
                            <span className="text-display transition-[scale] duration-150 ease-out origin-bottom-left group-active:[scale:0.96]">
                                <Persona alen="yes" ban="Yes" />
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleVote('negative')}
                            className={cn(
                                ANSWER,
                                'text-foreground hover:bg-foreground hover:text-background active:bg-foreground active:text-background'
                            )}
                        >
                            <span className="text-display transition-[scale] duration-150 ease-out origin-bottom-left group-active:[scale:0.96]">
                                <Persona alen="no" ban="No" />
                            </span>
                        </button>
                    </div>
                    {voteFailed && (
                        <p className={cn(NOTE, 'mt-4')} role="status">
                            <Persona
                                alen="that vote didn't go through. try again."
                                ban="The poll dropped your vote. Vote again."
                            />
                        </p>
                    )}
                </>
            ) : (
                <div>
                    {/* The words and the shares sit above the bar, not on it: text laid over
                        a bar cannot stay readable across four palettes */}
                    <div className="flex items-baseline justify-between gap-4 mb-3">
                        <p className="flex items-baseline gap-2.5 sm:gap-3">
                            <span className="text-display text-3xl sm:text-5xl ban:text-5xl ban:sm:text-6xl text-accent">
                                <Persona alen="yes" ban="Yes" />
                            </span>
                            <span className="font-data text-lg sm:text-2xl tabular-nums">
                                {positivePercentage.toFixed(0)}%
                            </span>
                        </p>
                        <p className="flex items-baseline gap-2.5 sm:gap-3 text-muted-foreground">
                            <span className="font-data text-lg sm:text-2xl tabular-nums">
                                {negativePercentage.toFixed(0)}%
                            </span>
                            <span className="text-display text-3xl sm:text-5xl ban:text-5xl ban:sm:text-6xl">
                                <Persona alen="no" ban="wrong" />
                            </span>
                        </p>
                    </div>

                    {/* One bar. The fill is "yes"; "no" is the track left showing. The fill is
                        already its full width and grows by scaling from the left, so the
                        browser lays nothing out again while it does, and it runs once. */}
                    <div
                        className="h-10 sm:h-12 bg-muted border border-border rounded-sm overflow-hidden"
                        role="img"
                        aria-label={`yes ${positivePercentage.toFixed(0)} percent, no ${negativePercentage.toFixed(0)} percent`}
                    >
                        <div className="toy-bar-fill h-full bg-accent" style={{ width: `${positivePercentage}%` }} />
                    </div>

                    <div className="flex justify-between gap-4 mt-2 mono-label text-muted-foreground">
                        <span>{pollData.positive}</span>
                        <span>
                            {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                        </span>
                        <span>{pollData.negative}</span>
                    </div>

                    <p className="text-display text-xl sm:text-2xl ban:text-3xl ban:sm:text-4xl mt-6" role="status">
                        <Persona alen={verdict.alen} ban={verdict.ban} />
                    </p>
                </div>
            )}
        </div>
    )
}
