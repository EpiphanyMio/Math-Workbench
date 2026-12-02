import type { ReactNode } from 'react'
import styles from './App.module.css'
import ui from './ui.module.css'

type NavigationItem = { id: string; label: string }
type ModuleLink = NavigationItem & { description: string }

export function HomeView({ modules }: { modules: readonly ModuleLink[] }) {
  return (
    <section aria-labelledby="home-title">
      <h1 id="home-title" className={ui.title}>数学分析学习工作台</h1>
      <div className={styles.moduleList}>
        {modules.map(({ id, label, description }) => (
          <a className={`${ui.panel} ${styles.moduleLink}`} key={id} href={`#${id}`}>
            <strong>{label}</strong>
            <span>{description}</span>
          </a>
        ))}
      </div>
    </section>
  )
}

type AppViewProps = {
  page: string
  navigation: readonly NavigationItem[]
  isDemoMode: boolean
  children: ReactNode
}

export function AppView({ page, navigation, isDemoMode, children }: AppViewProps) {
  return (
    <>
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
    </>
  )
}
