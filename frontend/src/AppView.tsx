import { lazy, Suspense, type ReactNode } from 'react'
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
  return (
    <div className={styles.app}>
      <div className={styles.backdrop} aria-hidden="true">
        <Suspense fallback={null}>
          <GhostFibers
            glowColor="#8b5cf6"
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
      <main className={styles.main} id="main-content" tabIndex={-1}>{children}</main>
    </div>
  )
}
