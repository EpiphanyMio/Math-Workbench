import { useState, type FormEvent } from 'react'
import type { PlotResult, WorkbenchApi } from '../../api/contracts'
import { isDemoMode } from '../../api'

export function PlotPage({ api }: { api: WorkbenchApi['plot'] }) {
  const [result, setResult] = useState<PlotResult>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setLoading(true)
    setError('')
    setResult(undefined)
    try {
      setResult(await api.sample({
        expression: String(form.get('expression')).trim(),
        xMin: Number(form.get('xMin')),
        xMax: Number(form.get('xMax')),
        sampleCount: 201,
      }))
    } catch (error) {
      setError(error instanceof Error ? error.message : '采样失败。')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section aria-labelledby="plot-title">
      <h1 id="plot-title">函数绘图</h1>
      {isDemoMode && <p>演示表达式支持 sin(x)、cos(x) 和 x^2。</p>}
      <form className="plot-form" onSubmit={handleSubmit}>
        <label>函数表达式<input name="expression" defaultValue="sin(x)" required /></label>
        <label>横轴下界<input name="xMin" type="number" step="any" defaultValue="-6" required /></label>
        <label>横轴上界<input name="xMax" type="number" step="any" defaultValue="6" required /></label>
        <button type="submit" disabled={loading}>{loading ? '采样中…' : '采样'}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="panel" aria-live="polite" aria-label="采样结果">
        <h2>采样结果</h2>
        {result
          ? <p>{result.expression} · {result.segments.length} 段 · {result.segments.reduce((total, segment) => total + segment.length, 0)} 个采样点</p>
          : <p>提交后在这里查看采样结果。</p>}
      </div>
    </section>
  )
}
