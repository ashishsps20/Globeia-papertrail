import express, { type ErrorRequestHandler } from 'express'

const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    response.status(400).json({ error: 'Send a valid JSON request.' })
    return
  }
  response.status(500).json({ error: 'Something went wrong. Please try again.' })
}

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', (_request, response, next) => {
    response.set('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '16kb' }))
  app.get('/api/health', (_request, response) => { response.json({ status: 'ok' }) })
  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'Route not found.' })
  })
  app.use(handleError)
  return app
}
