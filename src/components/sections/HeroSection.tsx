import { lazy, Suspense, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Cpu,
  Layers,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { HERO_DEMO_SCAN, HERO_EVIDENCE_CARDS } from '../../data/demoData'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'
import { OrbitalGlassFallback } from '../three/OrbitalGlassFallback'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { DemoBadge } from '../ui/DemoBadge'
import { GlassCard } from '../ui/GlassCard'
import { GlowButton } from '../ui/GlowButton'
import { TextReveal } from '../ui/TextReveal'

const MagnifyingGlassCanvas = lazy(() => import('../three/MagnifyingGlassCanvas'))

gsap.registerPlugin(ScrollTrigger)

interface HeroSectionProps {
  onOpenReport: (mode: 'lost' | 'found') => void
}

export function HeroSection({ onOpenReport }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const orbitalBackdropRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotionPref()

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !orbitalBackdropRef.current) return

    const ctx = gsap.context(() => {
      gsap.to(orbitalBackdropRef.current, {
        y: 72,
        scale: 1.05,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.9,
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative min-h-screen overflow-hidden pt-24 pb-16 sm:pt-28 lg:flex lg:items-center lg:pt-24 lg:pb-20"
    >
      {/* Ambient gradient lighting orbs & orbital backdrop */}
      <div
        ref={orbitalBackdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-36 left-1/2 h-[540px] w-[540px] -translate-x-1/2 rounded-full bg-blue-600/15 blur-[130px]" />
        <div className="absolute top-1/4 right-[-8%] h-[420px] w-[420px] rounded-full bg-cyan-500/14 blur-[120px]" />
        <div className="absolute bottom-0 left-[-6%] h-[380px] w-[380px] rounded-full bg-violet-600/14 blur-[120px]" />

        <svg
          viewBox="0 0 1200 1200"
          className="absolute top-1/2 right-[-20%] h-[900px] w-[900px] -translate-y-1/2 opacity-22 lg:right-[-8%]"
          fill="none"
        >
          <circle
            cx="600"
            cy="600"
            r="480"
            stroke="#22d3ee"
            strokeOpacity="0.25"
            strokeWidth="1"
            strokeDasharray="4 10"
            className={reducedMotion ? '' : 'origin-center animate-orbit-slow'}
          />
          <circle
            cx="600"
            cy="600"
            r="375"
            stroke="#8b5cf6"
            strokeOpacity="0.24"
            strokeWidth="1"
            strokeDasharray="12 8"
            className={reducedMotion ? '' : 'origin-center animate-orbit-reverse'}
          />
        </svg>
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Column: Editorial Headline, CTAs & Capabilities Strip */}
        <div className="lg:col-span-6">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="flex flex-wrap items-center gap-3"
          >
            <DemoBadge label="FindBack AI 2.0 · Autonomous Detective" />
            <span className="font-mono text-xs text-slate-300">
              Node 24 · SQLite + Perceptual Matcher
            </span>
          </motion.div>

          <h1 className="mt-6 font-display text-4xl leading-[1.04] font-bold tracking-tight text-white sm:text-6xl xl:text-[66px]">
            <TextReveal immediate delay={0.05}>
              <span>Lost Something?</span>
            </TextReveal>
            <TextReveal immediate delay={0.16}>
              <span className="text-gradient-signal">Let AI Find It.</span>
            </TextReveal>
          </h1>

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            An autonomous multi-agent detective that correlates lost and found
            reports across{' '}
            <span className="text-cyan-300">
              images, descriptions, locations, and timestamps
            </span>
            —verifying true ownership before coordinating a safe recovery.
          </motion.p>

          {/* Primary Action Buttons */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center"
          >
            <GlowButton
              variant="primary"
              size="lg"
              icon={<Search className="h-4 w-4" />}
              onClick={() => onOpenReport('lost')}
            >
              Report Lost Item
            </GlowButton>

            <GlowButton
              variant="secondary"
              size="lg"
              icon={<PackageCheck className="h-4 w-4 text-violet-300" />}
              onClick={() => onOpenReport('found')}
            >
              Report Found Item
            </GlowButton>

            <a
              href="#how-it-works"
              className="group inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span>Inspect Pipeline</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </motion.div>

          {/* Forensic Capabilities Telemetry Strip */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45 }}
            className="mt-11 grid grid-cols-3 gap-4 border-t border-slate-400/12 pt-6 sm:max-w-lg"
          >
            <div>
              <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                <Layers className="h-3.5 w-3.5 text-cyan-400" />
                <span>Signals</span>
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-white sm:text-xl">
                <AnimatedCounter value={4} triggerImmediate suffix="-Vector" />
              </p>
            </div>
            <div className="border-l border-slate-400/12 pl-4">
              <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                <Cpu className="h-3.5 w-3.5 text-blue-400" />
                <span>Orchestration</span>
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-cyan-300 sm:text-xl">
                <AnimatedCounter value={5} triggerImmediate suffix=" Agents" />
              </p>
            </div>
            <div className="border-l border-slate-400/12 pl-4">
              <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
                <span>Verification</span>
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-violet-300 sm:text-xl">
                Blind Lock
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right Column: Non-Overlapping 3D Lens Stage + Digital Evidence Cards + Telemetry HUD */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-3.5 lg:col-span-6"
        >
          {/* Dedicated 3D Canvas Stage */}
          <div className="rounded-3xl border border-slate-400/12 bg-[#030816]/45 backdrop-blur-sm">
            <Suspense
              fallback={
                <div className="relative h-[340px] w-full sm:h-[400px] lg:h-[430px]">
                  <OrbitalGlassFallback reducedMotion={reducedMotion} />
                </div>
              }
            >
              <MagnifyingGlassCanvas />
            </Suspense>
          </div>

          {/* Floating Digital Evidence Cards (Zero Text Overlap) */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {HERO_EVIDENCE_CARDS.map((card, idx) => {
              const badgeColor =
                card.accent === 'purple'
                  ? 'text-violet-300'
                  : card.accent === 'blue'
                    ? 'text-blue-300'
                    : 'text-cyan-300'

              return (
                <motion.div
                  key={card.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={
                    reducedMotion
                      ? { opacity: 1, y: 0 }
                      : {
                        opacity: 1,
                        y: [0, -3, 0],
                      }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0.3 }
                      : {
                        opacity: { duration: 0.5, delay: 0.3 + idx * 0.1 },
                        y: {
                          duration: 4.5 + idx * 0.8,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: idx * 0.35,
                        },
                      }
                  }
                >
                  <GlassCard
                    accent={card.accent}
                    tilt
                    className="p-3.5"
                    contentClassName="flex flex-col justify-between gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9px] tracking-wider text-slate-400">
                        {card.code}
                      </span>
                      <span className={`font-mono text-xs font-bold ${badgeColor}`}>
                        {card.value}
                      </span>
                    </div>
                    <p className="font-display text-xs font-semibold text-white">
                      {card.label}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {card.detail}
                    </p>
                  </GlassCard>
                </motion.div>
              )
            })}
          </div>

          {/* Simulated Match Telemetry HUD Card */}
          <GlassCard accent="cyan" animatedBorder tilt={false} className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <span className="font-mono text-[11px] font-semibold tracking-wider text-cyan-300 uppercase">
                  {HERO_DEMO_SCAN.caseId}
                </span>
              </div>
              <DemoBadge
                label="Simulated Match"
                variant="subtle"
                className="px-2 py-0.5 text-[10px]"
              />
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-3">
              <div>
                <p className="font-display text-sm font-semibold text-white sm:text-base">
                  {HERO_DEMO_SCAN.itemTitle}
                </p>
                <p className="text-xs text-slate-400">
                  {HERO_DEMO_SCAN.zone} · {HERO_DEMO_SCAN.timestampWindow}
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono text-lg font-bold text-cyan-300 sm:text-xl">
                  <AnimatedCounter
                    value={HERO_DEMO_SCAN.overallConfidence}
                    decimals={1}
                    suffix="%"
                    triggerImmediate
                  />
                </span>
                <p className="font-mono text-[10px] text-slate-400 uppercase">
                  Confidence
                </p>
              </div>
            </div>

            <div className="mt-3.5 grid gap-2.5 border-t border-slate-400/12 pt-3 sm:grid-cols-3">
              {HERO_DEMO_SCAN.signals.map((signal) => {
                const barGradient =
                  signal.accent === 'purple'
                    ? 'from-violet-500 to-fuchsia-400'
                    : signal.accent === 'blue'
                      ? 'from-blue-500 to-cyan-400'
                      : 'from-cyan-400 to-sky-300'

                return (
                  <div key={signal.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="truncate text-slate-300">{signal.label}</span>
                      <span className="font-mono text-slate-200">{signal.score}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                      <motion.div
                        initial={
                          reducedMotion
                            ? { width: `${signal.score}%` }
                            : { width: 0 }
                        }
                        animate={{ width: `${signal.score}%` }}
                        transition={{
                          duration: 0.9,
                          delay: 0.45,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`h-full rounded-full bg-gradient-to-r ${barGradient}`}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </section>
  )
}
