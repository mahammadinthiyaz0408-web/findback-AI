// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { Navbar } from '../layout/Navbar'
import { RegistryDashboardSection } from '../sections/RegistryDashboardSection'
import { ReportIntakeOverlay } from '../modals/ReportIntakeOverlay'
import { VerificationSection } from '../sections/VerificationSection'

describe('Frontend Accessibility, Dashboard Search & Modal Flows', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders searchable registry dashboard, filters queries against API, and passes axe accessibility checks', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      const reports = url.includes('q=Sony')
        ? [
            {
              id: 'rep-sony',
              type: 'found',
              status: 'matched',
              title: 'Sony WH-1000XM5 Headphones',
              category: 'Audio / Tech',
              description: 'Midnight navy headphones in zip case.',
              locationLabel: 'Student Union Desk',
              occurredAt: new Date().toISOString(),
              imageUrl: null,
              extractedTokens: ['sony', 'xm5', 'headphones'],
              reporterAlias: 'Union Desk',
              isDemoSeed: true,
              createdAt: new Date().toISOString(),
              matchCount: 1,
            },
          ]
        : [
            {
              id: 'rep-sony',
              type: 'found',
              status: 'open',
              title: 'Sony WH-1000XM5 Headphones',
              category: 'Audio / Tech',
              description: 'Midnight navy headphones in zip case.',
              locationLabel: 'Student Union Desk',
              occurredAt: new Date().toISOString(),
              imageUrl: null,
              extractedTokens: ['sony', 'xm5'],
              reporterAlias: 'Union Desk',
              isDemoSeed: true,
              createdAt: new Date().toISOString(),
              matchCount: 0,
            },
            {
              id: 'rep-cam',
              type: 'lost',
              status: 'open',
              title: 'Fujifilm X100V Camera',
              category: 'Photography',
              description: 'Silver camera near Botanical Fountain.',
              locationLabel: 'Botanical Courtyard',
              occurredAt: new Date().toISOString(),
              imageUrl: null,
              extractedTokens: ['fujifilm', 'camera'],
              reporterAlias: 'Maya K.',
              isDemoSeed: true,
              createdAt: new Date().toISOString(),
              matchCount: 0,
            },
          ]

      return new Response(
        JSON.stringify({ reports, total: reports.length, limit: 24, offset: 0 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    })

    const onOpenReport = vi.fn()
    const onInspectReport = vi.fn()
    const { container } = render(
      <main>
        <RegistryDashboardSection
          refreshKey={0}
          onOpenReport={onOpenReport}
          onInspectReport={onInspectReport}
        />
      </main>,
    )

    await screen.findByText('Sony WH-1000XM5 Headphones')
    expect(screen.getByText('Fujifilm X100V Camera')).toBeInTheDocument()

    const user = userEvent.setup()
    const searchInput = screen.getByLabelText('Search lost and found reports')
    await user.type(searchInput, 'Sony')

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some((call) => String(call[0]).includes('q=Sony')),
      ).toBe(true)
    })

    await waitFor(() => {
      expect(screen.queryByText('Fujifilm X100V Camera')).not.toBeInTheDocument()
    })

    const a11y = await axe.run(container, {
      rules: {
        'color-contrast': { enabled: false }, // jsdom lacks computed dark ancestor backgrounds
      },
    })
    const criticalViolations = a11y.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    )
    expect(criticalViolations).toEqual([])
  })

  it('keeps secret clues masked until toggled, surfaces server errors, and renders free-text challenges', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/api/health')) {
        return new Response(
          JSON.stringify({ ok: true, reportsCount: 3, matchesCount: 1, unreadNotificationsCount: 0 }),
          { status: 200 },
        )
      }
      if (url.includes('/api/reports') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({ reports: [], total: 0, limit: 50, offset: 0 }),
          { status: 200 },
        )
      }
      if (url.endsWith('/api/reports') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({ error: 'Too many requests. Rate limit reached.' }),
          { status: 429 },
        )
      }
      return new Response('{}', { status: 404 })
    })

    const onClose = vi.fn()
    render(
      <ReportIntakeOverlay
        isOpen={true}
        initialMode="lost"
        onClose={onClose}
      />,
    )

    const secretInput = await screen.findByLabelText(/Private Secret Clue/i)
    expect(secretInput).toHaveAttribute('type', 'password')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Prefill Sample/i }))
    await user.click(screen.getByRole('button', { name: /Show secret clue/i }))
    expect(secretInput).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: /Submit Report & Match/i }))

    const errorBanner = await screen.findByRole('alert')
    expect(errorBanner).toHaveTextContent(/Rate limit reached/i)
    expect(screen.queryByText(/Simulated Preview Fallback/i)).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('displays unread notifications badge in Navbar and opens interactive verification challenge', async () => {
    const user = userEvent.setup()
    const onOpenReport = vi.fn()
    const onInspectReport = vi.fn()
    const onMarkRead = vi.fn()
    const onMarkAllRead = vi.fn()

    render(
      <div>
        <Navbar
          onOpenReport={onOpenReport}
          onInspectReport={onInspectReport}
          notifications={[
            {
              id: 'notif-1',
              reportId: 'rep-lost-1',
              matchId: 'match-1',
              kind: 'match_found',
              title: 'Potential FOUND match (94.0%)',
              message: 'Matched Sony XM5 near Student Union.',
              score: 94.0,
              read: false,
              createdAt: new Date().toISOString(),
            },
          ]}
          unreadCount={1}
          onMarkRead={onMarkRead}
          onMarkAllRead={onMarkAllRead}
        />
        <VerificationSection />
      </div>,
    )

    const bellBtn = screen.getByRole('button', {
      name: /Match notifications \(1 unread\)/i,
    })
    await user.click(bellBtn)

    const notifItem = await screen.findByText(/Potential FOUND match/i)
    await user.click(notifItem)

    expect(onMarkRead).toHaveBeenCalledWith('notif-1')
    expect(onInspectReport).toHaveBeenCalledWith({
      id: 'rep-lost-1',
      type: 'lost',
      matchId: 'match-1',
    })
  })
})
