import type { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { createOrderController } from '../controllers/orderController.ts'
import { validateAction } from '../middlewares/validateRequest.ts'

export function createOrderRoutes(db: PrismaClient, today: string) {
  const router = Router()
  const controller = createOrderController(db, today)
  router.get('/', controller.list)
  router.get('/:reference', controller.get)
  router.post('/:reference/actions', validateAction, controller.change)
  return router
}
