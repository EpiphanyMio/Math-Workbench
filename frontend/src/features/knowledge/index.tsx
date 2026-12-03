import { useCallback, useEffect, useState } from 'react'
import { useResource } from '../../api/useResource'
import type { MistakesApi } from '../mistakes/api'
import type { KnowledgeApi, Section, Theorem } from './api'
import { withNotebookOrigin } from '../mistakes/readerRoute'
import { knowledgeLinks } from './links'
import { KnowledgeView, RelatedMistakesView, SectionView, TheoremView } from './View'

export function KnowledgePage({ api, mistakesApi, topicId, sectionId }: {
  api: KnowledgeApi
  mistakesApi: MistakesApi
  topicId: string | null
  sectionId: string | null
}) {
  const { data: chapters, error } = useResource(api.listChapters)
  const topicLink = topicId === 'least-upper-bound-axiom' ? 'supremum-existence-theorem' : topicId
  const sectionLink = sectionId === 'mean-value-theorems' ? 'ch2-sec-4' : sectionId
  const sections = knowledgeLinks(chapters)
  const target = topicLink ? sections.flatMap(item => [...item.topics].map(([id, slug]) => ({ item, id, slug })))
    .find(link => link.slug === topicLink || link.id === topicLink) : undefined
  const selected = target?.item ?? sections.find(item => item.slug === sectionLink || item.section.id === sectionLink) ?? sections[0]

  return (
    <KnowledgeView chapters={chapters} error={error} loading={!error && !chapters}
      missingTopic={!!(chapters && topicId && !target)}
      selectedSectionId={selected?.section.id} onSelectSection={id => {
        const item = sections.find(item => item.section.id === id)
        if (item) window.location.hash = withNotebookOrigin('#knowledge?' + new URLSearchParams({ section: item.slug }))
      }}>
      {selected && <SectionContent key={selected.section.id} section={selected.section}
        topicLinks={selected.topics} targetId={target?.id ?? null} api={api} mistakesApi={mistakesApi} />}
    </KnowledgeView>
  )
}

function SectionContent({ section, topicLinks, targetId, api, mistakesApi }: {
  section: Section
  topicLinks: ReadonlyMap<string, string>
  targetId: string | null
  api: KnowledgeApi
  mistakesApi: MistakesApi
}) {
  const load = useCallback((signal: AbortSignal) => api.getSection(section.id, signal), [api, section.id])
  const { data, error } = useResource(load)
  const titleOnlyTopic = targetId && data
    && !data.theorems.some(theorem => theorem.topicId === targetId)
    && !data.notes?.some(note => note.topicId === targetId)
    ? section.topics.find(topic => topic.id === targetId)
    : undefined

  useEffect(() => {
    if (!data || !targetId) return
    const target = document.getElementById(`knowledge-topic-${targetId}`)
    if (target) {
      const disclosure = target.closest('details')
      if (disclosure) disclosure.open = true
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
  }, [data, targetId])

  return (
    <SectionView section={section} error={error} loading={!error && !data}
      hasTheorems={!!data?.theorems.length} notes={data?.notes ?? []} titleOnlyTopic={titleOnlyTopic}
      topicLinks={topicLinks}>
      {data?.theorems.map(theorem => (
        <TheoremCard key={theorem.topicId} theorem={theorem} api={mistakesApi}
          topicLink={topicLinks.get(theorem.topicId) ?? theorem.topicId} />
      ))}
    </SectionView>
  )
}

function TheoremCard({ theorem, api, topicLink }: { theorem: Theorem; api: MistakesApi; topicLink: string }) {
  const [showMistakes, setShowMistakes] = useState(false)

  return (
    <TheoremView theorem={theorem} topicLink={topicLink} showMistakes={showMistakes}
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
