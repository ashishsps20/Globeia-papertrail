import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'

export const windows = process.platform === 'win32'

export function startNpm(app, args, { env = process.env, processGroup = false } = {}) {
  const cwd = fileURLToPath(new URL('../' + app + '/', import.meta.url))
  // Only fixed script names and flags from the root launchers are passed to cmd.
  const [command, commandArgs] = windows
    ? [process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', ['npm.cmd', ...args].join(' ')]]
    : ['npm', args]
  return spawn(command, commandArgs, {
    cwd, env, stdio: 'inherit', windowsHide: true, detached: processGroup && !windows,
  })
}

export async function runNpm(app, ...args) {
  const [code, signal] = await once(startNpm(app, args), 'exit')
  if (code !== 0) throw new Error(app + ' npm ' + args.join(' ') + ' exited with ' + (signal ?? code))
}
