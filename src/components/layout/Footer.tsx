import { ShieldCheck, Sparkles } from 'lucide-react'
import { DemoBadge } from '../ui/DemoBadge'

interface FooterProps {
  onOpenReport: (mode: 'lost' | 'found') => void
}

export function Footer({ onOpenReport }: FooterProps) {
  return (
    <footer className="relative border-t border-slate-400/12 bg-[#02040a] pt-16 pb-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand + Demo Disclosure */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-slate-950">
                <Sparkles className="h-4 w-4 text-cyan-400" />
              </div>
              <div>
                <p className="font-display text-lg font-bold tracking-tight text-white">
                  FindBack AI <span className="text-cyan-400">2.0</span>
                </p>
                <p className="font-mono text-[10px] tracking-[0.16em] text-slate-400 uppercase">
                  The Autonomous Lost &amp; Found Detective
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Multi-agent intelligence matching lost and found items across images,
              natural descriptions, locations, and timestamps—protecting owner and
              finder privacy through blind verification.
            </p>

            <div className="mt-5 rounded-xl border border-cyan-400/20 bg-cyan-500/[0.04] p-3.5">
              <div className="flex items-center gap-2">
                <DemoBadge label="Hackathon Phase 1 · Simulated Demo" />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                All item listings, match confidence telemetry, agent logs, and
                ownership verification checks displayed in Phase 1 are simulated
                frontend demo data with zero external API keys or live user data.
              </p>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="font-mono text-xs font-semibold tracking-[0.14em] text-slate-200 uppercase">
                Architecture
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li>
                  <a href="#how-it-works" className="transition-colors hover:text-cyan-300">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#agent-network" className="transition-colors hover:text-cyan-300">
                    AI Agent Network
                  </a>
                </li>
                <li>
                  <a href="#features" className="transition-colors hover:text-cyan-300">
                    Core Capabilities
                  </a>
                </li>
                <li>
                  <a href="#verification" className="transition-colors hover:text-cyan-300">
                    Blind Verification
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold tracking-[0.14em] text-slate-200 uppercase">
                Try Demo Flow
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenReport('lost')}
                    className="cursor-pointer text-left transition-colors hover:text-cyan-300"
                  >
                    Report Lost Item (Demo)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenReport('found')}
                    className="cursor-pointer text-left transition-colors hover:text-violet-300"
                  >
                    Report Found Item (Demo)
                  </button>
                </li>
                <li>
                  <a href="#verification" className="transition-colors hover:text-cyan-300">
                    Test Challenge Lock
                  </a>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="font-mono text-xs font-semibold tracking-[0.14em] text-slate-200 uppercase">
                Trust &amp; Accessibility
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li className="flex items-center gap-2 text-slate-300">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span>Zero-Leak Redaction</span>
                </li>
                <li>Reduced-Motion Aware</li>
                <li>WebGL + SVG Fallback</li>
                <li>Client-Only Phase 1</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-400/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} FindBack AI 2.0 Hackathon Prototype. Built with
            React, TypeScript, Tailwind CSS, Three.js, GSAP &amp; Framer Motion.
          </p>
          <p className="font-mono text-[11px] text-slate-500">
            STATUS: PHASE_1_FRONTEND_DEMO
          </p>
        </div>
      </div>
    </footer>
  )
}
