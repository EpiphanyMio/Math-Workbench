import { useSyncExternalStore } from 'react'
import { isDemoMode, workbenchApi } from './api'
import { PlotPage } from './features/plot'
import { KnowledgePage } from './features/knowledge'
import { MistakesPage } from './features/mistakes'

const modules = [
  { id: 'plot', label: '函数绘图', description: '输入函数表达式并查看采样结果。' },
  { id: 'knowledge', label: '知识导航', description: '按章节查阅概念、定理和例题。' },
  { id: 'mistakes', label: '错题本', description: '查阅错题的题目、错因和正确解法。' },
] as const

const navigation = [{ id: 'home', label: '总览' }, ...modules] as const

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function getPage() {
  const hash = window.location.hash.slice(1)
  return navigation.find((item) => item.id === hash)?.id ?? 'home'
}

function HomePage() {
  return (
    <section aria-labelledby="home-title">
      <h1 id="home-title">数学分析学习工作台</h1>
      <div className="module-list">
        {modules.map(({ id, label, description }) => (
          <a className="panel module-link" key={id} href={`#${id}`}>
            <strong>{label}</strong>
            <span>{description}</span>
          </a>
        ))}
      </div>
    </section>
  )
}

export function App() {
  const page = useSyncExternalStore(subscribe, getPage)
  const pages = {
    home: <HomePage />,
    plot: <PlotPage api={workbenchApi.plot} />,
    knowledge: <KnowledgePage api={workbenchApi.knowledge} />,
    mistakes: <MistakesPage api={workbenchApi.mistakes} />,
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main-content')?.focus()
      }}>跳到主要内容</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#home">Math Workbench</a>
          <nav aria-label="工作台导航">
            {navigation.map(({ id, label }) => (
              <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
          <span className="mode">{isDemoMode ? '演示数据' : '后端联调'}</span>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{pages[page]}</main>
    </>
  )
}
