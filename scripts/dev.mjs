import { spawn, spawnSync } from 'node:child_process'
import { readConfig } from '../server/src/config/env.ts'
import { ensureDatabaseFile } from '../server/src/config/database-file.ts'

const node = process.execPath
const typeFlags = ['--experimental-strip-types', '--disable-warning=ExperimentalWarning']
const { databasePath, databaseUrl } = readConfig()
const env = { ...process.env, DATABASE_URL: databaseUrl }
await ensureDatabaseFile(databasePath)

for (const args of [
  ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
  [...typeFlags, 'server/seed-run.ts'],
]) {
  const result = spawnSync(node, args, { env, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const processes = [
  spawn(node, [...typeFlags, '--watch', 'server/src/server.ts'], { env, stdio: 'inherit' }),
  spawn(node, ['node_modules/vite/bin/vite.js', 'client', '--config', 'client/vite.config.ts'], { env, stdio: 'inherit' }),
]

function stop(code) {
  for (const child of processes) child.kill()
  process.exitCode = code
}

for (const child of processes) {
  child.on('exit', code => stop(code ?? 0))
  child.on('error', error => {
    console.error(error.message)
    stop(1)
  })
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
