import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface MagnifyingGlassModelProps {
  reducedMotion?: boolean
  isHovered?: boolean
}

export function MagnifyingGlassModel({
  reducedMotion = false,
  isHovered = false,
}: MagnifyingGlassModelProps) {
  const rootRef = useRef<THREE.Group>(null)
  const glassGroupRef = useRef<THREE.Group>(null)
  const pointerLightRef = useRef<THREE.PointLight>(null)
  const scanBeamRef = useRef<THREE.Mesh>(null)
  const scanConeRef = useRef<THREE.Mesh>(null)
  const reticleRef = useRef<THREE.Mesh>(null)
  const orbitOneRef = useRef<THREE.Group>(null)
  const orbitTwoRef = useRef<THREE.Group>(null)
  const orbitThreeRef = useRef<THREE.Group>(null)

  const bezelTicks = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const angle = (idx / 12) * Math.PI * 2
        return {
          key: idx,
          x: Math.cos(angle) * 1.01,
          y: Math.sin(angle) * 1.01,
          rotZ: angle,
        }
      }),
    [],
  )

  useFrame((state, delta) => {
    const safeDelta = Math.min(delta, 0.05)
    const elapsed = state.clock.elapsedTime

    if (!reducedMotion && rootRef.current) {
      const targetRotX = -state.pointer.y * 0.24 + (isHovered ? 0.06 : 0)
      const targetRotY = state.pointer.x * 0.36
      rootRef.current.rotation.x = THREE.MathUtils.damp(
        rootRef.current.rotation.x,
        targetRotX,
        4.2,
        safeDelta,
      )
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        targetRotY,
        4.2,
        safeDelta,
      )
    }

    if (!reducedMotion && pointerLightRef.current) {
      pointerLightRef.current.position.x = THREE.MathUtils.damp(
        pointerLightRef.current.position.x,
        state.pointer.x * 3.4,
        5,
        safeDelta,
      )
      pointerLightRef.current.position.y = THREE.MathUtils.damp(
        pointerLightRef.current.position.y,
        state.pointer.y * 2.8,
        5,
        safeDelta,
      )
    }

    if (!reducedMotion && glassGroupRef.current) {
      glassGroupRef.current.position.y = 0.14 + Math.sin(elapsed * 1.1) * 0.1
      glassGroupRef.current.rotation.z = -0.05 + Math.sin(elapsed * 0.65) * 0.035
    }

    if (!reducedMotion && scanBeamRef.current) {
      const sweepY = Math.sin(elapsed * 1.6) * 0.72
      scanBeamRef.current.position.y = sweepY
      const chordScale = Math.sqrt(Math.max(0.08, 1 - sweepY * sweepY))
      scanBeamRef.current.scale.x = chordScale

      if (scanConeRef.current) {
        scanConeRef.current.position.y = sweepY
        scanConeRef.current.scale.x = chordScale * 0.94
      }
    }

    if (!reducedMotion && reticleRef.current) {
      reticleRef.current.rotation.z -= safeDelta * 0.42
    }

    if (!reducedMotion && orbitOneRef.current) {
      orbitOneRef.current.rotation.z += safeDelta * 0.36
    }
    if (!reducedMotion && orbitTwoRef.current) {
      orbitTwoRef.current.rotation.z -= safeDelta * 0.25
    }
    if (!reducedMotion && orbitThreeRef.current) {
      orbitThreeRef.current.rotation.z += safeDelta * 0.18
    }
  })

  return (
    <group ref={rootRef} position={[0, 0.08, 0]}>
      {/* Dynamic pointer-tracked specular light for metallic & glass reflections */}
      <pointLight
        ref={pointerLightRef}
        position={[1.8, 1.4, 3.2]}
        intensity={2.2}
        distance={9}
        color="#a5f3fc"
      />

      {/* Main floating magnifying glass */}
      <group
        ref={glassGroupRef}
        position={[-0.16, 0.14, 0]}
        rotation={[0.08, -0.22, -0.05]}
      >
        {/* Outer machined dark titanium bezel */}
        <mesh>
          <torusGeometry args={[1.09, 0.11, 32, 96]} />
          <meshStandardMaterial
            color="#0f172a"
            metalness={0.94}
            roughness={0.18}
          />
        </mesh>

        {/* Brushed metallic bevel collar */}
        <mesh position={[0, 0, 0.045]}>
          <torusGeometry args={[1.04, 0.036, 24, 96]} />
          <meshStandardMaterial
            color="#64748b"
            metalness={0.92}
            roughness={0.16}
            emissive="#0284c7"
            emissiveIntensity={0.35}
          />
        </mesh>

        {/* Inner glowing cyan fiber-optic scan rim */}
        <mesh position={[0, 0, 0.015]}>
          <torusGeometry args={[0.96, 0.019, 16, 96]} />
          <meshStandardMaterial
            color="#67e8f9"
            emissive="#22d3ee"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>

        {/* Outer subtle purple perimeter ring */}
        <mesh position={[0, 0, -0.04]}>
          <torusGeometry args={[1.21, 0.014, 16, 96]} />
          <meshStandardMaterial
            color="#a78bfa"
            emissive="#8b5cf6"
            emissiveIntensity={1.25}
            toneMapped={false}
          />
        </mesh>

        {/* Calibration tick marks along the inner bezel */}
        {bezelTicks.map((tick) => (
          <mesh
            key={tick.key}
            position={[tick.x, tick.y, 0.068]}
            rotation={[0, 0, tick.rotZ]}
          >
            <boxGeometry args={[0.045, 0.012, 0.012]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.7} />
          </mesh>
        ))}

        {/* Curved biconvex optical glass lens */}
        <mesh scale={[1, 1, 0.14]}>
          <sphereGeometry args={[0.955, 64, 40]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            transparent
            opacity={0.23}
            roughness={0.04}
            metalness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.03}
            iridescence={0.68}
            iridescenceIOR={1.38}
            ior={1.52}
            reflectivity={0.96}
            depthWrite={false}
          />
        </mesh>

        {/* Internal holographic forensic reticle */}
        <mesh ref={reticleRef} position={[0, 0, 0.042]}>
          <ringGeometry args={[0.53, 0.555, 52, 1, 0, Math.PI * 1.45]} />
          <meshBasicMaterial
            color="#22d3ee"
            transparent
            opacity={0.68}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Inner target calibration circle */}
        <mesh position={[0, 0, 0.042]}>
          <ringGeometry args={[0.21, 0.226, 36]} />
          <meshBasicMaterial
            color="#a78bfa"
            transparent
            opacity={0.62}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Volumetric additive scan band + razor-sharp laser sweep line */}
        <mesh ref={scanConeRef} position={[0, 0, 0.035]}>
          <planeGeometry args={[1.72, 0.24]} />
          <meshBasicMaterial
            color="#22d3ee"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        <mesh ref={scanBeamRef} position={[0, 0, 0.046]}>
          <planeGeometry args={[1.76, 0.024]} />
          <meshBasicMaterial
            color="#a5f3fc"
            transparent
            opacity={0.9}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Sculpted metallic handle assembly */}
        <group position={[0.85, -0.85, 0]} rotation={[0, 0, Math.PI / 4]}>
          {/* Machined steel mounting lug */}
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.115, 0.145, 0.3, 32]} />
            <meshStandardMaterial
              color="#334155"
              metalness={0.94}
              roughness={0.18}
            />
          </mesh>

          {/* Glowing blue telemetry collar */}
          <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.138, 0.019, 16, 48]} />
            <meshStandardMaterial
              color="#60a5fa"
              emissive="#3b82f6"
              emissiveIntensity={2.1}
              toneMapped={false}
            />
          </mesh>

          {/* Primary dark anodized metallic shaft */}
          <mesh position={[0, -0.78, 0]}>
            <cylinderGeometry args={[0.128, 0.106, 1.32, 32]} />
            <meshStandardMaterial
              color="#0b1326"
              metalness={0.88}
              roughness={0.26}
            />
          </mesh>

          {/* Tactile metallic knurl accent bands */}
          {[-0.44, -0.62, -0.8].map((yPos) => (
            <mesh key={yPos} position={[0, yPos, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.122, 0.009, 12, 40]} />
              <meshStandardMaterial
                color="#475569"
                metalness={0.95}
                roughness={0.16}
              />
            </mesh>
          ))}

          {/* Lower purple optic indicator ring */}
          <mesh position={[0, -1.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.114, 0.015, 16, 48]} />
            <meshStandardMaterial
              color="#c084fc"
              emissive="#8b5cf6"
              emissiveIntensity={1.5}
              toneMapped={false}
            />
          </mesh>

          {/* Brushed alloy end cap */}
          <mesh position={[0, -1.46, 0]}>
            <sphereGeometry args={[0.108, 24, 16]} />
            <meshStandardMaterial
              color="#334155"
              metalness={0.94}
              roughness={0.16}
            />
          </mesh>
        </group>
      </group>

      {/* Orbital Ring 1 — Signal Cyan + 3D evidence data node */}
      <group rotation={[0.58, 0.22, 0.12]}>
        <group ref={orbitOneRef}>
          <mesh>
            <torusGeometry args={[1.92, 0.012, 16, 128]} />
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#22d3ee"
              emissiveIntensity={1.55}
              transparent
              opacity={0.74}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[1.92, 0, 0]} rotation={[0.3, 0.4, 0.2]}>
            <boxGeometry args={[0.13, 0.09, 0.025]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive="#22d3ee"
              emissiveIntensity={1.2}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Orbital Ring 2 — Electric Blue + orbiting beacon */}
      <group rotation={[-0.48, -0.45, 0.34]}>
        <group ref={orbitTwoRef}>
          <mesh>
            <torusGeometry args={[2.28, 0.011, 16, 128]} />
            <meshStandardMaterial
              color="#3b82f6"
              emissive="#3b82f6"
              emissiveIntensity={1.4}
              transparent
              opacity={0.62}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[-2.28, 0, 0]}>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshStandardMaterial
              color="#bfdbfe"
              emissive="#3b82f6"
              emissiveIntensity={2.3}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* Orbital Ring 3 — Ultraviolet Purple + holographic evidence shard */}
      <group rotation={[0.92, -0.32, -0.48]}>
        <group ref={orbitThreeRef}>
          <mesh>
            <torusGeometry args={[2.62, 0.01, 16, 128]} />
            <meshStandardMaterial
              color="#8b5cf6"
              emissive="#8b5cf6"
              emissiveIntensity={1.3}
              transparent
              opacity={0.52}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 2.62, 0]} rotation={[0.2, 0.2, 0.4]}>
            <octahedronGeometry args={[0.065, 0]} />
            <meshStandardMaterial
              color="#ede9fe"
              emissive="#a855f7"
              emissiveIntensity={2.1}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  )
}
