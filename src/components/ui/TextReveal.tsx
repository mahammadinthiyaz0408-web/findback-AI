import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'

interface TextRevealProps {
  children: ReactNode
  delay?: number
  className?: string
  immediate?: boolean
}

export function TextReveal({
  children,
  delay = 0,
  className = '',
  immediate = false,
}: TextRevealProps) {
  const reducedMotion = useReducedMotionPref()

  if (reducedMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={immediate ? { y: '0%', opacity: 1 } : undefined}
        whileInView={immediate ? undefined : { y: '0%', opacity: 1 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{
          duration: 0.72,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </motion.div>
    </div>
  )
}
