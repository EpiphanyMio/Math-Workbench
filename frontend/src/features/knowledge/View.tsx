import ui from '../../ui.module.css'
import type { KnowledgeViewProps } from './view-props'
import { knowledgeLink } from './api'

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
          {!chapter.sections?.length && !chapter.topics?.length && <p>本章暂无知识点。</p>}
          {(chapter.sections ?? [{ id: chapter.id, title: '', topics: chapter.topics ?? [] }]).map(section =>
            <div key={section.id}>
              {section.title && <h3>{section.title}</h3>}
              <ul>{section.topics.map(topic => <li key={topic.id}>
                <a href={knowledgeLink(topic.id)}>{topic.title}</a>
                {topic.kind && <span className={ui.muted}> · {topic.kind}</span>}
                {topic.summary && <p>{topic.summary}</p>}
              </li>)}</ul>
            </div>)}
        </details>
      ))}
    </section>
  )
}
