import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { isDemoMode, workbenchApi } from './api'
import { PlotPage } from './features/plot'
import { KnowledgePage } from './features/knowledge'
import { MistakesPage } from './features/mistakes'
import { HomeView } from './features/home/HomeView'
import { AppView } from './AppView'

const modules = [
  { id: 'plot', label: '函数绘图', description: '输入函数表达式并生成图像。' },
  { id: 'knowledge', label: '知识导航', description: '按章节查阅概念、定理和例题。' },
  { id: 'mistakes', label: '错题本', description: '查阅错题的题目、错因和正确解法。' },
] as const

const navigation = [{ id: 'home', label: '总览' }, ...modules] as const

function getPage() {
  const hash = window.location.hash.slice(1)
  return navigation.find((item) => item.id === hash)?.id ?? 'home'
}

export function App() {
  const [page, setPage] = useState(getPage)

  useEffect(() => {
    let displayedPage = getPage()
    let waitingForSnapshot = false
    setPage(displayedPage)

    function updatePage() {
      const nextPage = getPage()
      if (waitingForSnapshot || nextPage === displayedPage) return

      function commitPage() {
        const main = document.getElementById('main-content')
        const previousFocus = document.activeElement
        const focusWasInPage = main?.contains(previousFocus)

        waitingForSnapshot = false
        displayedPage = getPage()
        flushSync(() => setPage(displayedPage))

        if (focusWasInPage && !previousFocus?.isConnected) {
          main?.focus({ preventScroll: true })
        }
      }

      if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        commitPage()
        return
      }

      waitingForSnapshot = true
      document.startViewTransition(commitPage)
    }

    window.addEventListener('hashchange', updatePage)
    return () => window.removeEventListener('hashchange', updatePage)
  }, [])

  const pages = {
    home: <HomeView modules={modules} />,
    plot: <PlotPage api={workbenchApi.plot} />,
    knowledge: <KnowledgePage api={workbenchApi.knowledge} />,
    mistakes: <MistakesPage api={workbenchApi.mistakes} />,
  }

  return (
    <AppView page={page} navigation={navigation} isDemoMode={isDemoMode && page !== 'plot'}>
      {pages[page]}
    </AppView>
  )
}
