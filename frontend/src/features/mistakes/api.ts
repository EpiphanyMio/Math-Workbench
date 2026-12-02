import { request } from '../../api/request'

export type Mistake = {
  id: string
  title: string
  topicId: string
  question: string
  reason: string
  solution: string
  status: 'pending' | 'reviewed'
}

export type MistakeInput = Omit<Mistake, 'id'>

export type MistakesApi = {
  list: (topicId?: string, signal?: AbortSignal) => Promise<Mistake[]>
  create: (input: MistakeInput) => Promise<Mistake>
  update: (id: string, input: Partial<MistakeInput>) => Promise<Mistake>
  remove: (id: string) => Promise<void>
}

export const mistakesHttpApi: MistakesApi = {
  list: (topicId, signal) => request<Mistake[]>(topicId
    ? '/mistakes?' + new URLSearchParams({ topicId })
    : '/mistakes', { signal }),
  create: (input) => request<Mistake>('/mistakes', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, input) => request<Mistake>('/mistakes/' + encodeURIComponent(id), {
    method: 'PATCH', body: JSON.stringify(input),
  }),
  remove: (id) => request<void>('/mistakes/' + encodeURIComponent(id), { method: 'DELETE' }),
}
