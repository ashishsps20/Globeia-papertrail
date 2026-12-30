import { describe, expect, it } from 'vitest'
import { readConfig } from '../src/config/environment.ts'
import { addWorkingDays, classifyRisk, serviceDueDate, workingDaysSince } from '../src/utils/businessDays.ts'

describe('UTC business calendar', () => {
  it.each([
    ['2027-01-08', 1, '2027-01-11'],
    ['2027-01-09', 1, '2027-01-11'],
    ['2027-01-10', 1, '2027-01-11'],
    ['2026-12-31', 2, '2027-01-04'],
    ['2026-12-24', 1, '2026-12-25'],
    ['2027-01-09', 0, '2027-01-09'],
  ])('counts weekdays strictly after %s', (start, days, result) => {
    expect(addWorkingDays(start, days)).toBe(result)
  })

  it('counts stage age through the current day and clamps future stages to zero', () => {
    expect(workingDaysSince('2027-01-08', '2027-01-11')).toBe(1)
    expect(workingDaysSince('2027-01-10', '2027-01-10')).toBe(0)
    expect(workingDaysSince('2027-01-12', '2027-01-11')).toBe(0)
  })

  it('uses the service target from receipt', () => {
    expect(serviceDueDate({ receivedOn: '2026-12-24', service: 'POLICE_CERT' })).toBe('2027-01-07')
    expect(serviceDueDate({ receivedOn: '2026-12-31', service: 'APOSTILLE' })).toBe('2027-01-11')
    expect(serviceDueDate({ receivedOn: '2027-01-07', service: 'FINGERPRINT' })).toBe('2027-01-12')
  })
})

describe('risk window', () => {
  it('treats today and the next two working days as at risk, even across a weekend', () => {
    const friday = '2027-01-08'
    expect(classifyRisk('RECEIVED', friday, friday)).toBe('AT_RISK')
    expect(classifyRisk('RECEIVED', '2027-01-12', friday)).toBe('AT_RISK')
    expect(classifyRisk('RECEIVED', '2027-01-13', friday)).toBe('ON_TRACK')
  })

  it('keeps late holds late and delivered orders completed', () => {
    const today = '2027-01-11'
    expect(classifyRisk('ON_HOLD', '2027-01-06', today)).toBe('LATE')
    expect(classifyRisk('DELIVERED', '2027-01-06', today)).toBe('DELIVERED')
  })

  it('defaults the business date and honors a validated override', () => {
    const baseline = readConfig({}).today
    const changed = readConfig({ APP_TODAY: '2027-01-12' }).today
    expect(baseline).toBe('2027-01-11')
    expect(classifyRisk('RECEIVED', baseline, baseline)).toBe('AT_RISK')
    expect(classifyRisk('RECEIVED', baseline, changed)).toBe('LATE')
    expect(() => readConfig({ APP_TODAY: '2027-02-29' })).toThrow('APP_TODAY')
  })
})
