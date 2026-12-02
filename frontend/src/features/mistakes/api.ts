import { request } from '../../api/request'

export type MistakeStatus = 'pending' | 'reviewed'
export type MistakeTopic = { id: string; title: string; keywords: string[] }

export type Mistake = {
  id: string
  title: string
  question: string
  reason: string
  solution: string
  topicIds: string[]
  tags: string[]
  topicId: string | null
  status: MistakeStatus
}

export type MistakeDraft = Pick<Mistake, 'title' | 'question' | 'reason' | 'solution' | 'topicIds' | 'tags'>
export type MistakeInput = Pick<Mistake, 'question' | 'solution'> &
  Partial<Pick<Mistake, 'title' | 'reason' | 'topicIds' | 'tags' | 'status'>> & { topicId?: string }

export type MistakesApi = {
  topics: (signal?: AbortSignal) => Promise<MistakeTopic[]>
  list: (topicId?: string, signal?: AbortSignal) => Promise<Mistake[]>
  create: (input: MistakeInput, draftKey?: string) => Promise<Mistake>
  update: (id: string, input: Partial<MistakeInput>) => Promise<Mistake>
  remove: (id: string) => Promise<void>
}

export const mistakesHttpApi: MistakesApi = {
  topics: (signal) => request<MistakeTopic[]>('/mistakes/topics', { signal }),
  list: (topicId, signal) => request<Mistake[]>(topicId
    ? '/mistakes?' + new URLSearchParams({ topicId })
    : '/mistakes', { signal }),
  create: (input, draftKey) => request<Mistake>('/mistakes', {
    method: 'POST', body: JSON.stringify(input), headers: draftKey ? { 'Idempotency-Key': draftKey } : undefined,
  }),
  update: (id, input) => request<Mistake>('/mistakes/' + encodeURIComponent(id), {
    method: 'PATCH', body: JSON.stringify(input),
  }),
  remove: (id) => request<void>('/mistakes/' + encodeURIComponent(id), { method: 'DELETE' }),
}
