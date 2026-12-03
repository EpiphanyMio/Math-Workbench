import { request } from '../../api/request'
import { knowledgeHttpApi, type Chapter, type Section } from '../knowledge/api'

export type NotebookChapter = Omit<Chapter, 'sections'> & {
  number?: string
  sections?: (Section & { number?: string })[]
}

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

export type NoteField = 'question' | 'reason' | 'solution'
export type Anchor = { field: NoteField; start: number; quote: string }
export type Note = { id: string; body: string; anchor: Anchor | null }

const notesPath = (id: string) => '/mistakes/' + encodeURIComponent(id) + '/notes'

export type MistakesApi = {
  chapters: (signal?: AbortSignal) => Promise<NotebookChapter[]>
  notes: (id: string, signal?: AbortSignal) => Promise<Note[]>
  saveNote: (id: string, note: Note) => Promise<Note>
  deleteNote: (id: string, noteId: string) => Promise<void>
  topics: (signal?: AbortSignal) => Promise<MistakeTopic[]>
  list: (topicId?: string, signal?: AbortSignal) => Promise<Mistake[]>
  create: (input: MistakeInput, draftKey?: string) => Promise<Mistake>
  update: (id: string, input: Partial<MistakeInput>) => Promise<Mistake>
  remove: (id: string) => Promise<void>
}

export const mistakesHttpApi: MistakesApi = {
  chapters: knowledgeHttpApi.listChapters,
  notes: (id, signal) => request<Note[]>(notesPath(id), { signal }),
  saveNote: (id, note) => request<Note>(notesPath(id) + '/' + encodeURIComponent(note.id), {
    method: 'PUT', body: JSON.stringify({ body: note.body, anchor: note.anchor }),
  }),
  deleteNote: (id, noteId) => request<void>(notesPath(id) + '/' + encodeURIComponent(noteId), { method: 'DELETE' }),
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
