import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Eye,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
} from 'lucide-react'
import type { LiveMatchDto } from '../../api/client'
import {
  SEQUENTIAL_SCAN_STEPS,
  type SampleReportPreset,
} from '../../data/demoData'
import { AnimatedCounter } from '../ui/AnimatedCounter'

interface MatchResultsPanelProps {
  mode: 'lost' | 'found'
  scanState: 'idle' | 'scanning' | 'done'
  completedAgentCount: number
  usingOfflineFallback: boolean
  createdReportId: string | null
  liveMatches: LiveMatchDto[]
  activePreset: SampleReportPreset
  reducedMotion: boolean
  onVerifyMatch: (matchId: string) => void
}

export function MatchResultsPanel({
  mode,
  scanState,
  completedAgentCount,
  usingOfflineFallback,
  createdReportId,
  liveMatches,
  activePreset,
  reducedMotion,
  onVerifyMatch,
}: MatchResultsPanelProps) {
  return (
    <>
      {/* 2x2 Sequential Agent Pipeline */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SEQUENTIAL_SCAN_STEPS.map((step, idx) => {
          const isComplete =
            scanState === 'done' ||
            (scanState === 'scanning' && idx < completedAgentCount)
          const isProcessing =
            scanState === 'scanning' && idx === completedAgentCount

          return (
            <motion.div
              key={step.id}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`min-w-0 rounded-xl border p-2.5 transition-colors ${
                isComplete
                  ? 'border-cyan-400/35 bg-cyan-500/[0.07]'
                  : isProcessing
                    ? 'border-blue-400/50 bg-blue-500/[0.1]'
                    : 'border-slate-400/12 bg-slate-950/65 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  {isComplete ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                  ) : isProcessing ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-300" />
                  ) : (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-slate-600" />
                  )}
                  <span className="truncate font-display text-xs font-semibold text-white">
                    {step.agentName}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[9px] text-cyan-300 uppercase">
                  {isComplete ? 'OK' : isProcessing ? 'SCAN' : 'WAIT'}
                </span>
              </div>

              <p className="mt-1 line-clamp-2 pl-5 text-[11px] leading-snug text-slate-300">
                {step.action}
              </p>

              {isComplete && (
                <p className="mt-1 truncate pl-5 font-mono text-[9px] text-cyan-300/90">
                  {step.outputToken}
                </p>
              )}
            </motion.div>
          )
        })}
      </div>

      {scanState === 'idle' && (
        <div className="rounded-xl border border-dashed border-slate-400/20 bg-slate-950/50 p-4 text-center">
          <p className="font-display text-sm font-semibold text-white">
            Ready to Persist &amp; Match Against SQLite Records
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Submit your item (or click Prefill Sample) to save in SQLite, run
            perceptual pixel + semantic matching, and test ownership verification.
          </p>
        </div>
      )}

      {scanState === 'scanning' && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center gap-2.5 rounded-xl border border-blue-400/25 bg-blue-500/[0.05] px-4 py-4 font-mono text-xs text-cyan-200"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" />
          <span className="truncate">
            Persisting report &amp; scoring multi-factor candidate similarity...
          </span>
        </div>
      )}

      {/* Live SQLite Matches + Structured Explainability */}
      {scanState === 'done' && !usingOfflineFallback && (
        <div
          aria-live="polite"
          className="space-y-2.5 border-t border-slate-400/12 pt-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-300 uppercase">
            <span className="min-w-0 truncate text-cyan-300">
              Active Report: {createdReportId}
            </span>
            <span className="shrink-0">
              {liveMatches.length} DB Match{liveMatches.length === 1 ? '' : 'es'}
            </span>
          </div>

          {liveMatches.length === 0 ? (
            <div className="rounded-xl border border-slate-400/15 bg-slate-900/60 p-4 text-center text-xs text-slate-200">
              Report saved to SQLite! No opposite-type match scored above
              threshold yet—submit or inspect a matching{' '}
              {mode === 'lost' ? 'Found' : 'Lost'} item to trigger alerts.
            </div>
          ) : (
            liveMatches.map((match, idx) => {
              const exp = match.explanation
              const tierStyle =
                exp?.confidenceTier === 'High'
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                  : exp?.confidenceTier === 'Moderate'
                    ? 'border-blue-400/40 bg-blue-500/15 text-blue-200'
                    : 'border-slate-400/30 bg-slate-800/60 text-slate-300'

              return (
                <motion.div
                  key={match.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className="rounded-xl border border-cyan-400/30 bg-slate-900/85 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      {match.counterpart?.imageUrl && (
                        <img
                          src={match.counterpart.imageUrl}
                          alt={match.counterpart.title}
                          className="h-11 w-11 shrink-0 rounded-lg border border-slate-400/20 object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${tierStyle}`}
                          >
                            {exp?.confidenceTier ?? 'Match'} Confidence
                          </span>
                          <span className="inline-flex items-center gap-1 rounded border border-slate-400/20 bg-slate-950/80 px-1.5 py-0.5 font-mono text-[9px] text-slate-300 uppercase">
                            <Eye className="h-2.5 w-2.5 text-cyan-300" />
                            {exp?.visualMethod === 'perceptual_pixel'
                              ? 'Pixel dHash'
                              : 'Descriptors'}
                          </span>
                        </div>
                        <h4 className="mt-1 truncate font-display text-sm font-semibold text-white">
                          {match.counterpart?.title ?? 'Matched Report'}
                        </h4>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-300">
                          <MapPin className="h-3 w-3 shrink-0 text-cyan-400" />
                          <span className="truncate">
                            {match.counterpart?.locationLabel} ·{' '}
                            {match.counterpart?.category}
                          </span>
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-base font-bold text-cyan-300">
                      <AnimatedCounter
                        value={match.overallScore}
                        decimals={1}
                        suffix="%"
                        duration={0.7}
                        triggerImmediate
                      />
                    </span>
                  </div>

                  {/* 4 Signal Bars */}
                  <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-slate-400/10 pt-2 font-mono text-[10px] text-slate-200 sm:grid-cols-4">
                    {[
                      { k: 'VIS', v: match.visualScore },
                      { k: 'TXT', v: match.semanticScore },
                      { k: 'GEO', v: match.geoScore },
                      { k: 'TIME', v: match.temporalScore },
                    ].map((sig) => (
                      <div key={sig.k} className="min-w-0 space-y-1">
                        <span>
                          {sig.k} {Math.round(sig.v)}%
                        </span>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            style={{ width: `${Math.min(100, sig.v)}%` }}
                            className="h-full rounded-full bg-cyan-400"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Explainable Match Reasons */}
                  {exp && (
                    <div className="mt-2.5 space-y-1.5 rounded-lg border border-slate-400/12 bg-slate-950/75 p-2.5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-cyan-200 uppercase">
                        <Info className="h-3 w-3 shrink-0 text-cyan-400" />
                        <span>Why It Matched</span>
                      </div>
                      <p className="text-[11px] leading-snug text-slate-300">
                        {exp.visualSummary} · {exp.geoReason} · {exp.timeReason}.
                      </p>
                      {(exp.matchedTerms.length > 0 || exp.fuzzyTerms.length > 0) && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {exp.matchedTerms.slice(0, 6).map((term) => (
                            <span
                              key={term}
                              className="rounded border border-cyan-400/25 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] text-cyan-200"
                            >
                              {term}
                            </span>
                          ))}
                          {exp.fuzzyTerms.slice(0, 3).map((fuzzy) => (
                            <span
                              key={fuzzy}
                              className="rounded border border-violet-400/25 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[9px] text-violet-200"
                            >
                              fuzzy: {fuzzy}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/10 pt-2.5">
                    <span className="truncate font-mono text-[10px] text-slate-300">
                      Status: {match.status.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onVerifyMatch(match.id)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-violet-200 transition-colors hover:border-cyan-400/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                      <span>Verify Ownership</span>
                    </button>
                  </div>
                </motion.div>
              )
            })
          )}
        </div>
      )}

      {/* Offline Fallback Match Preview (Network Unreachable Only) */}
      {scanState === 'done' && usingOfflineFallback && (
        <div
          role="status"
          aria-live="polite"
          className="space-y-2.5 border-t border-slate-400/12 pt-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-amber-300 uppercase">
            <span>Backend Unreachable — Simulated Preview Fallback</span>
            <span className="text-slate-300">Start server via npm run dev</span>
          </div>
          {activePreset.simulatedMatches.map((match) => (
            <div
              key={match.id}
              className="rounded-xl border border-cyan-400/30 bg-slate-900/80 p-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[10px] text-cyan-300">
                    {match.id} · SIMULATED FALLBACK
                  </span>
                  <h4 className="mt-1 truncate font-display text-sm font-semibold text-white">
                    {match.title}
                  </h4>
                  <p className="truncate text-xs text-slate-300">
                    {match.location} · {match.timeDelta}
                  </p>
                </div>
                <span className="font-mono text-base font-bold text-cyan-300">
                  {match.confidence}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
