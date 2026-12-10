import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  EyeOff,
  Lock,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react'
import { VERIFICATION_CASES } from '../../data/demoData'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { DemoBadge } from '../ui/DemoBadge'
import { GlassCard } from '../ui/GlassCard'
import { TextReveal } from '../ui/TextReveal'

gsap.registerPlugin(ScrollTrigger)

export function VerificationSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const panelsRef = useRef<HTMLDivElement | null>(null)
  const [caseIndex, setCaseIndex] = useState(0)
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const reducedMotion = useReducedMotionPref()

  const currentCase = VERIFICATION_CASES[caseIndex]
  const selectedOption = currentCase.options.find(
    (opt) => opt.id === selectedOptionId,
  )
  const isVerified = Boolean(selectedOption?.isCorrect)

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !panelsRef.current) return

    const ctx = gsap.context(() => {
      const panels = panelsRef.current?.querySelectorAll('.verify-panel')
      if (!panels || panels.length === 0) return

      gsap.fromTo(
        panels,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.14,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: panelsRef.current,
            start: 'top 82%',
            once: true,
          },
        },
      )
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  const handleSelectCase = (index: number) => {
    setCaseIndex(index)
    setSelectedOptionId(null)
  }

  return (
    <section
      id="verification"
      ref={sectionRef}
      className="relative border-t border-slate-400/10 py-24 sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-10 h-[420px] w-[420px] rounded-full bg-violet-600/12 blur-[130px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <DemoBadge
              label="Zero-Leak Verification · Interactive Demo"
              variant="purple"
            />
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              <TextReveal>
                <span>Prove Ownership Without Exposing Clues</span>
              </TextReveal>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Public listings hide unique identifying marks. Claimants answer
              AI-generated blind challenges before finder contacts or pickup
              passcodes are revealed.
            </p>
          </div>

          {/* Demo Case Switcher */}
          <div className="flex flex-wrap gap-2">
            {VERIFICATION_CASES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={idx === caseIndex}
                onClick={() => handleSelectCase(idx)}
                className={`cursor-pointer rounded-xl border px-3.5 py-2 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${idx === caseIndex
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-400/20 bg-slate-900/60 text-slate-400 hover:border-slate-400/40 hover:text-slate-200'
                  }`}
              >
                Demo Case {idx + 1}: {item.category}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Panel Redaction vs Blind Challenge */}
        <div ref={panelsRef} className="mt-12 grid gap-6 lg:grid-cols-12">
          {/* Left Panel: Redacted Public Record */}
          <GlassCard
            accent="blue"
            tilt
            className="verify-panel p-6 sm:p-7 lg:col-span-5"
            contentClassName="flex h-full flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between border-b border-slate-400/12 pb-4">
                <div className="flex items-center gap-2.5">
                  <EyeOff className="h-4 w-4 text-blue-400" />
                  <span className="font-mono text-xs font-semibold tracking-wider text-slate-200 uppercase">
                    Public Finder Record
                  </span>
                </div>
                <span className="font-mono text-xs text-cyan-300">
                  <AnimatedCounter
                    value={currentCase.matchConfidence}
                    decimals={1}
                    suffix="% Match"
                  />
                </span>
              </div>

              <div className="mt-5">
                <h3 className="font-display text-xl font-bold text-white">
                  {currentCase.itemName}
                </h3>
                <p className="mt-1 font-mono text-xs text-slate-400">
                  {currentCase.foundLocation} · {currentCase.foundTime}
                </p>
              </div>

              <div className="mt-6">
                <p className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                  Visible Attributes
                </p>
                <ul className="mt-2.5 space-y-2">
                  {currentCase.publicAttributes.map((attr) => (
                    <li
                      key={attr}
                      className="flex items-center gap-2 rounded-lg border border-slate-400/10 bg-slate-950/50 px-3 py-2 text-sm text-slate-200"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                      <span>{attr}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6">
              <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-violet-300 uppercase">
                <Lock className="h-3.5 w-3.5" />
                <span>Redacted Until Verified</span>
              </p>
              <ul className="mt-2.5 space-y-2">
                {currentCase.redactedAttributes.map((secret) => (
                  <li
                    key={secret}
                    className="flex items-center justify-between gap-2 rounded-lg border border-violet-400/20 bg-violet-500/[0.06] px-3 py-2 text-xs text-slate-300"
                  >
                    <span className="truncate">{secret}</span>
                    <span className="shrink-0 rounded bg-violet-500/25 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-violet-200">
                      REDACTED
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </GlassCard>

          {/* Right Panel: Interactive Verification Judge Challenge */}
          <GlassCard
            accent={isVerified ? 'cyan' : 'purple'}
            animatedBorder={isVerified}
            tilt={false}
            className="verify-panel p-6 sm:p-7 lg:col-span-7"
            contentClassName="flex h-full flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/12 pb-4">
                <div className="flex items-center gap-2.5">
                  {isVerified ? (
                    <Unlock className="h-5 w-5 text-cyan-300" />
                  ) : (
                    <ShieldCheck className="h-5 w-5 text-violet-300" />
                  )}
                  <span className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                    Verification Judge Challenge
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <DemoBadge label="Interactive Test" variant="subtle" />
                  {selectedOptionId && (
                    <button
                      type="button"
                      onClick={() => setSelectedOptionId(null)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-400/20 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/40 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-5 font-display text-lg font-medium text-white sm:text-xl">
                {currentCase.challengePrompt}
              </p>

              <div className="mt-5 space-y-3">
                {currentCase.options.map((opt) => {
                  const isChosen = opt.id === selectedOptionId
                  const stateClasses = !isChosen
                    ? 'border-slate-400/15 bg-slate-950/60 hover:border-cyan-400/40 hover:bg-slate-900/70'
                    : opt.isCorrect
                      ? 'border-cyan-400/70 bg-cyan-500/15 shadow-[0_0_25px_-8px_rgba(34,211,238,0.65)]'
                      : 'border-rose-400/60 bg-rose-500/10'

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={isChosen}
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${stateClasses}`}
                    >
                      <span className="text-sm text-slate-100 sm:text-base">
                        {opt.label}
                      </span>
                      {isChosen &&
                        (opt.isCorrect ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-cyan-300" />
                        ) : (
                          <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400" />
                        ))}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Simulated Challenge Outcome Banner */}
            <div aria-live="polite">
              <AnimatePresence mode="wait">
                {selectedOption ? (
                  <motion.div
                    key={selectedOption.id}
                    role={selectedOption.isCorrect ? 'status' : 'alert'}
                    initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0 }}
                    className={`mt-6 rounded-xl border p-4 ${selectedOption.isCorrect
                        ? 'border-cyan-400/40 bg-cyan-500/10'
                        : 'border-rose-400/35 bg-rose-500/10'
                      }`}
                  >
                    <p
                      className={`font-mono text-xs font-semibold ${selectedOption.isCorrect ? 'text-cyan-200' : 'text-rose-200'
                        }`}
                    >
                      {selectedOption.feedback}
                    </p>

                    {selectedOption.isCorrect && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-cyan-400/20 pt-3">
                        <div className="flex items-center gap-2 text-xs text-slate-200">
                          <QrCode className="h-4 w-4 text-cyan-300" />
                          <span>{currentCase.handoffWindow}</span>
                        </div>
                        <span className="rounded-md bg-cyan-400/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                          SIMULATED PASS
                        </span>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="prompt-hint"
                    initial={false}
                    animate={{ opacity: 1 }}
                    className="mt-6 rounded-xl border border-slate-400/12 bg-slate-950/60 p-4 font-mono text-xs text-slate-300"
                  >
                    Select an option above to simulate Verification Judge
                    approval or claim rejection.
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </GlassCard>
        </div>
      </div>
    </section>
  )
}
