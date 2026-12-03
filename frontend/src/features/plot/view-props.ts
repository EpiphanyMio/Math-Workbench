import type { Point } from './api'

export type PlotBounds = { xMin: number; xMax: number }
export type RangeFields = { xMin: string; xMax: string }

export type PlotRow = {
  id: number
  expression: string
  visible: boolean
  revision: number
}

export type PlotSeries = { id: number; color: string; segments: Point[][] }

export type PlotViewProps = {
  rows: ReadonlyArray<PlotRow & { color: string; status?: string }>
  series: PlotSeries[]
  bounds: PlotBounds
  range: RangeFields
  rangeError: string
  onAdd: () => number
  onEdit: (id: number, expression: string) => void
  onRemove: (id: number) => void
  onToggle: (id: number) => void
  onCommit: (id: number) => void
  onRangeChange: (field: keyof RangeFields, value: string) => void
  onRangeApply: () => void
  onZoom: (factor: number) => void
  onReset: () => void
}
