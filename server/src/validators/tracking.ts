import { z } from 'zod'
import type { TrackingLookup } from '../types/requests.ts'
import { normalizeEmail, normalizeReference } from '../utils/normalization.ts'

export const trackingBody = z.strictObject({
  reference: z.string().trim().min(1).max(100).transform(normalizeReference),
  email: z.string().trim().max(254).transform(normalizeEmail).pipe(z.email()),
}) satisfies z.ZodType<TrackingLookup>
