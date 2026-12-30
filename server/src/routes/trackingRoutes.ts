import type { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { createTrackingController } from '../controllers/trackingController.ts'
import { validateTracking } from '../middlewares/validateRequest.ts'

export function createTrackingRoutes(db: PrismaClient, today: string) {
  const router = Router()
  router.post('/', validateTracking, createTrackingController(db, today))
  return router
}
