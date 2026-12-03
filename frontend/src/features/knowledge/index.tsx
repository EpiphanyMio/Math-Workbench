import { useCallback, useState } from 'react'
import { useResource } from '../../api/useResource'
import type { MistakesApi } from '../mistakes/api'
import type { KnowledgeApi, Section, Theorem } from './api'
import { KnowledgeView, RelatedMistakesView, SectionView, TheoremView } from './View'

export function KnowledgePage({ api, mistakesApi }: { api: KnowledgeApi; mistakesApi: MistakesApi }) {
  const { data: chapters, error } = useResource(api.listChapters)
  const [sectionId, selectSection] = useState<string>()
  const sections = chapters?.flatMap(chapter => chapter.sections) ?? []
  const selected = sections.find(section => section.id === sectionId) ?? sections[0]

  return (
    <KnowledgeView chapters={chapters} error={error} loading={!error && !chapters}
      selectedSectionId={selected?.id} onSelectSection={selectSection}>
      {selected && <SectionContent key={selected.id} section={selected} api={api} mistakesApi={mistakesApi} />}
    </KnowledgeView>
  )
}

function SectionContent({ section, api, mistakesApi }: {
  section: Section
  api: KnowledgeApi
  mistakesApi: MistakesApi
}) {
  const load = useCallback((signal: AbortSignal) => api.getSection(section.id, signal), [api, section.id])
  const { data, error } = useResource(load)

  return (
    <SectionView section={section} error={error} loading={!error && !data}
      hasTheorems={!!data?.theorems.length} notes={data?.notes ?? []}>
      {data?.theorems.map(theorem => (
        <TheoremCard key={theorem.topicId} theorem={theorem} api={mistakesApi} />
      ))}
    </SectionView>
  )
}

function TheoremCard({ theorem, api }: { theorem: Theorem; api: MistakesApi }) {
  const [showMistakes, setShowMistakes] = useState(false)

  return (
    <TheoremView theorem={theorem} showMistakes={showMistakes}
      onToggleMistakes={() => setShowMistakes(open => !open)}>
      {showMistakes && <RelatedMistakes api={api} topicId={theorem.topicId} />}
    </TheoremView>
  )
}

function RelatedMistakes({ api, topicId }: { api: MistakesApi; topicId: string }) {
  const load = useCallback((signal: AbortSignal) => api.list(topicId, signal), [api, topicId])
  const { data, error } = useResource(load)
  return <RelatedMistakesView mistakes={data} error={error} loading={!error && !data} />
}
