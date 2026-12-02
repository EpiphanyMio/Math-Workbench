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

export type Topic = {
  id: string
  title: string
  kind: '概念' | '定理' | '例题'
  summary: string
}

export type Chapter = { id: string; title: string; topics: Topic[] }

export type Mistake = {
  id: string
  title: string
  topicId: string
  question: string
  reason: string
  solution: string
  status: 'pending' | 'reviewed'
}

export type MistakeInput = Omit<Mistake, 'id'>

export interface WorkbenchApi {
  plot: { sample: (input: PlotRequest, signal?: AbortSignal) => Promise<PlotResult> }
  knowledge: { listChapters: (signal?: AbortSignal) => Promise<Chapter[]> }
  mistakes: {
    list: (topicId?: string, signal?: AbortSignal) => Promise<Mistake[]>
    create: (input: MistakeInput) => Promise<Mistake>
    update: (id: string, input: Partial<MistakeInput>) => Promise<Mistake>
    remove: (id: string) => Promise<void>
  }
}
