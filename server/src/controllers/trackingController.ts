import type { PrismaClient } from '@prisma/client'
import type { Request, Response } from 'express'
import { trackOrder } from '../services/trackingService.ts'
import type { TrackingLocals } from '../types/requests.ts'

export function createTrackingController(db: PrismaClient, today: string) {
  return async (_request: Request, response: Response<unknown, TrackingLocals>) => {
    response.json(await trackOrder(db, response.locals.trackingLookup, today))
  }
}
