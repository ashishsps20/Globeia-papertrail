import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import type { WorklistResponse } from '../../shared/staff.ts'
import { createApp } from '../src/app.ts'
import { createTestDatabase } from './database.ts'

let fixture: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => { fixture = await createTestDatabase() }, 20_000)
afterAll(async () => { await fixture?.cleanup() })

it('serves the exact sample ranking, reasons and independent service risk', async () => {
  const api = request(createApp(fixture.db, '2027-01-11'))
  const response = await api.get('/api/worklist').expect(200)
  const { today, limit, openCount, entries }: WorklistResponse = response.body
  expect(today).toBe('2027-01-11')
  expect(limit).toBe(10)
  expect(openCount).toBe(11)
  expect(entries.map(entry => entry.order.reference)).toEqual(
    [1009, 1001, 1010, 1012, 1002, 1003, 1007, 1008, 1011, 1006].map(suffix => 'PT-' + suffix),
  )
  expect(entries[8].reason).toBe('Customer needs it by 14 January 2027. Service target is 22 January 2027.')
  expect(entries[8].order.risk).toBe('ON_TRACK')
  expect(entries[0].nextAction).toContain('missing hold reason')
  expect(entries[6].order.possibleDuplicate).toBe(true)
  expect(entries[7].order.possibleDuplicate).toBe(true)
})

it('recomputes the queue after delivery and promotes the next open order', async () => {
  const api = request(createApp(fixture.db, '2027-01-11'))
  await api.post('/api/orders/PT-1010/actions').send({ action: 'ADVANCE', operator: 'Alex', version: 0 }).expect(200)
  const response = await api.get('/api/worklist').expect(200)
  const { entries, openCount }: WorklistResponse = response.body
  expect(openCount).toBe(10)
  expect(entries.some(entry => entry.order.reference === 'PT-1010')).toBe(false)
  expect(entries[9].order.reference).toBe('PT-1004')
})
