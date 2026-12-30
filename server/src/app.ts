import type { PrismaClient } from '@prisma/client'
import express from 'express'
import { handleError, noStore } from './middlewares/errorHandler.ts'
import { createApiRouter } from './routes/api.ts'

export function createApp(db: PrismaClient, today: string) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', noStore)
  app.use(express.json({ limit: '16kb' }))
  app.use('/api', createApiRouter(db, today))
  app.use(handleError)
  return app
}
