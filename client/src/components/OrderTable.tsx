import { ArrowDown, ArrowUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { serviceLabels } from '../types/orders'
import type { StaffOrder } from '../types/staff'
import { formatDate } from '../utils/dates'
import { OrderWarnings, RiskBadge, StageBadge } from './order-display'

export function OrderTable({ orders, descending, toggleSort }: {
  orders: StaffOrder[]
  descending: boolean
  toggleSort: () => void
}) {
  const SortIcon = descending ? ArrowDown : ArrowUp
  return orders.length ? <div className="table-scroll" role="region" aria-label="Orders table" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">Reference</th><th scope="col">Customer &amp; service</th><th scope="col">Stage</th>
              <th scope="col" aria-sort={descending ? 'descending' : 'ascending'}>
                <button type="button" className="sort-button" onClick={toggleSort}>
                  Service due <SortIcon size={14} aria-hidden="true" />
                </button>
              </th>
              <th scope="col">Risk</th><th scope="col">Details</th>
            </tr></thead>
            <tbody>{orders.map(order => <tr key={order.reference}>
              <th scope="row" className="reference">{order.reference}</th>
              <td><strong>{order.customerName}</strong><div className="muted">{serviceLabels[order.service]}</div><OrderWarnings order={order} /></td>
              <td><StageBadge stage={order.stage} /></td>
              <td className="nowrap">{formatDate(order.dueOn)}</td>
              <td><RiskBadge order={order} /></td>
              <td><Link className="details-link" aria-label={'View ' + order.reference} to={'?order=' + encodeURIComponent(order.reference)}>View order</Link></td>
            </tr>)}</tbody>
          </table>
        </div> : <p className="empty-state">No orders match these filters.</p>
}
