import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface AmbientParticlesProps {
  count?: number
  reducedMotion?: boolean
}

function createSoftGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
  gradient.addColorStop(0.28, 'rgba(186, 230, 253, 0.72)')
  gradient.addColorStop(0.65, 'rgba(56, 189, 248, 0.18)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

export function AmbientParticles({
  count = 240,
  reducedMotion = false,
}: AmbientParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null)

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)

    // Deterministic pseudo-random generator for stable visual distribution
    let seed = 42197
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const palette = [
      new THREE.Color('#22d3ee'), // signal cyan
      new THREE.Color('#3b82f6'), // electric blue
      new THREE.Color('#8b5cf6'), // ultraviolet
      new THREE.Color('#bae6fd'), // soft ice highlight
    ]

    for (let i = 0; i < count; i++) {
      const radius = 2.6 + nextRand() * 6.5
      const theta = nextRand() * Math.PI * 2
      const phi = Math.acos(2 * nextRand() - 1)

      pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.78
      pos[i * 3 + 2] = radius * Math.cos(phi) - 1.2

      const tint = palette[i % palette.length]
      col[i * 3] = tint.r
      col[i * 3 + 1] = tint.g
      col[i * 3 + 2] = tint.b
    }

    return { positions: pos, colors: col }
  }, [count])

  const spriteTexture = useMemo(() => createSoftGlowTexture(), [])

  useEffect(() => {
    return () => {
      spriteTexture?.dispose()
    }
  }, [spriteTexture])

  useFrame((state, delta) => {
    if (reducedMotion || !pointsRef.current) return
    const safeDelta = Math.min(delta, 0.05)
    pointsRef.current.rotation.y += safeDelta * 0.035
    pointsRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.14) * 0.06
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.11}
        map={spriteTexture ?? undefined}
        vertexColors
        transparent
        opacity={0.78}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}
