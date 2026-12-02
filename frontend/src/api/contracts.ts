import type { PlotApi } from '../features/plot/api'
import type { KnowledgeApi } from '../features/knowledge/api'
import type { MistakesApi } from '../features/mistakes/api'

export type { Point, PlotApi, PlotRequest, PlotResult } from '../features/plot/api'
export type { Chapter, KnowledgeApi, Topic } from '../features/knowledge/api'
export type { Mistake, MistakeInput, MistakesApi } from '../features/mistakes/api'

export interface WorkbenchApi {
  plot: PlotApi
  knowledge: KnowledgeApi
  mistakes: MistakesApi
}
