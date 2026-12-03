import { useEffect, useRef, useState } from 'react'
import type { PlotApi } from './api'
import { PlotView } from './View'
import type { PlotFields, PlotViewProps } from './view-props'

const defaultFields: PlotFields = { expression: String.raw`\sin(x)`, xMin: '-6', xMax: '6' }

export function PlotPage({ api }: { api: PlotApi }) {
  const [fields, setFields] = useState(defaultFields)
  const [result, setResult] = useState<PlotViewProps['result']>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const pending = useRef<AbortController>()

  useEffect(() => () => pending.current?.abort(), [])

  function handleFieldChange(field: keyof PlotFields, value: string) {
    setFields((previous) => ({ ...previous, [field]: value }))
  }

  async function handleSample() {
    if (pending.current) return
    const expression = fields.expression.trim()
    const xMin = Number(fields.xMin)
    const xMax = Number(fields.xMax)
    if (!expression) {
      setError('请输入函数表达式。')
      return
    }
    if (expression.includes('□')) {
      setError('请填入表达式中的占位符 □。')
      return
    }
    if (!fields.xMin.trim() || !fields.xMax.trim() || !Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin >= xMax) {
      setError('请输入有效的横轴范围，下界须小于上界。')
      return
    }
    const controller = new AbortController()
    pending.current = controller
    setLoading(true)
    setError('')
    try {
      const sample = await api.sample({ expression, xMin, xMax, sampleCount: 601 }, controller.signal)
      const image = sample.segments.length && api.render
        ? await api.render(sample.segments, controller.signal)
        : undefined
      if (!controller.signal.aborted) {
        setResult({ ...sample, xMin, xMax, imageUrl: image ? `data:${image.mimeType};base64,${image.base64}` : undefined })
      }
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : '绘图失败。')
    } finally {
      pending.current = undefined
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return (
    <PlotView
      fields={fields}
      result={result}
      error={error}
      loading={loading}
      onFieldChange={handleFieldChange}
      onSample={handleSample}
    />
  )
}
