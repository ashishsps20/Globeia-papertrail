import type { Order, PrismaClient } from '@prisma/client'
import type { OrderCounts, OrderDetailsResponse, StaffOrder, WorklistResponse } from '../../../shared/staff.ts'
import { rankWorklist, WORKLIST_LIMIT } from '../domain/worklist.ts'
import { HttpError } from '../utils/http-error.ts'
import { classifyRisk, serviceDueDate, workingDaysSince } from '../domain/dates.ts'
import { normalizeEmail } from '../utils/normalization.ts'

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

export async function getStaffOrder(db: PrismaClient, reference: string, today: string): Promise<OrderDetailsResponse> {
  const [orders, events] = await db.$transaction([
    db.order.findMany(),
    db.orderHistory.findMany({ where: { reference }, orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }] }),
  ])
  const order = orders.find(item => item.reference === reference)
  const summary = staffOrders(orders, today).find(item => item.reference === reference)
  if (!order || !summary) throw new HttpError(404, 'Order not found.')

  const { receivedOn, heldFrom, holdReason, version } = order
  return {
    today,
    order: { ...summary, receivedOn, heldFrom, holdReason, version, workingDaysInStage: workingDaysSince(order.stageSince, today) },
    history: events.map(({ id, action, previousStage, nextStage, reason, operator, occurredAt }) => ({
      id, action, previousStage, nextStage, reason, operator, occurredAt: occurredAt.toISOString(),
    })),
  }
}

export async function getWorklist(db: PrismaClient, today: string): Promise<WorklistResponse> {
  const { orders, counts } = await listStaffOrders(db, today)
  return { today, limit: WORKLIST_LIMIT, openCount: counts.open, entries: rankWorklist(orders) }
}
