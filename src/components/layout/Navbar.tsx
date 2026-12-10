import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import type { NotificationDto } from '../../api/client'
import { formatDisplayDateTime } from '../../utils/timeFormat'
import type { InspectTarget } from '../modals/ReportIntakeOverlay'
import { GlowButton } from '../ui/GlowButton'

interface NavbarProps {
  onOpenReport: (mode: 'lost' | 'found') => void
  onInspectReport: (target: InspectTarget) => void
  notifications: NotificationDto[]
  unreadCount: number
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
}

const NAV_LINKS = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'AI Agents', href: '#agent-network' },
  { label: 'Registry', href: '#registry' },
  { label: 'Capabilities', href: '#features' },
  { label: 'Verification', href: '#verification' },
]

export function Navbar({
  onOpenReport,
  onInspectReport,
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null)
  const alertsWrapperRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (alertsOpen) setAlertsOpen(false)
        if (mobileOpen) {
          setMobileOpen(false)
          mobileToggleRef.current?.focus()
        }
      }
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (
        alertsOpen &&
        alertsWrapperRef.current &&
        !alertsWrapperRef.current.contains(e.target as Node)
      ) {
        setAlertsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKey)
    window.addEventListener('mousedown', handleClickOutside)
    return () => {
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('mousedown', handleClickOutside)
    }
  }, [alertsOpen, mobileOpen])

  const handleOpenNotification = (notif: NotificationDto) => {
    if (!notif.read) {
      onMarkRead(notif.id)
    }
    setAlertsOpen(false)
    onInspectReport({
      id: notif.reportId,
      type: 'lost',
      matchId: notif.matchId,
    })
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled
          ? 'border-b border-slate-400/12 bg-[#02040a]/85 py-3 backdrop-blur-xl'
          : 'bg-transparent py-4 sm:py-5'
        }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Brand Emblem */}
        <a
          href="#top"
          className="group flex items-center gap-3 focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-slate-950/90 shadow-[0_0_24px_-6px_rgba(34,211,238,0.5)] transition-transform duration-300 group-hover:scale-105">
            <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
              <circle cx="16" cy="16" r="8.5" stroke="#22d3ee" strokeWidth="2.1" />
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
        <nav aria-label="Primary Navigation" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="group relative py-1 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {link.label}
              <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-cyan-400 to-violet-400 transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        {/* Actions + Notification Center */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* In-App Match Notification Bell */}
          <div ref={alertsWrapperRef} className="relative">
            <button
              type="button"
              onClick={() => setAlertsOpen((prev) => !prev)}
              aria-expanded={alertsOpen}
              aria-haspopup="dialog"
              aria-label={`Match notifications (${unreadCount} unread)`}
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-400/20 bg-slate-900/75 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Bell className="h-4 w-4 text-cyan-300" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-400 px-1 font-mono text-[10px] font-bold text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.8)]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {alertsOpen && (
                <motion.div
                  role="dialog"
                  aria-label="In-app match notifications"
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-2.5 w-[min(90vw,360px)] overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#050b18]/95 shadow-2xl backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between border-b border-slate-400/12 px-4 py-3">
                    <span className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                      Match Alerts ({unreadCount})
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        <CheckCheck className="h-3 w-3" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 divide-y divide-slate-400/10 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-center text-xs text-slate-400">
                        No alerts yet. Submit a Lost or Found report to receive
                        live SQLite match notifications.
                      </p>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.id}
                          className={`p-3.5 transition-colors ${notif.read ? 'opacity-75' : 'bg-cyan-500/[0.06]'
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenNotification(notif)}
                              className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                            >
                              <div className="flex items-center gap-1.5">
                                {notif.kind === 'verification_passed' ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                                ) : (
                                  <span
                                    className={`h-2 w-2 shrink-0 rounded-full ${notif.read ? 'bg-slate-500' : 'bg-cyan-400'
                                      }`}
                                  />
                                )}
                                <p className="truncate font-display text-xs font-semibold text-white">
                                  {notif.title}
                                </p>
                              </div>
                              <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300">
                                {notif.message}
                              </p>
                              <p className="mt-1 font-mono text-[10px] text-slate-400">
                                {formatDisplayDateTime(notif.createdAt)} · Click to inspect
                              </p>
                            </button>
                            {!notif.read && (
                              <button
                                type="button"
                                onClick={() => onMarkRead(notif.id)}
                                aria-label="Mark notification read"
                                className="shrink-0 cursor-pointer rounded px-1.5 py-0.5 font-mono text-[9px] text-cyan-300 hover:bg-cyan-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                              >
                                Read
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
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
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-400/20 bg-slate-900/70 text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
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
              <nav aria-label="Mobile Navigation" className="flex flex-col gap-2">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-slate-200 transition-colors hover:bg-white/[0.04] hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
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
