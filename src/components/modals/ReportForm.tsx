import {
  useState,
  type ChangeEvent,
  type RefObject,
  type SubmitEvent,
} from 'react'
import {
  Clock,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  MapPin,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { REPORT_CATEGORIES, type ImageFingerprintDto } from '../../api/client'
import { GlowButton } from '../ui/GlowButton'

interface ReportFormProps {
  mode: 'lost' | 'found'
  title: string
  category: string
  description: string
  location: string
  timestamp: string
  hiddenPrompt: string
  hiddenDetail: string
  reporterAlias: string
  reporterContact: string
  imagePreviewUrl: string | null
  uploadStatus: 'idle' | 'uploading' | 'ready' | 'error'
  uploadError: string | null
  uploadedFingerprint: ImageFingerprintDto | null
  submitError: string | null
  isSubmitting: boolean
  fileInputRef: RefObject<HTMLInputElement | null>
  onTitleChange: (val: string) => void
  onCategoryChange: (val: string) => void
  onDescriptionChange: (val: string) => void
  onLocationChange: (val: string) => void
  onTimestampChange: (val: string) => void
  onHiddenPromptChange: (val: string) => void
  onHiddenDetailChange: (val: string) => void
  onAliasChange: (val: string) => void
  onContactChange: (val: string) => void
  onPrefillSample: () => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onClearImage: () => void
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void
}

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm text-white placeholder:text-slate-400 focus-visible:border-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50'

export function ReportForm({
  mode,
  title,
  category,
  description,
  location,
  timestamp,
  hiddenPrompt,
  hiddenDetail,
  reporterAlias,
  reporterContact,
  imagePreviewUrl,
  uploadStatus,
  uploadError,
  uploadedFingerprint,
  submitError,
  isSubmitting,
  fileInputRef,
  onTitleChange,
  onCategoryChange,
  onDescriptionChange,
  onLocationChange,
  onTimestampChange,
  onHiddenPromptChange,
  onHiddenDetailChange,
  onAliasChange,
  onContactChange,
  onPrefillSample,
  onFileChange,
  onClearImage,
  onSubmit,
}: ReportFormProps) {
  const [showSecret, setShowSecret] = useState(false)

  return (
    <form onSubmit={onSubmit} className="min-w-0 space-y-3 lg:col-span-5" noValidate={false}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] tracking-wider text-cyan-300 uppercase">
          Report Details
        </span>
        <button
          type="button"
          onClick={onPrefillSample}
          className="cursor-pointer rounded-lg border border-slate-400/25 bg-slate-900/75 px-2.5 py-1 font-mono text-[10px] text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          Prefill Sample
        </button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <div className="min-w-0 sm:col-span-2">
          <label
            htmlFor="demo-item-title"
            className="block font-mono text-[10px] tracking-wider text-slate-300 uppercase"
          >
            Item Title
          </label>
          <input
            id="demo-item-title"
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            required
            minLength={3}
            placeholder={
              mode === 'lost'
                ? 'e.g. Sony WH-1000XM5 Headphones'
                : 'e.g. Black Carbon Earbuds Case'
            }
            className={INPUT_CLASS}
          />
        </div>
        <div className="min-w-0">
          <label
            htmlFor="demo-item-cat"
            className="block font-mono text-[10px] tracking-wider text-slate-300 uppercase"
          >
            Category
          </label>
          <select
            id="demo-item-cat"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/90 px-2.5 py-1.5 text-sm text-white focus-visible:border-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
          >
            {REPORT_CATEGORIES.map((c) => (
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
          className="block font-mono text-[10px] tracking-wider text-slate-300 uppercase"
        >
          Description
        </label>
        <textarea
          id="demo-item-desc"
          rows={2}
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          required
          minLength={6}
          placeholder="Color, brand/model, protective case, visible scratches, or accessories..."
          className="mt-1 w-full resize-none rounded-xl border border-slate-400/20 bg-slate-950/80 px-3 py-1.5 text-sm leading-snug text-white placeholder:text-slate-400 focus-visible:border-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
        />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="demo-item-loc"
            className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-300 uppercase"
          >
            <MapPin className="h-3 w-3 shrink-0 text-cyan-400" />
            <span>Location</span>
          </label>
          <input
            id="demo-item-loc"
            type="text"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            required
            placeholder="e.g. Science Hall South Steps"
            className={INPUT_CLASS}
          />
        </div>
        <div className="min-w-0">
          <label
            htmlFor="demo-item-time"
            className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-slate-300 uppercase"
          >
            <Clock className="h-3 w-3 shrink-0 text-violet-400" />
            <span>Date / Time</span>
          </label>
          <input
            id="demo-item-time"
            type="datetime-local"
            value={timestamp}
            onChange={(e) => onTimestampChange(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-slate-400/20 bg-slate-950/80 px-2.5 py-1.5 text-sm text-white [color-scheme:dark] focus-visible:border-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
          />
        </div>
      </div>

      {/* Blind Ownership Clue */}
      <div className="space-y-2 rounded-xl border border-violet-400/25 bg-violet-500/[0.04] p-2.5">
        <div>
          <label
            htmlFor="demo-item-prompt"
            className="flex items-center gap-1.5 font-mono text-[10px] tracking-wider text-violet-200 uppercase"
          >
            <Lock className="h-3 w-3 shrink-0" />
            <span>Verification Prompt (Shown to Claimant)</span>
          </label>
          <input
            id="demo-item-prompt"
            type="text"
            value={hiddenPrompt}
            onChange={(e) => onHiddenPromptChange(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-slate-400/20 bg-slate-950/80 px-2.5 py-1 text-xs text-white placeholder:text-slate-400 focus-visible:border-violet-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/50"
          />
        </div>
        <div>
          <label
            htmlFor="demo-item-secret"
            className="block font-mono text-[10px] tracking-wider text-violet-200 uppercase"
          >
            Private Secret Clue (HMAC-Hashed &amp; Redacted)
          </label>
          <div className="relative mt-1">
            <input
              id="demo-item-secret"
              type={showSecret ? 'text' : 'password'}
              value={hiddenDetail}
              onChange={(e) => onHiddenDetailChange(e.target.value)}
              required
              minLength={2}
              autoComplete="off"
              placeholder="Unique scratch, sticker, lockscreen, or tag code"
              className="w-full rounded-lg border border-violet-400/30 bg-slate-950/80 py-1 pr-9 pl-2.5 text-xs text-white placeholder:text-slate-400 focus-visible:border-violet-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/50"
            />
            <button
              type="button"
              onClick={() => setShowSecret((prev) => !prev)}
              aria-label={showSecret ? 'Hide secret clue' : 'Show secret clue'}
              aria-pressed={showSecret}
              className="absolute inset-y-0 right-1.5 inline-flex cursor-pointer items-center justify-center rounded px-1 text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            >
              {showSecret ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Reporter Identity & Protected Contact */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="demo-alias"
            className="block font-mono text-[10px] tracking-wider text-slate-300 uppercase"
          >
            Display Alias
          </label>
          <input
            id="demo-alias"
            type="text"
            value={reporterAlias}
            onChange={(e) => onAliasChange(e.target.value)}
            required
            minLength={2}
            placeholder="e.g. Jordan P."
            className={INPUT_CLASS}
          />
        </div>
        <div className="min-w-0">
          <label
            htmlFor="demo-contact"
            className="block font-mono text-[10px] tracking-wider text-slate-300 uppercase"
          >
            Contact (Locked Until Verified)
          </label>
          <input
            id="demo-contact"
            type="text"
            value={reporterContact}
            onChange={(e) => onContactChange(e.target.value)}
            required
            minLength={3}
            placeholder="Email or campus desk extension"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* Photo Upload with EXIF Stripping & Pixel dHash */}
      <div>
        <div className="relative">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onFileChange}
            className="peer sr-only"
            id="real-image-upload"
          />

          {!imagePreviewUrl ? (
            <label
              htmlFor="real-image-upload"
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-slate-400/25 bg-slate-950/60 px-3.5 py-2.5 text-left transition-colors peer-focus-visible:border-cyan-400 peer-focus-visible:ring-2 peer-focus-visible:ring-cyan-400 hover:border-cyan-400/50"
            >
              <div className="flex min-w-0 items-center gap-2 text-xs text-slate-200">
                <ImagePlus className="h-4 w-4 shrink-0 text-cyan-400" />
                <span className="truncate">
                  Upload photo (JPEG, PNG, WebP · EXIF stripped, max 5MB)
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-cyan-300 uppercase">
                BROWSE
              </span>
            </label>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-400/35 bg-slate-950/85 p-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={imagePreviewUrl}
                  alt="Uploaded item preview"
                  className="h-10 w-10 shrink-0 rounded-lg border border-slate-400/20 object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate font-mono text-[10px] text-cyan-300 uppercase">
                    {uploadStatus === 'uploading'
                      ? 'Stripping EXIF & Hashing Pixels...'
                      : uploadStatus === 'ready'
                        ? uploadedFingerprint?.visualMethod === 'perceptual_pixel'
                          ? `EXIF Stripped · ${uploadedFingerprint.width}x${uploadedFingerprint.height} Pixel dHash Ready`
                          : 'EXIF Stripped · Stored Safely'
                        : 'Upload Rejected (Local Preview Only)'}
                  </p>
                  {uploadError && (
                    <p role="alert" className="truncate text-[10px] text-amber-300">
                      {uploadError}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onClearImage}
                aria-label="Remove uploaded photo"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-400/20 text-slate-300 hover:border-rose-400/50 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {submitError && (
        <p
          role="alert"
          className="rounded-lg border border-rose-400/45 bg-rose-500/12 px-3 py-2 font-mono text-xs text-rose-200"
        >
          {submitError}
        </p>
      )}

      <GlowButton
        type="submit"
        variant={mode === 'lost' ? 'primary' : 'secondary'}
        size="md"
        className="w-full py-2.5"
        disabled={isSubmitting || uploadStatus === 'uploading'}
        icon={<Sparkles className="h-4 w-4" />}
      >
        {isSubmitting
          ? 'Persisting & Running Match...'
          : 'Submit Report & Match'}
      </GlowButton>
    </form>
  )
}
