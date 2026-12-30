import type { ActionRequest } from '../types/actions'
import type { Stage } from '../types/orders'
import type { OrderDetailsResponse, OrdersResponse } from '../types/staff'
import { api, postJson } from './api'

const orderPath = (reference: string) => '/api/orders/' + encodeURIComponent(reference)

export function getOrders(signal: AbortSignal) {
  return api<OrdersResponse>('/api/orders', { signal })
}

export function getOrder(reference: string, signal: AbortSignal) {
  return api<OrderDetailsResponse>(orderPath(reference), { signal })
}

export function changeOrder(reference: string, action: ActionRequest) {
  return postJson<{ stage: Stage }>(orderPath(reference) + '/actions', action)
}
