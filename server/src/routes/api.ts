import type { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { createOrderRoutes } from './orderRoutes.ts'
import { createTrackingRoutes } from './trackingRoutes.ts'
import { createWorklistRoutes } from './worklistRoutes.ts'

export function createApiRouter(db: PrismaClient, today: string) {
  const router = Router()
  router.get('/health', (_request, response) => {
    response.json({ status: 'ok' })
  })
  router.use('/orders', createOrderRoutes(db, today))
  router.use('/worklist', createWorklistRoutes(db, today))
  router.use('/track', createTrackingRoutes(db, today))
  router.use((_request, response) => {
    response.status(404).json({ error: 'Route not found.' })
  })
  return router
}
