import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { PrismaClient } from '@prisma/client'
import { sqliteUrl } from '../src/config/env.ts'
import { ensureDatabaseFile } from '../src/config/database-file.ts'
import { seedOrders } from '../seed.ts'

export async function createTestDatabase() {
  const directory = await mkdtemp(join(tmpdir(), 'papertrail-'))
  const path = join(directory, 'test.db')
  const databaseUrl = sqliteUrl(path)
  const db = new PrismaClient({ datasourceUrl: databaseUrl })
  const cleanup = async () => {
    await db.$disconnect()
    await rm(directory, { recursive: true, force: true, maxRetries: 4 })
  }
  try {
    await ensureDatabaseFile(path)
    execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'], {
      env: { ...process.env, DATABASE_URL: databaseUrl },
    })
    await seedOrders(db)
    return { db, cleanup }
  } catch (error) {
    await cleanup()
    throw error
  }
}
