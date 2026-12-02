import { request } from '../../api/request'

export type Topic = {
  id: string
  title: string
  kind: '概念' | '定理' | '例题'
  summary: string
}

export type Chapter = { id: string; title: string; topics: Topic[] }

export type KnowledgeApi = {
  listChapters: (signal?: AbortSignal) => Promise<Chapter[]>
}

export const knowledgeHttpApi: KnowledgeApi = {
  listChapters: (signal) => request<Chapter[]>('/knowledge/chapters', { signal }),
}
