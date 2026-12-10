import { useRef, type MouseEvent, type ReactNode } from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'framer-motion'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'

interface GlassCardProps {
  children: ReactNode
  className?: string
  contentClassName?: string
  accent?: 'cyan' | 'blue' | 'purple'
  interactive?: boolean
  tilt?: boolean
  animatedBorder?: boolean
}

export function GlassCard({
  children,
  className = '',
  contentClassName = 'h-full',
  accent = 'cyan',
  interactive = true,
  tilt = true,
  animatedBorder = false,
}: GlassCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotionPref()

  const spotX = useMotionValue(50)
  const spotY = useMotionValue(50)
  const spotOpacity = useMotionValue(0)
  const tiltX = useMotionValue(0)
  const tiltY = useMotionValue(0)

  const smoothTiltX = useSpring(tiltX, { stiffness: 260, damping: 24 })
  const smoothTiltY = useSpring(tiltY, { stiffness: 260, damping: 24 })
  const smoothSpotOpacity = useSpring(spotOpacity, { stiffness: 220, damping: 26 })

  const glowColor =
    accent === 'purple'
      ? 'rgba(139, 92, 246, 0.18)'
      : accent === 'blue'
        ? 'rgba(59, 130, 246, 0.18)'
        : 'rgba(34, 211, 238, 0.18)'

  const spotlightBackground = useMotionTemplate`radial-gradient(380px circle at ${spotX}% ${spotY}%, ${glowColor}, transparent 72%)`

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !interactive || !cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const relX = (event.clientX - rect.left) / rect.width
    const relY = (event.clientY - rect.top) / rect.height

    spotX.set(relX * 100)
    spotY.set(relY * 100)
    spotOpacity.set(1)

    if (tilt) {
      tiltX.set((0.5 - relY) * 5)
      tiltY.set((relX - 0.5) * 6)
    }
  }

  const handleMouseLeave = () => {
    spotOpacity.set(0)
    tiltX.set(0)
    tiltY.set(0)
  }

  const enableTilt = interactive && tilt && !reducedMotion

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        enableTilt
          ? {
              transformPerspective: 1100,
              rotateX: smoothTiltX,
              rotateY: smoothTiltY,
            }
          : undefined
      }
      className={`glass-panel relative overflow-hidden rounded-2xl ${
        interactive ? 'glass-panel-interactive' : ''
      } ${animatedBorder ? 'animated-gradient-border' : ''} ${className}`}
    >
      {/* Subtle top-edge inner glass reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />

      {interactive && !reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: smoothSpotOpacity,
            background: spotlightBackground,
          }}
        />
      )}
      <div className={`relative z-10 ${contentClassName}`}>{children}</div>
    </motion.div>
  )
}
