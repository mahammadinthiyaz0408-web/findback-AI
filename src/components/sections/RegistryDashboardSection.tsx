import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Database,
  Lock,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  fetchReports,
  REPORT_CATEGORIES,
  type PublicReportDto,
} from '../../api/client'
import { formatDisplayDateTime } from '../../utils/timeFormat'
import type { InspectTarget } from '../modals/ReportIntakeOverlay'
import { DemoBadge } from '../ui/DemoBadge'
import { GlassCard } from '../ui/GlassCard'
import { TextReveal } from '../ui/TextReveal'

interface RegistryDashboardSectionProps {
  refreshKey: number
  onOpenReport: (mode: 'lost' | 'found') => void
  onInspectReport: (target: InspectTarget) => void
}

export function RegistryDashboardSection({
  refreshKey,
  onOpenReport,
  onInspectReport,
}: RegistryDashboardSectionProps) {
  const [reports, setReports] = useState<PublicReportDto[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'open' | 'matched' | 'verified'
  >('all')
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim())
    }, 220)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const [manualReloadKey, setManualReloadKey] = useState(0)

  const handleRefresh = useCallback(() => {
    setLoading(true)
    setError(null)
    setManualReloadKey((k) => k + 1)
  }, [])

  useEffect(() => {
    let active = true
    fetchReports({
      type: typeFilter === 'all' ? undefined : typeFilter,
      category: categoryFilter === 'all' ? undefined : categoryFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
      q: debouncedQuery || undefined,
      limit: 24,
    })
      .then((res) => {
        if (!active) return
        setReports(res.reports)
        setTotal(res.total)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(
          err instanceof Error
            ? err.message
            : 'Live SQLite registry unavailable.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [typeFilter, categoryFilter, statusFilter, debouncedQuery, refreshKey, manualReloadKey])

  return (
    <section
      id="registry"
      aria-labelledby="registry-heading"
      className="relative border-t border-slate-400/10 py-24 sm:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-1/4 h-[380px] w-[380px] rounded-full bg-cyan-500/8 blur-[130px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <DemoBadge
              label="Live SQLite Database · Redacted Registry"
              variant="cyan"
            />
            <h2
              id="registry-heading"
              className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
            >
              <TextReveal>
                <span>Searchable Lost &amp; Found Registry</span>
              </TextReveal>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Filter live database records by keyword, item type, category, or
              match status. Identifying secrets and personal contacts stay masked
              until ownership verification passes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-400/20 bg-slate-900/75 px-3.5 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh ({total})</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenReport('lost')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 font-mono text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Submit New Report</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <GlassCard
          accent="blue"
          interactive={false}
          tilt={false}
          className="mt-8 p-4 sm:p-5"
        >
          <div className="grid gap-3 md:grid-cols-12">
            {/* Search Box */}
            <div className="relative md:col-span-5">
              <label htmlFor="registry-search-input" className="sr-only">
                Search lost and found reports
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="registry-search-input"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title, model, color, location..."
                className="w-full rounded-xl border border-slate-400/20 bg-slate-950/85 py-2 pr-9 pl-9 text-sm text-white placeholder:text-slate-400 focus-visible:border-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search query"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Type Tabs */}
            <div
              role="tablist"
              aria-label="Filter items by lost or found type"
              className="grid grid-cols-3 rounded-xl border border-slate-400/15 bg-slate-950/80 p-1 md:col-span-3"
            >
              {(['all', 'lost', 'found'] as const).map((t) => {
                const active = typeFilter === t
                return (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTypeFilter(t)}
                    className={`cursor-pointer rounded-lg py-1.5 font-mono text-xs uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${active
                        ? 'border border-cyan-400/40 bg-cyan-500/15 font-semibold text-white'
                        : 'text-slate-300 hover:text-white'
                      }`}
                  >
                    {t}
                  </button>
                )
              })}
            </div>

            {/* Category Dropdown */}
            <div className="md:col-span-2">
              <label htmlFor="registry-category-select" className="sr-only">
                Filter by category
              </label>
              <select
                id="registry-category-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-400/20 bg-slate-950/90 px-3 py-2 text-sm text-white focus-visible:border-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <option value="all">All Categories</option>
                {REPORT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="md:col-span-2">
              <label htmlFor="registry-status-select" className="sr-only">
                Filter by verification status
              </label>
              <select
                id="registry-status-select"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as 'all' | 'open' | 'matched' | 'verified',
                  )
                }
                className="w-full rounded-xl border border-slate-400/20 bg-slate-950/90 px-3 py-2 text-sm text-white focus-visible:border-cyan-400/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="matched">Matched</option>
                <option value="verified">Verified</option>
              </select>
            </div>
          </div>
        </GlassCard>

        {/* Live Status & Error Feedback */}
        <div aria-live="polite" className="mt-4 flex items-center justify-between">
          <p className="font-mono text-xs text-slate-400">
            <Database className="mr-1.5 inline h-3.5 w-3.5 text-cyan-400" />
            {loading
              ? 'Querying SQLite records...'
              : `Showing ${reports.length} of ${total} matching public records`}
          </p>
          {(typeFilter !== 'all' ||
            categoryFilter !== 'all' ||
            statusFilter !== 'all' ||
            searchInput) && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all')
                  setCategoryFilter('all')
                  setStatusFilter('all')
                  setSearchInput('')
                }}
                className="cursor-pointer font-mono text-xs text-cyan-300 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                Reset Filters
              </button>
            )}
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-6 text-center text-sm text-amber-200"
          >
            {error} — Ensure the Node backend (`npm run dev` or `npm start`) is
            running.
          </div>
        ) : reports.length === 0 && !loading ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-400/20 bg-slate-950/50 p-10 text-center">
            <p className="font-display text-lg font-semibold text-white">
              No matching records found
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Try clearing filters or submit a new lost or found item above.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reports.map((report) => {
              const hasMatches = (report.matchCount ?? 0) > 0
              const isVerified = report.status === 'verified'

              return (
                <GlassCard
                  key={report.id}
                  accent={report.type === 'lost' ? 'cyan' : 'purple'}
                  tilt={false}
                  className="p-5"
                  contentClassName="flex h-full flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${report.type === 'lost'
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : 'bg-violet-500/20 text-violet-200'
                            }`}
                        >
                          {report.type}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${isVerified
                              ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                              : hasMatches
                                ? 'border-blue-400/40 bg-blue-500/10 text-blue-200'
                                : 'border-slate-400/20 bg-slate-900 text-slate-300'
                            }`}
                        >
                          {report.status}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">
                        {report.category}
                      </span>
                    </div>

                    <div className="mt-3 flex items-start gap-3">
                      {report.imageUrl ? (
                        <img
                          src={report.imageUrl}
                          alt={report.title}
                          className="h-14 w-14 shrink-0 rounded-xl border border-slate-400/20 object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-400/15 bg-slate-950/75 text-cyan-300">
                          {report.type === 'lost' ? (
                            <Search className="h-5 w-5" />
                          ) : (
                            <PackageCheck className="h-5 w-5 text-violet-300" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-1 font-display text-base font-bold text-white">
                          {report.title}
                        </h3>
                        <p className="mt-1 flex items-center gap-1 truncate font-mono text-[11px] text-slate-300">
                          <MapPin className="h-3 w-3 shrink-0 text-cyan-400" />
                          <span className="truncate">{report.locationLabel}</span>
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-300">
                      {report.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {report.extractedTokens.slice(0, 4).map((tok) => (
                        <span
                          key={tok}
                          className="rounded border border-slate-400/15 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                        >
                          #{tok}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-slate-400/10 pt-3">
                    <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Lock className="h-3 w-3 text-violet-300" />
                        <span>Clue &amp; Contact Redacted</span>
                      </span>
                      <span>{formatDisplayDateTime(report.occurredAt)}</span>
                    </div>

                    {hasMatches ? (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectReport({ id: report.id, type: report.type })
                        }
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/12 px-3 py-2 font-mono text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        {isVerified ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        <span>
                          Inspect {report.matchCount} Match
                          {report.matchCount === 1 ? '' : 'es'} &amp; Verify
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenReport(report.type === 'lost' ? 'found' : 'lost')
                        }
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-400/20 bg-slate-900/80 px-3 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-violet-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        <span>
                          Report Matching{' '}
                          {report.type === 'lost' ? 'Found' : 'Lost'} Item
                        </span>
                      </button>
                    )}
                  </div>
                </GlassCard>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
