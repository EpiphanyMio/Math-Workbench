import type { Mistake, MistakeTopic, NotebookChapter } from './api'

export type SectionGroup = { id: string; title: string; items: Mistake[] }
export type ChapterGroup = SectionGroup & { sections: SectionGroup[] }

export function chapterIndex(chapters: NotebookChapter[]) {
  return chapters.map((chapter, index) => {
    // The demo catalogue stores its topics directly in the chapter.
    const number = chapter.number ?? (chapter.topics?.length ? String(index + 1) : '')
    const title = number ? '第' + number + '章 ' + chapter.title : chapter.title
    const sections = chapter.sections?.length ? chapter.sections : (chapter.topics ?? []).map(topic => ({
      id: topic.id, title: topic.title, number: '', topics: [topic],
    }))
    return { id: chapter.id, title, sections: sections.map(section => ({
      id: section.id, title: section.number ? '第' + section.number + '节 ' + section.title : section.title,
      topicIds: new Set(section.topics.map(topic => topic.id)),
    })) }
  })
}

type Index = ReturnType<typeof chapterIndex>

export function groupMistakes(items: Mistake[], index: Index): ChapterGroup[] {
  const grouped = new Set<string>()
  const groups: ChapterGroup[] = []
  for (const chapter of index) {
    const members = new Set<string>()
    const sections: SectionGroup[] = []
    for (const section of chapter.sections) {
      const matches = items.filter(item => item.topicIds.some(id => section.topicIds.has(id)))
      if (!matches.length) continue
      sections.push({ id: section.id, title: section.title, items: matches })
      for (const item of matches) { members.add(item.id); grouped.add(item.id) }
    }
    if (members.size) groups.push({ id: chapter.id, title: chapter.title, sections, items: items.filter(item => members.has(item.id)) })
  }
  const remaining = items.filter(item => !grouped.has(item.id))
  if (remaining.length) groups.push({ id: 'unassigned', title: '未归类', items: remaining, sections: [] })
  return groups
}

export function searchIndex(items: Mistake[], topics: MistakeTopic[], index: Index) {
  const labels = new Map(topics.map(topic => [topic.id, [topic.title, ...topic.keywords]]))
  const paths = new Map<string, string>()
  for (const chapter of index) {
    for (const section of chapter.sections) {
      for (const id of section.topicIds) paths.set(id, chapter.title + ' ' + section.title)
    }
  }
  return new Map(items.map(item => {
    const locations = item.topicIds.flatMap(id => paths.has(id) ? [paths.get(id)!] : [])
    const text = [item.title, item.question, item.reason, item.solution, ...item.tags,
      ...item.topicIds.flatMap(id => labels.get(id) ?? []), ...(locations.length ? locations : ['未归类'])]
    return [item.id, text.join('\n').normalize('NFKC').toLowerCase()]
  }))
}
