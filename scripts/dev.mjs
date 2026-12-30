import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { startNpm, windows } from './processes.mjs'

function filePort(relativePath) {
  const file = new URL(relativePath, import.meta.url)
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')).API_PORT : undefined
}

// The proxy needs the public port. Database and business-date settings stay on the server.
const port = process.env.API_PORT ?? filePort('../server/.env') ?? filePort('../.env') ?? '3001'
const clientEnv = { ...process.env, API_PORT: port }
delete clientEnv.DATABASE_URL
delete clientEnv.APP_TODAY

console.log('PaperTrail client: http://127.0.0.1:5173/')
console.log('PaperTrail API:    http://127.0.0.1:' + port + '/api/health')
const children = [
  startNpm('server', ['run', 'dev'], { processGroup: true }),
  startNpm('client', ['run', 'dev'], { env: clientEnv, processGroup: true }),
]

let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code

  if (windows) {
    // Ctrl+C reaches the console children first. Clean up any surviving npm process tree.
    setTimeout(() => {
      for (const child of children) {
        if (child.pid && child.exitCode === null && child.signalCode === null) {
          spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
        }
      }
    }, 750)
    return
  }

  for (const child of children) {
    if (!child.pid) continue
    try { process.kill(-child.pid, 'SIGTERM') }
    catch (error) { if (error.code !== 'ESRCH') throw error }
  }
}

for (const child of children) {
  child.on('exit', (code, signal) => stop(code ?? (signal ? 1 : 0)))
  child.on('error', error => {
    console.error(error.message)
    stop(1)
  })
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
