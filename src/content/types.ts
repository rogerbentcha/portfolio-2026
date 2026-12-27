export interface TimelineEntry {
  title: string
  period: string
  subtitle: string
}

export interface ContactLink {
  label: string
  href: string
  text: string
}

export interface Project {
  id: string
  name: string
  description: string
  stack: readonly string[]
  href: string
  openSource: boolean
  video?: string
}

/** Copy with names lifted into `ink`: a string is plain text, an object is a mention. */
export type RichText = readonly (string | { name: string; href?: string })[]

export interface StackRow {
  term: string
  items: readonly string[]
}

interface Profile {
  firstName: string
  lastName: string
  role: string
  intro: string
  location: string
  /** Two-tone headline: `dim` segments of the second line take `ink-dim`. */
  headline: { first: string; second: readonly { text: string; dim?: boolean }[] }
  /** Three short paragraphs at most. */
  about: readonly RichText[]
}

export interface Portfolio {
  profile: Profile
  stack: readonly StackRow[]
  experience: readonly TimelineEntry[]
  projects: readonly Project[]
  education: readonly TimelineEntry[]
  contact: {
    links: readonly ContactLink[]
  }
}
