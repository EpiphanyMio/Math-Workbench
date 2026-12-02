import type { Chapter } from './api'

export type KnowledgeViewProps = {
  chapters?: readonly Chapter[]
  error?: string
  loading: boolean
}
