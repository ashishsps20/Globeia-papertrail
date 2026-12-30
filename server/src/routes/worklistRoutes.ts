import type { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { createWorklistController } from '../controllers/worklistController.ts'

export function createWorklistRoutes(db: PrismaClient, today: string) {
  const router = Router()
  router.get('/', createWorklistController(db, today))
  return router
}
