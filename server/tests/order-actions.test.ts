import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'
import { seedOrders } from '../prisma/seed.ts'
import { createTestDatabase } from './database.ts'
import { normalStages } from '../src/utils/stageTransition.ts'

const today = '2027-01-11'
const reference = 'PT-1003'
let fixture: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => { fixture = await createTestDatabase() }, 20_000)
afterAll(async () => { await fixture?.cleanup() })
beforeEach(async () => {
  await fixture.db.orderHistory.deleteMany()
  await fixture.db.order.deleteMany()
  await seedOrders(fixture.db)
})

function send(body: object, ref = reference) {
  return request(createApp(fixture.db, today)).post('/api/orders/' + ref + '/actions').send(body)
}

const advance = { action: 'ADVANCE', operator: ' Alex ', version: 0 }
const hold = { action: 'HOLD', operator: 'Alex', version: 0, reason: ' Need a scan ' }
const resume = { action: 'RESUME', operator: 'Alex', version: 1 }

describe('order action API', () => {
  it('advances one step at a time and creates one event for each change', async () => {
    for (const [version, stage] of normalStages.slice(1).entries()) {
      await send({ ...advance, version }).expect(200, { reference, stage, version: version + 1 })
    }
    for (const body of [advance, hold, resume]) await send({ ...body, version: 4 }).expect(409)
    const events = await fixture.db.orderHistory.findMany({ orderBy: { id: 'asc' } })
    expect(events).toHaveLength(4)
    expect(events[0]).toMatchObject({
      reference, action: 'ADVANCE', previousStage: 'RECEIVED', nextStage: 'DOCS_CHECKED', operator: 'Alex', reason: null,
    })
    expect(events[0].occurredAt).toBeInstanceOf(Date)
    expect(await fixture.db.order.findUnique({ where: { reference } })).toMatchObject({ stageSince: today, version: 4 })
  })

  it.each(normalStages.slice(0, -1))('holds and resumes from %s', async stage => {
    const { db } = fixture
    await db.order.update({ where: { reference }, data: { stage } })
    await send(hold).expect(200, { reference, stage: 'ON_HOLD', version: 1 })
    expect(await db.order.findUnique({ where: { reference } })).toMatchObject({
      stage: 'ON_HOLD', stageSince: today, heldFrom: stage, holdReason: 'Need a scan',
    })
    await send({ ...hold, version: 1 }).expect(409)
    await send({ ...advance, version: 1 }).expect(409)
    await send(resume).expect(200, { reference, stage, version: 2 })
    expect(await db.order.findUnique({ where: { reference } })).toMatchObject({
      stage, stageSince: today, heldFrom: null, holdReason: null, version: 2,
    })
    expect(await db.orderHistory.findMany({ orderBy: { id: 'asc' } })).toMatchObject([
      { action: 'HOLD', previousStage: stage, nextStage: 'ON_HOLD', reason: 'Need a scan', operator: 'Alex' },
      { action: 'RESUME', previousStage: 'ON_HOLD', nextStage: stage, reason: 'Need a scan', operator: 'Alex' },
    ])
  })

  it('resumes the imported hold with no reason and preserves its audit event when reseeded', async () => {
    const ref = 'PT-1009'
    await send({ ...resume, version: 0 }, ref).expect(200, { reference: ref, stage: 'DOCS_CHECKED', version: 1 })
    await seedOrders(fixture.db)
    expect(await fixture.db.order.findUnique({ where: { reference: ref } })).toMatchObject({ stage: 'DOCS_CHECKED', version: 1 })
    expect(await fixture.db.orderHistory.findMany({ where: { reference: ref } })).toMatchObject([
      { action: 'RESUME', previousStage: 'ON_HOLD', nextStage: 'DOCS_CHECKED', reason: null },
    ])
  })

  it('rejects invalid bodies, current-state conflicts and missing orders without adding events', async () => {
    for (const invalid of [
      { ...advance, operator: '  ' },
      { ...hold, reason: '  ' },
      { ...hold, reason: undefined },
      { ...advance, stage: 'ISSUED' },
      { ...advance, stageSince: today },
      { ...advance, version: -1 },
      { ...advance, version: 0.5 },
      { ...advance, reason: 'Wrong action' },
      { action: 'OTHER', operator: 'Alex', version: 0 },
      {},
    ]) await send(invalid).expect(400)
    await send({ ...resume, version: 0 }).expect(409)
    await fixture.db.order.update({ where: { reference }, data: { stage: 'ON_HOLD', heldFrom: 'DELIVERED' } })
    await send({ ...resume, version: 0 }).expect(409)
    await send(advance, 'PT-MISSING').expect(404)
    expect(await fixture.db.orderHistory.count()).toBe(0)
    expect(await fixture.db.order.findUnique({ where: { reference } })).toHaveProperty('version', 0)
  })

  it('accepts only one concurrent advance at a given version and tells the other client to refresh', async () => {
    const responses = await Promise.all([send(advance), send(advance)])
    expect(responses.map(result => result.status).sort()).toEqual([200, 409])
    expect(responses.find(result => result.status === 409)?.body.error).toContain('Refresh')
    expect(await fixture.db.order.findUnique({ where: { reference } })).toMatchObject({ version: 1, stage: 'DOCS_CHECKED' })
    expect(await fixture.db.orderHistory.count()).toBe(1)
  })

  it('rolls back the entire change when the database rejects the history insert', async () => {
    const { db } = fixture
    const before = await db.order.findUnique({ where: { reference } })
    await db.$executeRaw`CREATE TRIGGER reject_history BEFORE INSERT ON "OrderHistory"
      BEGIN SELECT RAISE(ABORT, 'test history failure'); END`
    try {
      await send(hold).expect(500, { error: 'Something went wrong. Please try again.' })
      expect(await db.orderHistory.count()).toBe(0)
      expect(await db.order.findUnique({ where: { reference } })).toEqual(before)
    } finally {
      await db.$executeRaw`DROP TRIGGER reject_history`
    }
  })
})
