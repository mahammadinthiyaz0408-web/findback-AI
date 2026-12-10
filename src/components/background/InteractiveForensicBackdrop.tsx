import { useEffect, useRef } from 'react'
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion'
import { useReducedMotionPref } from '../../hooks/useReducedMotionPref'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: string
  alpha: number
}

const PARTICLE_COLORS = ['#22d3ee', '#3b82f6', '#8b5cf6', '#bae6fd']

export function InteractiveForensicBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const reducedMotion = useReducedMotionPref()

  const pointerX = useMotionValue(-9999)
  const pointerY = useMotionValue(-9999)
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 24, mass: 0.4 })
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 24, mass: 0.4 })

  const cursorGlow = useMotionTemplate`radial-gradient(520px circle at ${smoothX}px ${smoothY}px, rgba(34, 211, 238, 0.085), rgba(139, 92, 246, 0.04) 45%, transparent 72%)`

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      pointerX.set(event.clientX)
      pointerY.set(event.clientY)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [pointerX, pointerY, reducedMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof window === 'undefined') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const particleCount = width < 768 ? 26 : 46

    let seed = 91371
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const particles: Particle[] = Array.from({ length: particleCount }, (_, i) => ({
      x: nextRand() * width,
      y: nextRand() * height,
      vx: (nextRand() - 0.5) * 0.28,
      vy: (nextRand() - 0.5) * 0.28,
      radius: 1 + nextRand() * 1.4,
      color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
      alpha: 0.22 + nextRand() * 0.38,
    }))

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    let mouseX = -9999
    let mouseY = -9999
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      mouseX = event.clientX
      mouseY = event.clientY
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height)
      for (const p of particles) {
        ctx.globalAlpha = p.alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    if (reducedMotion) {
      drawStaticFrame()
      return () => {
        window.removeEventListener('resize', resize)
        window.removeEventListener('pointermove', onPointerMove)
      }
    }

    let animationFrameId = 0
    let lastTime = performance.now()

    const renderLoop = (now: number) => {
      if (document.hidden) {
        animationFrameId = window.requestAnimationFrame(renderLoop)
        return
      }

      const dt = Math.min((now - lastTime) / 16.67, 2)
      lastTime = now

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]

        // Gentle cursor attraction/drift within proximity radius
        const dx = mouseX - p.x
        const dy = mouseY - p.y
        const distSq = dx * dx + dy * dy
        if (distSq > 900 && distSq < 32400) {
          const dist = Math.sqrt(distSq)
          p.vx += (dx / dist) * 0.008 * dt
          p.vy += (dy / dist) * 0.008 * dt
        }

        // Velocity damping keeps motion calm and refined
        p.vx *= 0.992
        p.vy *= 0.992
        p.x += p.vx * dt
        p.y += p.vy * dt

        if (p.x < -10) p.x = width + 10
        if (p.x > width + 10) p.x = -10
        if (p.y < -10) p.y = height + 10
        if (p.y > height + 10) p.y = -10

        const nearCursor = distSq < 25600
        ctx.globalAlpha = nearCursor ? Math.min(0.85, p.alpha + 0.3) : p.alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, nearCursor ? p.radius * 1.25 : p.radius, 0, Math.PI * 2)
        ctx.fill()

        // Whisper-faint constellation threads only near the cursor
        if (distSq < 22500) {
          ctx.globalAlpha = (1 - Math.sqrt(distSq) / 150) * 0.16
          ctx.strokeStyle = '#22d3ee'
          ctx.lineWidth = 0.7
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(mouseX, mouseY)
          ctx.stroke()
        }
      }

      ctx.globalAlpha = 1
      animationFrameId = window.requestAnimationFrame(renderLoop)
    }

    animationFrameId = window.requestAnimationFrame(renderLoop)

    return () => {
      window.cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [reducedMotion])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle architectural glowing grid */}
      <div className="absolute inset-0 bg-forensic-grid opacity-40 [mask-image:radial-gradient(ellipse_at_50%_20%,black_30%,transparent_82%)]" />

      {/* Futuristic low-contrast radar scanning pulse */}
      <div className="absolute top-[18%] left-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 opacity-[0.18]">
        <div className="absolute inset-0 rounded-full border border-cyan-400/20" />
        <div className="absolute inset-[18%] rounded-full border border-blue-400/15" />
        <div className="absolute inset-[36%] rounded-full border border-violet-400/20" />
        {!reducedMotion && (
          <div
            className="animate-radar-sweep absolute inset-0 rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(34, 211, 238, 0.24) 0deg, rgba(34, 211, 238, 0.04) 38deg, transparent 78deg)',
            }}
          />
        )}
      </div>

      {/* Mouse-responsive atmospheric glow */}
      {!reducedMotion && (
        <motion.div
          className="absolute inset-0"
          style={{ background: cursorGlow }}
        />
      )}

      {/* Lightweight mouse-responsive ambient particle canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
