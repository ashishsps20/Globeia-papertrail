import request from 'supertest'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'
import { createTestDatabase } from './database.ts'

let fixture: Awaited<ReturnType<typeof createTestDatabase>>
beforeAll(async () => { fixture = await createTestDatabase() }, 20_000)
afterAll(async () => { await fixture?.cleanup() })

function lookup(reference: string, email: string, today = '2027-01-11') {
  return request(createApp(fixture.db, today)).post('/api/track').send({ reference, email })
}

it('matches a normalized reference and email on the same order', async () => {
  await lookup(' pt-1003 ', 'mei.tanaka@example.com').expect(200, {
    reference: 'PT-1003', service: 'Fingerprinting', progress: 'We received your order.',
    nextStep: 'Our team will check the documents you sent.', targetDate: '2027-01-12',
  }).expect('Cache-Control', 'no-store')
  await lookup('PT-1003', ' Mei.Tanaka@Example.com ').expect(200)
  await lookup('PT-1007', 'priya.nair@example.com').expect(200)
  await lookup('PT-1008', 'priya.nair@example.com').expect(200)
})

it('uses an identical status and body for every unsuccessful lookup', async () => {
  const pairs = [
    ['PT-1003', 'wrong@example.com'],
    ['PT-9999', 'mei.tanaka@example.com'],
    ['PT-1003', 'lucas.pereira@example.com'],
    ['PT-1003', 'wrong'],
  ]
  for (const [reference, email] of pairs) {
    await lookup(reference, email).expect(404, { error: 'We could not find an order with that reference and email.' })
  }
})

it('enforces an exact allowlist in raw JSON even for an audited hold', async () => {
  const api = request(createApp(fixture.db, '2027-01-11'))
  await api.post('/api/orders/PT-1004/actions').send({ action: 'RESUME', operator: 'Private Operator', version: 0 }).expect(200)
  await api.post('/api/orders/PT-1004/actions').send({
    action: 'HOLD', reason: 'Passport scan unreadable', operator: 'Private Operator', version: 1,
  }).expect(200)
  const result = await lookup('PT-1004', 'lucas.pereira@example.com').expect(200)
  expect(JSON.parse(result.text)).toEqual({
    reference: 'PT-1004', service: 'Police certificate',
    progress: 'Your order is temporarily paused.',
    nextStep: 'Contact support for an update and any action you may need to take.',
    targetDate: null,
  })
  for (const fragment of ['passport', 'private operator', 'lucas', 'heldfrom', 'history', 'version']) {
    expect(result.text.toLowerCase()).not.toContain(fragment)
  }
})

it('withholds targets for late, paused and completed orders', async () => {
  const late = await lookup('PT-1003', 'mei.tanaka@example.com', '2027-01-13').expect(200)
  expect(late.body).toMatchObject({ progress: 'We received your order. The service target has passed.', targetDate: null })
  const held = await lookup('PT-1009', 'owen.clarke@example.com').expect(200)
  expect(held.body).toMatchObject({ progress: 'Your order is temporarily paused.', targetDate: null })
  const complete = await lookup('PT-1005', 'sara.haddad@example.com').expect(200)
  expect(complete.body).toMatchObject({ progress: 'Your order was delivered.', nextStep: 'No action is needed.', targetDate: null })
})
