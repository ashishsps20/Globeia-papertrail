import { z } from 'zod'
import type { ActionRequest } from '../../../shared/actions.ts'

const fields = {
  operator: z.string().trim().min(1, 'Enter an operator name.').max(100),
  version: z.number().int().nonnegative(),
}

export const actionBody = z.discriminatedUnion('action', [
  z.strictObject({ ...fields, action: z.literal('ADVANCE') }),
  z.strictObject({ ...fields, action: z.literal('HOLD'), reason: z.string().trim().min(1, 'Enter a reason for the hold.').max(500) }),
  z.strictObject({ ...fields, action: z.literal('RESUME') }),
]) satisfies z.ZodType<ActionRequest>
