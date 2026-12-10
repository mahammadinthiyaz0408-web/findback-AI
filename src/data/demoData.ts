export interface TelemetrySignal {
  label: string
  score: number
  detail: string
  accent: 'cyan' | 'blue' | 'purple'
}

export interface PipelineStage {
  id: string
  step: string
  title: string
  subtitle: string
  description: string
  metrics: { label: string; value: string }[]
  extractedTokens: string[]
  sampleInput: string
  sampleOutput: string
}

export interface AgentNode {
  id: string
  name: string
  role: string
  status: 'Active' | 'Correlating' | 'Verifying' | 'Standby'
  confidence: string
  latencyMs: number
  accent: 'cyan' | 'blue' | 'purple'
  summary: string
  capabilities: string[]
  traceLog: string[]
  position: { x: number; y: number }
}

export interface VerificationCase {
  id: string
  itemName: string
  category: string
  foundLocation: string
  foundTime: string
  matchConfidence: number
  publicAttributes: string[]
  redactedAttributes: string[]
  challengePrompt: string
  options: {
    id: string
    label: string
    isCorrect: boolean
    feedback: string
  }[]
  handoffWindow: string
}

export interface SampleReportPreset {
  id: string
  mode: 'lost' | 'found'
  title: string
  category: string
  description: string
  location: string
  timestamp: string
  hiddenDetail: string
  simulatedMatches: {
    id: string
    title: string
    confidence: number
    location: string
    timeDelta: string
    signals: { visual: number; text: number; geo: number; time: number }
  }[]
}

export interface FloatingEvidenceCard {
  id: string
  code: string
  label: string
  value: string
  detail: string
  accent: 'cyan' | 'blue' | 'purple'
}

export interface AgentPeerEdge {
  from: string
  to: string
  protocol: string
}

export interface SequentialScanStep {
  id: string
  agentName: string
  action: string
  durationMs: number
  outputToken: string
  accent: 'cyan' | 'blue' | 'purple'
}

export const HERO_DEMO_SCAN = {
  caseId: 'DEMO-CASE-8492',
  itemTitle: 'Sony WH-1000XM5 (Midnight Blue)',
  zone: 'Central Concourse · Gate B14',
  timestampWindow: 'Found 42m after loss report',
  overallConfidence: 96.4,
  signals: [
    {
      label: 'Visual Embedding',
      score: 98,
      detail: 'Matte cuff crease + silver hinge micro-scuff',
      accent: 'cyan',
    },
    {
      label: 'Semantic Context',
      score: 95,
      detail: 'Over-ear ANC headphones + braided USB-C case',
      accent: 'blue',
    },
    {
      label: 'Spatiotemporal Fit',
      score: 96,
      detail: '140m radius · 42m transit drift window',
      accent: 'purple',
    },
  ] satisfies TelemetrySignal[],
}

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'capture',
    step: '01',
    title: 'Multimodal Capture',
    subtitle: 'Photos, free-form text, pin & timestamp',
    description:
      'Owners or finders submit a quick description, photo, approximate location, and time window. Raw input is instantly normalized without rigid forms.',
    metrics: [
      { label: 'Modalities', value: '4 Signals' },
      { label: 'Avg Intake', value: '< 20 sec' },
    ],
    extractedTokens: [
      'category:audio_wearable',
      'color:midnight_blue',
      'wear_mark:right_hinge',
      'accessory:hard_shell_case',
    ],
    sampleInput:
      '"Left dark blue Sony noise cancelling headphones near North Library quiet study pods around 4:15 PM."',
    sampleOutput:
      'Structured object vector + 14 forensic descriptors indexed (Simulated Demo).',
  },
  {
    id: 'index',
    step: '02',
    title: 'Spatiotemporal Indexing',
    subtitle: 'Geo-corridor & decay modeling',
    description:
      'Geo-Temporal Tracer maps stationary drop zones, commuter movement vectors, and elapsed time decay to prioritize plausible recovery candidates.',
    metrics: [
      { label: 'Radius Mesh', value: '50m – 5km' },
      { label: 'Time Decay', value: 'Dynamic' },
    ],
    extractedTokens: [
      'zone:north_library_l2',
      'drift_vector:transit_east',
      'delta_window:+42_mins',
      'crowd_density:moderate',
    ],
    sampleInput:
      'Lost pin: 37.8719° N, 122.2585° W @ 16:15 · Found pin: Student Union Desk @ 16:57',
    sampleOutput:
      'Spatial corridor score: 0.96 · Walking transfer plausibility verified (Simulated Demo).',
  },
  {
    id: 'match',
    step: '03',
    title: 'Multi-Agent Consensus',
    subtitle: 'Parallel scoring across specialist agents',
    description:
      'Vision Scout, Semantic Context, and Geo-Temporal agents debate candidate pairs independently and synthesize a weighted forensic confidence score.',
    metrics: [
      { label: 'Consensus Threshold', value: '>= 88%' },
      { label: 'False Positive Cut', value: '-74%' },
    ],
    extractedTokens: [
      'vision_sim:0.98',
      'nlp_overlap:0.95',
      'geo_time:0.96',
      'consensus:CONFIRMED',
    ],
    sampleInput:
      'Cross-comparing 128 active found reports against newly ingested lost vector #8492...',
    sampleOutput:
      'Top candidate #FD-209 ranked #1 with 96.4% multi-agent agreement (Simulated Demo).',
  },
  {
    id: 'handoff',
    step: '04',
    title: 'Verified Recovery Handoff',
    subtitle: 'Blind challenge & safe coordination',
    description:
      'Before revealing finder contact or pickup locker details, the Verification Judge issues hidden-detail challenges that only the true owner can answer.',
    metrics: [
      { label: 'Leak Prevention', value: 'Zero-Trust' },
      { label: 'Coordination', value: 'Guided' },
    ],
    extractedTokens: [
      'secret_clue:redacted',
      'challenge_pass:2/2',
      'escrow_point:Security_Desk_B',
      'status:READY',
    ],
    sampleInput:
      'Claimant passed 2 blind ownership checks (zipper charm + inner case sticker).',
    sampleOutput:
      'Notified both parties · Scheduled safe handoff slot at Campus Security Desk B (Simulated Demo).',
  },
]

export const AGENT_NODES: AgentNode[] = [
  {
    id: 'vision',
    name: 'Vision Scout Agent',
    role: 'Visual Embeddings & Micro-Defect Detection',
    status: 'Active',
    confidence: '98.2%',
    latencyMs: 142,
    accent: 'cyan',
    summary:
      'Extracts fine-grained visual signatures—scuffs, stickers, fabric weave, case geometry, and color under varying lighting.',
    capabilities: [
      'Occlusion-tolerant object crop',
      'Micro-scratch & sticker fingerprinting',
      'Cross-angle similarity ranking',
    ],
    traceLog: [
      '[SIMULATED] Parsed 512-d visual embedding from uploaded image',
      '[SIMULATED] Detected custom cyan cable tie inside mesh pocket',
      '[SIMULATED] Cosine similarity vs Found #FD-209: 0.982',
    ],
    position: { x: 18, y: 24 },
  },
  {
    id: 'semantic',
    name: 'Semantic Context Agent',
    role: 'NLP Normalization & Synonym Graph',
    status: 'Correlating',
    confidence: '95.4%',
    latencyMs: 88,
    accent: 'blue',
    summary:
      'Bridges how losers and finders describe the same item differently ("charcoal pouch" vs "dark grey neoprene sleeve").',
    capabilities: [
      'Colloquial brand & model resolution',
      'Multi-language & typo normalization',
      'Private clue separation for verification',
    ],
    traceLog: [
      '[SIMULATED] Normalized "XM5 midnight" -> Sony WH-1000XM5 (Blue)',
      '[SIMULATED] Isolated 2 private distinguishing traits for blind check',
      '[SIMULATED] Semantic alignment score: 0.954',
    ],
    position: { x: 82, y: 24 },
  },
  {
    id: 'geotemporal',
    name: 'Geo-Temporal Tracer',
    role: 'Spatiotemporal Corridor & Transit Drift',
    status: 'Correlating',
    confidence: '96.1%',
    latencyMs: 64,
    accent: 'purple',
    summary:
      'Evaluates whether time elapsed and physical distance fit realistic foot traffic, transit lines, or building lost-and-found intake.',
    capabilities: [
      'Dynamic foot-traffic radius decay',
      'Transit stop & shuttle path correlation',
      'Timezone & daylight drift correction',
    ],
    traceLog: [
      '[SIMULATED] Distance between report pins: 140 meters',
      '[SIMULATED] Elapsed delta: +42m (consistent with desk drop-off)',
      '[SIMULATED] Spatiotemporal plausibility: 0.961',
    ],
    position: { x: 14, y: 74 },
  },
  {
    id: 'verification',
    name: 'Verification Judge',
    role: 'Zero-Leak Ownership Challenge Engine',
    status: 'Verifying',
    confidence: '99.0%',
    latencyMs: 115,
    accent: 'cyan',
    summary:
      'Protects finders and true owners by keeping distinguishing marks hidden and auto-generating anti-spoof verification prompts.',
    capabilities: [
      'Redacts serials & unique marks from feed',
      'Generates dynamic multi-choice / free-text challenges',
      'Flags suspicious bulk claim attempts',
    ],
    traceLog: [
      '[SIMULATED] Masked 3 unique attributes from public match preview',
      '[SIMULATED] Generated blind challenge #VC-41 (non-guessable trait)',
      '[SIMULATED] Anti-fraud risk score: 0.02 (Verified low risk)',
    ],
    position: { x: 86, y: 74 },
  },
  {
    id: 'coordinator',
    name: 'Recovery Coordinator',
    role: 'Privacy-Safe Alerts & Handoff Logistics',
    status: 'Standby',
    confidence: '97.5%',
    latencyMs: 73,
    accent: 'blue',
    summary:
      'Dispatches instant encrypted-style status notifications and suggests verified public drop-off counters or time slots.',
    capabilities: [
      'High-signal threshold alerts only',
      'Safe public handoff zone recommendations',
      'Dual-party confirmation closure',
    ],
    traceLog: [
      '[SIMULATED] Prepared alert payload for Owner & Finder',
      '[SIMULATED] Selected staffed safe handoff desk (Central Lobby)',
      '[SIMULATED] Awaiting owner verification pass to unlock handoff',
    ],
    position: { x: 50, y: 88 },
  },
]

export const CORE_FEATURES = [
  {
    id: 'multimodal',
    tag: '01 · MULTIMODAL FUSION',
    title: 'Visual + Text + Space + Time',
    description:
      'Matches across blurry photos, casual text notes, GPS zones, and time windows simultaneously—never relying on exact keyword hits.',
    metric: '4-Signal Vector',
    accent: 'cyan' as const,
    span: 'md:col-span-2 lg:col-span-2',
  },
  {
    id: 'privacy',
    tag: '02 · BLIND PRIVACY',
    title: 'Zero-Leak Clue Masking',
    description:
      'Unique marks, lockscreen messages, and serial endings stay redacted until the Verification Judge confirms true ownership.',
    metric: '100% Masked Pre-Verify',
    accent: 'purple' as const,
    span: 'lg:col-span-1',
  },
  {
    id: 'consensus',
    tag: '03 · AGENT CONSENSUS',
    title: 'Autonomous Multi-Agent Debate',
    description:
      'Five specialized agents cross-check every candidate match independently, slashing false-positive notifications.',
    metric: '5 Specialist Agents',
    accent: 'blue' as const,
    span: 'lg:col-span-1',
  },
  {
    id: 'spatiotemporal',
    tag: '04 · TRANSIT DRIFT',
    title: 'Spatiotemporal Corridor Modeling',
    description:
      'Accounts for items carried down a train line, turned into a campus front desk, or moved between nearby buildings.',
    metric: 'Dynamic Radius Decay',
    accent: 'cyan' as const,
    span: 'lg:col-span-1',
  },
  {
    id: 'dispatch',
    tag: '05 · COORDINATED HANDOFF',
    title: 'Guided Safe Recovery Windows',
    description:
      'Coordinates neutral public pickup desks, dual-party time slots, and automated case closure once reunited.',
    metric: 'Instant Alert Demo',
    accent: 'purple' as const,
    span: 'lg:col-span-1',
  },
]

export const VERIFICATION_CASES: VerificationCase[] = [
  {
    id: 'case-laptop',
    itemName: 'MacBook Pro 14" (Space Black)',
    category: 'Electronics',
    foundLocation: 'Engineering Atrium · Table 09',
    foundTime: 'Today, 14:22 Local',
    matchConfidence: 95.8,
    publicAttributes: [
      '14-inch Space Black chassis',
      'Inside dark felt zip sleeve',
      'Found near Engineering Atrium charging bench',
    ],
    redactedAttributes: [
      'Hidden sticker inside top-left lid corner',
      'Custom engraved initials under MagSafe port',
      'Lockscreen display contact alias',
    ],
    challengePrompt:
      'To prove ownership, identify the uncropped detail located inside the felt sleeve pocket:',
    options: [
      {
        id: 'opt-a',
        label: 'A matte black USB-C SSD with an orange lanyard loop',
        isCorrect: true,
        feedback:
          'Simulated Verification Passed: Visual match confirmed against redacted finder intake photo. Safe handoff unlocked.',
      },
      {
        id: 'opt-b',
        label: 'A white Apple Magic Mouse and lightning cable',
        isCorrect: false,
        feedback:
          'Verification Mismatch (Simulated): Finder intake record does not match that accessory. Handoff stays locked.',
      },
      {
        id: 'opt-c',
        label: 'A silver SD card reader with a blue sticker',
        isCorrect: false,
        feedback:
          'Verification Mismatch (Simulated): Detail rejected by Verification Judge. Contact details remain protected.',
      },
    ],
    handoffWindow: 'Security Desk A · Verified QR Pass Ready (Demo)',
  },
  {
    id: 'case-wallet',
    itemName: 'Bellroy Slim Leather Wallet + Key Tag',
    category: 'Personal Essentials',
    foundLocation: 'Metro Concourse · Platform 2 Bench',
    foundTime: 'Today, 18:05 Local',
    matchConfidence: 93.2,
    publicAttributes: [
      'Dark espresso bifold leather wallet',
      'Attached brushed metal keyring',
      'Recovered on Platform 2 east bench',
    ],
    redactedAttributes: [
      'Embossed 3-letter monogram inside billfold',
      'Distinct transit card sleeve color',
      'Brass key tag engraved number',
    ],
    challengePrompt:
      'Select the exact hidden detail engraved on the attached brushed-metal key tag:',
    options: [
      {
        id: 'opt-w1',
        label: 'Compass rose icon + locker code "404-N"',
        isCorrect: false,
        feedback:
          'Verification Mismatch (Simulated): Engraving does not match the secured finder record.',
      },
      {
        id: 'opt-w2',
        label: 'Minimalist mountain glyph + stamped tag "NORTH-19"',
        isCorrect: true,
        feedback:
          'Simulated Verification Passed: Blind trait confirmed by Verification Judge. Locker handoff details unlocked.',
      },
      {
        id: 'opt-w3',
        label: 'Blank key tag with a red paracord knot',
        isCorrect: false,
        feedback:
          'Verification Mismatch (Simulated): Trait mismatch detected. Finder identity remains masked.',
      },
    ],
    handoffWindow: 'Metro Lost Property Booth #3 · Pass Generated (Demo)',
  },
]

export const SAMPLE_REPORT_PRESETS: SampleReportPreset[] = [
  {
    id: 'preset-lost-airpods',
    mode: 'lost',
    title: 'AirPods Pro (2nd Gen) in Carbon Case',
    category: 'Audio / Tech',
    description:
      'Matte black carbon-fiber protective shell with a small brass carabiner clip. Dropped near Science Hall steps.',
    location: 'Science Hall South Steps',
    timestamp: 'Today · ~13:40',
    hiddenDetail: 'Tiny neon green vinyl dot stuck near the USB-C port',
    simulatedMatches: [
      {
        id: 'SIM-F-310',
        title: 'Black textured earbuds case w/ brass clip',
        confidence: 94.7,
        location: 'Science Hall Info Desk (85m away)',
        timeDelta: 'Turned in 28 mins later',
        signals: { visual: 96, text: 94, geo: 97, time: 92 },
      },
      {
        id: 'SIM-F-284',
        title: 'Dark silicone earbuds pod',
        confidence: 68.2,
        location: 'West Cafeteria Patio (420m away)',
        timeDelta: 'Logged 3 hrs earlier',
        signals: { visual: 72, text: 70, geo: 64, time: 65 },
      },
    ],
  },
  {
    id: 'preset-found-camera',
    mode: 'found',
    title: 'Fujifilm X100V Compact Camera (Silver/Black)',
    category: 'Photography',
    description:
      'Found sitting on an outdoor stone bench with a woven dark olive neck strap and metal lens cap.',
    location: 'Botanical Courtyard West Bench',
    timestamp: 'Today · ~16:10',
    hiddenDetail: 'Custom red shutter soft-release button + serial ending 792',
    simulatedMatches: [
      {
        id: 'SIM-L-902',
        title: 'Missing Fujifilm rangefinder w/ green woven strap',
        confidence: 97.1,
        location: 'Botanical Courtyard Fountain (45m away)',
        timeDelta: 'Reported lost 19 mins before find',
        signals: { visual: 98, text: 97, geo: 98, time: 95 },
      },
    ],
  },
]

export const HERO_EVIDENCE_CARDS: FloatingEvidenceCard[] = [
  {
    id: 'ev-vision',
    code: 'IMG_VEC · 512D',
    label: 'Visual Fingerprint',
    value: '98.2%',
    detail: 'Hinge scuff & navy matte shell',
    accent: 'cyan',
  },
  {
    id: 'ev-geo',
    code: 'GEO_DRIFT · 140M',
    label: 'Corridor Vector',
    value: '+42m',
    detail: 'Gate B14 → Union Lost Desk',
    accent: 'blue',
  },
  {
    id: 'ev-verify',
    code: 'ZERO_LEAK · PASS',
    label: 'Hidden Trait Lock',
    value: '2 / 2',
    detail: 'Inner zip cable tie verified',
    accent: 'purple',
  },
]

export const AGENT_PEER_EDGES: AgentPeerEdge[] = [
  { from: 'vision', to: 'semantic', protocol: 'Feature Fusion' },
  { from: 'semantic', to: 'geotemporal', protocol: 'Context Pinning' },
  { from: 'vision', to: 'verification', protocol: 'Clue Redaction' },
  { from: 'geotemporal', to: 'verification', protocol: 'Risk Gate' },
  { from: 'verification', to: 'coordinator', protocol: 'Unlock Handoff' },
]

export const SEQUENTIAL_SCAN_STEPS: SequentialScanStep[] = [
  {
    id: 'step-vision',
    agentName: 'Vision Scout Agent',
    action: 'Vectorizing object silhouette, wear marks & protective shell',
    durationMs: 360,
    outputToken: 'vec_512d · cosine_ready',
    accent: 'cyan',
  },
  {
    id: 'step-semantic',
    agentName: 'Semantic Context Agent',
    action: 'Normalizing natural description & redacting private clue',
    durationMs: 360,
    outputToken: 'nlp_tokens · secret_masked',
    accent: 'blue',
  },
  {
    id: 'step-geo',
    agentName: 'Geo-Temporal Tracer',
    action: 'Scoring spatial drift corridor & elapsed pickup window',
    durationMs: 360,
    outputToken: 'corridor_fit · +28m_delta',
    accent: 'purple',
  },
  {
    id: 'step-judge',
    agentName: 'Verification Judge',
    action: 'Synthesizing multi-agent consensus & blind verification lock',
    durationMs: 380,
    outputToken: 'consensus · challenge_armed',
    accent: 'cyan',
  },
]
