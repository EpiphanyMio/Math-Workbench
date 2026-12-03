import type { ReactNode } from 'react'
import type { Chapter } from './api'

export type KnowledgeViewProps = {
  chapters?: readonly Chapter[]
  error?: string
  loading: boolean
  missingTopic: boolean
  selectedSectionId?: string
  onSelectSection: (sectionId: string) => void
  children?: ReactNode
}
