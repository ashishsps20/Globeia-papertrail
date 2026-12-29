import { PrismaClient } from '@prisma/client'

export function createDatabase(databaseUrl: string) {
  return new PrismaClient({ datasourceUrl: databaseUrl })
}
