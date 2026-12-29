import { afterAll, beforeAll, expect, it } from 'vitest'
import { seedOrders } from '../prisma/seed.ts'
import { createTestDatabase } from './database.ts'

let fixture: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => { fixture = await createTestDatabase() }, 20_000)
afterAll(async () => { await fixture?.cleanup() })

it('imports all orders with normalized email, separate references and original exceptions', async () => {
  const { db } = fixture
  expect(await db.order.count()).toBe(12)
  expect(await db.order.findUnique({ where: { reference: 'PT-1003' } })).toMatchObject({ email: 'mei.tanaka@example.com' })
  expect(await db.order.count({ where: { email: 'priya.nair@example.com' } })).toBe(2)
  expect(await db.order.findUnique({ where: { reference: 'PT-1009' } })).toMatchObject({
    stage: 'ON_HOLD', heldFrom: 'DOCS_CHECKED', holdReason: null,
  })
  expect(await db.orderHistory.count()).toBe(0)
})

it('leaves edited records in place when reseeded', async () => {
  const { db } = fixture
  const where = { reference: 'PT-1003' }
  await db.order.update({ where, data: { stage: 'DOCS_CHECKED', version: 1 } })
  await seedOrders(db)
  expect(await db.order.count()).toBe(12)
  expect(await db.order.findUnique({ where })).toMatchObject({ stage: 'DOCS_CHECKED', version: 1 })
})
