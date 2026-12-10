import { useEffect, useRef, useState } from 'react'
import { animate, useInView } from 'framer-motion'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'

interface AnimatedCounterProps {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  duration?: number
  className?: string
  triggerImmediate?: boolean
}

export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 1.1,
  className = '',
  triggerImmediate = false,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const reducedMotion = useReducedMotionPref()
  const [displayValue, setDisplayValue] = useState<number>(() =>
    reducedMotion ? value : 0,
  )

  const shouldAnimate = triggerImmediate || inView

  useEffect(() => {
    if (reducedMotion) {
      return
    }
    if (!shouldAnimate) return

    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest)
      },
    })

    return () => controls.stop()
  }, [value, duration, shouldAnimate, reducedMotion])

  const shownValue = reducedMotion ? value : displayValue

  return (
    <span ref={ref} className={className}>
      {prefix}
      {shownValue.toFixed(decimals)}
      {suffix}
    </span>
  )
}
