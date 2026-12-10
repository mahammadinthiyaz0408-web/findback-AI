import { useEffect, useRef, useState } from 'react'

/**
 * Tracks whether a referenced container is visible in the viewport so
 * offscreen 3D WebGL canvases can pause their continuous render loop.
 */
export function useInViewPause<T extends HTMLElement>(rootMargin = '120px') {
  const ref = useRef<T | null>(null)
  const [isInView, setIsInView] = useState(true)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) {
          setIsInView(entry.isIntersecting)
        }
      },
      { rootMargin, threshold: 0.01 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [rootMargin])

  return { ref, isInView }
}
