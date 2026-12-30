import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const sourceOrBuildRoot = resolve(import.meta.dirname, '../..')

// Source sits under server/src and compiled code under server/dist/src.
export const serverRoot = existsSync(join(sourceOrBuildRoot, 'package.json'))
  ? sourceOrBuildRoot
  : dirname(sourceOrBuildRoot)

export const projectRoot = dirname(serverRoot)
