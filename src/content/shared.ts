import type { ContactLink } from './types'

/** Language-independent data shared by every locale. */
export const identity = { firstName: 'Roger', lastName: 'BENTCHA' } as const

export const links = {
  ferry: 'https://ferryd.dev',
} as const

export const contactLinks: readonly ContactLink[] = [
  { label: 'X', href: 'https://x.com/RBentcha', text: 'x.com/RBentcha' },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/roger-bentcha',
    text: 'linkedin.com/in/roger-bentcha',
  },
  { label: 'GitHub', href: 'https://github.com/Carter2307', text: 'github.com/Carter2307' },
]

export const stackItems = {
  front: ['React', 'TypeScript'],
  back: ['Node.js', 'NestJS', 'SQL', 'NoSQL'],
  cloud: ['AWS', 'GCP', 'Docker', 'GitHub Actions'],
  ai: ['Claude Code', 'MCP', 'RAG'],
} as const
