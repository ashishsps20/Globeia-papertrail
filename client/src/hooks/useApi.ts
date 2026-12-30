import { useEffect, useState } from 'react'

type Loader<T> = (signal: AbortSignal) => Promise<T>

export function useApi<T>(load: Loader<T>, revision = 0) {
  const [state, setState] = useState<{
    load: Loader<T>
    revision: number
    attempt: number
    data: T | null
    error: string | null
  }>()
  const [attempt, setAttempt] = useState(0)
  const matchesLoader = state?.load === load
  const pending = !matchesLoader || state.revision !== revision || state.attempt !== attempt

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ load, revision, attempt, data, error: null }) },
      error => {
        if (!controller.signal.aborted) {
          setState(previous => ({
            load, revision, attempt, data: previous?.load === load ? previous.data : null,
            error: error instanceof Error ? error.message : 'Could not connect.',
          }))
        }
      },
    )
    return () => controller.abort()
  }, [load, revision, attempt])

  return {
    data: matchesLoader ? state.data : null,
    error: pending ? null : state.error,
    pending,
    retry: () => setAttempt(value => value + 1),
  }
}
