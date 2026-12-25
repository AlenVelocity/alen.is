/**
 * What the catch-all page (alen.is/<anything that isn't a page>) answers.
 * People will make alen.is/<insult> and screenshot it, so no line here may
 * agree with the address. Alen dodges; Ban is shadier but doesn't agree
 * either. One pair per address, picked by hashing it (see lib/slug.ts).
 */
export const UNCONFIRMED: { alen: string; ban: string }[] = [
    { alen: 'unconfirmed.', ban: 'Noted.' },
    { alen: 'who told you that?', ban: "That's classified." },
    { alen: 'says who?', ban: 'Filed under rumours.' },
    { alen: 'citation needed.', ban: 'Redacted.' },
    { alen: "i'll get back to you.", ban: "He won't." },
    { alen: 'pending review.', ban: 'Under investigation.' },
    { alen: "that's a rumour.", ban: 'I started it.' },
    { alen: 'no comment.', ban: 'Ask me off the record.' },
    { alen: "can't say.", ban: "He can't. I won't." },
    { alen: 'ask me tomorrow.', ban: 'Ask me never.' }
]

/** For addresses that can't be shown: too long, odd characters, or blocked */
export const ILLEGIBLE = { alen: "can't read that one.", ban: 'Illegible.' }

/** Real pages to send people on to. Two are picked per address. */
export const ONWARD = ['cool', 'human', 'building', 'listening', 'playing', 'thinking', 'evil']

/** The share text for every one of these pages. Never the address. */
export const UNCONFIRMED_SHARE = { title: 'Alen is …?', description: 'unconfirmed.' }
