import { PrismaClient } from '@prisma/client'
import request from 'supertest'
import { afterAll, expect, it } from 'vitest'
import { createApp } from '../src/app.ts'

const db = new PrismaClient()
afterAll(() => db.$disconnect())

it('serves JSON health and API errors', async () => {
  const api = request(createApp(db, '2027-01-11'))
  await api.get('/api/health').expect(200, { status: 'ok' }).expect('Cache-Control', 'no-store')
  await api.get('/api/unknown').expect(404, { error: 'Route not found.' })
  const malformed = await api.post('/api/unknown').type('json').send('{')
  expect(malformed.body).toEqual({ error: 'Send a valid JSON request.' })
  expect(malformed.status).toBe(400)
})
