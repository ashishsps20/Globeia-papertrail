import type { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { serviceLabels, type Stage } from '../shared/orders.ts'
import type { TrackingResponse } from '../shared/tracking.ts'
import { classifyRisk, serviceDueDate } from './domain/dates.ts'
import { HttpError } from './http-error.ts'
import { normalizeEmail, normalizeReference } from './normalization.ts'

const trackingBody = z.strictObject({
  reference: z.string().trim().min(1).max(100).transform(normalizeReference),
  email: z.string().trim().max(254).transform(normalizeEmail).pipe(z.email()),
})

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

const failedLookup = () => new HttpError(404, 'We could not find an order with that reference and email.')

export async function trackOrder(db: PrismaClient, body: unknown, today: string): Promise<TrackingResponse> {
  const result = trackingBody.safeParse(body)
  if (!result.success) throw failedLookup()

  const order = await db.order.findFirst({
    where: { reference: result.data.reference, email: result.data.email },
    select: { reference: true, service: true, stage: true, receivedOn: true },
  })
  if (!order) throw failedLookup()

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
