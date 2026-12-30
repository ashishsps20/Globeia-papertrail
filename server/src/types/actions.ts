export type ActionRequest = {
  operator: string
  version: number
} & (
  | { action: 'ADVANCE' }
  | { action: 'HOLD'; reason: string }
  | { action: 'RESUME' }
)
