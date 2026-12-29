import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function sqliteUrl(path: string) {
  return 'file:' + resolve(path).replaceAll('\\', '/')
}

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const url = env.DATABASE_URL
  if (url && !url.startsWith('file:')) throw new Error('DATABASE_URL must point to a SQLite file.')
  const databasePath = resolve(url?.startsWith('file://') ? fileURLToPath(url) : url?.slice(5) || 'data/papertrail.db')
  return {
    port: Number(env.API_PORT ?? '3001'),
    databasePath,
    databaseUrl: sqliteUrl(databasePath),
  }
}
