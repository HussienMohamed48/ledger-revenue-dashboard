import { useEffect, useRef, useState } from 'react'

/**
 * Tracks an element's rendered width so charts can be drawn at their real size
 * instead of being scaled down from a fixed viewBox (which shrinks their labels).
 */
export function useElementWidth<T extends HTMLElement>(initial = 720): [React.RefObject<T>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(initial)

  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width
      if (next && next > 0) setWidth(Math.round(next))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, width]
}
