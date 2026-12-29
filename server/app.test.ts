import request from 'supertest'
import { expect, it } from 'vitest'
import { createApp } from './app.ts'

it('serves JSON health and API errors', async () => {
  const api = request(createApp())
  await api.get('/api/health').expect(200, { status: 'ok' }).expect('Cache-Control', 'no-store')
  await api.get('/api/unknown').expect(404, { error: 'Route not found.' })
  const malformed = await api.post('/api/unknown').type('json').send('{')
  expect(malformed.body).toEqual({ error: 'Send a valid JSON request.' })
  expect(malformed.status).toBe(400)
})
