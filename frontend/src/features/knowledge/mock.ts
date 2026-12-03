import catalog from '../../../../backend/app/data/knowledge/chapters.json'
import type { Chapter, KnowledgeApi, SectionNote, Theorem } from './api'

const chapters = catalog as Chapter[]
const markdownFiles = import.meta.glob<string>(
  '../../../../backend/app/data/knowledge/{theorems,topics}/*.md',
  { query: '?raw', import: 'default', eager: true },
)
const markdown = new Map(
  Object.entries(markdownFiles)
    .filter(([, content]) => content.trim())
    .map(([path, content]) => [path.split('/').slice(-2).join('/'), content]),
)

export const knowledgeMockApi: KnowledgeApi = {
  async listChapters() { return chapters },
  async getSection(sectionId) {
    const section = chapters.flatMap(chapter => chapter.sections).find(item => item.id === sectionId)
    if (!section) throw new Error('小节不存在')
    const theorems: Theorem[] = []
    const notes: SectionNote[] = []
    for (const topic of section.topics) {
      const entry = { topicId: topic.id, title: topic.title }
      if (topic.kind === '定理') {
        theorems.push({ ...entry, contentMarkdown: markdown.get(`theorems/${topic.id}.md`) || null })
      } else {
        const contentMarkdown = markdown.get(`topics/${topic.id}.md`) || topic.summary
        if (contentMarkdown) notes.push({ ...entry, contentMarkdown })
      }
    }
    return { id: section.id, title: section.title, theorems, notes }
  },
}
