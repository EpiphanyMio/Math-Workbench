import { useResource } from '../../api/useResource'
import { useCallback } from 'react'
import { MathText } from '../mistakes/MathText'
import { backToReader, notebookOrigin, withNotebookOrigin } from '../mistakes/readerRoute'
import ui from '../../ui.module.css'
import type { KnowledgeApi } from './api'
import { KnowledgeView } from './View'

function KnowledgeDirectory({ api }: { api: KnowledgeApi }) {
  const { data: chapters, error } = useResource(api.listChapters)

  const origin = notebookOrigin()
  return <>{origin && <nav aria-label="错题导航"><a href={origin} onClick={backToReader}>返回错题本</a></nav>}
    <KnowledgeView chapters={chapters} error={error} loading={!error && !chapters} /></>
}

function Article({ api, id }: { api: KnowledgeApi; id: string }) {
  const load = useCallback((signal: AbortSignal) => api.getTopic(id, signal), [api, id])
  const { data, error } = useResource(load)
  return <section aria-label="知识点详情">
    <nav aria-label="知识点导航"><a href={withNotebookOrigin('#knowledge')}>知识目录</a> · <a href={notebookOrigin() || '#mistakes'} onClick={backToReader}>返回错题本</a></nav>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p role="status">正在加载知识点…</p>}
    {data && <article className={ui.panel} style={{ marginTop: '1rem' }}>
      <p className={ui.muted}>{[data.chapter, data.section].filter(Boolean).join(' / ')}</p>
      <h1>{data.title}</h1>
      {data.contentMarkdown ? data.contentMarkdown.trim().split(/\r?\n/).filter(Boolean).map((line, i) =>
        <p key={i}>{line.replace(/^-\s+/, '').split(/(\*\*[^*]+\*\*)/g).map((part, j) => part.startsWith('**')
          ? <strong key={j}><MathText text={part.slice(2, -2)} /></strong>
          : <MathText key={j} text={part} />)}</p>) : <p>该条目已收录，正文待补充。</p>}
    </article>}
  </section>
}

export function KnowledgePage({ api, topicId }: { api: KnowledgeApi; topicId?: string | null }) {
  return topicId ? <Article key={topicId} api={api} id={topicId} /> : <KnowledgeDirectory api={api} />
}
