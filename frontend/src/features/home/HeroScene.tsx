import { useEffect, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CatmullRomCurve3, MathUtils, Shape, Vector3, type Group } from 'three'

export type HeroMotion = {
  pitch: number
  yaw: number
  spinRequested: boolean
}

type HeroSceneProps = {
  motion: MutableRefObject<HeroMotion>
  reducedMotion: boolean
  onReady: (invalidate: () => void) => void
  onUnavailable: () => void
}

const restHeight = 0.16
const spinDuration = 0.95
const stopDistance = 0.001

function roundedRectangle(width: number, height: number, radius: number) {
  const x = width / 2
  const y = height / 2
  const shape = new Shape()
  shape.moveTo(-x + radius, -y)
  shape.lineTo(x - radius, -y)
  shape.quadraticCurveTo(x, -y, x, -y + radius)
  shape.lineTo(x, y - radius)
  shape.quadraticCurveTo(x, y, x - radius, y)
  shape.lineTo(-x + radius, y)
  shape.quadraticCurveTo(-x, y, -x, y - radius)
  shape.lineTo(-x, -y + radius)
  shape.quadraticCurveTo(-x, -y, -x + radius, -y)
  return shape
}

const shell = roundedRectangle(4.56, 2.8, 0.24)
const screen = roundedRectangle(4.34, 2.58, 0.16)
const extrusion = {
  depth: 0.28,
  bevelThickness: 0.025,
  bevelSize: 0.025,
  bevelSegments: 2,
  curveSegments: 8,
}

const grid = new Float32Array([
  ...Array.from({ length: 13 }, (_, index) => {
    const x = (index - 6) * 0.32
    return [x, -1.04, 0, x, 0.82, 0]
  }).flat(),
  ...Array.from({ length: 7 }, (_, index) => {
    const y = 0.82 - index * 0.31
    return [-1.92, y, 0, 1.92, y, 0]
  }).flat(),
])
const axes = new Float32Array([-1.92, -0.11, 0, 1.92, -0.11, 0, 0, -1.04, 0, 0, 0.82, 0])

function graphPoint(x: number) {
  return new Vector3(x, -0.11 + Math.sin(x * 2.42) * 0.62, 0.25 + 0.12 * Math.cos(x * 1.3))
}

const curve = new CatmullRomCurve3(Array.from({ length: 49 }, (_, index) => (
  graphPoint((index - 24) * 0.077)
)))
const point = graphPoint(0.65)
const guide = new Float32Array([point.x, -1.04, 0.16, point.x, point.y, point.z])
const statusLights = ['#9dd8b4', '#578f72', '#436c58']

function Plotter() {
  return (
    <group rotation={[-0.27, -0.4, 0.14]}>
      <mesh position-z={-0.17}>
        <extrudeGeometry args={[shell, extrusion]} />
        <meshStandardMaterial color="#3f7765" roughness={0.44} metalness={0.32} />
      </mesh>
      <mesh position-z={0.146}>
        <shapeGeometry args={[screen, 12]} />
        <meshBasicMaterial color="#112c25" />
      </mesh>
      <lineSegments position-z={0.151}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[grid, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#35554a" />
      </lineSegments>
      <lineSegments position-z={0.154}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[axes, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#75a693" />
      </lineSegments>
      <mesh position={[-1.62, 1.056, 0.153]}>
        <planeGeometry args={[0.55, 0.043]} />
        <meshBasicMaterial color="#96cbb2" />
      </mesh>
      {statusLights.map((color, index) => (
        <mesh key={color} position={[1.66 + index * 0.11, 1.056, 0.154]}>
          <circleGeometry args={[0.029, 12]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[guide, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#9bcaa0" />
      </lineSegments>
      <mesh>
        <tubeGeometry args={[curve, 64, 0.039, 8, false]} />
        <meshBasicMaterial color="#d9fe96" />
      </mesh>
      <mesh position={point}>
        <sphereGeometry args={[0.077, 16, 12]} />
        <meshStandardMaterial color="#f1ffb7" emissive="#6d9734" emissiveIntensity={0.6} />
      </mesh>
    </group>
  )
}

function settle(current: number, target: number, delta: number) {
  const next = MathUtils.damp(current, target, 12, delta)
  return Math.abs(next - target) < stopDistance ? target : next
}

function AnimatedPlotter({ motion, reducedMotion, onReady, onUnavailable }: HeroSceneProps) {
  const spin = useRef<Group>(null)
  const tilt = useRef<Group>(null)
  const spinElapsed = useRef(spinDuration)
  const canvas = useThree((state) => state.gl.domElement)
  const invalidate = useThree((state) => state.invalidate)

  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onUnavailable)
    onReady(invalidate)
    return () => canvas.removeEventListener('webglcontextlost', onUnavailable)
  }, [canvas, invalidate, onReady, onUnavailable])

  useEffect(() => { invalidate() }, [invalidate, reducedMotion])

  useFrame((_, delta) => {
    const { current: spinGroup } = spin
    const { current: tiltGroup } = tilt
    if (!spinGroup || !tiltGroup) return

    const input = motion.current
    const step = Math.min(delta, 0.05)
    if (reducedMotion) {
      input.pitch = 0
      input.yaw = 0
      spinElapsed.current = spinDuration
    } else if (input.spinRequested && spinElapsed.current === spinDuration) {
      spinElapsed.current = 0
    } else {
      spinElapsed.current = Math.min(spinDuration, spinElapsed.current + step)
    }
    input.spinRequested = false
    const progress = spinElapsed.current / spinDuration
    const spinning = progress < 1
    spinGroup.rotation.y = spinning ? Math.PI * 2 * MathUtils.smootherstep(progress, 0, 1) : 0
    spinGroup.position.y = restHeight + (spinning ? 0.29 * Math.sin(Math.PI * progress) : 0)

    const pitch = reducedMotion ? 0 : settle(tiltGroup.rotation.x, input.pitch, step)
    const yaw = reducedMotion ? 0 : settle(tiltGroup.rotation.y, input.yaw, step)
    tiltGroup.rotation.set(pitch, yaw, 0)

    // Schedule only the frames needed to finish the current motion.
    if (spinning || pitch !== input.pitch || yaw !== input.yaw) invalidate()
  })

  return (
    <group ref={spin} position-y={restHeight}>
      <group ref={tilt}>
        <Plotter />
      </group>
    </group>
  )
}

const camera = { position: [0, 0, 8] as const, fov: 39 }

export default function HeroScene(props: HeroSceneProps) {
  return (
    <Canvas frameloop="demand" camera={camera} dpr={[1, 1.5]}>
      <ambientLight intensity={1.25} />
      <directionalLight color="#fff5d5" intensity={2.75} position={[1, 5, 4]} />
      <directionalLight color="#85e7c4" intensity={1.5} position={[-4, 0, -3]} />
      <AnimatedPlotter {...props} />
    </Canvas>
  )
}
