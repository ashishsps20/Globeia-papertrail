import { PrismaClient } from '@prisma/client'
import { readConfig } from './src/config/env.ts'
import { seedOrders } from './seed.ts'

const db = new PrismaClient({ datasourceUrl: readConfig().databaseUrl })
try {
  await seedOrders(db)
  console.log('Sample orders ready.')
} finally {
  await db.$disconnect()
}
