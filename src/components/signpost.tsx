import { useRef, type CSSProperties, type ReactNode } from 'react'
import type { Portfolio, RichText as RichTextData, StackRow } from '@/content/types'
import { useI18n } from '@/i18n'
import { REVEAL, useOnceInView } from '@/lib/hooks'

const delayStyle = (delay: number): CSSProperties => ({ transitionDelay: `${delay}ms` })

/** LineReveal: one line sliding up out of its own mask. */
export function RevealLine({
  delay = 0,
  className = '',
  children,
}: {
  delay?: number
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useOnceInView(ref)
  return (
    <span ref={ref} className={`sp-reveal ${className}`} data-state={shown ? 'in' : 'out'}>
      <span className="sp-reveal__inner" style={delayStyle(delay)}>
        {children}
      </span>
    </span>
  )
}

/** Block entrance: a short rise and fade, played once when the block first shows. */
export function RevealBlock({
  delay = 0,
  className = '',
  as: Tag = 'div',
  id,
  children,
}: {
  delay?: number
  className?: string
  as?: 'div' | 'section' | 'footer' | 'header'
  id?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useOnceInView(ref)
  return (
    <Tag
      ref={ref}
      id={id}
      className={`app-reveal-block ${className}`}
      data-state={shown ? 'in' : 'out'}
      style={delayStyle(delay)}
    >
      {children}
    </Tag>
  )
}

/** Headline: two-tone, connective words of the second line in `ink-dim`. */
export function Headline({ headline }: { headline: Portfolio['profile']['headline'] }) {
  return (
    <h1 className="sp-headline headline">
      <RevealLine delay={REVEAL.start} className="sp-headline__line">
        {headline.first}
      </RevealLine>
      <RevealLine delay={REVEAL.start + REVEAL.line} className="sp-headline__line">
        {headline.second.map((part) =>
          part.dim ? (
            <span key={part.text} className="sp-headline__dim">
              {part.text}
            </span>
          ) : (
            part.text
          ),
        )}
      </RevealLine>
    </h1>
  )
}

const isExternal = (href: string) => /^https?:\/\//.test(href)

/** Mention: a name lifted into `ink`; a link when it has somewhere to go. */
export function Mention({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return <span className="app-name">{children}</span>
  return (
    <a
      className="sp-mention"
      href={href}
      target={isExternal(href) ? '_blank' : undefined}
      rel={isExternal(href) ? 'noopener' : undefined}
    >
      {children}
    </a>
  )
}

export function RichText({ text }: { text: RichTextData }) {
  return text.map((part, index) =>
    typeof part === 'string' ? (
      part
    ) : (
      <Mention key={index} href={part.href}>
        {part.name}
      </Mention>
    ),
  )
}

/** StackList: term / definition rows, each item in a grey badge. */
export function StackList({ rows, size = 'body' }: { rows: readonly StackRow[]; size?: string }) {
  return (
    <dl className={`sp-stack ${size}`}>
      {rows.map((row) => (
        <div key={row.term} className="sp-stack__row">
          <dt className="sp-stack__term">{row.term}</dt>
          <dd className="sp-stack__def app-tags">
            {row.items.map((item) => (
              <span key={item} className="app-tag">
                {item}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Official filled marks from simple-icons (LinkedIn's "in" mark), in `currentColor`.
 * Each viewBox is the mark's smallest enclosing circle (measured on its outline), so every
 * glyph is centred in and touches the same 24px circle: equal optical size.
 */
const SOCIAL_ICONS: Record<string, { viewBox: string; path: string }> = {
  X: {
    viewBox: '-4.78 -4.782 33.564 33.564',
    path: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z',
  },
  LinkedIn: {
    viewBox: '-4.247 -4.245 32.49 32.49',
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  GitHub: {
    viewBox: '-0.004 0.293 24.007 24.007',
    path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
}

/** Contact as IconButtons: X, LinkedIn, GitHub. */
export function SocialLinks() {
  const { links } = useI18n().content.contact
  return (
    <ul className="app-social">
      {links.map((link) => (
        <li key={link.label}>
          <a
            className="sp-icon-btn"
            href={link.href}
            aria-label={link.label}
            title={link.label}
            target={isExternal(link.href) ? '_blank' : undefined}
            rel={isExternal(link.href) ? 'noopener' : undefined}
          >
            <svg viewBox={SOCIAL_ICONS[link.label]?.viewBox} fill="currentColor" aria-hidden="true">
              <path d={SOCIAL_ICONS[link.label]?.path} />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}

export function SectionLabel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="label app-section-label">
      {children}
    </h2>
  )
}
