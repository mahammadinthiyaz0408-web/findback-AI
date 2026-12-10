import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BrainCircuit,
  Compass,
  Eye,
  MessageSquareText,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { AGENT_NODES, AGENT_PEER_EDGES } from '../../data/demoData'
import { useInViewPause } from '../../hooks/useInViewPause'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { DemoBadge } from '../ui/DemoBadge'
import { GlassCard } from '../ui/GlassCard'
import { TextReveal } from '../ui/TextReveal'

const AGENT_ICONS: Record<string, typeof Eye> = {
  vision: Eye,
  semantic: MessageSquareText,
  geotemporal: Compass,
  verification: ShieldCheck,
  coordinator: Send,
}

export function AgentNetworkSection() {
  const [selectedId, setSelectedId] = useState<string>(AGENT_NODES[0].id)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const reducedMotion = useReducedMotionPref()
  const { ref: sectionRef, isInView } = useInViewPause<HTMLElement>('120px')

  const focusedId = hoveredId ?? selectedId
  const activeAgent =
    AGENT_NODES.find((agent) => agent.id === focusedId) ?? AGENT_NODES[0]
  const ActiveAgentIcon = AGENT_ICONS[activeAgent.id] ?? BrainCircuit

  const shouldAnimatePackets = !reducedMotion && isInView

  return (
    <section
      id="agent-network"
      ref={sectionRef}
      className="relative border-t border-slate-400/10 py-24 sm:py-32"
    >
      {/* Subtle radial backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/3 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[130px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <DemoBadge
              label="Multi-Agent Topology · Simulated Telemetry"
              variant="purple"
            />
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              <TextReveal>
                <span>Autonomous Agent Network</span>
              </TextReveal>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Five specialist AI agents exchange cross-verification signals
              through peer conduits and a central consensus hub—isolating
              authentic matches while blocking false positives.
            </p>
          </div>
          <p className="font-mono text-xs text-slate-400">
            Hover or click any agent node to trace live simulated connections
          </p>
        </div>

        <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-12">
          {/* Interactive Constellation Canvas */}
          <GlassCard
            accent="cyan"
            interactive={false}
            tilt={false}
            className="p-5 sm:p-6 lg:col-span-7"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                <span className="font-mono text-xs tracking-wider text-slate-300 uppercase">
                  Peer + Hub Consensus Mesh (Demo)
                </span>
              </div>
              <span className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] text-cyan-300">
                {hoveredId ? `PREVIEW: ${activeAgent.name}` : '5 NODES ACTIVE'}
              </span>
            </div>

            {/* Interactive SVG + Nodes (Desktop/Tablet visual map) */}
            <div className="relative hidden h-[445px] w-full overflow-hidden rounded-xl border border-slate-400/12 bg-[#02050e]/92 bg-forensic-dots sm:block">
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <linearGradient id="edgeGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.9" />
                  </linearGradient>
                  <linearGradient id="peerGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.7" />
                  </linearGradient>
                </defs>

                {/* Orbital calibration rings */}
                <circle
                  cx="50"
                  cy="50"
                  r="34"
                  fill="none"
                  stroke="#3b82f6"
                  strokeOpacity="0.16"
                  strokeWidth="0.25"
                  strokeDasharray="1.5 1.5"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="20"
                  fill="none"
                  stroke="#22d3ee"
                  strokeOpacity="0.18"
                  strokeWidth="0.25"
                />

                {/* Peer-to-peer agent conduits */}
                {AGENT_PEER_EDGES.map((edge, idx) => {
                  const fromAgent = AGENT_NODES.find((a) => a.id === edge.from)
                  const toAgent = AGENT_NODES.find((a) => a.id === edge.to)
                  if (!fromAgent || !toAgent) return null

                  const isPeerHighlighted =
                    edge.from === focusedId || edge.to === focusedId
                  const midX = (fromAgent.position.x + toAgent.position.x) / 2
                  const midY =
                    (fromAgent.position.y + toAgent.position.y) / 2 +
                    (idx % 2 === 0 ? -5 : 5)
                  const peerPath = `M ${fromAgent.position.x} ${fromAgent.position.y} Q ${midX} ${midY} ${toAgent.position.x} ${toAgent.position.y}`

                  return (
                    <g key={`${edge.from}-${edge.to}`}>
                      <path
                        d={peerPath}
                        fill="none"
                        stroke={
                          isPeerHighlighted
                            ? 'url(#peerGlow)'
                            : 'rgba(148,163,184,0.14)'
                        }
                        strokeWidth={isPeerHighlighted ? '0.5' : '0.24'}
                        strokeDasharray="1 1.3"
                      />
                      {shouldAnimatePackets && isPeerHighlighted && (
                        <circle r="0.95" fill="#a78bfa">
                          <animateMotion
                            dur={`${1.9 + idx * 0.25}s`}
                            repeatCount="indefinite"
                            path={peerPath}
                          />
                        </circle>
                      )}
                    </g>
                  )
                })}

                {/* Hub-to-agent spokes */}
                {AGENT_NODES.map((agent, idx) => {
                  const isActive = agent.id === focusedId
                  const midX = (50 + agent.position.x) / 2
                  const midY =
                    (50 + agent.position.y) / 2 + (idx % 2 === 0 ? -6 : 6)
                  const pathD = `M 50 50 Q ${midX} ${midY} ${agent.position.x} ${agent.position.y}`

                  return (
                    <g key={agent.id}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={
                          isActive ? 'url(#edgeGlow)' : 'rgba(148,163,184,0.22)'
                        }
                        strokeWidth={isActive ? '0.72' : '0.34'}
                        strokeDasharray={isActive ? undefined : '1.2 1.2'}
                      />
                      {shouldAnimatePackets && (
                        <circle
                          r={isActive ? '1.25' : '0.75'}
                          fill={isActive ? '#22d3ee' : '#60a5fa'}
                        >
                          <animateMotion
                            dur={`${isActive ? 1.8 : 2.9 + idx * 0.35}s`}
                            repeatCount="indefinite"
                            path={pathD}
                          />
                        </circle>
                      )}
                    </g>
                  )
                })}
              </svg>

              {/* Central Orchestrator Core */}
              <div
                style={{ left: '50%', top: '50%' }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              >
                <div className="relative flex h-24 w-24 flex-col items-center justify-center rounded-full border border-cyan-400/50 bg-[#050d20]/95 shadow-[0_0_48px_-6px_rgba(34,211,238,0.6)]">
                  {shouldAnimatePackets && (
                    <span
                      className="animate-ping absolute -inset-2 rounded-full border border-cyan-400/20"
                      style={{ animationDuration: '3.4s' }}
                    />
                  )}
                  <BrainCircuit className="h-6 w-6 text-cyan-300" />
                  <span className="mt-1 font-mono text-[9px] font-semibold tracking-wider text-white uppercase">
                    Core Hub
                  </span>
                  <span className="font-mono text-[8px] text-cyan-400">
                    CONSENSUS
                  </span>
                </div>
              </div>

              {/* Selectable & Hoverable Agent Nodes */}
              {AGENT_NODES.map((agent) => {
                const Icon = AGENT_ICONS[agent.id] ?? BrainCircuit
                const isFocused = agent.id === focusedId
                const isPinned = agent.id === selectedId
                const ringStyle =
                  agent.accent === 'purple'
                    ? 'border-violet-400/50 text-violet-300'
                    : agent.accent === 'blue'
                      ? 'border-blue-400/50 text-blue-300'
                      : 'border-cyan-400/50 text-cyan-300'

                return (
                  <button
                    key={agent.id}
                    type="button"
                    aria-pressed={isPinned}
                    aria-label={`${agent.name} — ${agent.role}`}
                    onClick={() => setSelectedId(agent.id)}
                    onMouseEnter={() => setHoveredId(agent.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(agent.id)}
                    onBlur={() => setHoveredId(null)}
                    style={{
                      left: `${agent.position.x}%`,
                      top: `${agent.position.y}%`,
                    }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-2xl border px-3 py-2.5 text-left backdrop-blur-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${isFocused
                        ? 'z-20 scale-105 border-cyan-300/80 bg-slate-900/95 shadow-[0_0_34px_-6px_rgba(34,211,238,0.75)]'
                        : 'z-10 border-slate-400/20 bg-slate-950/85 hover:border-cyan-400/50 hover:bg-slate-900/90'
                      }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border bg-slate-900/90 ${ringStyle}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <p className="font-display text-xs font-semibold text-white">
                            {agent.name}
                          </p>
                          {isPinned && (
                            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                          )}
                        </div>
                        <p className="font-mono text-[10px] text-slate-400">
                          {agent.confidence} · {agent.latencyMs}ms
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Mobile Mini-Topology Visual + Node Picker */}
            <div className="space-y-3 sm:hidden">
              <div className="relative h-44 w-full overflow-hidden rounded-xl border border-slate-400/12 bg-[#02050e]/92 bg-forensic-dots">
                <svg viewBox="0 0 100 60" className="h-full w-full" fill="none">
                  {AGENT_NODES.map((agent, idx) => {
                    const nx = 14 + idx * 18
                    const ny = idx % 2 === 0 ? 14 : 46
                    const isActive = agent.id === focusedId
                    const path = `M 50 30 L ${nx} ${ny}`
                    return (
                      <g key={agent.id}>
                        <path
                          d={path}
                          stroke={isActive ? '#22d3ee' : 'rgba(148,163,184,0.28)'}
                          strokeWidth={isActive ? '1.1' : '0.5'}
                        />
                        {shouldAnimatePackets && isActive && (
                          <circle r="1.4" fill="#22d3ee">
                            <animateMotion
                              dur="1.6s"
                              repeatCount="indefinite"
                              path={path}
                            />
                          </circle>
                        )}
                        <circle
                          cx={nx}
                          cy={ny}
                          r={isActive ? 4.2 : 3.2}
                          fill={isActive ? '#083344' : '#0f172a'}
                          stroke={isActive ? '#22d3ee' : '#64748b'}
                          strokeWidth="0.9"
                        />
                      </g>
                    )
                  })}
                  <circle
                    cx="50"
                    cy="30"
                    r="6"
                    fill="#082f49"
                    stroke="#22d3ee"
                    strokeWidth="1"
                  />
                </svg>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {AGENT_NODES.map((agent) => {
                  const Icon = AGENT_ICONS[agent.id] ?? BrainCircuit
                  const isActive = agent.id === focusedId
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      aria-pressed={selectedId === agent.id}
                      onClick={() => setSelectedId(agent.id)}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${isActive
                          ? 'border-cyan-400/60 bg-slate-900/90'
                          : 'border-slate-400/15 bg-slate-950/70'
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-cyan-300" />
                        <div>
                          <p className="font-display text-sm font-semibold text-white">
                            {agent.name}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">
                            {agent.role}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-cyan-300">
                        {agent.confidence}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </GlassCard>

          {/* Agent Telemetry & Simulated Trace Inspector */}
          <GlassCard
            accent={activeAgent.accent}
            animatedBorder
            interactive={false}
            tilt={false}
            className="p-6 sm:p-7 lg:col-span-5"
            contentClassName="flex h-full flex-col justify-between"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeAgent.id}
                initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="flex h-full flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 border-b border-slate-400/12 pb-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
                        <ActiveAgentIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-mono text-[11px] tracking-wider text-cyan-300 uppercase">
                          {activeAgent.status}
                        </p>
                        <h3 className="font-display text-xl font-bold text-white">
                          {activeAgent.name}
                        </h3>
                      </div>
                    </div>
                    <DemoBadge label="Demo Trace" variant="subtle" />
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-300">
                    {activeAgent.summary}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-400/12 bg-slate-950/60 p-3">
                      <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                        Match Agreement
                      </p>
                      <p className="mt-1 font-display text-xl font-bold text-cyan-300">
                        {activeAgent.confidence}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-400/12 bg-slate-950/60 p-3">
                      <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                        Sim Latency
                      </p>
                      <p className="mt-1 font-display text-xl font-bold text-white">
                        <AnimatedCounter
                          value={activeAgent.latencyMs}
                          suffix=" ms"
                          duration={0.5}
                          triggerImmediate
                        />
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">
                      Specialized Capabilities
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {activeAgent.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-center gap-2 text-sm text-slate-200"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Simulated Log Output */}
                <div className="mt-6 rounded-xl border border-slate-400/15 bg-[#02050d] p-4 font-mono text-[11px]">
                  <p className="text-slate-400 uppercase">
                    Simulated Reasoning Log
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {activeAgent.traceLog.map((line) => (
                      <p key={line} className="leading-relaxed text-cyan-200/90">
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </GlassCard>
        </div>
      </div>
    </section>
  )
}
