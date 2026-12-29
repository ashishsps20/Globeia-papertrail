import type { PrismaClient } from '@prisma/client'
import { serviceLabels, type Stage } from '../../../shared/orders.ts'
import type { TrackingResponse } from '../../../shared/tracking.ts'
import { classifyRisk, serviceDueDate } from '../domain/dates.ts'
import { trackingNotFound } from '../utils/http-error.ts'
import type { TrackingLookup } from '../types/requests.ts'

const customerMessages: Record<Stage, Pick<TrackingResponse, 'progress' | 'nextStep'>> = {
  RECEIVED: {
    progress: 'We received your order.',
    nextStep: 'Our team will check the documents you sent.',
  },
  DOCS_CHECKED: {
    progress: 'We checked your documents.',
    nextStep: 'Our team will prepare them for submission.',
  },
  SUBMITTED: {
    progress: 'Your documents were submitted to the issuing authority.',
    nextStep: 'Our team will look for updates from the issuing authority.',
  },
  ISSUED: {
    progress: 'Your document has been issued.',
    nextStep: 'Our team will arrange delivery.',
  },
  DELIVERED: {
    progress: 'Your order was delivered.',
    nextStep: 'No action is needed.',
  },
  ON_HOLD: {
    progress: 'Your order is temporarily paused.',
    nextStep: 'Contact support for an update and any action you may need to take.',
  },
}

export async function trackOrder(db: PrismaClient, lookup: TrackingLookup, today: string): Promise<TrackingResponse> {
  const order = await db.order.findFirst({
    where: lookup,
    select: { reference: true, service: true, stage: true, receivedOn: true },
  })
  if (!order) throw trackingNotFound()

  const dueOn = serviceDueDate(order)
  const risk = classifyRisk(order.stage, dueOn, today)
  const message = customerMessages[order.stage]
  const late = risk === 'LATE' && order.stage !== 'ON_HOLD'
  return {
    reference: order.reference,
    service: serviceLabels[order.service],
    progress: late ? message.progress + ' The service target has passed.' : message.progress,
    nextStep: late ? 'Contact support for the latest update.' : message.nextStep,
    targetDate: order.stage === 'ON_HOLD' || risk === 'DELIVERED' || risk === 'LATE' ? null : dueOn,
  }
}
