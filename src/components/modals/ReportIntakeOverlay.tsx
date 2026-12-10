import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  Database,
  ImagePlus,
  Loader2,
  Lock,
  MapPin,
  PackageCheck,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react'
import {
  checkBackendHealth,
  fetchReports,
  fetchVerificationChallenge,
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
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { DemoBadge } from '../ui/DemoBadge'
import { GlowButton } from '../ui/GlowButton'

interface ReportIntakeOverlayProps {
  isOpen: boolean
  initialMode: 'lost' | 'found'
  onClose: () => void
}

const CATEGORIES = [
  'Audio / Tech',
  'Electronics',
  'Photography',
  'Personal Essentials',
  'Bags & Luggage',
  'Documents & IDs',
  'Other',
]

function getPresetForMode(mode: 'lost' | 'found'): SampleReportPreset {
  return (
    SAMPLE_REPORT_PRESETS.find((preset) => preset.mode === mode) ??
    SAMPLE_REPORT_PRESETS[0]
  )
}

function ReportIntakeDialog({
  initialMode,
  onClose,
}: {
  initialMode: 'lost' | 'found'
  onClose: () => void
}) {
  const reducedMotion = useReducedMotionPref()
  const initialPreset = getPresetForMode(initialMode)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [mode, setMode] = useState<'lost' | 'found'>(initialMode)
  const [rightTab, setRightTab] = useState<'feed' | 'database'>('feed')
  const [title, setTitle] = useState(initialPreset.title)
  const [category, setCategory] = useState(initialPreset.category)
  const [description, setDescription] = useState(initialPreset.description)
  const [location, setLocation] = useState(initialPreset.location)
  const [timestamp, setTimestamp] = useState(() =>
    new Date().toISOString().slice(0, 16).replace('T', ' '),
  )
  const [hiddenPrompt, setHiddenPrompt] = useState(
    'Identify the hidden distinguishing detail or mark on this item:',
  )
  const [hiddenDetail, setHiddenDetail] = useState(initialPreset.hiddenDetail)
  const [reporterAlias, setReporterAlias] = useState('Alex R.')
  const [reporterContact, setReporterContact] = useState('alex.demo@findback.local')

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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    let active = true
    checkBackendHealth()
      .then(() => {
        if (active) setBackendOnline(true)
        return fetchReports()
      })
      .then((res) => {
        if (active && res) setDbReports(res.reports)
      })
      .catch(() => {
        if (active) setBackendOnline(false)
      })
    return () => {
      active = false
    }
  }, [])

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
    setTimestamp(new Date().toISOString().slice(0, 16).replace('T', ' '))
    setHiddenDetail(preset.hiddenDetail)
    setSubmitError(null)
    setActiveChallenge(null)
    setVerifyOutcome(null)
  }

  const handleModeChange = (nextMode: 'lost' | 'found') => {
    setMode(nextMode)
    loadPresetForMode(nextMode)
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
          : 'Upload failed (preview kept locally for demo).',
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

    const minAnimMs = reducedMotion ? 260 : 1250
    const startedAt = Date.now()

    try {
      const response = await submitReport({
        type: mode,
        title,
        category,
        description,
        locationLabel: location,
        occurredAt: timestamp,
        imageUrl: uploadedImageUrl,
        imageFingerprint: uploadedFingerprint,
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

      // Refresh persisted DB feed
      fetchReports()
        .then((res) => setDbReports(res.reports))
        .catch(() => {})
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach backend API.'
      // If validation failed on server, surface error clearly instead of masking it
      if (
        message.includes('Validation') ||
        message.includes('must be') ||
        message.includes('required')
      ) {
        setSubmitError(message)
        setScanState('idle')
        return
      }

      // Network / offline backend fallback so Phase 1 demo remains functional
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
      const challenge = await fetchVerificationChallenge(matchId)
      setActiveChallenge(challenge)
    } catch {
      setSubmitError('Failed to load verification challenge.')
    } finally {
      setVerifyLoading(false)
    }
  }

  const handleAnswerChallenge = async (matchId: string, option: string) => {
    setVerifyLoading(true)
    try {
      const result = await verifyOwnershipClaim(matchId, option)
      setVerifyOutcome(result)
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

  const filteredReports =
    dbFilter === 'all'
      ? dbReports
      : dbReports.filter((r) => r.type === dbFilter)

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Report Lost or Found Item"
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#010308]/85 p-3 backdrop-blur-xl sm:p-5"
      onClick={onClose}
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: 14, scale: 0.985 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        onClick={(event) => event.stopPropagation()}
        className="glass-panel animated-gradient-border relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl sm:max-h-[min(90vh,780px)] sm:rounded-3xl"
      >
        {/* Pinned Header: Always visible while modal body scrolls */}
        <div className="shrink-0 border-b border-slate-400/12 bg-[#060b18]/90 px-4 pt-4 pb-3.5 backdrop-blur-md sm:px-6 sm:pt-5 sm:pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DemoBadge
                  label={
                    backendOnline === true
                      ? 'SQLite Persistent DB · Heuristic AI Matcher'
                      : backendOnline === false
                        ? 'Offline Demo Fallback · Simulated Results'
                        : 'Connecting to Local MVP Server...'
                  }
                  variant={backendOnline === true ? 'cyan' : 'purple'}
                  className="max-w-full truncate"
                />
              </div>

              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                    {mode === 'lost' ? 'Report Lost Item' : 'Report Found Item'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
                    Submit item details &amp; photo to persist in SQLite and run
                    heuristic multi-agent matching.
                  </p>
                </div>

                {/* Mode Switcher */}
                <div className="inline-flex shrink-0 self-start rounded-xl border border-slate-400/15 bg-slate-950/80 p-1">
                  {(['lost', 'found'] as const).map((tab) => {
                    const active = mode === tab
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => handleModeChange(tab)}
                        className={`relative flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                          active
                            ? 'text-white'
                            : 'text-slate-400 hover:text-slate-200'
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
              type="button"
              onClick={onClose}
              aria-label="Close report modal"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-400/20 bg-slate-900/80 text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Two-Column Body */}
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scroll-smooth px-4 py-4 sm:px-6 sm:py-5">
          <div className="grid items-start gap-5 lg:grid-cols-12">
            {/* Left Column: Real Report Submission Form */}
            <form
              onSubmit={handleSubmitAndMatch}
              className="min-w-0 space-y-3 lg:col-span-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-wider text-cyan-300 uppercase">
                  Report Details
                </span>
                <button
                  type="button"
                  onClick={() => loadPresetForMode(mode)}
                  className="cursor-pointer rounded-lg border border-slate-400/20 bg-slate-900/70 px-2.5 py-1 font-mono text-[10px] text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white"
                >
                  Prefill Sample
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="min-w-0 sm:col-span-2">
                  <label
                    htmlFor="demo-item-title"
                    className="block font-mono text-[10px] tracking-wider text-slate-400 uppercase"
                  >
                    Item Title
                  </label>
                  <input
                    id="demo-item-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    minLength={3}
                    className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor="demo-item-cat"
                    className="block font-mono text-[10px] tracking-wider text-slate-400 uppercase"
                  >
                    Category
                  </label>
                  <select
                    id="demo-item-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/90 px-2.5 py-1.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="demo-item-desc"
                  className="block font-mono text-[10px] tracking-wider text-slate-400 uppercase"
                >
                  Description
                </label>
                <textarea
                  id="demo-item-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  minLength={6}
                  className="mt-1 w-full resize-none rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm leading-snug text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label
                    htmlFor="demo-item-loc"
                    className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase"
                  >
                    <MapPin className="h-3 w-3 shrink-0 text-cyan-400" />
                    <span>Location</span>
                  </label>
                  <input
                    id="demo-item-loc"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor="demo-item-time"
                    className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-400 uppercase"
                  >
                    <Clock className="h-3 w-3 shrink-0 text-violet-400" />
                    <span>Date / Time</span>
                  </label>
                  <input
                    id="demo-item-time"
                    type="text"
                    value={timestamp}
                    onChange={(e) => setTimestamp(e.target.value)}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Hidden Verification Prompt & Answer */}
              <div className="rounded-xl border border-violet-400/20 bg-violet-500/[0.04] p-2.5 space-y-2">
                <div>
                  <label
                    htmlFor="demo-item-prompt"
                    className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-violet-300 uppercase"
                  >
                    <Lock className="h-3 w-3 shrink-0" />
                    <span>Ownership Challenge Prompt (Public)</span>
                  </label>
                  <input
                    id="demo-item-prompt"
                    type="text"
                    value={hiddenPrompt}
                    onChange={(e) => setHiddenPrompt(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-400/20 bg-slate-950/80 px-2.5 py-1 text-xs text-white focus:border-violet-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="demo-item-secret"
                    className="block font-mono text-[10px] tracking-wider text-violet-300 uppercase"
                  >
                    Private Secret Clue (Hashed Server-Side)
                  </label>
                  <input
                    id="demo-item-secret"
                    type="text"
                    value={hiddenDetail}
                    onChange={(e) => setHiddenDetail(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-violet-400/25 bg-slate-950/80 px-2.5 py-1 text-xs text-white focus:border-violet-400/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Protected Reporter Info */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label
                    htmlFor="demo-alias"
                    className="block font-mono text-[10px] tracking-wider text-slate-400 uppercase"
                  >
                    Display Alias
                  </label>
                  <input
                    id="demo-alias"
                    type="text"
                    value={reporterAlias}
                    onChange={(e) => setReporterAlias(e.target.value)}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label
                    htmlFor="demo-contact"
                    className="block font-mono text-[10px] tracking-wider text-slate-400 uppercase"
                  >
                    Contact (Locked Until Verified)
                  </label>
                  <input
                    id="demo-contact"
                    type="text"
                    value={reporterContact}
                    onChange={(e) => setReporterContact(e.target.value)}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Real File Upload Picker */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                  id="real-image-upload"
                />

                {!imagePreviewUrl ? (
                  <label
                    htmlFor="real-image-upload"
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-slate-400/25 bg-slate-950/60 px-3.5 py-2.5 text-left transition-colors hover:border-cyan-400/50"
                  >
                    <div className="flex min-w-0 items-center gap-2 text-xs text-slate-300">
                      <ImagePlus className="h-4 w-4 shrink-0 text-cyan-400" />
                      <span className="truncate">
                        Upload item photo (JPEG, PNG, WebP · max 5MB)
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-cyan-300 uppercase">
                      BROWSE
                    </span>
                  </label>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-400/30 bg-slate-950/80 p-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={imagePreviewUrl}
                        alt="Uploaded item preview"
                        className="h-10 w-10 shrink-0 rounded-lg object-cover border border-slate-400/20"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[10px] text-cyan-300 uppercase">
                          {uploadStatus === 'uploading'
                            ? 'Uploading & Fingerprinting...'
                            : uploadStatus === 'ready'
                              ? 'Uploaded to Server Storage'
                              : 'Local Preview (Upload Fallback)'}
                        </p>
                        {uploadError && (
                          <p className="truncate text-[10px] text-amber-300">
                            {uploadError}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearUploadedImage}
                      aria-label="Remove uploaded photo"
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-400/20 text-slate-400 hover:border-rose-400/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {submitError && (
                <p className="rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 font-mono text-xs text-rose-200">
                  {submitError}
                </p>
              )}

              <GlowButton
                type="submit"
                variant={mode === 'lost' ? 'primary' : 'secondary'}
                size="md"
                className="w-full py-2.5"
                disabled={scanState === 'scanning' || uploadStatus === 'uploading'}
                icon={<Sparkles className="h-4 w-4" />}
              >
                {scanState === 'scanning'
                  ? 'Persisting & Running Match...'
                  : 'Submit Report & Match'}
              </GlowButton>
            </form>

            {/* Right Column: Live Agent Processing, Real Matches, Inline Verification & Saved DB */}
            <div className="flex min-w-0 flex-col justify-between gap-3.5 rounded-2xl border border-slate-400/14 bg-[#02050e]/85 p-4 lg:col-span-7">
              <div className="space-y-3.5">
                {/* Right Panel Tab Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-400/12 pb-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRightTab('feed')}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors ${
                        rightTab === 'feed'
                          ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/35'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Agent Match Feed
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightTab('database')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors ${
                        rightTab === 'database'
                          ? 'bg-violet-500/15 text-violet-200 border border-violet-400/35'
                          : 'text-slate-400 hover:text-white'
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
                        : 'Heuristic AI Scoring'
                    }
                    variant="subtle"
                  />
                </div>

                {rightTab === 'database' ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-slate-400 uppercase">
                        Public Redacted Reports (Private Clues &amp; Contacts Hidden)
                      </span>
                      <div className="flex gap-1">
                        {(['all', 'lost', 'found'] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setDbFilter(f)}
                            className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[10px] uppercase ${
                              dbFilter === f
                                ? 'bg-cyan-500/20 text-cyan-200'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredReports.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-400/20 p-6 text-center text-xs text-slate-400">
                        {backendOnline === false
                          ? 'Start full-stack server with "npm run dev" to inspect live SQLite reports.'
                          : 'No persisted reports match this filter yet.'}
                      </div>
                    ) : (
                      <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                        {filteredReports.map((rep) => (
                          <div
                            key={rep.id}
                            className="flex items-start gap-3 rounded-xl border border-slate-400/15 bg-slate-900/70 p-3"
                          >
                            {rep.imageUrl && (
                              <img
                                src={rep.imageUrl}
                                alt={rep.title}
                                className="h-12 w-12 shrink-0 rounded-lg border border-slate-400/20 object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span
                                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                                    rep.type === 'lost'
                                      ? 'bg-cyan-500/20 text-cyan-200'
                                      : 'bg-violet-500/20 text-violet-200'
                                  }`}
                                >
                                  {rep.type}
                                </span>
                                <span className="font-mono text-[9px] text-slate-400">
                                  {rep.category}
                                  {rep.isDemoSeed ? ' · Seeded Sample' : ' · Live User'}
                                </span>
                              </div>
                              <p className="mt-1 truncate font-display text-sm font-semibold text-white">
                                {rep.title}
                              </p>
                              <p className="truncate text-xs text-slate-400">
                                {rep.locationLabel} · by {rep.reporterAlias}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Compact 2x2 Agent Pipeline Grid */}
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
                                {isComplete
                                  ? 'OK'
                                  : isProcessing
                                    ? 'SCAN'
                                    : 'WAIT'}
                              </span>
                            </div>

                            <p className="mt-1 line-clamp-2 pl-5 text-[11px] leading-snug text-slate-400">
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
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          Submit a real report (or prefill a sample matching one of
                          the pre-seeded items) to persist it and verify ownership
                          in real time.
                        </p>
                      </div>
                    )}

                    {scanState === 'scanning' && (
                      <div className="flex items-center justify-center gap-2.5 rounded-xl border border-blue-400/25 bg-blue-500/[0.05] px-4 py-4 font-mono text-xs text-cyan-200">
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" />
                        <span className="truncate">
                          Saving report &amp; running multi-agent heuristic matcher...
                        </span>
                      </div>
                    )}

                    {/* Real Persisted Matches OR Fallback Demo Matches */}
                    {scanState === 'done' && !usingOfflineFallback && (
                      <div className="space-y-2.5 border-t border-slate-400/12 pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-400 uppercase">
                          <span className="min-w-0 truncate text-cyan-300">
                            Saved ID: {createdReportId}
                          </span>
                          <span className="shrink-0">
                            {liveMatches.length} DB Match
                            {liveMatches.length === 1 ? '' : 'es'}
                          </span>
                        </div>

                        {liveMatches.length === 0 ? (
                          <div className="rounded-xl border border-slate-400/15 bg-slate-900/60 p-4 text-center text-xs text-slate-300">
                            Report saved to SQLite! No opposite-type match scored
                            above threshold yet—submit a matching{' '}
                            {mode === 'lost' ? 'Found' : 'Lost'} item to trigger a
                            match.
                          </div>
                        ) : (
                          liveMatches.map((match, idx) => (
                            <motion.div
                              key={match.id}
                              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.08 }}
                              className="rounded-xl border border-cyan-400/30 bg-slate-900/80 p-3.5"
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
                                      <span className="font-mono text-[10px] text-cyan-300">
                                        LIVE DB MATCH · HEURISTIC AI
                                      </span>
                                    </div>
                                    <h4 className="mt-1 truncate font-display text-sm font-semibold text-white">
                                      {match.counterpart?.title ?? 'Matched Report'}
                                    </h4>
                                    <p className="mt-0.5 truncate text-xs text-slate-400">
                                      {match.counterpart?.locationLabel} ·{' '}
                                      {match.counterpart?.category}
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

                              <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-slate-400/10 pt-2 font-mono text-[10px] text-slate-300 sm:grid-cols-4">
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

                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/10 pt-2.5">
                                <span className="truncate font-mono text-[10px] text-slate-400">
                                  {match.agentTraces[1] ?? match.agentTraces[0]}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenChallenge(match.id)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-violet-200 transition-colors hover:border-cyan-400/60 hover:text-white"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                                  <span>Verify Ownership</span>
                                </button>
                              </div>
                            </motion.div>
                          ))
                        )}

                        {/* Inline Real Server-Verified Ownership Challenge */}
                        {verifyLoading && !activeChallenge && (
                          <div className="flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/[0.06] p-3 font-mono text-xs text-violet-200">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Loading server verification challenge...</span>
                          </div>
                        )}

                        {activeChallenge && (
                          <div className="rounded-xl border border-violet-400/35 bg-slate-950/90 p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-violet-200 uppercase">
                                {verifyOutcome?.passed || activeChallenge.passed ? (
                                  <Unlock className="h-3.5 w-3.5 text-cyan-300" />
                                ) : (
                                  <Lock className="h-3.5 w-3.5 text-violet-300" />
                                )}
                                <span>Server Ownership Verification</span>
                              </span>
                              <span className="font-mono text-[10px] text-slate-400">
                                Max {activeChallenge.maxAttempts} attempts
                              </span>
                            </div>

                            <p className="font-display text-xs font-semibold text-white">
                              {activeChallenge.prompt}
                            </p>

                            <div className="space-y-1.5">
                              {activeChallenge.options.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={
                                    verifyLoading ||
                                    Boolean(verifyOutcome?.passed) ||
                                    activeChallenge.passed
                                  }
                                  onClick={() =>
                                    handleAnswerChallenge(activeChallenge.matchId, opt)
                                  }
                                  className="block w-full cursor-pointer rounded-lg border border-slate-400/20 bg-slate-900/75 px-3 py-2 text-left text-xs text-slate-100 transition-colors hover:border-cyan-400/50 disabled:cursor-default disabled:opacity-75"
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>

                            {verifyOutcome && (
                              <div
                                className={`rounded-lg border p-2.5 font-mono text-[11px] ${
                                  verifyOutcome.passed
                                    ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                                    : 'border-rose-400/40 bg-rose-500/10 text-rose-200'
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  {verifyOutcome.passed ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                                  )}
                                  <span>{verifyOutcome.message}</span>
                                </div>
                                {verifyOutcome.passed && (
                                  <div className="mt-2 space-y-1 border-t border-cyan-400/20 pt-2 text-[10px] text-slate-100">
                                    <p className="flex items-center gap-1.5">
                                      <QrCode className="h-3.5 w-3.5 text-cyan-300" />
                                      <span>
                                        Handoff Code: {verifyOutcome.handoffCode} ·{' '}
                                        {verifyOutcome.handoffDesk}
                                      </span>
                                    </p>
                                    <p>
                                      Unlocked Contact:{' '}
                                      {verifyOutcome.protectedContact} (
                                      {verifyOutcome.reporterAlias})
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Offline Demo Fallback Match Cards (Only if backend unreachable) */}
                    {scanState === 'done' && usingOfflineFallback && (
                      <div className="space-y-2.5 border-t border-slate-400/12 pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-amber-300 uppercase">
                          <span>Backend Offline — Simulated Demo Fallback</span>
                          <span className="text-slate-400">
                            Run npm run dev
                          </span>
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
                                <p className="truncate text-xs text-slate-400">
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
                )}
              </div>

              <p className="border-t border-slate-400/10 pt-2.5 font-mono text-[10px] leading-relaxed text-slate-500">
                NOTE: Reports &amp; images persist locally in SQLite. Multi-agent
                matching uses deterministic heuristic scoring labeled as simulated
                AI analysis.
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
  onClose,
}: ReportIntakeOverlayProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <ReportIntakeDialog
          key={initialMode}
          initialMode={initialMode}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}
