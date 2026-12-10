import { useRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'

interface GlowButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'md' | 'lg'
  icon?: ReactNode
  children: ReactNode
}

export function GlowButton({
  variant = 'primary',
  size = 'lg',
  icon,
  children,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...props
}: GlowButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const reducedMotion = useReducedMotionPref()

  const magX = useMotionValue(0)
  const magY = useMotionValue(0)
  const smoothX = useSpring(magX, { stiffness: 320, damping: 22 })
  const smoothY = useSpring(magY, { stiffness: 320, damping: 22 })

  const handleMouseMove = (event: MouseEvent<HTMLButtonElement>) => {
    if (!reducedMotion && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      const offsetX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
      const offsetY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)
      magX.set(Math.max(-1, Math.min(1, offsetX)) * 4.5)
      magY.set(Math.max(-1, Math.min(1, offsetY)) * 3.5)
    }
    onMouseMove?.(event)
  }

  const handleMouseLeave = (event: MouseEvent<HTMLButtonElement>) => {
    magX.set(0)
    magY.set(0)
    onMouseLeave?.(event)
  }

  const sizeClasses =
    size === 'md'
      ? 'px-4 py-2.5 text-sm rounded-xl'
      : 'px-6 py-3.5 text-sm sm:text-base rounded-2xl'

  const variantClasses =
    variant === 'primary'
      ? 'bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-500 text-slate-950 font-semibold shadow-[0_0_30px_-4px_rgba(34,211,238,0.55)] hover:shadow-[0_0_44px_-2px_rgba(34,211,238,0.85)] border border-cyan-300/45'
      : variant === 'secondary'
        ? 'animated-gradient-border bg-slate-900/75 text-slate-100 font-medium border border-violet-400/35 shadow-[0_0_28px_-8px_rgba(139,92,246,0.5)] hover:bg-slate-900/90 hover:shadow-[0_0_38px_-4px_rgba(139,92,246,0.7)] backdrop-blur-xl'
        : 'bg-white/[0.03] text-slate-200 font-medium border border-slate-400/20 hover:border-cyan-400/45 hover:bg-white/[0.06] backdrop-blur-md'

  return (
    <motion.button
      ref={buttonRef}
      style={reducedMotion ? undefined : { x: smoothX, y: smoothY }}
      whileHover={reducedMotion ? undefined : { scale: 1.02 }}
      whileTap={reducedMotion ? undefined : { scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group relative inline-flex cursor-pointer items-center justify-center gap-2.5 overflow-hidden transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#02040a] disabled:cursor-not-allowed disabled:opacity-50 ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {/* Subtle specular sweep across button on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center gap-2.5">
        {icon}
        <span>{children}</span>
      </span>
    </motion.button>
  )
}
