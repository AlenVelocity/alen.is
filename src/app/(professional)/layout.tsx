import { Metadata } from 'next'

export const metadata: Metadata = {
    title: {
        default: '',
        template: '%s | Alen.is'
    },
    description: 'Human*. Builds cool stuff.'
}

export default function ProfessionalLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
