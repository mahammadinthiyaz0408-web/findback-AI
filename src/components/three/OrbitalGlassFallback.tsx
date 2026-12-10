export function OrbitalGlassFallback({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center select-none"
      aria-label="FindBack AI orbital magnifying lens visualization"
    >
      <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-cyan-500/18 blur-3xl sm:h-88 sm:w-88" />
      <svg
        viewBox="0 0 420 420"
        className="h-[310px] w-[310px] sm:h-[380px] sm:w-[380px]"
        fill="none"
      >
        <defs>
          <linearGradient id="fbRingCyan" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="50%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
          <radialGradient id="fbLensFill" cx="42%" cy="36%" r="64%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#0f172a" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.88" />
          </radialGradient>
        </defs>

        {/* Outer orbital ring 1 */}
        <g
          className={reducedMotion ? '' : 'origin-center animate-orbit-slow'}
          style={{ transformOrigin: '210px 210px' }}
        >
          <ellipse
            cx="210"
            cy="210"
            rx="184"
            ry="104"
            transform="rotate(-24 210 210)"
            stroke="#22d3ee"
            strokeOpacity="0.45"
            strokeWidth="1.25"
            strokeDasharray="6 6"
          />
          <circle cx="372" cy="138" r="5" fill="#22d3ee" />
        </g>

        {/* Outer orbital ring 2 */}
        <g
          className={reducedMotion ? '' : 'origin-center animate-orbit-reverse'}
          style={{ transformOrigin: '210px 210px' }}
        >
          <ellipse
            cx="210"
            cy="210"
            rx="168"
            ry="88"
            transform="rotate(32 210 210)"
            stroke="#8b5cf6"
            strokeOpacity="0.45"
            strokeWidth="1.25"
          />
          <circle cx="72" cy="124" r="4.5" fill="#a78bfa" />
        </g>

        {/* Sculpted 2D metallic handle & lens fallback */}
        <g transform="translate(-14, -14)">
          <line
            x1="274"
            y1="274"
            x2="344"
            y2="344"
            stroke="#1e293b"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <line
            x1="274"
            y1="274"
            x2="344"
            y2="344"
            stroke="#3b82f6"
            strokeOpacity="0.65"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle
            cx="205"
            cy="205"
            r="88"
            fill="url(#fbLensFill)"
            stroke="url(#fbRingCyan)"
            strokeWidth="10"
          />
          <circle
            cx="205"
            cy="205"
            r="68"
            stroke="#22d3ee"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            strokeDasharray="12 8"
          />
          <circle
            cx="205"
            cy="205"
            r="24"
            stroke="#a78bfa"
            strokeOpacity="0.7"
            strokeWidth="1.4"
          />
          <line
            x1="138"
            y1="205"
            x2="272"
            y2="205"
            stroke="#67e8f9"
            strokeOpacity="0.6"
            strokeWidth="1.4"
          />
        </g>
      </svg>
    </div>
  )
}
