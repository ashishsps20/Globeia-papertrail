import { createApp } from './app.ts'

const port = Number(process.env.API_PORT ?? '3001')
const server = createApp().listen(port, '127.0.0.1', () => {
  console.log('PaperTrail API listening on http://127.0.0.1:' + port)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close())
}
