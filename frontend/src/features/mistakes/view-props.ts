import type { Mistake } from './api'

export type MistakesViewProps = {
  mistakes?: readonly Mistake[]
  error?: string
  loading: boolean
}
