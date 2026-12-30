import type { WorklistResponse } from '../types/staff'
import { api } from './api'

export function getWorklist(signal: AbortSignal) {
  return api<WorklistResponse>('/api/worklist', { signal })
}
