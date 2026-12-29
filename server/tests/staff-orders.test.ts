import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'
import { createTestDatabase } from './database.ts'
import type { OrdersResponse } from '../../shared/staff.ts'
import { emptyFilters, filterOrders } from '../../client/src/utils/order-filters.ts'

let fixture: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => { fixture = await createTestDatabase() }, 20_000)
afterAll(async () => { await fixture?.cleanup() })

it('derives the full sample table, counts and warnings from SQLite', async () => {
  const response = await request(createApp(fixture.db, '2027-01-11')).get('/api/orders').expect(200)
  const { today, counts, orders }: OrdersResponse = response.body
  expect(today).toBe('2027-01-11')
  expect(counts).toEqual({ total: 12, open: 11, late: 4, atRisk: 4, onTrack: 3, onHold: 2, delivered: 1 })
  expect(orders.map(({ reference, dueOn, risk }) => [reference, dueOn, risk])).toEqual([
    ['PT-1001', '2027-01-07', 'LATE'],
    ['PT-1002', '2027-01-11', 'AT_RISK'],
    ['PT-1003', '2027-01-12', 'AT_RISK'],
    ['PT-1004', '2027-01-18', 'ON_TRACK'],
    ['PT-1005', '2026-12-30', 'DELIVERED'],
    ['PT-1006', '2027-01-15', 'ON_TRACK'],
    ['PT-1007', '2027-01-13', 'AT_RISK'],
    ['PT-1008', '2027-01-13', 'AT_RISK'],
    ['PT-1009', '2027-01-06', 'LATE'],
    ['PT-1010', '2027-01-08', 'LATE'],
    ['PT-1011', '2027-01-22', 'ON_TRACK'],
    ['PT-1012', '2027-01-08', 'LATE'],
  ])
  expect(orders.filter(order => order.dueToday).map(order => order.reference)).toEqual(['PT-1002'])
  expect(orders.filter(order => order.possibleDuplicate).map(order => order.reference)).toEqual(['PT-1007', 'PT-1008'])
  expect(orders.filter(order => order.missingHoldReason).map(order => order.reference)).toEqual(['PT-1009'])
  expect(orders.find(order => order.reference === 'PT-1011')).toMatchObject({ earlyCustomerDeadline: true, risk: 'ON_TRACK' })
  expect(filterOrders(orders, { ...emptyFilters, stage: 'ON_HOLD', risk: 'LATE' }, false).map(order => order.reference))
    .toEqual(['PT-1009'])
  expect(filterOrders(orders, { ...emptyFilters, service: 'FINGERPRINT', search: ' PRIYA ' }, false).map(order => order.reference))
    .toEqual(['PT-1007', 'PT-1008'])
  expect(filterOrders(orders, emptyFilters, true)[0].reference).toBe('PT-1011')
})

it('recomputes risk and due today with a different business date', async () => {
  const response = await request(createApp(fixture.db, '2027-01-12')).get('/api/orders').expect(200)
  const { orders }: OrdersResponse = response.body
  expect(orders.find(order => order.reference === 'PT-1002')).toMatchObject({ risk: 'LATE', dueToday: false })
  expect(orders.find(order => order.reference === 'PT-1003')).toMatchObject({ risk: 'AT_RISK', dueToday: true })
})
