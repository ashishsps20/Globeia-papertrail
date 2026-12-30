export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function trackingNotFound() {
  return new HttpError(404, 'We could not find an order with that reference and email.')
}
