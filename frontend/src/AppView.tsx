import { lazy, Suspense, useLayoutEffect, useRef, type ReactNode } from 'react'
import styles from './App.module.css'

const GhostFibers = lazy(() => import('./components/GhostFibers'))

type NavigationItem = { id: string; label: string }

type AppViewProps = {
  page: string
  navigation: readonly NavigationItem[]
  isDemoMode: boolean
  children: ReactNode
}

export function AppView({ page, navigation, isDemoMode, children }: AppViewProps) {
  const supportsPageTransitions = typeof document.startViewTransition === 'function'
  const isPlotPage = page === 'plot'
  const isHomePage = page === 'home'
  const pageStyle = isPlotPage ? styles.plotApp : isHomePage ? styles.homeApp : ''
  const mainStyle = isPlotPage ? styles.plotMain : isHomePage ? styles.homeMain : ''
  const mainRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const main = mainRef.current
    if (!isHomePage || !main) return
    main.scrollTop = 0

    const scrollHome = (forward: boolean) => {
      main.scrollTo({
        top: forward ? main.scrollHeight - main.clientHeight : 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }

    const scrollFromBody = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        document.activeElement !== document.body) return

      const forward = ['PageDown', 'End', 'ArrowDown'].includes(event.key) || (event.key === ' ' && !event.shiftKey)
      const backward = ['PageUp', 'Home', 'ArrowUp'].includes(event.key) || (event.key === ' ' && event.shiftKey)
      if (!forward && !backward) return

      event.preventDefault()
      scrollHome(forward)
    }

    let wheelDistance = 0
    let lastWheelTime = -Infinity
    const wheelThreshold = 36

    const scrollFromWheel = (event: WheelEvent) => {
      if (!event.cancelable || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      // Let the browser scroll through content on screens too short to fit both snap sections.
      if (main.scrollHeight > main.clientHeight * 2 + 1) return

      event.preventDefault()
      if (event.timeStamp - lastWheelTime > 160 || Math.sign(event.deltaY) !== Math.sign(wheelDistance)) {
        wheelDistance = 0
      }
      lastWheelTime = event.timeStamp
      if (Math.abs(wheelDistance) >= wheelThreshold) return

      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 :
        event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? main.clientHeight : 1
      wheelDistance += event.deltaY * unit
      if (Math.abs(wheelDistance) >= wheelThreshold) scrollHome(wheelDistance > 0)
    }

    // The home scroller is nested, so page keys need a target before anything has focus.
    window.addEventListener('keydown', scrollFromBody)
    main.addEventListener('wheel', scrollFromWheel, { passive: false })
    return () => {
      window.removeEventListener('keydown', scrollFromBody)
      main.removeEventListener('wheel', scrollFromWheel)
    }
  }, [isHomePage])

  return (
    <div className={`${styles.app} ${pageStyle}`.trim()}>
      <div className={styles.backdrop} aria-hidden="true">
        <Suspense fallback={null}>
          <GhostFibers
            glowColor="#a0a0a0"
            layers={3}
            twist={1.2}
            threads={72}
            fiberStyle="dots"
            depthOfField={0.85}
            hoverEffect="focus"
            intro
            mouseInteraction
          />
        </Suspense>
      </div>
      <a className={styles.skipLink} href="#main-content" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main-content')?.focus()
      }}>跳到主要内容</a>
      {!isHomePage && (
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <a className={styles.brand} href="#home">Math Workbench</a>
            <nav className={styles.navigation} aria-label="工作台导航">
              {navigation.map(({ id, label }) => (
                <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{label}</a>
              ))}
            </nav>
            <span className={styles.mode}>{isDemoMode ? '演示数据' : '后端联调'}</span>
          </div>
        </header>
      )}
      <main ref={mainRef} className={`${styles.main} ${mainStyle}`.trim()} id="main-content" tabIndex={isHomePage ? 0 : -1}>
        <div key={page} className={supportsPageTransitions ? undefined : styles.pageEnter}>
          {children}
        </div>
      </main>
    </div>
  )
}
