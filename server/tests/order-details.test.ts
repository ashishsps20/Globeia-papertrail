import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'
import { createTestDatabase } from './database.ts'

const today = '2027-01-11'
let fixture: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => { fixture = await createTestDatabase() }, 20_000)
afterAll(async () => { await fixture?.cleanup() })

it('returns staff details by normalized reference without inventing imported events', async () => {
  const api = request(createApp(fixture.db, today))
  const result = await api.get('/api/orders/%20pt-1009%20').expect(200)
  expect(result.body).toMatchObject({
    today,
    order: {
      reference: 'PT-1009', stage: 'ON_HOLD', heldFrom: 'DOCS_CHECKED', holdReason: null,
      workingDaysInStage: 9, missingHoldReason: true, version: 0,
    },
    history: [],
  })
  await api.get('/api/orders/PT-9999').expect(404, { error: 'Order not found.' })
})

it('refreshes counts and timeline and breaks audit timestamp ties by event ID', async () => {
  const api = request(createApp(fixture.db, today))
  const reference = 'PT-1003'
  const path = '/api/orders/' + reference
  await api.post(path + '/actions').send({ action: 'HOLD', operator: 'Alex', reason: 'Need scan', version: 0 }).expect(200)
  const held = await api.get('/api/orders').expect(200)
  expect(held.body.counts.onHold).toBe(3)
  await api.post(path + '/actions').send({ action: 'RESUME', operator: 'Sam', version: 1 }).expect(200)

  const stamp = new Date('2026-12-30T01:00:00Z')
  await fixture.db.orderHistory.updateMany({ where: { reference }, data: { occurredAt: stamp } })
  const result = await api.get(path).expect(200)
  expect(result.body.order).toMatchObject({ stage: 'RECEIVED', workingDaysInStage: 0, version: 2 })
  expect(result.body.history).toMatchObject([
    { action: 'RESUME', operator: 'Sam', reason: 'Need scan', occurredAt: stamp.toISOString() },
    { action: 'HOLD', operator: 'Alex', reason: 'Need scan', occurredAt: stamp.toISOString() },
  ])
  expect(result.body.history[0].id).toBeGreaterThan(result.body.history[1].id)
  const resumed = await api.get('/api/orders').expect(200)
  expect(resumed.body.counts.onHold).toBe(2)
})
