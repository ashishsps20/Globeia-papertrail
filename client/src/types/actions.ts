import { normalStages, type NormalStage, type Stage } from './orders.ts'

export type ActionRequest = {
  operator: string
  version: number
} & (
  | { action: 'ADVANCE' }
  | { action: 'HOLD'; reason: string }
  | { action: 'RESUME' }
)

export function nextNormalStage(stage: Stage): NormalStage | undefined {
  if (stage === 'ON_HOLD') return undefined
  return normalStages[normalStages.indexOf(stage) + 1]
}

export function canResumeTo(stage: Stage | null): stage is Exclude<NormalStage, 'DELIVERED'> {
  return stage !== null && stage !== 'ON_HOLD' && stage !== 'DELIVERED'
}
