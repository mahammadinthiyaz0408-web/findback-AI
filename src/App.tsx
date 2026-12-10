import { useCallback, useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { BellRing, X } from 'lucide-react'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationDto,
} from './api/client'
import { InteractiveForensicBackdrop } from './components/background/InteractiveForensicBackdrop'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import {
  ReportIntakeOverlay,
  type InspectTarget,
} from './components/modals/ReportIntakeOverlay'
import { AgentNetworkSection } from './components/sections/AgentNetworkSection'
import { FeatureShowcaseSection } from './components/sections/FeatureShowcaseSection'
import { HeroSection } from './components/sections/HeroSection'
import { HowItWorksSection } from './components/sections/HowItWorksSection'
import { RegistryDashboardSection } from './components/sections/RegistryDashboardSection'
import { VerificationSection } from './components/sections/VerificationSection'

export function App() {
  const [reportOverlay, setReportOverlay] = useState<{
    open: boolean
    mode: 'lost' | 'found'
    inspectTarget: InspectTarget | null
  }>({ open: false, mode: 'lost', inspectTarget: null })

  const [refreshKey, setRefreshKey] = useState(0)
  const [notifications, setNotifications] = useState<NotificationDto[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [toastAlert, setToastAlert] = useState<NotificationDto | null>(null)

  const refreshNotifications = useCallback(async (showLatestIfUnread = false) => {
    try {
      const data = await fetchNotifications()
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
      if (showLatestIfUnread) {
        const latestUnread = data.notifications.find((n) => !n.read)
        if (latestUnread) {
          setToastAlert(latestUnread)
        }
      }
    } catch {
      // Backend optional during pure static UI preview
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshNotifications(false)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [refreshNotifications])

  const handleOpenReport = (mode: 'lost' | 'found') => {
    setReportOverlay({ open: true, mode, inspectTarget: null })
  }

  const handleInspectReport = (target: InspectTarget) => {
    setReportOverlay({
      open: true,
      mode: target.type,
      inspectTarget: target,
    })
  }

  const handleActivityUpdated = () => {
    setRefreshKey((k) => k + 1)
    void refreshNotifications(true)
  }

  const handleMarkRead = async (id: string) => {
    try {
      const res = await markNotificationRead(id)
      setUnreadCount(res.unreadCount)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
      )
      if (toastAlert?.id === id) setToastAlert(null)
    } catch {
      // Ignore transient error
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead()
      setUnreadCount(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      setToastAlert(null)
    } catch {
      // Ignore transient error
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#02040a] text-slate-100">
        <InteractiveForensicBackdrop />

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-lg focus:bg-cyan-400 focus:px-4 focus:py-2 focus:font-semibold focus:text-slate-950"
        >
          Skip to main content
        </a>

        <Navbar
          onOpenReport={handleOpenReport}
          onInspectReport={handleInspectReport}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
        />

        {/* In-App Match Toast Banner */}
        {toastAlert && (
          <div
            role="status"
            aria-live="polite"
            className="fixed right-4 bottom-4 z-40 max-w-sm rounded-2xl border border-cyan-400/40 bg-[#050b18]/95 p-4 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-xs font-semibold text-white">
                  {toastAlert.title}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-300">
                  {toastAlert.message}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void handleMarkRead(toastAlert.id)
                    handleInspectReport({
                      id: toastAlert.reportId,
                      type: 'lost',
                      matchId: toastAlert.matchId,
                    })
                  }}
                  className="mt-2 cursor-pointer font-mono text-[10px] font-semibold text-cyan-300 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  Inspect Match &amp; Verify -&gt;
                </button>
              </div>
              <button
                type="button"
                onClick={() => setToastAlert(null)}
                aria-label="Dismiss notification banner"
                className="cursor-pointer rounded p-1 text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main id="main-content" className="relative z-10">
          <HeroSection onOpenReport={handleOpenReport} />
          <HowItWorksSection />
          <AgentNetworkSection />
          <RegistryDashboardSection
            refreshKey={refreshKey}
            onOpenReport={handleOpenReport}
            onInspectReport={handleInspectReport}
          />
          <FeatureShowcaseSection />
          <VerificationSection />
        </main>

        <div className="relative z-10">
          <Footer onOpenReport={handleOpenReport} />
        </div>

        <ReportIntakeOverlay
          isOpen={reportOverlay.open}
          initialMode={reportOverlay.mode}
          inspectTarget={reportOverlay.inspectTarget}
          onClose={() =>
            setReportOverlay((prev) => ({
              ...prev,
              open: false,
              inspectTarget: null,
            }))
          }
          onActivityUpdated={handleActivityUpdated}
        />
      </div>
    </MotionConfig>
  )
}

export default App
