import type { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { createApiController } from '../controllers/api.ts'
import { validateAction, validateTracking } from '../middlewares/validateRequest.ts'

export function createApiRouter(db: PrismaClient, today: string) {
  const routes = Router()
  const controller = createApiController(db, today)

  routes.get('/health', controller.health)
  routes.get('/orders', controller.listOrders)
  routes.get('/orders/:reference', controller.getOrder)
  routes.post('/orders/:reference/actions', validateAction, controller.changeOrder)
  routes.get('/worklist', controller.worklist)
  routes.post('/track', validateTracking, controller.track)

  routes.use(controller.notFound)
  return routes
}
