import type { Chapter, Mistake, PlotResult, WorkbenchApi } from './contracts'
import { mockApi } from './mock'

const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '')
export const isDemoMode = import.meta.env.VITE_API_MODE !== 'http'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Accept', 'application/json')
  if (init?.body) headers.set('Content-Type', 'application/json')

  const response = await fetch(baseUrl + path, { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(typeof body?.detail === 'string'
      ? body.detail
      : `请求失败（HTTP ${response.status}）`)
  }
  if (response.status === 204) return undefined as T
  return await response.json()
}

const httpApi: WorkbenchApi = {
  plot: { sample: (input, signal) => request<PlotResult>('/plot/sample', {
    method: 'POST', body: JSON.stringify(input), signal,
  }) },
  knowledge: { listChapters: (signal) => request<Chapter[]>('/knowledge/chapters', { signal }) },
  mistakes: {
    list: (topicId, signal) => request<Mistake[]>(topicId
      ? '/mistakes?' + new URLSearchParams({ topicId })
      : '/mistakes', { signal }),
    create: (input) => request<Mistake>('/mistakes', { method: 'POST', body: JSON.stringify(input) }),
    update: (id, input) => request<Mistake>('/mistakes/' + encodeURIComponent(id), {
      method: 'PATCH', body: JSON.stringify(input),
    }),
    remove: (id) => request<void>('/mistakes/' + encodeURIComponent(id), { method: 'DELETE' }),
  },
}

export const workbenchApi = isDemoMode ? mockApi : httpApi
