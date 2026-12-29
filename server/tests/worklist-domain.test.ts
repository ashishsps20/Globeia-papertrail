import { expect, it } from 'vitest'
import type { StaffOrder } from '../../shared/staff.ts'
import { rankWorklist } from '../src/domain/worklist.ts'

function order(index: number, overrides: Partial<StaffOrder> = {}): StaffOrder {
  return {
    reference: 'PT-' + String(index).padStart(4, '0'), customerName: 'Sample', service: 'POLICE_CERT',
    stage: 'RECEIVED', stageSince: '2027-01-04', neededBy: null, dueOn: '2027-01-14',
    risk: 'ON_TRACK', dueToday: false, earlyCustomerDeadline: false,
    possibleDuplicate: false, missingHoldReason: false, ...overrides,
  }
}

it('ranks 40 open orders independently of input order and caps the list at ten', () => {
  const orders = Array.from({ length: 40 }, (_, index) => order(index + 1))
  orders[39] = order(40, { stage: 'ISSUED', stageSince: '2027-01-10' })
  orders[38] = order(39, { stageSince: '2027-01-01' })
  orders[37] = order(38, { neededBy: '2027-01-13' })
  const scrambled = orders.filter((_, index) => index % 2 === 1).reverse()
    .concat(orders.filter((_, index) => index % 2 === 0))
  const expected = [38, 40, 39, 1, 2, 3, 4, 5, 6, 7].map(index => order(index).reference)
  expect(rankWorklist(scrambled).map(entry => entry.order.reference)).toEqual(expected)
  expect(rankWorklist(orders).map(entry => entry.order.reference)).toEqual(expected)
})

it('uses service due for a null or later customer date and keeps distinct open references', () => {
  const late = order(2, { stage: 'ON_HOLD', dueOn: '2027-01-06', risk: 'LATE', missingHoldReason: true })
  const standard = order(1, { neededBy: '2027-01-20', possibleDuplicate: true })
  const items = rankWorklist([standard, late, late, order(3, { stage: 'DELIVERED' })])
  expect(items.map(entry => [entry.order.reference, entry.deadline])).toEqual([
    ['PT-0002', '2027-01-06'], ['PT-0001', '2027-01-14'],
  ])
  expect(items[0].nextAction).toContain('Investigate')
  expect(items[1].nextAction).toContain('duplicate first')
  expect(rankWorklist([late, standard], 1)).toHaveLength(1)
  expect(rankWorklist([order(1, { stage: 'DELIVERED' })])).toEqual([])
  expect(rankWorklist([])).toEqual([])
})
