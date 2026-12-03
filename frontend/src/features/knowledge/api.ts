import { request } from '../../api/request'
import { withNotebookOrigin } from '../mistakes/readerRoute'

export type Topic = {
  id: string
  title: string
  kind?: '概念' | '定理' | '例题'
  summary?: string
}

export type Section = { id: string; title: string; topics: Topic[] }
export type Chapter = { id: string; title: string; sections?: Section[]; topics?: Topic[] }
export type TopicDetail = { id: string; title: string; chapter: string; section: string; contentMarkdown: string | null }

export function knowledgeLink(id: string) {
  return withNotebookOrigin('#knowledge?' + new URLSearchParams({ topic: id }))
}

export type KnowledgeApi = {
  listChapters: (signal?: AbortSignal) => Promise<Chapter[]>
  getTopic: (id: string, signal?: AbortSignal) => Promise<TopicDetail>
}

export const knowledgeHttpApi: KnowledgeApi = {
  listChapters: (signal) => request<Chapter[]>('/knowledge/chapters', { signal }),
  getTopic: (id, signal) => request<TopicDetail>('/knowledge/topics/' + encodeURIComponent(id), { signal }),
}
