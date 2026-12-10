import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Database, PackageCheck, Search, X } from 'lucide-react'
import {
  ApiHttpError,
  checkBackendHealth,
  fetchMatchesForReport,
  fetchReports,
  fetchVerificationChallenge,
  getAnyMatchClaimantToken,
  REPORT_CATEGORIES,
  submitReport,
  uploadItemImage,
  verifyOwnershipClaim,
  type ImageFingerprintDto,
  type LiveMatchDto,
  type PublicReportDto,
  type VerificationChallengeDto,
  type VerificationSubmitResult,
} from '../../api/client'
import {
  SAMPLE_REPORT_PRESETS,
  SEQUENTIAL_SCAN_STEPS,
  type SampleReportPreset,
} from '../../data/demoData'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'
import {
  getLocalDatetimeInputValue,
  toIsoTimestamp,
} from '../../utils/timeFormat'
import { DemoBadge } from '../ui/DemoBadge'
import { MatchResultsPanel } from './MatchResultsPanel'
import { RegistryDatabasePanel } from './RegistryDatabasePanel'
import { ReportForm } from './ReportForm'
import { VerificationChallengeCard } from './VerificationChallengeCard'

export interface InspectTarget {
  id: string
  type: 'lost' | 'found'
  matchId?: string | null
}

interface ReportIntakeOverlayProps {
  isOpen: boolean
  initialMode: 'lost' | 'found'
  inspectTarget?: InspectTarget | null
  onClose: () => void
  onActivityUpdated?: () => void
}

function getPresetForMode(mode: 'lost' | 'found'): SampleReportPreset {
  return (
    SAMPLE_REPORT_PRESETS.find((preset) => preset.mode === mode) ??
    SAMPLE_REPORT_PRESETS[0]
  )
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function ReportIntakeDialog({
  initialMode,
  inspectTarget,
  onClose,
  onActivityUpdated,
}: {
  initialMode: 'lost' | 'found'
  inspectTarget?: InspectTarget | null
  onClose: () => void
  onActivityUpdated?: () => void
}) {
  const reducedMotion = useReducedMotionPref()
  const initialPreset = getPresetForMode(initialMode)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const dialogPanelRef = useRef<HTMLDivElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const [mode, setMode] = useState<'lost' | 'found'>(
    inspectTarget?.type ?? initialMode,
  )
  const [rightTab, setRightTab] = useState<'feed' | 'database'>('feed')

  // Clean live-first defaults; users can click "Prefill Sample" for quick demo data
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0])
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [timestamp, setTimestamp] = useState(() => getLocalDatetimeInputValue())
  const [hiddenPrompt, setHiddenPrompt] = useState(
    'Identify the hidden distinguishing mark or detail on this item:',
  )
  const [hiddenDetail, setHiddenDetail] = useState('')
  const [reporterAlias, setReporterAlias] = useState('')
  const [reporterContact, setReporterContact] = useState('')

  // Image upload state
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null)
  const [uploadedFingerprint, setUploadedFingerprint] =
    useState<ImageFingerprintDto | null>(null)
  const [uploadStatus, setUploadStatus] = useState<
    'idle' | 'uploading' | 'ready' | 'error'
  >('idle')
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Backend & scan state
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null)
  const [dbReports, setDbReports] = useState<PublicReportDto[]>([])
  const [dbFilter, setDbFilter] = useState<'all' | 'lost' | 'found'>('all')
  const [dbSearch, setDbSearch] = useState('')
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'done'>('idle')
  const [completedAgentCount, setCompletedAgentCount] = useState(0)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [usingOfflineFallback, setUsingOfflineFallback] = useState(false)
  const [liveMatches, setLiveMatches] = useState<LiveMatchDto[]>([])
  const [createdReportId, setCreatedReportId] = useState<string | null>(null)
  const [activePreset, setActivePreset] = useState<SampleReportPreset>(initialPreset)

  // Inline blind verification state
  const [activeChallenge, setActiveChallenge] =
    useState<VerificationChallengeDto | null>(null)
  const [verifyOutcome, setVerifyOutcome] =
    useState<VerificationSubmitResult | null>(null)
  const [verifyLoading, setVerifyLoading] = useState(false)

  // Focus capture, trap & return focus on unmount
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus()
    }, 10)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key === 'Tab' && dialogPanelRef.current) {
        const focusables = Array.from(
          dialogPanelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null || el === closeButtonRef.current)

        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement as HTMLElement | null

        if (event.shiftKey) {
          if (active === first || !dialogPanelRef.current.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else if (active === last || !dialogPanelRef.current.contains(active)) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus?.()
    }
  }, [onClose])

  // Load health, registry & optional deep-linked inspect target
  useEffect(() => {
    let active = true

    const loadInitial = async () => {
      try {
        await checkBackendHealth()
        if (!active) return
        setBackendOnline(true)

        const listRes = await fetchReports({ limit: 50 })
        if (!active) return
        setDbReports(listRes.reports)

        if (inspectTarget?.id) {
          setRightTab('feed')
          setCreatedReportId(inspectTarget.id)
          const matchesRes = await fetchMatchesForReport(inspectTarget.id)
          if (!active) return
          setLiveMatches(matchesRes.matches)
          setCompletedAgentCount(SEQUENTIAL_SCAN_STEPS.length)
          setScanState('done')

          if (inspectTarget.matchId) {
            const targetMatch = matchesRes.matches.find(
              (m) => m.id === inspectTarget.matchId,
            )
            const token = targetMatch
              ? getAnyMatchClaimantToken(
                  targetMatch.lostReportId,
                  targetMatch.foundReportId,
                )
              : undefined
            const ch = await fetchVerificationChallenge(inspectTarget.matchId, token)
            if (active) setActiveChallenge(ch)
          }
        }
      } catch {
        if (active) setBackendOnline(false)
      }
    }

    void loadInitial()
    return () => {
      active = false
    }
  }, [inspectTarget])

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl)
      }
    }
  }, [imagePreviewUrl])

  useEffect(() => {
    if (scanState !== 'scanning') return

    const stepDelay = reducedMotion ? 80 : 300
    const timers: number[] = []

    SEQUENTIAL_SCAN_STEPS.forEach((_, idx) => {
      const timerId = window.setTimeout(() => {
        setCompletedAgentCount(idx + 1)
      }, stepDelay * (idx + 1))
      timers.push(timerId)
    })

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [scanState, reducedMotion])

  const loadPresetForMode = (targetMode: 'lost' | 'found') => {
    const preset = getPresetForMode(targetMode)
    setActivePreset(preset)
    setTitle(preset.title)
    setCategory(preset.category)
    setDescription(preset.description)
    setLocation(preset.location)
    setTimestamp(getLocalDatetimeInputValue())
    setHiddenDetail(preset.hiddenDetail)
    setReporterAlias(targetMode === 'lost' ? 'Alex R.' : 'Science Desk Volunteer')
    setReporterContact(
      targetMode === 'lost' ? 'alex.demo@findback.local' : 'desk.demo@findback.local',
    )
    setSubmitError(null)
    setActiveChallenge(null)
    setVerifyOutcome(null)
  }

  const handleModeChange = (nextMode: 'lost' | 'found') => {
    setMode(nextMode)
    setActivePreset(getPresetForMode(nextMode))
    setSubmitError(null)
    setActiveChallenge(null)
    setVerifyOutcome(null)
    setCompletedAgentCount(0)
    setScanState('idle')
    setLiveMatches([])
    setCreatedReportId(null)
    setUsingOfflineFallback(false)
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl)
    }
    const localUrl = URL.createObjectURL(file)
    setImagePreviewUrl(localUrl)
    setUploadError(null)
    setUploadStatus('uploading')

    try {
      const uploaded = await uploadItemImage(file)
      setUploadedImageUrl(uploaded.imageUrl)
      setUploadedFingerprint(uploaded.fingerprint)
      setUploadStatus('ready')
      setBackendOnline(true)
    } catch (err) {
      setUploadedImageUrl(null)
      setUploadedFingerprint(null)
      setUploadStatus('error')
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Upload failed (preview kept locally only).',
      )
    }
  }

  const clearUploadedImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl)
    }
    setImagePreviewUrl(null)
    setUploadedImageUrl(null)
    setUploadedFingerprint(null)
    setUploadStatus('idle')
    setUploadError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmitAndMatch = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    setActiveChallenge(null)
    setVerifyOutcome(null)
    setCompletedAgentCount(0)
    setRightTab('feed')
    setScanState('scanning')

    const minAnimMs = reducedMotion ? 160 : 1100
    const startedAt = Date.now()

    try {
      const response = await submitReport({
        type: mode,
        title,
        category,
        description,
        locationLabel: location,
        occurredAt: toIsoTimestamp(timestamp),
        imageUrl: uploadedImageUrl,
        privateCluePrompt: hiddenPrompt,
        privateClueAnswer: hiddenDetail,
        reporterAlias,
        reporterContact,
      })

      const elapsed = Date.now() - startedAt
      if (elapsed < minAnimMs) {
        await new Promise((r) => window.setTimeout(r, minAnimMs - elapsed))
      }

      setBackendOnline(true)
      setUsingOfflineFallback(false)
      setCreatedReportId(response.report.id)
      setLiveMatches(response.matches)
      setCompletedAgentCount(SEQUENTIAL_SCAN_STEPS.length)
      setScanState('done')

      fetchReports({ limit: 50 })
        .then((res) => setDbReports(res.reports))
        .catch(() => {})
      onActivityUpdated?.()
    } catch (err) {
      // Never hide genuine HTTP validation, payload, or rate-limit errors as offline demo
      if (err instanceof ApiHttpError) {
        setSubmitError(err.message)
        setScanState('idle')
        return
      }

      const elapsed = Date.now() - startedAt
      if (elapsed < minAnimMs) {
        await new Promise((r) => window.setTimeout(r, minAnimMs - elapsed))
      }
      setBackendOnline(false)
      setUsingOfflineFallback(true)
      setCompletedAgentCount(SEQUENTIAL_SCAN_STEPS.length)
      setScanState('done')
    }
  }

  const handleOpenChallenge = async (matchId: string) => {
    setVerifyLoading(true)
    setVerifyOutcome(null)
    try {
      const targetMatch = liveMatches.find((m) => m.id === matchId)
      const token = targetMatch
        ? getAnyMatchClaimantToken(
            targetMatch.lostReportId,
            targetMatch.foundReportId,
          )
        : undefined
      const challenge = await fetchVerificationChallenge(matchId, token)
      setActiveChallenge(challenge)
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Failed to load verification challenge.',
      )
    } finally {
      setVerifyLoading(false)
    }
  }

  const handleAnswerChallenge = async (matchId: string, answer: string) => {
    setVerifyLoading(true)
    try {
      const targetMatch = liveMatches.find((m) => m.id === matchId)
      const token = targetMatch
        ? getAnyMatchClaimantToken(
            targetMatch.lostReportId,
            targetMatch.foundReportId,
          )
        : undefined
      const result = await verifyOwnershipClaim(matchId, answer, token)
      setVerifyOutcome(result)
      if (result.passed) {
        if (createdReportId) {
          fetchMatchesForReport(createdReportId)
            .then((res) => setLiveMatches(res.matches))
            .catch(() => {})
        }
        onActivityUpdated?.()
      }
    } catch (err) {
      setVerifyOutcome({
        passed: false,
        message:
          err instanceof Error ? err.message : 'Verification request failed.',
      })
    } finally {
      setVerifyLoading(false)
    }
  }

  const handleInspectReportFromDb = async (report: PublicReportDto) => {
    setRightTab('feed')
    setCreatedReportId(report.id)
    setActiveChallenge(null)
    setVerifyOutcome(null)
    setScanState('scanning')
    try {
      const res = await fetchMatchesForReport(report.id)
      setLiveMatches(res.matches)
      setCompletedAgentCount(SEQUENTIAL_SCAN_STEPS.length)
      setUsingOfflineFallback(false)
      setScanState('done')
    } catch {
      setSubmitError('Unable to load matches for selected record.')
      setScanState('idle')
    }
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#010308]/85 p-3 backdrop-blur-xl sm:p-5"
      onClick={onClose}
    >
      <motion.div
        ref={dialogPanelRef}
        initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: 14, scale: 0.985 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        onClick={(event) => event.stopPropagation()}
        className="glass-panel animated-gradient-border relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl sm:max-h-[min(90vh,780px)] sm:rounded-3xl"
      >
        {/* Pinned Header */}
        <div className="shrink-0 border-b border-slate-400/12 bg-[#060b18]/90 px-4 pt-4 pb-3.5 backdrop-blur-md sm:px-6 sm:pt-5 sm:pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DemoBadge
                  label={
                    backendOnline === true
                      ? 'SQLite Persistent DB · Pixel + Heuristic Matcher'
                      : backendOnline === false
                        ? 'Offline Demo Fallback · Simulated Results'
                        : 'Connecting to SQLite Backend...'
                  }
                  variant={backendOnline === true ? 'cyan' : 'purple'}
                  className="max-w-full truncate"
                />
              </div>

              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2
                    id="report-modal-title"
                    className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl"
                  >
                    {mode === 'lost' ? 'Report Lost Item' : 'Report Found Item'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                    Persist items in SQLite, match across pixel &amp; semantic
                    signals, and verify ownership privately.
                  </p>
                </div>

                {/* Mode Tablist */}
                <div
                  role="tablist"
                  aria-label="Report flow mode"
                  className="inline-flex shrink-0 self-start rounded-xl border border-slate-400/15 bg-slate-950/80 p-1"
                >
                  {(['lost', 'found'] as const).map((tab) => {
                    const active = mode === tab
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleModeChange(tab)}
                        className={`relative flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                          active
                            ? 'text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="intake-mode-pill"
                            transition={{
                              type: 'spring',
                              stiffness: 380,
                              damping: 30,
                            }}
                            className={`absolute inset-0 rounded-lg border ${
                              tab === 'lost'
                                ? 'border-cyan-400/40 bg-cyan-500/15'
                                : 'border-violet-400/40 bg-violet-500/15'
                            }`}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          {tab === 'lost' ? (
                            <Search className="h-3.5 w-3.5 text-cyan-300" />
                          ) : (
                            <PackageCheck className="h-3.5 w-3.5 text-violet-300" />
                          )}
                          <span>
                            {tab === 'lost' ? 'Lost Item' : 'Found Item'}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close report modal"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-400/25 bg-slate-900/80 text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Two-Column Body */}
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scroll-smooth px-4 py-4 sm:px-6 sm:py-5">
          <div className="grid items-start gap-5 lg:grid-cols-12">
            <ReportForm
              mode={mode}
              title={title}
              category={category}
              description={description}
              location={location}
              timestamp={timestamp}
              hiddenPrompt={hiddenPrompt}
              hiddenDetail={hiddenDetail}
              reporterAlias={reporterAlias}
              reporterContact={reporterContact}
              imagePreviewUrl={imagePreviewUrl}
              uploadStatus={uploadStatus}
              uploadError={uploadError}
              uploadedFingerprint={uploadedFingerprint}
              submitError={submitError}
              isSubmitting={scanState === 'scanning'}
              fileInputRef={fileInputRef}
              onTitleChange={setTitle}
              onCategoryChange={setCategory}
              onDescriptionChange={setDescription}
              onLocationChange={setLocation}
              onTimestampChange={setTimestamp}
              onHiddenPromptChange={setHiddenPrompt}
              onHiddenDetailChange={setHiddenDetail}
              onAliasChange={setReporterAlias}
              onContactChange={setReporterContact}
              onPrefillSample={() => loadPresetForMode(mode)}
              onFileChange={handleFileChange}
              onClearImage={clearUploadedImage}
              onSubmit={handleSubmitAndMatch}
            />

            {/* Right Column: Agent Matches, Verification & Saved DB */}
            <div className="flex min-w-0 flex-col justify-between gap-3.5 rounded-2xl border border-slate-400/14 bg-[#02050e]/85 p-4 lg:col-span-7">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-400/12 pb-2.5">
                  <div
                    role="tablist"
                    aria-label="Results panel view"
                    className="flex items-center gap-2"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightTab === 'feed'}
                      onClick={() => setRightTab('feed')}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        rightTab === 'feed'
                          ? 'border border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Agent Match Feed
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={rightTab === 'database'}
                      onClick={() => setRightTab('database')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        rightTab === 'database'
                          ? 'border border-violet-400/35 bg-violet-500/15 text-violet-200'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Database className="h-3 w-3" />
                      <span>Saved DB ({dbReports.length})</span>
                    </button>
                  </div>

                  <DemoBadge
                    label={
                      usingOfflineFallback
                        ? 'Simulated Fallback'
                        : 'Explainable Scoring'
                    }
                    variant="subtle"
                  />
                </div>

                {rightTab === 'database' ? (
                  <div role="tabpanel" aria-label="Saved Database Records">
                    <RegistryDatabasePanel
                      reports={dbReports}
                      filterType={dbFilter}
                      searchQuery={dbSearch}
                      backendOnline={backendOnline}
                      onFilterChange={setDbFilter}
                      onSearchChange={setDbSearch}
                      onInspectReport={handleInspectReportFromDb}
                    />
                  </div>
                ) : (
                  <div role="tabpanel" aria-label="Agent Match Feed" className="space-y-3.5">
                    <MatchResultsPanel
                      mode={mode}
                      scanState={scanState}
                      completedAgentCount={completedAgentCount}
                      usingOfflineFallback={usingOfflineFallback}
                      createdReportId={createdReportId}
                      liveMatches={liveMatches}
                      activePreset={activePreset}
                      reducedMotion={reducedMotion}
                      onVerifyMatch={handleOpenChallenge}
                    />

                    <VerificationChallengeCard
                      challenge={activeChallenge}
                      loading={verifyLoading}
                      outcome={verifyOutcome}
                      onSubmitAnswer={handleAnswerChallenge}
                    />
                  </div>
                )}
              </div>

              <p className="border-t border-slate-400/10 pt-2.5 font-mono text-[10px] leading-relaxed text-slate-400">
                NOTE: Reports &amp; EXIF-stripped images persist in SQLite. Pixel
                dHash + NLP matching explains why items matched while keeping
                private clues redacted until verification passes.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function ReportIntakeOverlay({
  isOpen,
  initialMode,
  inspectTarget,
  onClose,
  onActivityUpdated,
}: ReportIntakeOverlayProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <ReportIntakeDialog
          key={`${initialMode}-${inspectTarget?.id ?? 'new'}`}
          initialMode={initialMode}
          inspectTarget={inspectTarget}
          onClose={onClose}
          onActivityUpdated={onActivityUpdated}
        />
      )}
    </AnimatePresence>
  )
}
