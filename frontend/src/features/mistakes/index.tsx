import type { MistakesApi } from './api'
import { MistakesView } from './View'
import { useMistakes } from './useMistakes'

export function MistakesPage({ api }: { api: MistakesApi }) {
  const props = useMistakes(api)
  return <MistakesView {...props} />
}
