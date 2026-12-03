import { request } from '../../api/request'

export type Point = { x: number; y: number }

export type PlotRequest = {
  expression: string
  xMin: number
  xMax: number
  sampleCount: number
}

export type PlotResult = {
  expression: string
  segments: Point[][]
}

export type PlotApi = {
  sample: (input: PlotRequest, signal?: AbortSignal) => Promise<PlotResult>
  render?: (segments: Point[][], signal?: AbortSignal) => Promise<{ mimeType: 'image/png'; base64: string }>
}

export const plotHttpApi: PlotApi = {
  sample: (input, signal) => request<PlotResult>('/plot/sample', {
    method: 'POST', body: JSON.stringify(input), signal,
  }),
  render: (segments, signal) => request<{ mimeType: 'image/png'; base64: string }>('/plot/render', {
    method: 'POST', body: JSON.stringify({ segments }), signal,
  }),
}
