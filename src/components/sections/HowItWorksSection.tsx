import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  GitMerge,
  MapPin,
  Pause,
  Play,
  QrCode,
  ScanLine,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { PIPELINE_STAGES } from '../../data/demoData'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'
import { DemoBadge } from '../ui/DemoBadge'
import { GlassCard } from '../ui/GlassCard'
import { TextReveal } from '../ui/TextReveal'

gsap.registerPlugin(ScrollTrigger)

const STAGE_ICONS = [Camera, MapPin, GitMerge, ShieldCheck]
const JOURNEY_LABELS = [
  'Report Item',
  'Spatial Index',
  'AI Consensus',
  'Safe Recovery',
]

function StageVisualStory({
  stageId,
  reducedMotion,
}: {
  stageId: string
  reducedMotion: boolean
}) {
  if (stageId === 'capture') {
    return (
      <div className="rounded-xl border border-cyan-400/20 bg-slate-950/75 p-4">
        <div className="flex items-center justify-between font-mono text-[10px] text-cyan-300 uppercase">
          <span className="flex items-center gap-1.5">
            <ScanLine className="h-3.5 w-3.5" />
            <span>Visual Feature Extraction (Demo)</span>
          </span>
          <span>4 MODALITIES</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2.5 text-center font-mono text-[10px]">
          <div className="rounded-lg border border-cyan-400/25 bg-cyan-500/10 p-2.5">
            <p className="text-cyan-300">OBJECT CROP</p>
            <p className="mt-1 text-white">ANC Headphone</p>
          </div>
          <div className="rounded-lg border border-blue-400/25 bg-blue-500/10 p-2.5">
            <p className="text-blue-300">SURFACE MARK</p>
            <p className="mt-1 text-white">Right Hinge Scuff</p>
          </div>
          <div className="rounded-lg border border-violet-400/25 bg-violet-500/10 p-2.5">
            <p className="text-violet-300">SECRET CLUE</p>
            <p className="mt-1 text-white">Masked Vault</p>
          </div>
        </div>
      </div>
    )
  }

  if (stageId === 'index') {
    return (
      <div className="rounded-xl border border-blue-400/20 bg-slate-950/75 p-4">
        <div className="flex items-center justify-between font-mono text-[10px] text-blue-300 uppercase">
          <span>Spatiotemporal Drift Corridor (Demo)</span>
          <span>140M · +42M</span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="rounded-lg border border-slate-400/20 bg-slate-900/90 px-3 py-2 font-mono text-[11px]">
            <p className="text-slate-400">LOST PIN</p>
            <p className="text-white">North Library</p>
          </div>
          <div className="relative flex-1 px-2">
            <svg viewBox="0 0 120 26" className="h-6 w-full" fill="none">
              <path
                d="M 4 18 Q 60 2 116 18"
                stroke="#38bdf8"
                strokeWidth="1.6"
                strokeDasharray="3 3"
              />
              {!reducedMotion && (
                <circle r="3" fill="#22d3ee">
                  <animateMotion
                    dur="2.2s"
                    repeatCount="indefinite"
                    path="M 4 18 Q 60 2 116 18"
                  />
                </circle>
              )}
            </svg>
          </div>
          <div className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-right font-mono text-[11px]">
            <p className="text-cyan-300">FOUND PIN</p>
            <p className="text-white">Union Desk</p>
          </div>
        </div>
      </div>
    )
  }

  if (stageId === 'match') {
    const scores = [
      { label: 'Vision Scout', value: 98, color: 'bg-cyan-400' },
      { label: 'Semantic NLP', value: 95, color: 'bg-blue-400' },
      { label: 'Geo-Temporal', value: 96, color: 'bg-violet-400' },
    ]
    return (
      <div className="rounded-xl border border-violet-400/20 bg-slate-950/75 p-4">
        <div className="flex items-center justify-between font-mono text-[10px] text-violet-300 uppercase">
          <span>Multi-Agent Consensus Agreement (Demo)</span>
          <span className="text-cyan-300">96.4% COMPOSITE</span>
        </div>
        <div className="mt-3 space-y-2">
          {scores.map((s) => (
            <div key={s.label} className="flex items-center gap-3 font-mono text-[11px]">
              <span className="w-24 text-slate-300">{s.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <motion.div
                  initial={reducedMotion ? { width: `${s.value}%` } : { width: 0 }}
                  animate={{ width: `${s.value}%` }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-full rounded-full ${s.color}`}
                />
              </div>
              <span className="w-9 text-right text-white">{s.value}%</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.06] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-wider text-cyan-300 uppercase">
              Verification Passed · Safe Handoff
            </p>
            <p className="font-display text-sm font-semibold text-white">
              Campus Security Desk B · Dual-Party QR Ready (Demo)
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] text-cyan-200">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>RECOVERED</span>
        </span>
      </div>
    </div>
  )
}

export function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [autoPlay, setAutoPlay] = useState(false)
  const reducedMotion = useReducedMotionPref()

  const activeStage = PIPELINE_STAGES[activeIndex]
  const ActiveIcon = STAGE_ICONS[activeIndex] ?? Camera

  useEffect(() => {
    if (!autoPlay || reducedMotion) return
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PIPELINE_STAGES.length)
    }, 3600)
    return () => window.clearInterval(timer)
  }, [autoPlay, reducedMotion])

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !progressBarRef.current) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        progressBarRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 75%',
            end: 'center 45%',
            scrub: 0.6,
          },
        },
      )
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative border-t border-slate-400/10 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Heading */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <DemoBadge label="Item Recovery Journey · Interactive Demo" />
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              <TextReveal>
                <span>How the Detective Thinks</span>
              </TextReveal>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Follow the end-to-end recovery story—from quick intake to
              multimodal AI matching, blind ownership verification, and safe
              handoff.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            {!reducedMotion && (
              <button
                type="button"
                onClick={() => setAutoPlay((prev) => !prev)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2.5 font-mono text-xs font-medium transition-colors ${autoPlay
                    ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                    : 'border-slate-400/20 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40'
                  }`}
              >
                {autoPlay ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>{autoPlay ? 'Pause Tour' : 'Auto-Tour'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setAutoPlay(false)
                setActiveIndex((prev) => (prev + 1) % PIPELINE_STAGES.length)
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 font-mono text-xs font-medium text-cyan-200 transition-colors hover:border-cyan-300/60 hover:bg-cyan-500/15"
            >
              <span>Next Stage ({activeStage.step}/04)</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scroll-choreographed hairline */}
        <div className="mt-10 h-px w-full overflow-hidden bg-slate-800">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500"
          />
        </div>

        {/* Connected Horizontal Recovery Journey Strip */}
        <div className="relative mt-10 hidden rounded-2xl border border-slate-400/12 bg-slate-950/60 p-5 backdrop-blur-md md:block">
          <div className="relative grid grid-cols-4 items-center gap-4">
            {/* Animated connecting conduit beam behind nodes */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-5 right-[12%] left-[12%] h-0.5 bg-slate-800"
            >
              <motion.div
                className="h-full origin-left bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500"
                animate={{
                  width: `${(activeIndex / (PIPELINE_STAGES.length - 1)) * 100}%`,
                }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>

            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = STAGE_ICONS[idx] ?? Camera
              const isCompleted = idx <= activeIndex
              const isCurrent = idx === activeIndex

              return (
                <button
                  key={stage.id}
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`Stage ${stage.step}: ${JOURNEY_LABELS[idx]}`}
                  onClick={() => {
                    setAutoPlay(false)
                    setActiveIndex(idx)
                  }}
                  className="group relative z-10 flex cursor-pointer flex-col items-center rounded-xl p-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 ${isCurrent
                        ? 'scale-110 border-cyan-300 bg-cyan-500/20 text-cyan-200 shadow-[0_0_24px_-4px_rgba(34,211,238,0.75)]'
                        : isCompleted
                          ? 'border-blue-400/60 bg-blue-500/20 text-blue-200'
                          : 'border-slate-600/50 bg-slate-900 text-slate-400 group-hover:border-cyan-400/40'
                      }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="mt-2.5 font-mono text-[10px] tracking-wider text-cyan-400">
                    {stage.step}
                  </span>
                  <span
                    className={`mt-0.5 font-display text-xs font-semibold transition-colors ${isCurrent ? 'text-white' : 'text-slate-300'
                      }`}
                  >
                    {JOURNEY_LABELS[idx]}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Interactive Pipeline Split */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Stage Selectors */}
          <div className="space-y-3 lg:col-span-5">
            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = STAGE_ICONS[idx] ?? Camera
              const isSelected = idx === activeIndex

              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false)
                    setActiveIndex(idx)
                  }}
                  aria-pressed={isSelected}
                  className={`group relative flex w-full cursor-pointer items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-200 sm:p-5 ${isSelected
                      ? 'border-cyan-400/50 bg-slate-900/85 shadow-[0_0_32px_-12px_rgba(34,211,238,0.45)]'
                      : 'border-slate-400/12 bg-slate-950/55 hover:border-slate-400/30 hover:bg-slate-900/55'
                    }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="pipeline-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-gradient-to-b from-cyan-400 to-violet-500"
                    />
                  )}

                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${isSelected
                        ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-400/15 bg-slate-900 text-slate-400 group-hover:text-slate-200'
                      }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs tracking-wider text-cyan-400/90">
                        STAGE {stage.step}
                      </span>
                      <ChevronRight
                        className={`h-4 w-4 transition-transform ${isSelected
                            ? 'translate-x-0.5 text-cyan-300'
                            : 'text-slate-600 group-hover:text-slate-400'
                          }`}
                      />
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-white">
                      {stage.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-400">{stage.subtitle}</p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Stage Telemetry & Visual Story Inspector */}
          <div className="lg:col-span-7">
            <GlassCard
              accent="blue"
              animatedBorder
              tilt={false}
              className="h-full p-6 sm:p-8"
              contentClassName="flex h-full flex-col justify-between"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStage.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/12 pb-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-500/10 text-cyan-300">
                        <ActiveIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-[11px] tracking-widest text-cyan-300 uppercase">
                          Stage {activeStage.step} Recovery Journey
                        </p>
                        <h3 className="font-display text-2xl font-bold text-white">
                          {activeStage.title}
                        </h3>
                      </div>
                    </div>

                    <DemoBadge label="Simulated Pipeline" variant="purple" />
                  </div>

                  <p className="text-base leading-relaxed text-slate-300">
                    {activeStage.description}
                  </p>

                  {/* Stage Visual Diagram */}
                  <StageVisualStory
                    stageId={activeStage.id}
                    reducedMotion={reducedMotion}
                  />

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 gap-3.5">
                    {activeStage.metrics.map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-xl border border-slate-400/12 bg-slate-950/60 p-3.5"
                      >
                        <p className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                          {metric.label}
                        </p>
                        <p className="mt-1 font-display text-xl font-semibold text-white">
                          {metric.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Extracted Signal Tokens */}
                  <div>
                    <p className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                      Extracted Signals
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {activeStage.extractedTokens.map((token) => (
                        <span
                          key={token}
                          className="rounded-lg border border-cyan-400/20 bg-cyan-500/[0.07] px-2.5 py-1 font-mono text-xs text-cyan-200"
                        >
                          {token}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Simulated Input / Output Terminal */}
                  <div className="rounded-xl border border-slate-400/15 bg-[#02050d] p-4 font-mono text-xs">
                    <div className="flex items-center gap-2 text-slate-400">
                      <Terminal className="h-3.5 w-3.5 text-violet-400" />
                      <span>SIMULATED STREAM TRACE</span>
                    </div>
                    <p className="mt-3 text-slate-300">
                      <span className="text-blue-400">INPUT &gt; </span>
                      {activeStage.sampleInput}
                    </p>
                    <p className="mt-2 text-cyan-300">
                      <span className="text-violet-400">OUTPUT &gt; </span>
                      {activeStage.sampleOutput}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </GlassCard>
          </div>
        </div>
      </div>
    </section>
  )
}
