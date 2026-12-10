import { ArrowRight, Search } from 'lucide-react'
import type { PublicReportDto } from '../../api/client'

interface RegistryDatabasePanelProps {
  reports: PublicReportDto[]
  filterType: 'all' | 'lost' | 'found'
  searchQuery: string
  backendOnline: boolean | null
  onFilterChange: (next: 'all' | 'lost' | 'found') => void
  onSearchChange: (q: string) => void
  onInspectReport: (report: PublicReportDto) => void
}

export function RegistryDatabasePanel({
  reports,
  filterType,
  searchQuery,
  backendOnline,
  onFilterChange,
  onSearchChange,
  onInspectReport,
}: RegistryDatabasePanelProps) {
  const queryLower = searchQuery.trim().toLowerCase()
  const filtered = reports.filter((r) => {
    if (filterType !== 'all' && r.type !== filterType) return false
    if (!queryLower) return true
    return (
      r.title.toLowerCase().includes(queryLower) ||
      r.description.toLowerCase().includes(queryLower) ||
      r.locationLabel.toLowerCase().includes(queryLower) ||
      r.category.toLowerCase().includes(queryLower)
    )
  })

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] text-slate-300 uppercase">
          Public Redacted Records (Secrets &amp; Contacts Masked)
        </span>
        <div className="flex gap-1" role="group" aria-label="Filter report type">
          {(['all', 'lost', 'found'] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filterType === f}
              onClick={() => onFilterChange(f)}
              className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[10px] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                filterType === f
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <label htmlFor="modal-db-search" className="sr-only">
          Search persisted reports
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          id="modal-db-search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search stored items, location, or category..."
          className="w-full rounded-lg border border-slate-400/20 bg-slate-950/85 py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-slate-400 focus-visible:border-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-400/20 p-6 text-center text-xs text-slate-300">
          {backendOnline === false
            ? 'Start full-stack server with "npm run dev" to inspect live SQLite reports.'
            : 'No persisted reports match your filter.'}
        </div>
      ) : (
        <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
          {filtered.map((rep) => (
            <div
              key={rep.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-400/15 bg-slate-900/75 p-3"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                {rep.imageUrl && (
                  <img
                    src={rep.imageUrl}
                    alt={rep.title}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-400/20 object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                        rep.type === 'lost'
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : 'bg-violet-500/20 text-violet-200'
                      }`}
                    >
                      {rep.type}
                    </span>
                    <span className="rounded border border-slate-400/20 px-1.5 py-0.5 font-mono text-[9px] text-slate-300 uppercase">
                      {rep.status}
                    </span>
                    <span className="font-mono text-[9px] text-slate-400">
                      {rep.category}
                      {rep.isDemoSeed ? ' · Sample' : ' · Live'}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-display text-sm font-semibold text-white">
                    {rep.title}
                  </p>
                  <p className="truncate text-xs text-slate-300">
                    {rep.locationLabel} · by {rep.reporterAlias}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onInspectReport(rep)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[10px] font-semibold text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>
                  {typeof rep.matchCount === 'number' && rep.matchCount > 0
                    ? `Matches (${rep.matchCount})`
                    : 'Inspect'}
                </span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
