import { createApp } from './app.ts'
import { createDatabase } from './config/database.ts'
import { readConfig } from './config/environment.ts'

const { port, databaseUrl, today } = readConfig()
const db = createDatabase(databaseUrl)
const server = createApp(db, today).listen(port, '127.0.0.1', () => {
  console.log('PaperTrail API listening on http://127.0.0.1:' + port)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(async () => { await db.$disconnect() })
  })
}
