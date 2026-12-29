import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)

// The workspace link resolves to the same package from source, tests, and the build output.
export const serverRoot = dirname(require.resolve('@papertrail/server/package.json'))
export const projectRoot = dirname(serverRoot)
export const prismaCli = join(dirname(require.resolve('prisma/package.json')), 'build', 'index.js')
