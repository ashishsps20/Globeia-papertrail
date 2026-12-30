import type { PrismaClient } from '@prisma/client'
import type { Request, Response } from 'express'
import { getWorklist } from '../services/priorityService.ts'

export function createWorklistController(db: PrismaClient, today: string) {
  return async (_request: Request, response: Response) => {
    response.json(await getWorklist(db, today))
  }
}
