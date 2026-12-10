import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  BellRing,
  Cpu,
  EyeOff,
  Layers,
  MapPinned,
  Sparkles,
} from 'lucide-react'
import { CORE_FEATURES } from '../../data/demoData'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { DemoBadge } from '../ui/DemoBadge'
import { GlassCard } from '../ui/GlassCard'
import { TextReveal } from '../ui/TextReveal'

gsap.registerPlugin(ScrollTrigger)

const FEATURE_ICONS: Record<string, typeof Layers> = {
  multimodal: Layers,
  privacy: EyeOff,
  consensus: Cpu,
  spatiotemporal: MapPinned,
  dispatch: BellRing,
}

const MULTIMODAL_WEIGHTS = [
  { label: 'Image Vector', weight: '38%', color: 'bg-cyan-400' },
  { label: 'Text Semantics', weight: '26%', color: 'bg-blue-400' },
  { label: 'Geo Corridor', weight: '22%', color: 'bg-violet-400' },
  { label: 'Time Decay', weight: '14%', color: 'bg-sky-300' },
]

export function FeatureShowcaseSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const cardsRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotionPref()

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !cardsRef.current) return

    const ctx = gsap.context(() => {
      const cards = cardsRef.current?.querySelectorAll('.feature-bento-item')
      if (!cards || cards.length === 0) return

      gsap.fromTo(
        cards,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: cardsRef.current,
            start: 'top 80%',
            once: true,
          },
        },
      )
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative border-t border-slate-400/10 py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <DemoBadge label="Core Capabilities" />
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              <TextReveal>
                <span>Built for Real-World Chaos</span>
              </TextReveal>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Traditional lost-and-found boards bury items under mismatched
              keywords. FindBack AI correlates messy real-world clues with
              forensic precision.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-400/15 bg-slate-900/60 px-3.5 py-1.5 font-mono text-xs text-slate-200">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span>Production Pipeline + Explainable Matching</span>
          </div>
        </div>

        {/* Asymmetric Bento Grid */}
        <div
          ref={cardsRef}
          className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {CORE_FEATURES.map((feature, index) => {
            const Icon = FEATURE_ICONS[feature.id] ?? Layers
            const iconColor =
              feature.accent === 'purple'
                ? 'border-violet-400/35 bg-violet-500/10 text-violet-300'
                : feature.accent === 'blue'
                  ? 'border-blue-400/35 bg-blue-500/10 text-blue-300'
                  : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-300'

            return (
              <div
                key={feature.id}
                className={`feature-bento-item ${feature.span}`}
              >
                <GlassCard
                  accent={feature.accent}
                  tilt
                  animatedBorder={index === 0}
                  className="h-full p-6 sm:p-7"
                  contentClassName="flex h-full flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] tracking-wider text-slate-400">
                        {feature.tag}
                      </span>
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${iconColor}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>

                    <h3 className="mt-5 font-display text-2xl font-bold text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                      {feature.description}
                    </p>
                  </div>

                  {/* Featured wide card extra telemetry micro-visualization */}
                  {index === 0 && (
                    <div className="mt-6 rounded-xl border border-slate-400/12 bg-slate-950/75 p-4">
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                        <span>SIMULATED FUSION WEIGHTING</span>
                        <span className="text-cyan-300">
                          SUM = <AnimatedCounter value={100} suffix="%" />
                        </span>
                      </div>
                      <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div className="w-[38%] bg-cyan-400" />
                        <div className="w-[26%] bg-blue-500" />
                        <div className="w-[22%] bg-violet-500" />
                        <div className="w-[14%] bg-sky-300" />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {MULTIMODAL_WEIGHTS.map((item) => (
                          <div key={item.label} className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${item.color}`} />
                            <span className="font-mono text-[11px] text-slate-300">
                              {item.label} ({item.weight})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-6 flex items-center justify-between border-t border-slate-400/10 pt-4">
                    <span className="font-mono text-xs text-cyan-300">
                      {feature.metric}
                    </span>
                    <span className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                      Architecture Spec
                    </span>
                  </div>
                </GlassCard>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
