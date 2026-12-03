import { request } from '../../api/request'

type DirectoryEntry = {
  id: string
  title: string
  number?: string
}

export type Topic = DirectoryEntry & {
  kind?: '概念' | '定理' | '例题'
  summary?: string
}

export type Section = DirectoryEntry & { topics: Topic[] }
export type Chapter = DirectoryEntry & { sections: Section[] }
export type Theorem = {
  topicId: string
  title: string
  contentMarkdown: string | null
}
export type SectionNote = Omit<Theorem, 'contentMarkdown'> & { contentMarkdown: string }
export type SectionDetail = Pick<Section, 'id' | 'title'> & { theorems: Theorem[]; notes: SectionNote[] }

export type KnowledgeApi = {
  listChapters: (signal?: AbortSignal) => Promise<Chapter[]>
  getSection: (sectionId: string, signal?: AbortSignal) => Promise<SectionDetail>
}

export const knowledgeHttpApi: KnowledgeApi = {
  listChapters: (signal) => request<Chapter[]>('/knowledge/chapters', { signal }),
  getSection: (sectionId, signal) => request<SectionDetail>(
    '/knowledge/sections/' + encodeURIComponent(sectionId), { signal },
  ),
}
