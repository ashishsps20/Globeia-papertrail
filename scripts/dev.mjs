import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { seedOrders } from '../server/prisma/seed.ts'
import { createDatabase } from '../server/src/config/database.ts'
import { readConfig } from '../server/src/config/env.ts'
import { migrateDatabase } from '../server/src/config/migrations.ts'
import { projectRoot, serverRoot } from '../server/src/config/paths.ts'

const { databasePath, databaseUrl, port } = readConfig()
await migrateDatabase(databasePath)
const db = createDatabase(databaseUrl)
try {
  await seedOrders(db)
  console.log('Sample orders ready.')
} finally {
  await db.$disconnect()
}

const clientRoot = join(projectRoot, 'client')
const clientRequire = createRequire(join(clientRoot, 'package.json'))
const vite = join(dirname(clientRequire.resolve('vite/package.json')), 'bin', 'vite.js')
const { DATABASE_URL: _databaseUrl, APP_TODAY: _businessDate, ...clientEnv } = process.env
const processes = [
  spawn(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', '--watch', 'src/server.ts'], {
    cwd: serverRoot, stdio: 'inherit',
  }),
  spawn(process.execPath, [vite], {
    cwd: clientRoot, env: { ...clientEnv, API_PORT: String(port) }, stdio: 'inherit',
  }),
]

function stop(code) {
  for (const child of processes) child.kill()
  process.exitCode = code
}

for (const child of processes) {
  child.on('exit', code => stop(code ?? process.exitCode ?? 0))
  child.on('error', error => {
    console.error(error.message)
    stop(1)
  })
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
