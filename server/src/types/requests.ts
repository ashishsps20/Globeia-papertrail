import type { ActionRequest } from '../../../shared/actions.ts'

export type OrderParams = { reference: string }
export type ActionLocals = { orderAction: ActionRequest }
export type TrackingLookup = { reference: string; email: string }
export type TrackingLocals = { trackingLookup: TrackingLookup }
