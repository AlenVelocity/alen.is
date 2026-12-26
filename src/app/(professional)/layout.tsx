import { Metadata } from 'next'

export const metadata: Metadata = {
    description: 'Human*. Builds cool stuff.'
}

export default function ProfessionalLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>
}
