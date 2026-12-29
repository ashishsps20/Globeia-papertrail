import { mkdir, open } from 'node:fs/promises'
import { dirname } from 'node:path'

export async function ensureDatabaseFile(path: string) {
  await mkdir(dirname(path), { recursive: true })
  // Prisma's Windows schema engine can migrate an empty file but can fail to create it.
  const file = await open(path, 'a')
  await file.close()
}
