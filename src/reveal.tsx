import { useEffect, useRef, useState, type ReactNode } from 'react'

interface RevealProps {
  /** Milliseconds before the entrance starts. */
  delay: number
  children: ReactNode
}

/** `in` once the element has entered the viewport; never flips back, so entrances play once. */
function useReveal<T extends Element>() {
  const ref = useRef<T>(null)
  const [state, setState] = useState<'in' | 'out'>('out')
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setState('in')
        observer.disconnect()
      },
      { threshold: 0.1 },
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return { ref, 'data-state': state }
}

/** One line sliding up out of its own mask. */
export function RevealLine({ delay, children }: RevealProps) {
  return (
    <span className="sp-reveal" {...useReveal<HTMLSpanElement>()}>
      <span className="sp-reveal__inner" style={{ transitionDelay: `${delay}ms` }}>
        {children}
      </span>
    </span>
  )
}

/** A block entering with a short rise and fade. */
export function RevealBlock({ delay, children }: RevealProps) {
  return (
    <section
      className="app-reveal-block"
      style={{ transitionDelay: `${delay}ms` }}
      {...useReveal<HTMLElement>()}
    >
      {children}
    </section>
  )
}
