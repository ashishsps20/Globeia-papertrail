import { execFileSync } from 'node:child_process'
import { mkdir, open } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { sqliteUrl } from './environment.ts'
import { serverRoot } from './paths.ts'

const require = createRequire(import.meta.url)
const prismaCli = join(dirname(require.resolve('prisma/package.json')), 'build', 'index.js')

export async function migrateDatabase(path: string, quiet = false) {
  await mkdir(dirname(path), { recursive: true })
  // Prisma's Windows schema engine can migrate an empty file but can fail to create it.
  const file = await open(path, 'a')
  await file.close()

  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy', '--schema', join(serverRoot, 'prisma/schema.prisma')], {
    cwd: serverRoot,
    env: { ...process.env, DATABASE_URL: sqliteUrl(path) },
    stdio: quiet ? 'pipe' : 'inherit',
  })
}
