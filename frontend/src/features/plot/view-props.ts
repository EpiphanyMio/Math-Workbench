import type { PlotResult } from './api'

export type PlotFields = {
  expression: string
  xMin: string
  xMax: string
}

export type PlotViewProps = {
  fields: Readonly<PlotFields>
  loading: boolean
  error: string
  result?: PlotResult & { xMin: number; xMax: number; imageUrl?: string }
  onFieldChange: (field: keyof PlotFields, value: string) => void
  onSample: () => void
}
