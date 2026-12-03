import { useCallback, useEffect, useRef, useState } from 'react'
import type { PlotApi, Point } from './api'
import { PlotView } from './View'
import type { PlotBounds, PlotRow, RangeFields } from './view-props'

const defaultBounds = { xMin: -10, xMax: 10 }
const defaultRows: PlotRow[] = [
  { id: 1, expression: '\\sin(x)', visible: true, revision: 0 },
  { id: 2, expression: '\\cos(x)', visible: true, revision: 0 },
]
const colors = ['#57dcc0', '#8daeff', '#ffc879', '#f89cb8', '#bb9bff', '#91dd83', '#ff9b78', '#6ecff3']

function rangeFields({ xMin, xMax }: PlotBounds): RangeFields {
  return { xMin: String(xMin), xMax: String(xMax) }
}

type Sample = { key: string; segments: Point[][] } | { key: string; error: string }

function PlotSampler({ api, id, expression, bounds, sampleKey, onSample }: {
  api: PlotApi
  id: number
  expression: string
  bounds: PlotBounds
  sampleKey: string
  onSample: (id: number, sample: Sample) => void
}) {
  useEffect(() => {
    if (!expression || expression.includes('□')) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const { segments } = await api.sample({ expression, ...bounds, sampleCount: 601 }, controller.signal)
        if (!controller.signal.aborted) onSample(id, { key: sampleKey, segments })
      } catch (error) {
        if (!controller.signal.aborted) {
          onSample(id, { key: sampleKey, error: error instanceof Error ? error.message : '绘图失败。' })
        }
      }
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [api, id, expression, bounds, sampleKey, onSample])

  return null
}

export function PlotPage({ api }: { api: PlotApi }) {
  const [rows, setRows] = useState(defaultRows)
  const [bounds, setBounds] = useState(defaultBounds)
  const [range, setRange] = useState(() => rangeFields(defaultBounds))
  const [rangeError, setRangeError] = useState('')
  const [samples, setSamples] = useState<Record<number, Sample>>({})
  const nextId = useRef(3)

  const updateSample = useCallback((id: number, sample: Sample) => {
    setSamples((previous) => ({ ...previous, [id]: sample }))
  }, [])

  function addRow() {
    const id = nextId.current++
    setRows((previous) => [...previous, { id, expression: '', visible: true, revision: 0 }])
    return id
  }

  function updateRow(id: number, update: (row: PlotRow) => PlotRow) {
    setRows((previous) => previous.map((row) => row.id === id ? update(row) : row))
  }

  function removeRow(id: number) {
    setRows((previous) => previous.length === 1
      ? [{ ...previous[0], expression: '', visible: true, revision: previous[0].revision + 1 }]
      : previous.filter((row) => row.id !== id))
    setSamples((previous) => {
      const next = { ...previous }
      delete next[id]
      return next
    })
  }

  function applyBounds(xMin: number, xMax: number) {
    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin >= xMax) {
      setRangeError('横轴下界须小于上界，且两者均为有限数。')
      return
    }
    setBounds((previous) => previous.xMin === xMin && previous.xMax === xMax ? previous : { xMin, xMax })
    setRange(rangeFields({ xMin, xMax }))
    setRangeError('')
  }

  const requests = rows.map((row) => {
    const expression = row.expression.trim()
    const key = JSON.stringify([expression, bounds.xMin, bounds.xMax, row.revision])
    const current = samples[row.id]
    const sample = current?.key === key ? current : undefined
    return { row, expression, key, sample }
  })

  const visibleSeries = requests.flatMap(({ row, sample }) => {
    if (!row.visible || !sample || !('segments' in sample) || !sample.segments.length) return []
    return [{ id: row.id, color: rowColor(row.id), segments: sample.segments }]
  })

  return (
    <>
      {requests.map(({ row, expression, key }) => (
        <PlotSampler key={row.id} id={row.id} api={api} expression={expression}
          bounds={bounds} sampleKey={key} onSample={updateSample} />
      ))}
      <PlotView
        rows={requests.map(({ row, expression, sample }) => ({
          ...row, color: rowColor(row.id), status: sampleStatus(expression, sample),
        }))}
        series={visibleSeries}
        bounds={bounds}
        range={range}
        rangeError={rangeError}
        onAdd={addRow}
        onEdit={(id, expression) => updateRow(id, (row) => ({ ...row, expression }))}
        onRemove={removeRow}
        onToggle={(id) => updateRow(id, (row) => ({ ...row, visible: !row.visible }))}
        onCommit={(id) => updateRow(id, (row) => ({ ...row, revision: row.revision + 1 }))}
        onRangeChange={(field, value) => setRange((previous) => ({ ...previous, [field]: value }))}
        onRangeApply={() => applyBounds(range.xMin.trim() ? Number(range.xMin) : NaN, range.xMax.trim() ? Number(range.xMax) : NaN)}
        onZoom={(factor) => {
          const center = bounds.xMin / 2 + bounds.xMax / 2
          applyBounds(center + (bounds.xMin - center) * factor, center + (bounds.xMax - center) * factor)
        }}
        onReset={() => applyBounds(defaultBounds.xMin, defaultBounds.xMax)}
      />
    </>
  )
}

function rowColor(id: number) {
  return colors[id - 1] ?? 'hsl(' + (id * 137.508 % 360) + ' 74% 71%)'
}

function sampleStatus(expression: string, sample?: Sample) {
  if (!expression) return undefined
  if (expression.includes('□')) return '请填入表达式中的占位符 □。'
  if (!sample) return '绘制中…'
  if ('error' in sample) return sample.error
  return sample.segments.length ? undefined : '当前区间内没有可绘制的点。'
}
