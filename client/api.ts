import { useEffect, useState } from 'react'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options)
  const json = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(response.status, json?.error ?? 'The request failed. Try again.')
  if (json === null) throw new Error('The server returned an unreadable response.')
  return json
}

export function useApi<T>(path: string, revision = 0) {
  const [state, setState] = useState<{ path: string; data: T | null; error: string | null }>({
    path, data: null, error: null,
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState(previous => ({ path, data: previous.path === path ? previous.data : null, error: null }))
    api<T>(path, { signal: controller.signal }).then(
      data => { if (!controller.signal.aborted) setState({ path, data, error: null }) },
      error => {
        if (!controller.signal.aborted) {
          setState(previous => ({ ...previous, path, error: error instanceof Error ? error.message : 'Could not connect.' }))
        }
      },
    )
    return () => controller.abort()
  }, [path, revision, attempt])

  return {
    data: state.path === path ? state.data : null,
    error: state.path === path ? state.error : null,
    retry: () => setAttempt(value => value + 1),
  }
}
