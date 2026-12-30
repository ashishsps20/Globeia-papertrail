import { runNpm } from './processes.mjs'

await runNpm('client', 'ci')
await runNpm('server', 'ci')
await runNpm('server', 'run', 'db:setup')
