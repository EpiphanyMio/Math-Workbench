import ui from '../../ui.module.css'
import type { KnowledgeViewProps } from './view-props'

export function KnowledgeView({ chapters, error, loading }: KnowledgeViewProps) {
  return (
    <section aria-labelledby="knowledge-title">
      <h1 id="knowledge-title" className={ui.title}>知识导航</h1>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {loading && <p role="status">正在加载章节…</p>}
      {chapters?.length === 0 && <p>暂无章节。</p>}
      {chapters?.map((chapter) => (
        <details className={ui.disclosure} key={chapter.id}>
          <summary>{chapter.title}</summary>
          {chapter.topics.length === 0 && <p>本章暂无知识点。</p>}
          <ul>
            {chapter.topics.map((topic) => (
              <li key={topic.id}>
                <strong>{topic.title}</strong> <span className={ui.muted}>· {topic.kind}</span>
                <p>{topic.summary}</p>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  )
}
