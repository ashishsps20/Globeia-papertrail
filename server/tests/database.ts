import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { seedOrders } from '../prisma/seed.ts'
import { createDatabase } from '../src/config/database.ts'
import { sqliteUrl } from '../src/config/environment.ts'
import { migrateDatabase } from '../src/config/migrations.ts'

export async function createTestDatabase() {
  const directory = await mkdtemp(join(tmpdir(), 'papertrail-'))
  const path = join(directory, 'test.db')
  const db = createDatabase(sqliteUrl(path))
  const cleanup = async () => {
    await db.$disconnect()
    await rm(directory, { recursive: true, force: true, maxRetries: 4 })
  }
  try {
    await migrateDatabase(path, true)
    await seedOrders(db)
    return { db, cleanup }
  } catch (error) {
    await cleanup()
    throw error
  }
}
