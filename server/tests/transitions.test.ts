import { expect, it } from 'vitest'
import { transitionOrder } from '../src/utils/stageTransition.ts'

const onHold = { stage: 'ON_HOLD', heldFrom: 'DOCS_CHECKED', holdReason: null } as const

it('resumes even when a legacy hold has no reason', () => {
  expect(transitionOrder(onHold, { action: 'RESUME', operator: 'Alex', version: 0 })).toEqual({
    stage: 'DOCS_CHECKED', heldFrom: null, holdReason: null, historyReason: null,
  })
})

it('rejects a hold with no usable reason and an invalid resume stage', () => {
  expect(transitionOrder(
    { stage: 'RECEIVED', heldFrom: null, holdReason: null },
    { action: 'HOLD', operator: 'Alex', version: 0, reason: '  ' },
  )).toHaveProperty('error')
  expect(transitionOrder({ ...onHold, heldFrom: 'DELIVERED' }, {
    action: 'RESUME', operator: 'Alex', version: 0,
  })).toHaveProperty('error')
})
