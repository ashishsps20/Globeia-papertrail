import type { Service } from '@prisma/client'

export type { Service, Stage } from '@prisma/client'
export type Risk = 'LATE' | 'AT_RISK' | 'ON_TRACK' | 'DELIVERED'

export const serviceLabels: Record<Service, string> = {
  POLICE_CERT: 'Police certificate',
  APOSTILLE: 'Apostille',
  FINGERPRINT: 'Fingerprinting',
}
