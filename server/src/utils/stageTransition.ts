import type { ActionRequest } from '../types/actions.ts'
import type { Stage } from '../types/orderTypes.ts'

export const normalStages = ['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'] as const
type NormalStage = typeof normalStages[number]

function nextNormalStage(stage: Stage): NormalStage | undefined {
  if (stage === 'ON_HOLD') return undefined
  return normalStages[normalStages.indexOf(stage) + 1]
}

function canResumeTo(stage: Stage | null): stage is Exclude<NormalStage, 'DELIVERED'> {
  return stage !== null && stage !== 'ON_HOLD' && stage !== 'DELIVERED'
}

type StageState = { stage: Stage; heldFrom: Stage | null; holdReason: string | null }

export function transitionOrder(order: StageState, command: ActionRequest):
  (StageState & { historyReason: string | null }) | { error: string } {
  if (order.stage === 'DELIVERED') return { error: 'Delivered orders cannot change stage.' }

  if (command.action === 'RESUME') {
    if (order.stage !== 'ON_HOLD' || !canResumeTo(order.heldFrom)) {
      return { error: 'This order has no valid stage to resume.' }
    }
    return { stage: order.heldFrom, heldFrom: null, holdReason: null, historyReason: order.holdReason }
  }

  if (order.stage === 'ON_HOLD') return { error: 'Resume the order before changing its stage.' }

  if (command.action === 'HOLD') {
    const reason = command.reason.trim()
    if (!reason) return { error: 'Enter a reason for the hold.' }
    return { stage: 'ON_HOLD', heldFrom: order.stage, holdReason: reason, historyReason: reason }
  }

  const stage = nextNormalStage(order.stage)
  if (!stage) return { error: 'This order cannot advance.' }
  return { stage, heldFrom: null, holdReason: null, historyReason: null }
}
