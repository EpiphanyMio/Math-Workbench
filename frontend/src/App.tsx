import { useSyncExternalStore } from 'react'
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

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

const getHash = () => window.location.hash.slice(1)

export function App() {
  const hash = useSyncExternalStore(subscribe, getHash)
  const [path, query] = hash.split('?')
  const page = navigation.find(item => item.id === path)?.id ?? 'home'
  const topicId = new URLSearchParams(query).get('topic')
  const pages = {
    home: <HomeView modules={modules} />,
    plot: <PlotPage api={workbenchApi.plot} />,
    knowledge: <KnowledgePage api={workbenchApi.knowledge} topicId={topicId} />,
    mistakes: <MistakesPage api={workbenchApi.mistakes} />,
  }

  return (
    <AppView page={page} navigation={navigation} isDemoMode={isDemoMode && page !== 'plot'}>
      {pages[page]}
    </AppView>
  )
}
