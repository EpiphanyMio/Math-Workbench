import { useEffect, useState } from 'react'

type Resource<T> = { data?: T; error?: string }

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [state, setState] = useState<Resource<T>>({})

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setState({ data }) },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setState({ error: error instanceof Error ? error.message : '加载失败。' })
        }
      },
    )
    return () => controller.abort()
  }, [load])

  return state
}
