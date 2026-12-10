import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, Search, Sparkles, X } from 'lucide-react'
import { DemoBadge } from '../ui/DemoBadge'
import { GlowButton } from '../ui/GlowButton'

interface NavbarProps {
  onOpenReport: (mode: 'lost' | 'found') => void
}

const NAV_LINKS = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'AI Agents', href: '#agent-network' },
  { label: 'Capabilities', href: '#features' },
  { label: 'Verification', href: '#verification' },
]

export function Navbar({ onOpenReport }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-slate-400/12 bg-[#02040a]/82 py-3 backdrop-blur-xl'
          : 'bg-transparent py-4 sm:py-5'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Brand Emblem */}
        <a
          href="#top"
          className="group flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:rounded-lg"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-slate-950/90 shadow-[0_0_24px_-6px_rgba(34,211,238,0.5)] transition-transform duration-300 group-hover:scale-105">
            <svg
              viewBox="0 0 36 36"
              className="h-6 w-6"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="16"
                cy="16"
                r="8.5"
                stroke="#22d3ee"
                strokeWidth="2.1"
              />
              <circle
                cx="16"
                cy="16"
                r="4.2"
                stroke="#8b5cf6"
                strokeWidth="1.5"
                strokeDasharray="3 2.5"
              />
              <path
                d="M22.2 22.2L28.5 28.5"
                stroke="#3b82f6"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                FindBack<span className="text-cyan-400"> AI</span>
              </span>
              <span className="rounded-md border border-blue-400/30 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-300">
                2.0
              </span>
            </div>
            <span className="hidden font-mono text-[10px] tracking-[0.16em] text-slate-400 uppercase sm:block">
              Autonomous Detective
            </span>
          </div>
        </a>

        {/* Desktop Links */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="group relative py-1 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:rounded"
            >
              {link.label}
              <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-cyan-400 to-violet-400 transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <DemoBadge label="Demo Mode" variant="subtle" />
          <GlowButton
            variant="ghost"
            size="md"
            icon={<Sparkles className="h-4 w-4 text-violet-300" />}
            onClick={() => onOpenReport('found')}
          >
            Found Item
          </GlowButton>
          <GlowButton
            variant="primary"
            size="md"
            icon={<Search className="h-4 w-4" />}
            onClick={() => onOpenReport('lost')}
          >
            Report Lost
          </GlowButton>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/20 bg-slate-900/70 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/40 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-b border-slate-400/15 bg-[#030712]/95 backdrop-blur-2xl lg:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6">
              <div className="flex items-center justify-between">
                <DemoBadge label="Simulated Demo Mode" variant="cyan" />
              </div>
              <nav className="flex flex-col gap-2">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-slate-200 transition-colors hover:bg-white/[0.04] hover:text-cyan-300"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                <GlowButton
                  variant="primary"
                  size="md"
                  icon={<Search className="h-4 w-4" />}
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenReport('lost')
                  }}
                >
                  Report Lost Item
                </GlowButton>
                <GlowButton
                  variant="secondary"
                  size="md"
                  icon={<Sparkles className="h-4 w-4 text-violet-300" />}
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenReport('found')
                  }}
                >
                  Report Found Item
                </GlowButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
