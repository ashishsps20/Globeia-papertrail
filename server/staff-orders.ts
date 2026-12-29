import type { Order, PrismaClient } from '@prisma/client'
import type { OrderCounts, StaffOrder } from '../shared/staff.ts'
import { classifyRisk, serviceDueDate } from './domain/dates.ts'
import { normalizeEmail } from './normalization.ts'

function duplicateKey(order: Order) {
  return JSON.stringify([normalizeEmail(order.email), order.service, order.receivedOn, order.neededBy])
}

export function staffOrders(orders: Order[], today: string): StaffOrder[] {
  const duplicateCounts = new Map<string, number>()
  for (const order of orders) {
    const key = duplicateKey(order)
    duplicateCounts.set(key, (duplicateCounts.get(key) ?? 0) + 1)
  }

  return orders.map(order => {
    const { reference, customerName, service, stage, stageSince, neededBy } = order
    const dueOn = serviceDueDate(order)
    const risk = classifyRisk(stage, dueOn, today)
    return {
      reference, customerName, service, stage, stageSince, neededBy, dueOn, risk,
      dueToday: risk === 'AT_RISK' && dueOn === today,
      possibleDuplicate: (duplicateCounts.get(duplicateKey(order)) ?? 0) > 1,
      missingHoldReason: stage === 'ON_HOLD' && !order.holdReason?.trim(),
      earlyCustomerDeadline: neededBy !== null && neededBy < dueOn,
    }
  })
}

export async function listStaffOrders(db: PrismaClient, today: string) {
  const orders = staffOrders(await db.order.findMany({ orderBy: { reference: 'asc' } }), today)
  const counts: OrderCounts = { total: orders.length, open: 0, late: 0, atRisk: 0, onTrack: 0, onHold: 0, delivered: 0 }
  for (const order of orders) {
    if (order.stage === 'DELIVERED') counts.delivered++
    else counts.open++
    if (order.stage === 'ON_HOLD') counts.onHold++
    if (order.risk === 'LATE') counts.late++
    if (order.risk === 'AT_RISK') counts.atRisk++
    if (order.risk === 'ON_TRACK') counts.onTrack++
  }
  return { today, counts, orders }
}
