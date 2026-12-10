import type { ReactNode } from 'react'

interface DemoBadgeProps {
  label?: string
  variant?: 'cyan' | 'purple' | 'subtle'
  className?: string
  icon?: ReactNode
}

export function DemoBadge({
  label = 'Simulated Demo',
  variant = 'cyan',
  className = '',
  icon,
}: DemoBadgeProps) {
  const styles =
    variant === 'purple'
      ? 'border-violet-400/25 bg-violet-500/10 text-violet-200'
      : variant === 'subtle'
        ? 'border-slate-400/20 bg-slate-800/40 text-slate-300'
        : 'border-cyan-400/25 bg-cyan-500/10 text-cyan-200'

  const dotColor =
    variant === 'purple'
      ? 'bg-violet-400'
      : variant === 'subtle'
        ? 'bg-slate-400'
        : 'bg-cyan-400'

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-medium tracking-[0.12em] uppercase backdrop-blur-md ${styles} ${className}`}
    >
      {icon ?? (
        <span className="relative flex h-2 w-2">
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 motion-reduce:animate-none ${dotColor}`}
          />
          <span className={`relative inline-flex h-2 w-2 rounded-full ${dotColor}`} />
        </span>
      )}
      <span>{label}</span>
    </span>
  )
}
