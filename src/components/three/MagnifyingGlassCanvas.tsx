import { Component, Suspense, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { AmbientParticles } from './AmbientParticles'
import { MagnifyingGlassModel } from './MagnifyingGlassModel'
import { OrbitalGlassFallback } from './OrbitalGlassFallback'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'
import { useInViewPause } from '../../hooks/useInViewPause'

interface ErrorBoundaryState {
  hasError: boolean
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

export function MagnifyingGlassCanvas() {
  const reducedMotion = useReducedMotionPref()
  const { ref, isInView } = useInViewPause<HTMLDivElement>('160px')
  const [hovered, setHovered] = useState(false)
  const [webglSupported] = useState(() => isWebGLAvailable())

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Interactive 3D magnifying glass optical scanner visualization"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative h-[340px] w-full cursor-grab active:cursor-grabbing sm:h-[400px] lg:h-[430px]"
    >
      {/* Subtle atmospheric glow behind the 3D instrument */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-auto h-64 w-64 rounded-full bg-gradient-to-tr from-blue-600/25 via-cyan-400/20 to-violet-600/25 blur-3xl sm:h-80 sm:w-80"
      />

      {!webglSupported ? (
        <OrbitalGlassFallback reducedMotion={reducedMotion} />
      ) : (
        <WebGLErrorBoundary
          fallback={<OrbitalGlassFallback reducedMotion={reducedMotion} />}
        >
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.1, 6.4], fov: 39 }}
            frameloop={isInView && !reducedMotion ? 'always' : 'demand'}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          >
            <Suspense fallback={null}>
              <ambientLight intensity={0.48} />
              <directionalLight position={[4, 5, 5]} intensity={1.9} color="#e0f2fe" />
              <pointLight position={[-3.5, -2.5, 3]} intensity={1.7} color="#22d3ee" />
              <pointLight position={[3.5, 2.2, -2.5]} intensity={1.55} color="#8b5cf6" />

              {/* Local procedural studio reflections (zero external HDR fetch) */}
              <Environment resolution={128}>
                <Lightformer
                  form="ring"
                  intensity={2.6}
                  color="#38bdf8"
                  position={[0, 3, 2]}
                  scale={4.2}
                />
                <Lightformer
                  form="rect"
                  intensity={2.0}
                  color="#8b5cf6"
                  position={[-4, -2, 1]}
                  scale={[5, 2, 1]}
                />
                <Lightformer
                  form="rect"
                  intensity={2.4}
                  color="#f8fafc"
                  position={[4, 2, 3]}
                  scale={[3, 4, 1]}
                />
              </Environment>

              <AmbientParticles count={200} reducedMotion={reducedMotion} />
              <MagnifyingGlassModel
                reducedMotion={reducedMotion}
                isHovered={hovered}
              />

              <OrbitControls
                enableZoom={false}
                enablePan={false}
                enableDamping
                dampingFactor={0.07}
                rotateSpeed={0.65}
                minPolarAngle={Math.PI * 0.3}
                maxPolarAngle={Math.PI * 0.7}
              />
            </Suspense>
          </Canvas>
        </WebGLErrorBoundary>
      )}

      {/* Non-overlapping corner stage badges */}
      <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-slate-950/70 px-2.5 py-1 font-mono text-[10px] tracking-wider text-cyan-300 uppercase backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
        <span>Optical Scan Field</span>
      </div>

      <div className="pointer-events-none absolute top-3 right-3 hidden items-center gap-1.5 rounded-full border border-slate-400/20 bg-slate-950/70 px-2.5 py-1 font-mono text-[10px] tracking-wider text-slate-300 uppercase backdrop-blur-md sm:inline-flex">
        <span>Drag to Inspect 3D</span>
      </div>
    </div>
  )
}

export default MagnifyingGlassCanvas
