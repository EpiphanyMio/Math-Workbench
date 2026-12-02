import type { PlotResult } from './api'

export type PlotFields = {
  expression: string
  xMin: string
  xMax: string
}

export type PlotViewProps = {
  isDemoMode: boolean
  fields: Readonly<PlotFields>
  loading: boolean
  error: string
  result?: PlotResult
  onFieldChange: (field: keyof PlotFields, value: string) => void
  onSample: () => void
}
