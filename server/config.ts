import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

export function sqliteUrl(path: string) {
  return 'file:' + resolve(path).replaceAll('\\', '/')
}

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const today = env.APP_TODAY ?? '2027-01-11'
  if (!z.iso.date().safeParse(today).success) throw new Error('APP_TODAY must be a valid YYYY-MM-DD date.')
  const url = env.DATABASE_URL
  if (url && !url.startsWith('file:')) throw new Error('DATABASE_URL must point to a SQLite file.')
  const databasePath = resolve(url?.startsWith('file://') ? fileURLToPath(url) : url?.slice(5) || 'data/papertrail.db')
  return {
    port: Number(env.API_PORT ?? '3001'),
    today,
    databasePath,
    databaseUrl: sqliteUrl(databasePath),
  }
}
