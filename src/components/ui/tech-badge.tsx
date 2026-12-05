import { cn } from '@/lib/utils'

/**
 * How each stack slug in the CMS is written out. A slug with no entry here is
 * shown as it is, so a new technology never breaks a page.
 */
const TECH_NAMES: Record<string, string> = {
    typescript: 'TypeScript',
    javascript: 'JavaScript',
    react: 'React',
    next: 'Next.js',
    node: 'Node.js',
    vue: 'Vue',
    rust: 'Rust',
    python: 'Python',
    aws: 'AWS',
    gcp: 'GCP',
    langchain: 'LangChain',
    tensorflow: 'TensorFlow',
    mediapipe: 'MediaPipe',
    llm: 'LLM',
    valorant: 'Valorant',
    web: 'Web',
    discord: 'Discord',
    npm: 'npm',
    github: 'GitHub',
    overwatch: 'Overwatch',
    ai: 'AI',
    postgres: 'PostgreSQL',
    prisma: 'Prisma',
    mongodb: 'MongoDB',
    mariadb: 'MariaDB',
    frappe: 'Frappe',
    convex: 'Convex',
    tailwind: 'Tailwind',
    shadcn: 'shadcn/ui',
    scaleway: 'Scaleway',
    wasm: 'WASM',
    django: 'Django',
    fastapi: 'FastAPI',
    go: 'Go',
    mysql: 'MySQL',
    redis: 'Redis',
    dotnet: '.NET'
}

export function techName(slug: string): string {
    return TECH_NAMES[slug] ?? slug
}

/**
 * What a thing is made of, as one line of words in the data face. It used to
 * be a row of brand icons that lit up in their own colours; the page has one
 * colour, and a word says more than a logo does.
 */
export function TechLine({ technologies, className }: { technologies: string[]; className?: string }) {
    if (technologies.length === 0) return null
    return (
        <p className={cn('mono-label', className)}>
            {technologies.map((slug, index) => (
                // Each name keeps its dot, so a wrapped line never starts with one
                <span key={slug}>
                    <span className="whitespace-nowrap">
                        {techName(slug)}
                        {index < technologies.length - 1 && ' ·'}
                    </span>{' '}
                </span>
            ))}
        </p>
    )
}
