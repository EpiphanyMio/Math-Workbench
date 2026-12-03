import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { isDemoMode, workbenchApi } from './api'
import { PlotPage } from './features/plot'
import { KnowledgePage } from './features/knowledge'
import { MistakesPage } from './features/mistakes'
import { HomeView } from './features/home/HomeView'
import { ToolOpening, type ToolOpeningDetails } from './features/home/ToolOpening'
import { AppView } from './AppView'

const modules = [
  { id: 'plot', label: '函数绘图', description: '输入函数表达式并生成图像。' },
  { id: 'knowledge', label: '知识导航', description: '按章节查阅概念、定理和例题。' },
  { id: 'mistakes', label: '错题本', description: '查阅错题的题目、错因和正确解法。' },
] as const

const navigation = [{ id: 'home', label: '总览' }, ...modules] as const

function getHash() {
  return window.location.hash
}

function getPage(hash: string) {
  const route = hash.slice(1).split('?', 1)[0]
  return navigation.find((item) => item.id === route)?.id ?? 'home'
}

export function App() {
  const [hash, setHash] = useState(getHash)
  const [openingTool, setOpeningTool] = useState<ToolOpeningDetails | null>(null)
  const openingRoute = useRef<string | null>(null)

  const finishOpening = useCallback(() => {
    openingRoute.current = null
    setOpeningTool(null)
  }, [])

  const enterOpeningTool = useCallback((tool: ToolOpeningDetails) => {
    if (getHash() !== tool.sourceHash) {
      finishOpening()
      return
    }
    openingRoute.current = tool.href
    window.location.hash = tool.href
  }, [finishOpening])

  useEffect(() => {
    let displayedHash = getHash()
    let waitingForSnapshot = false
    let activeTransition: ViewTransition | undefined
    setHash(displayedHash)

    function updateRoute() {
      const nextHash = getHash()
      const nextPage = getPage(nextHash)
      const returnsHome = nextPage === 'home'
      if (returnsHome) activeTransition?.skipTransition()
      if (waitingForSnapshot || nextHash === displayedHash) return
      const opensFromGallery = nextHash === openingRoute.current
      if (openingRoute.current && !opensFromGallery) finishOpening()

      if (nextPage === getPage(displayedHash)) {
        displayedHash = nextHash
        setHash(displayedHash)
        return
      }

      function commitRoute() {
        const main = document.getElementById('main-content')
        const previousFocus = document.activeElement

        waitingForSnapshot = false
        displayedHash = getHash()
        flushSync(() => setHash(displayedHash))

        if (previousFocus && !previousFocus.isConnected) {
          main?.focus({ preventScroll: true })
        }
      }

      // The full-screen overview and tool pages have different snapshot sizes.
      if (returnsHome || opensFromGallery || !document.startViewTransition ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        commitRoute()
        return
      }

      waitingForSnapshot = true
      const transition = document.startViewTransition(commitRoute)
      activeTransition = transition
      // Rapid navigation can skip the animation while still committing its route.
      void transition.ready.catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
      })
    }

    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [finishOpening])

  const page = getPage(hash)
  const queryStart = hash.indexOf('?')
  const params = new URLSearchParams(queryStart === -1 ? '' : hash.slice(queryStart + 1))
  const pages = {
    home: <HomeView modules={modules} onOpenTool={(tool) => setOpeningTool((current) => current ?? tool)} />,
    plot: <PlotPage api={workbenchApi.plot} />,
    knowledge: <KnowledgePage api={workbenchApi.knowledge} mistakesApi={workbenchApi.mistakes}
      topicId={params.get('knowledge') ?? params.get('topic')} sectionId={params.get('section')} />,
    mistakes: <MistakesPage api={workbenchApi.mistakes} />,
  }

  return (
    <>
      <AppView page={page} navigation={navigation} isDemoMode={isDemoMode && page !== 'plot' && page !== 'mistakes'}>
        {pages[page]}
      </AppView>
      {openingTool && (
        <ToolOpening tool={openingTool} routeReady={hash === openingTool.href}
          onNavigate={enterOpeningTool} onFinish={finishOpening} />
      )}
    </>
  )
}
