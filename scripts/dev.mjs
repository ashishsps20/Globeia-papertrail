import { spawn } from 'node:child_process'

const processes = [
  spawn(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', '--watch', 'server/index.ts'], { stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' }),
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
