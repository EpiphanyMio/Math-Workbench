import type { WorkbenchApi } from '../../api/contracts'
import { useResource } from '../../api/useResource'

export function KnowledgePage({ api }: { api: WorkbenchApi['knowledge'] }) {
  const { data: chapters, error } = useResource(api.listChapters)

  return (
    <section aria-labelledby="knowledge-title">
      <h1 id="knowledge-title">知识导航</h1>
      {error && <p role="alert">{error}</p>}
      {!error && !chapters && <p role="status">正在加载章节…</p>}
      {chapters?.length === 0 && <p>暂无章节。</p>}
      {chapters?.map((chapter) => (
        <details className="panel" key={chapter.id}>
          <summary>{chapter.title}</summary>
          {chapter.topics.length === 0 && <p>本章暂无知识点。</p>}
          <ul>
            {chapter.topics.map((topic) => (
              <li key={topic.id}>
                <strong>{topic.title}</strong> <span className="muted">· {topic.kind}</span>
                <p>{topic.summary}</p>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  )
}
