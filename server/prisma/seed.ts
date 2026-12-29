import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { type PrismaClient, Service, Stage } from '@prisma/client'
import { z } from 'zod'
import { projectRoot } from '../src/config/paths.ts'
import { normalizeEmail, normalizeReference } from '../src/utils/normalization.ts'

const sampleOrder = z.strictObject({
  reference: z.string().trim().min(1).transform(normalizeReference),
  customerName: z.string().min(1),
  email: z.string().transform(normalizeEmail).pipe(z.email()),
  service: z.enum(Service),
  receivedOn: z.iso.date(),
  stage: z.enum(Stage),
  stageSince: z.iso.date(),
  neededBy: z.iso.date().nullable(),
  heldFrom: z.enum(Stage).nullable(),
  holdReason: z.string().nullable(),
})

export async function seedOrders(db: PrismaClient) {
  const orders = sampleOrder.array().parse(JSON.parse(await readFile(join(projectRoot, 'data/orders.json'), 'utf8')))
  await db.$transaction(orders.map(order => db.order.upsert({
    where: { reference: order.reference },
    create: order,
    update: {},
  })))
}
