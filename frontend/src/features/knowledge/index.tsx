import { useResource } from '../../api/useResource'
import type { KnowledgeApi } from './api'
import { KnowledgeView } from './View'

export function KnowledgePage({ api }: { api: KnowledgeApi }) {
  const { data: chapters, error } = useResource(api.listChapters)

  return <KnowledgeView chapters={chapters} error={error} loading={!error && !chapters} />
}
