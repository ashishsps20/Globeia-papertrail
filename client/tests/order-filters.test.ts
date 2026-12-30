import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { StaffOrder } from '../src/types/staff.ts'
import { emptyFilters, filterOrders } from '../src/utils/order-filters.ts'

function sample(reference: string, overrides: Partial<StaffOrder> = {}): StaffOrder {
  return {
    reference, customerName: 'Owen Clarke', service: 'POLICE_CERT', stage: 'ON_HOLD',
    stageSince: '2026-12-29', neededBy: null, dueOn: '2027-01-06', risk: 'LATE',
    dueToday: false, possibleDuplicate: false, missingHoldReason: false,
    earlyCustomerDeadline: false, ...overrides,
  }
}

const orders = [
  sample('PT-1009'),
  sample('PT-1004', { risk: 'ON_TRACK', dueOn: '2027-01-18' }),
  sample('PT-1007', { customerName: 'Priya Nair', service: 'FINGERPRINT', stage: 'RECEIVED', risk: 'AT_RISK', dueOn: '2027-01-13' }),
  sample('PT-1008', { customerName: 'Priya Nair', service: 'FINGERPRINT', stage: 'RECEIVED', risk: 'AT_RISK', dueOn: '2027-01-13' }),
  sample('PT-1011', { customerName: 'Noah Fischer', stage: 'RECEIVED', risk: 'ON_TRACK', dueOn: '2027-01-22' }),
]

test('combines filters and sorts by service deadline', () => {
  assert.deepEqual(filterOrders(orders, { ...emptyFilters, stage: 'ON_HOLD', risk: 'LATE' }, false).map(order => order.reference),
    ['PT-1009'])
  assert.deepEqual(filterOrders(orders, { ...emptyFilters, service: 'FINGERPRINT', search: ' PRIYA ' }, false).map(order => order.reference),
    ['PT-1007', 'PT-1008'])
  assert.equal(filterOrders(orders, emptyFilters, true)[0].reference, 'PT-1011')
})
