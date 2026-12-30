import type { ActionRequest } from './actions.ts'
import type { Risk, Service, Stage } from './orderTypes.ts'

export type StaffOrder = {
  reference: string
  customerName: string
  service: Service
  stage: Stage
  stageSince: string
  neededBy: string | null
  dueOn: string
  risk: Risk
  dueToday: boolean
  possibleDuplicate: boolean
  missingHoldReason: boolean
  earlyCustomerDeadline: boolean
}

export type OrderCounts = {
  total: number
  open: number
  late: number
  atRisk: number
  onTrack: number
  onHold: number
  delivered: number
}

export type OrdersResponse = { today: string; counts: OrderCounts; orders: StaffOrder[] }

export type OrderDetailsResponse = {
  today: string
  order: StaffOrder & {
    receivedOn: string
    workingDaysInStage: number
    heldFrom: Stage | null
    holdReason: string | null
    version: number
  }
  history: {
    id: number
    action: ActionRequest['action']
    previousStage: Stage
    nextStage: Stage
    reason: string | null
    operator: string
    occurredAt: string
  }[]
}

export type WorklistEntry = {
  order: StaffOrder
  deadline: string
  reason: string
  nextAction: string
}

export type WorklistResponse = {
  today: string
  limit: number
  openCount: number
  entries: WorklistEntry[]
}
