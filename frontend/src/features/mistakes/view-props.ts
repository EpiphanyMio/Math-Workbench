import type { useMistakes } from './useMistakes'

/** The view consumes the controller's data and callbacks. See docs/MISTAKES.md. */
export type MistakesViewProps = ReturnType<typeof useMistakes>
