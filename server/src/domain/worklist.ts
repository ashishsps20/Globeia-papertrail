import type { Stage } from '../../../shared/orders.ts'
import type { StaffOrder, WorklistEntry } from '../../../shared/staff.ts'

export const WORKLIST_LIMIT = 10

const nextActions: Record<Exclude<Stage, 'DELIVERED'>, string> = {
  RECEIVED: 'Check the received documents.',
  DOCS_CHECKED: 'Submit the checked documents.',
  SUBMITTED: 'Follow up with the issuing authority.',
  ISSUED: 'Arrange delivery.',
  ON_HOLD: 'Check what is needed to clear the hold.',
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
})
const format = (date: string) => dateFormat.format(new Date(date + 'T00:00:00Z'))
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0

export function rankWorklist(orders: StaffOrder[], limit = WORKLIST_LIMIT): WorklistEntry[] {
  const candidates = orders.flatMap(order => {
    if (order.stage === 'DELIVERED') return []
    const customerDue = order.neededBy && order.neededBy < order.dueOn ? order.neededBy : null
    const deadline = customerDue ?? order.dueOn
    const reason = customerDue
      ? 'Customer needs it by ' + format(customerDue) + '. Service target is ' + format(order.dueOn) + '.'
      : 'Service target ' + (order.risk === 'LATE' ? 'was ' : 'is ') + format(order.dueOn) + '.'
    const notes = [
      reason,
      order.stage === 'ISSUED' ? 'Ready for delivery.' : '',
      order.missingHoldReason ? 'The imported hold has no reason.' : '',
      order.possibleDuplicate ? 'Possible duplicate.' : '',
    ].filter(Boolean).join(' ')
    const action = order.missingHoldReason ? 'Investigate the missing hold reason.' : nextActions[order.stage]
    return [{
      order, deadline, reason: notes,
      nextAction: order.possibleDuplicate ? 'Check for a duplicate first. ' + action : action,
    }]
  })

  candidates.sort((a, b) =>
    compare(a.deadline, b.deadline) ||
    Number(b.order.stage === 'ISSUED') - Number(a.order.stage === 'ISSUED') ||
    compare(a.order.stageSince, b.order.stageSince) ||
    compare(a.order.reference, b.order.reference),
  )
  const seen = new Set<string>()
  return candidates.filter(({ order }) => {
    if (seen.has(order.reference)) return false
    seen.add(order.reference)
    return true
  }).slice(0, limit)
}
