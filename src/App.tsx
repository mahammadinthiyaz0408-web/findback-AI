import { useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { InteractiveForensicBackdrop } from './components/background/InteractiveForensicBackdrop'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { HeroSection } from './components/sections/HeroSection'
import { HowItWorksSection } from './components/sections/HowItWorksSection'
import { AgentNetworkSection } from './components/sections/AgentNetworkSection'
import { FeatureShowcaseSection } from './components/sections/FeatureShowcaseSection'
import { VerificationSection } from './components/sections/VerificationSection'
import { ReportIntakeOverlay } from './components/modals/ReportIntakeOverlay'

export function App() {
  const [reportOverlay, setReportOverlay] = useState<{
    open: boolean
    mode: 'lost' | 'found'
  }>({ open: false, mode: 'lost' })

  const handleOpenReport = (mode: 'lost' | 'found') => {
    setReportOverlay({ open: true, mode })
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

        <Navbar onOpenReport={handleOpenReport} />

        <main id="main-content" className="relative z-10">
          <HeroSection onOpenReport={handleOpenReport} />
          <HowItWorksSection />
          <AgentNetworkSection />
          <FeatureShowcaseSection />
          <VerificationSection />
        </main>

        <div className="relative z-10">
          <Footer onOpenReport={handleOpenReport} />
        </div>

        <ReportIntakeOverlay
          isOpen={reportOverlay.open}
          initialMode={reportOverlay.mode}
          onClose={() => setReportOverlay((prev) => ({ ...prev, open: false }))}
        />
      </div>
    </MotionConfig>
  )
}

export default App
