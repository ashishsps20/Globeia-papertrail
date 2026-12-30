import type { PrismaClient } from '@prisma/client'
import type { Request, Response } from 'express'
import { applyOrderAction } from '../services/orderActions.ts'
import { getStaffOrder, listStaffOrders } from '../services/orderService.ts'
import type { ActionLocals, OrderParams } from '../types/requests.ts'
import { normalizeReference } from '../utils/normalization.ts'

export function createOrderController(db: PrismaClient, today: string) {
  return {
    async list(_request: Request, response: Response) {
      response.json(await listStaffOrders(db, today))
    },
    async get(request: Request<OrderParams>, response: Response) {
      const reference = normalizeReference(request.params.reference)
      response.json(await getStaffOrder(db, reference, today))
    },
    async change(request: Request<OrderParams>, response: Response<unknown, ActionLocals>) {
      const reference = normalizeReference(request.params.reference)
      response.json(await applyOrderAction(db, reference, response.locals.orderAction, today))
    },
  }
}
