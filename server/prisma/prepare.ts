import { createDatabase } from '../src/config/database.ts'
import { readConfig } from '../src/config/environment.ts'
import { migrateDatabase } from '../src/config/migrations.ts'
import { seedOrders } from './seed.ts'

const { databasePath, databaseUrl } = readConfig()
await migrateDatabase(databasePath)

const db = createDatabase(databaseUrl)
try {
  await seedOrders(db)
  console.log('Sample orders ready.')
} finally {
  await db.$disconnect()
}
