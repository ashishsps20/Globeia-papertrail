import type { PrismaClient } from '@prisma/client'
import type { ActionRequest } from '../../../shared/actions.ts'
import { transitionOrder } from '../domain/transitions.ts'
import { HttpError } from '../utils/http-error.ts'

const staleMessage = 'This order changed. Refresh its details and try again.'

export async function applyOrderAction(db: PrismaClient, reference: string, command: ActionRequest, today: string) {
  return db.$transaction(async transaction => {
    const order = await transaction.order.findUnique({ where: { reference } })
    if (!order) throw new HttpError(404, 'Order not found.')
    if (order.version !== command.version) throw new HttpError(409, staleMessage)

    const result = transitionOrder(order, command)
    if ('error' in result) throw new HttpError(409, result.error)

    const { historyReason, ...state } = result
    const update = await transaction.order.updateMany({
      where: { reference, version: command.version },
      data: { ...state, stageSince: today, version: { increment: 1 } },
    })
    if (update.count !== 1) throw new HttpError(409, staleMessage)

    await transaction.orderHistory.create({
      data: {
        reference,
        action: command.action,
        previousStage: order.stage,
        nextStage: state.stage,
        reason: historyReason,
        operator: command.operator,
      },
    })
    return { reference, stage: state.stage, version: command.version + 1 }
  })
}
