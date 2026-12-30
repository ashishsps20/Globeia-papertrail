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

export function postJson<T>(path: string, body: object) {
  return api<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
