import type { ErrorRequestHandler, RequestHandler } from 'express'
import { HttpError } from '../utils/http-error.ts'

export const noStore: RequestHandler = (_request, response, next) => {
  response.set('Cache-Control', 'no-store')
  next()
}

export const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.message })
    return
  }
  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    response.status(400).json({ error: 'Send a valid JSON request.' })
    return
  }
  response.status(500).json({ error: 'Something went wrong. Please try again.' })
}
