import ui from '../../ui.module.css'
import styles from './view.module.css'
import type { MistakesViewProps } from './view-props'

export function MistakesView({ mistakes, error, loading }: MistakesViewProps) {
  return (
    <section aria-labelledby="mistakes-title">
      <h1 id="mistakes-title" className={ui.title}>错题本</h1>
      {error && <p className={ui.error} role="alert">{error}</p>}
      {loading && <p role="status">正在加载错题…</p>}
      {mistakes?.length === 0 && <p>暂无错题。</p>}
      {mistakes?.map((mistake) => (
        <details className={ui.disclosure} key={mistake.id}>
          <summary>
            {mistake.title} <span className={ui.muted}>· {mistake.status === 'reviewed' ? '已复习' : '待复习'}</span>
          </summary>
          <dl className={styles.fields}>
            <dt>题目</dt><dd>{mistake.question}</dd>
            <dt>错因</dt><dd>{mistake.reason}</dd>
            <dt>正确解法</dt><dd>{mistake.solution}</dd>
          </dl>
        </details>
      ))}
    </section>
  )
}
