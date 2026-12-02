import type { WorkbenchApi } from './contracts'
import { plotHttpApi } from '../features/plot/api'
import { plotMockApi } from '../features/plot/mock'
import { knowledgeHttpApi } from '../features/knowledge/api'
import { knowledgeMockApi } from '../features/knowledge/mock'
import { mistakesHttpApi } from '../features/mistakes/api'
import { mistakesMockApi } from '../features/mistakes/mock'

export const isDemoMode = import.meta.env.VITE_API_MODE !== 'http'

export const workbenchApi: WorkbenchApi = {
  plot: isDemoMode ? plotMockApi : plotHttpApi,
  knowledge: isDemoMode ? knowledgeMockApi : knowledgeHttpApi,
  mistakes: isDemoMode ? mistakesMockApi : mistakesHttpApi,
}
