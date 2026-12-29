import { AlertTriangle, CalendarDays } from 'lucide-react'
import { riskLabels, stageLabels, type Stage } from '../shared/orders'
import type { StaffOrder } from '../shared/staff'

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})
const businessDateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
})

export function formatDate(date: string) {
  return dateFormat.format(new Date(date + 'T00:00:00Z'))
}

export function BusinessDate({ today }: { today: string }) {
  return <p className="business-date"><CalendarDays size={16} aria-hidden="true" />
    <span>Business date <strong>{businessDateFormat.format(new Date(today + 'T00:00:00Z'))}</strong></span>
  </p>
}

export function StageBadge({ stage }: { stage: Stage }) {
  return <span className={'badge stage-' + stage.toLowerCase()}>{stageLabels[stage]}</span>
}

export function RiskBadge({ order }: { order: StaffOrder }) {
  return <span className={'badge risk-' + order.risk.toLowerCase()}>
    {riskLabels[order.risk]}{order.dueToday ? ' · Due today' : ''}
  </span>
}

export function OrderWarnings({ order }: { order: StaffOrder }) {
  if (!order.possibleDuplicate && !order.missingHoldReason && !order.earlyCustomerDeadline) return null
  return <ul className="order-warnings">
    {order.possibleDuplicate && <li><AlertTriangle size={13} aria-hidden="true" /> Possible duplicate · Matching email, service and dates</li>}
    {order.missingHoldReason && <li><AlertTriangle size={13} aria-hidden="true" /> Missing hold reason · Investigate before resuming</li>}
    {order.earlyCustomerDeadline && order.neededBy && <li><AlertTriangle size={13} aria-hidden="true" /> Customer needs it by {formatDate(order.neededBy)}, before service due</li>}
  </ul>
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return <div className="notice notice-error" role="alert"><p>{message}</p>
    <button type="button" className="button" onClick={retry}>Try again</button>
  </div>
}
