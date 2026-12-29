export const normalStages = ['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'] as const
export type NormalStage = typeof normalStages[number]
export const stages = [...normalStages, 'ON_HOLD'] as const
export type Stage = typeof stages[number]

export const stageLabels: Record<Stage, string> = {
  RECEIVED: 'Received',
  DOCS_CHECKED: 'Documents checked',
  SUBMITTED: 'Submitted',
  ISSUED: 'Issued',
  DELIVERED: 'Delivered',
  ON_HOLD: 'On hold',
}

export const services = ['POLICE_CERT', 'APOSTILLE', 'FINGERPRINT'] as const
export type Service = typeof services[number]

export const serviceLabels: Record<Service, string> = {
  POLICE_CERT: 'Police certificate',
  APOSTILLE: 'Apostille',
  FINGERPRINT: 'Fingerprinting',
}

export const risks = ['LATE', 'AT_RISK', 'ON_TRACK', 'DELIVERED'] as const
export type Risk = typeof risks[number]

export const riskLabels: Record<Risk, string> = {
  LATE: 'Late',
  AT_RISK: 'At risk',
  ON_TRACK: 'On track',
  DELIVERED: 'Delivered',
}
