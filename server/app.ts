import type { PrismaClient } from '@prisma/client'
import express, { type ErrorRequestHandler } from 'express'
import { getStaffOrder, listStaffOrders } from './staff-orders.ts'
import { rankWorklist, WORKLIST_LIMIT } from './domain/worklist.ts'
import { trackOrder } from './tracking.ts'
import { HttpError } from './http-error.ts'
import { normalizeReference } from './normalization.ts'
import { actionBody, applyOrderAction } from './order-actions.ts'

const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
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

export function createApp(db: PrismaClient, today: string) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', (_request, response, next) => {
    response.set('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '16kb' }))
  app.get('/api/health', (_request, response) => { response.json({ status: 'ok' }) })

  app.post('/api/track', async (request, response) => {
    response.json(await trackOrder(db, request.body, today))
  })

  app.get('/api/orders', async (_request, response) => {
    response.json(await listStaffOrders(db, today))
  })

  app.get('/api/worklist', async (_request, response) => {
    const { orders, counts } = await listStaffOrders(db, today)
    response.json({ today, limit: WORKLIST_LIMIT, openCount: counts.open, entries: rankWorklist(orders) })
  })

  app.get('/api/orders/:reference', async (request, response) => {
    const reference = normalizeReference(request.params.reference)
    response.json(await getStaffOrder(db, reference, today))
  })

  app.post('/api/orders/:reference/actions', async (request, response) => {
    const parsed = actionBody.safeParse(request.body)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      const message = issue.code === 'too_small' && (issue.path[0] === 'operator' || issue.path[0] === 'reason')
        ? issue.message : 'Send a valid action, operator, version and a reason for a hold.'
      throw new HttpError(400, message)
    }
    const reference = normalizeReference(request.params.reference)
    response.json(await applyOrderAction(db, reference, parsed.data, today))
  })

  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'Route not found.' })
  })
  app.use(handleError)
  return app
}
