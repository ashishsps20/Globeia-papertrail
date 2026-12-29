import type { Risk, Service, Stage } from '../../../shared/orders.ts'

export const serviceTargets: Record<Service, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
}

function utcDate(date: string) {
  return new Date(date + 'T00:00:00.000Z')
}

function isWeekday(date: Date) {
  return date.getUTCDay() !== 0 && date.getUTCDay() !== 6
}

function nextDay(date: Date) {
  date.setUTCDate(date.getUTCDate() + 1)
}

export function addWorkingDays(start: string, days: number): string {
  const date = utcDate(start)
  while (days > 0) {
    nextDay(date)
    if (isWeekday(date)) days--
  }
  return date.toISOString().slice(0, 10)
}

export function workingDaysSince(start: string, end: string): number {
  const date = utcDate(start)
  const last = utcDate(end)
  let count = 0
  while (date < last) {
    nextDay(date)
    if (isWeekday(date)) count++
  }
  return count
}

export function serviceDueDate(order: { service: Service; receivedOn: string }) {
  return addWorkingDays(order.receivedOn, serviceTargets[order.service])
}

export function classifyRisk(stage: Stage, dueOn: string, today: string): Risk {
  if (stage === 'DELIVERED') return 'DELIVERED'
  if (dueOn < today) return 'LATE'
  if (dueOn <= addWorkingDays(today, 2)) return 'AT_RISK'
  return 'ON_TRACK'
}
