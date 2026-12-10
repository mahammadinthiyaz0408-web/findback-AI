import { useState, type SubmitEvent } from 'react'
import {
  CheckCircle2,
  Loader2,
  Lock,
  QrCode,
  Send,
  ShieldAlert,
  Unlock,
} from 'lucide-react'
import type {
  VerificationChallengeDto,
  VerificationSubmitResult,
} from '../../api/client'

interface VerificationChallengeCardProps {
  challenge: VerificationChallengeDto | null
  loading: boolean
  outcome: VerificationSubmitResult | null
  onSubmitAnswer: (matchId: string, answer: string) => void
}

export function VerificationChallengeCard({
  challenge,
  loading,
  outcome,
  onSubmitAnswer,
}: VerificationChallengeCardProps) {
  const [freeTextAnswer, setFreeTextAnswer] = useState('')
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)

  if (loading && !challenge) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/[0.06] p-3 font-mono text-xs text-violet-200"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>Loading server verification challenge...</span>
      </div>
    )
  }

  if (!challenge) return null

  const isPassed = Boolean(outcome?.passed || challenge.passed)
  const attemptsLeft =
    typeof outcome?.attemptsRemaining === 'number'
      ? outcome.attemptsRemaining
      : Math.max(0, challenge.maxAttempts - challenge.attemptsUsed)
  const isLocked = !isPassed && attemptsLeft <= 0

  const unlockedCode = outcome?.handoffCode ?? challenge.handoffCode
  const unlockedDesk = outcome?.handoffDesk ?? challenge.handoffDesk
  const unlockedContact = outcome?.protectedContact ?? challenge.protectedContact

  const handleFreeTextSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = freeTextAnswer.trim()
    if (!trimmed || loading || isPassed || isLocked) return
    onSubmitAnswer(challenge.matchId, trimmed)
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-violet-400/35 bg-slate-950/90 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-violet-200 uppercase">
          {isPassed ? (
            <Unlock className="h-3.5 w-3.5 text-cyan-300" />
          ) : (
            <Lock className="h-3.5 w-3.5 text-violet-300" />
          )}
          <span>Server Ownership Verification</span>
        </span>
        <span className="font-mono text-[10px] text-slate-300">
          {isPassed
            ? 'Verified'
            : `${attemptsLeft} / ${challenge.maxAttempts} attempts left`}
        </span>
      </div>

      <p className="font-display text-xs font-semibold text-white">
        {challenge.prompt}
      </p>

      {challenge.challengeMode === 'demo_choices' &&
      challenge.options.length > 0 ? (
        <div className="space-y-1.5">
          {challenge.options.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={loading || isPassed || isLocked}
              aria-pressed={selectedChoice === opt}
              onClick={() => {
                setSelectedChoice(opt)
                onSubmitAnswer(challenge.matchId, opt)
              }}
              className="block w-full cursor-pointer rounded-lg border border-slate-400/25 bg-slate-900/75 px-3 py-2 text-left text-xs text-slate-100 transition-colors hover:border-cyan-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-default disabled:opacity-70"
            >
              {opt}
            </button>
          ))}
        </div>
      ) : (
        <form onSubmit={handleFreeTextSubmit} className="space-y-2">
          <label
            htmlFor="challenge-free-text"
            className="block font-mono text-[10px] text-slate-300 uppercase"
          >
            Enter Exact Secret Detail (Zero Choices Exposed)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="challenge-free-text"
              type="text"
              value={freeTextAnswer}
              onChange={(e) => setFreeTextAnswer(e.target.value)}
              disabled={loading || isPassed || isLocked}
              required
              placeholder="Type your hidden identifying clue..."
              className="min-w-0 flex-1 rounded-lg border border-violet-400/30 bg-slate-900/85 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus-visible:border-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || isPassed || isLocked || !freeTextAnswer.trim()}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 font-mono text-[10px] font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              <span>Verify</span>
            </button>
          </div>
        </form>
      )}

      <div aria-live="polite">
        {(outcome || (isPassed && unlockedCode)) && (
          <div
            role={outcome && !outcome.passed ? 'alert' : 'status'}
            className={`rounded-lg border p-2.5 font-mono text-[11px] ${
              isPassed
                ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                : 'border-rose-400/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {isPassed ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {outcome?.message ?? 'Ownership verified! Safe handoff active.'}
              </span>
            </div>
            {isPassed && (unlockedCode || unlockedContact) && (
              <div className="mt-2 space-y-1 border-t border-cyan-400/20 pt-2 text-[10px] text-slate-100">
                {unlockedCode && (
                  <p className="flex items-center gap-1.5">
                    <QrCode className="h-3.5 w-3.5 text-cyan-300" />
                    <span>
                      Handoff Code: {unlockedCode} · {unlockedDesk}
                    </span>
                  </p>
                )}
                {unlockedContact && (
                  <p>
                    Unlocked Contact: {unlockedContact}
                    {outcome?.reporterAlias ? ` (${outcome.reporterAlias})` : ''}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
