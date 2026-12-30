import type { PrismaClient } from '@prisma/client'
import type { WorklistResponse } from '../types/staff.ts'
import { rankWorklist, WORKLIST_LIMIT } from '../utils/priority.ts'
import { listStaffOrders } from './orderService.ts'

export async function getWorklist(db: PrismaClient, today: string): Promise<WorklistResponse> {
  const { orders, counts } = await listStaffOrders(db, today)
  return { today, limit: WORKLIST_LIMIT, openCount: counts.open, entries: rankWorklist(orders) }
}
