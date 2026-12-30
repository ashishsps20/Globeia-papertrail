import type { TrackingResponse } from '../types/tracking'
import { postJson } from './api'

export function trackOrder(reference: string, email: string) {
  return postJson<TrackingResponse>('/api/track', { reference, email })
}
