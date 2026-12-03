import {
  Component, Suspense, lazy, useCallback, useRef, useState, useSyncExternalStore,
  type PointerEvent, type ReactNode,
} from 'react'
import type { HeroMotion } from './HeroScene'
import styles from './home.module.css'

const HeroScene = lazy(() => import('./HeroScene'))
const motionQuery = '(prefers-reduced-motion: reduce)'

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia(motionQuery)
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}

function prefersReducedMotion() {
  return window.matchMedia(motionQuery).matches
}

class HeroSceneBoundary extends Component<{
  children: ReactNode
  onUnavailable: () => void
}, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onUnavailable()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function HeroModel() {
  const motion = useRef<HeroMotion>({ pitch: 0, yaw: 0, spinRequested: false })
  const requestFrame = useRef<(() => void) | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, prefersReducedMotion)

  const onReady = useCallback((invalidate: () => void) => {
    requestFrame.current = invalidate
    setStatus('ready')
  }, [])

  const onUnavailable = useCallback(() => {
    requestFrame.current = null
    setStatus('unavailable')
  }, [])

  function tilt(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === 'touch') return
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    motion.current.pitch = ((event.clientY - top) / height - 0.5) * 0.42
    motion.current.yaw = ((event.clientX - left) / width - 0.5) * 0.56
    requestFrame.current?.()
  }

  function resetTilt() {
    motion.current.pitch = 0
    motion.current.yaw = 0
    requestFrame.current?.()
  }

  function spin() {
    motion.current.spinRequested = true
    requestFrame.current?.()
  }

  return (
    <div className={styles.stage}>
      <div className={styles.stageShadow} aria-hidden="true" />
      {status !== 'ready' && (
        <div className={styles.staticModel} aria-hidden="true">
          <div className={styles.staticGraph} />
        </div>
      )}
      {status !== 'unavailable' && (
        <div className={styles.canvas} aria-hidden="true">
          <HeroSceneBoundary onUnavailable={onUnavailable}>
            <Suspense fallback={null}>
              <HeroScene
                motion={motion}
                reducedMotion={reducedMotion}
                onReady={onReady}
                onUnavailable={onUnavailable}
              />
            </Suspense>
          </HeroSceneBoundary>
        </div>
      )}
      <span className={styles.equation} aria-label="正弦函数">y = sin(x)</span>
      {status === 'ready' && !reducedMotion && (
        <button
          type="button"
          className={styles.rotate}
          onPointerMove={tilt}
          onPointerLeave={resetTilt}
          onPointerCancel={resetTilt}
          onClick={spin}
          aria-label="旋转模型（3D 绘图板）"
        >
          <span><span aria-hidden="true">↻</span> 旋转模型</span>
        </button>
      )}
    </div>
  )
}
