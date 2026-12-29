import { useEffect, useState } from 'react'
import { api } from '../services/api'

export function useApi<T>(path: string, revision = 0) {
  const [state, setState] = useState<{ path: string; data: T | null; error: string | null; completed: string }>({
    path, data: null, error: null, completed: '',
  })
  const [attempt, setAttempt] = useState(0)
  const requestKey = JSON.stringify([path, revision, attempt])

  useEffect(() => {
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setState({ path, data, error: null, completed: requestKey }) },
      error => {
        if (!controller.signal.aborted) {
          setState(previous => ({
            path, data: previous.path === path ? previous.data : null, completed: requestKey,
            error: error instanceof Error ? error.message : 'Could not connect.',
          }))
        }
      },
    )
    return () => controller.abort()
  }, [path, requestKey])

  return {
    data: state.path === path ? state.data : null,
    error: state.completed === requestKey ? state.error : null,
    pending: state.completed !== requestKey,
    retry: () => setAttempt(value => value + 1),
  }
}
