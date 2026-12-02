import { useCallback } from 'react'
import { useResource } from '../../api/useResource'
import type { MistakesApi } from './api'
import { MistakesView } from './View'

export function MistakesPage({ api }: { api: MistakesApi }) {
  const load = useCallback((signal: AbortSignal) => api.list(undefined, signal), [api])
  const { data: mistakes, error } = useResource(load)

  return <MistakesView mistakes={mistakes} error={error} loading={!error && !mistakes} />
}
