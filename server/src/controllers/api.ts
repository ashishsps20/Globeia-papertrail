import type { PrismaClient } from '@prisma/client'
import type { Request, Response } from 'express'
import { rankWorklist, WORKLIST_LIMIT } from '../domain/worklist.ts'
import { applyOrderAction } from '../services/order-actions.ts'
import { getStaffOrder, listStaffOrders } from '../services/staff-orders.ts'
import { trackOrder } from '../services/tracking.ts'
import type { ActionLocals, OrderParams, TrackingLocals } from '../types/requests.ts'
import { normalizeReference } from '../utils/normalization.ts'

export function createApiController(db: PrismaClient, today: string) {
  return {
    health(_request: Request, response: Response) {
      response.json({ status: 'ok' })
    },
    async listOrders(_request: Request, response: Response) {
      response.json(await listStaffOrders(db, today))
    },
    async getOrder(request: Request<OrderParams>, response: Response) {
      const reference = normalizeReference(request.params.reference)
      response.json(await getStaffOrder(db, reference, today))
    },
    async changeOrder(request: Request<OrderParams>, response: Response<unknown, ActionLocals>) {
      const reference = normalizeReference(request.params.reference)
      response.json(await applyOrderAction(db, reference, response.locals.orderAction, today))
    },
    async worklist(_request: Request, response: Response) {
      const { orders, counts } = await listStaffOrders(db, today)
      response.json({ today, limit: WORKLIST_LIMIT, openCount: counts.open, entries: rankWorklist(orders) })
    },
    async track(_request: Request, response: Response<unknown, TrackingLocals>) {
      response.json(await trackOrder(db, response.locals.trackingLookup, today))
    },
    notFound(_request: Request, response: Response) {
      response.status(404).json({ error: 'Route not found.' })
    },
  }
}
