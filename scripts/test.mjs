import { runNpm } from './processes.mjs'

for (const app of ['client', 'server']) {
  await runNpm(app, 'test')
  await runNpm(app, 'run', 'typecheck')
  await runNpm(app, 'run', 'build')
}
await runNpm('client', 'run', 'lint')
