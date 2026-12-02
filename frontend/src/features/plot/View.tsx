import ui from '../../ui.module.css'
import styles from './view.module.css'
import type { PlotViewProps } from './view-props'

export function PlotView({ isDemoMode, fields, result, error, loading, onFieldChange, onSample }: PlotViewProps) {
  return (
    <section aria-labelledby="plot-title">
      <h1 id="plot-title" className={ui.title}>函数绘图</h1>
      {isDemoMode && <p>演示表达式支持 sin(x)、cos(x) 和 x^2。</p>}
      <form className={styles.form} onSubmit={(event) => {
        event.preventDefault()
        onSample()
      }}>
        <label>
          函数表达式
          <input
            name="expression" value={fields.expression} required
            onChange={(event) => onFieldChange('expression', event.currentTarget.value)}
          />
        </label>
        <label>
          横轴下界
          <input
            name="xMin" type="number" step="any" value={fields.xMin} required
            onChange={(event) => onFieldChange('xMin', event.currentTarget.value)}
          />
        </label>
        <label>
          横轴上界
          <input
            name="xMax" type="number" step="any" value={fields.xMax} required
            onChange={(event) => onFieldChange('xMax', event.currentTarget.value)}
          />
        </label>
        <button type="submit" disabled={loading}>{loading ? '采样中…' : '采样'}</button>
      </form>
      {error && <p className={ui.error} role="alert">{error}</p>}
      <div className={ui.panel} aria-live="polite" aria-label="采样结果">
        <h2 className={styles.resultTitle}>采样结果</h2>
        {result
          ? <p>{result.expression} · {result.segments.length} 段 · {result.segments.reduce((total, segment) => total + segment.length, 0)} 个采样点</p>
          : <p>提交后在这里查看采样结果。</p>}
      </div>
    </section>
  )
}
