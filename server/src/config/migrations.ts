import { execFileSync } from 'node:child_process'
import { mkdir, open } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { sqliteUrl } from './env.ts'
import { prismaCli, serverRoot } from './paths.ts'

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
