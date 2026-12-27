import { useEffect, useState, type RefObject } from 'react'

/** Signpost entrance rhythm: lines from 460ms, +65ms each; blocks +80ms each. */
export const REVEAL = { start: 460, line: 65, block: 80 } as const

/** True once the element has entered the viewport; never flips back, so entrances play once. */
export function useOnceInView(ref: RefObject<Element | null>) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setInView(true)
        observer.disconnect()
      },
      { threshold: 0.1 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return inView
}
