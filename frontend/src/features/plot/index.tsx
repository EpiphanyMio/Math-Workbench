import { useState } from 'react'
import type { PlotApi, PlotResult } from './api'
import { PlotView } from './View'
import type { PlotFields } from './view-props'

const defaultFields: PlotFields = { expression: 'sin(x)', xMin: '-6', xMax: '6' }

export function PlotPage({ api, isDemoMode }: { api: PlotApi; isDemoMode: boolean }) {
  const [fields, setFields] = useState(defaultFields)
  const [result, setResult] = useState<PlotResult>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleFieldChange(field: keyof PlotFields, value: string) {
    setFields((previous) => ({ ...previous, [field]: value }))
  }

  async function handleSample() {
    setLoading(true)
    setError('')
    setResult(undefined)
    try {
      setResult(await api.sample({
        expression: fields.expression.trim(),
        xMin: Number(fields.xMin),
        xMax: Number(fields.xMax),
        sampleCount: 201,
      }))
    } catch (error) {
      setError(error instanceof Error ? error.message : '采样失败。')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PlotView
      isDemoMode={isDemoMode}
      fields={fields}
      result={result}
      error={error}
      loading={loading}
      onFieldChange={handleFieldChange}
      onSample={handleSample}
    />
  )
}
