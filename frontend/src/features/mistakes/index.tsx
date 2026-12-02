import { useCallback } from 'react'
import type { WorkbenchApi } from '../../api/contracts'
import { useResource } from '../../api/useResource'

export function MistakesPage({ api }: { api: WorkbenchApi['mistakes'] }) {
  const load = useCallback((signal: AbortSignal) => api.list(undefined, signal), [api])
  const { data: mistakes, error } = useResource(load)

  return (
    <section aria-labelledby="mistakes-title">
      <h1 id="mistakes-title">错题本</h1>
      {error && <p role="alert">{error}</p>}
      {!error && !mistakes && <p role="status">正在加载错题…</p>}
      {mistakes?.length === 0 && <p>暂无错题。</p>}
      {mistakes?.map((mistake) => (
        <details className="panel" key={mistake.id}>
          <summary>
            {mistake.title} <span className="muted">· {mistake.status === 'reviewed' ? '已复习' : '待复习'}</span>
          </summary>
          <dl>
            <dt>题目</dt><dd>{mistake.question}</dd>
            <dt>错因</dt><dd>{mistake.reason}</dd>
            <dt>正确解法</dt><dd>{mistake.solution}</dd>
          </dl>
        </details>
      ))}
    </section>
  )
}
