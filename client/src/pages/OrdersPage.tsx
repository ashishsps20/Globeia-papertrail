import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { OrderDetails } from '../components/OrderDetails'
import { useOrderPanel } from '../hooks/useOrderPanel'
import { riskLabels, risks, serviceLabels, services, stageLabels, stages } from '../../../shared/orders'
import type { OrderCounts, OrdersResponse } from '../../../shared/staff'
import { useApi } from '../hooks/useApi'
import { formatDate } from '../utils/dates'
import { BusinessDate, LoadError, OrderWarnings, RiskBadge, StageBadge } from '../components/order-display'
import { emptyFilters, filterOrders, type OrderFilters } from '../utils/order-filters'

const summaries: { label: string; count: keyof OrderCounts; stage?: string; risk?: string }[] = [
  { label: 'Total', count: 'total' },
  { label: 'Open', count: 'open', stage: 'OPEN' },
  { label: 'Late', count: 'late', risk: 'LATE' },
  { label: 'At risk', count: 'atRisk', risk: 'AT_RISK' },
  { label: 'On hold', count: 'onHold', stage: 'ON_HOLD' },
  { label: 'Delivered', count: 'delivered', stage: 'DELIVERED' },
]

export function OrdersPage() {
  const panel = useOrderPanel()
  const { data, error, retry } = useApi<OrdersResponse>('/api/orders', panel.revision)
  const [filters, setFilters] = useState(emptyFilters)
  const [descending, setDescending] = useState(false)
  const orders = filterOrders(data?.orders ?? [], filters, descending)
  const setFilter = (key: keyof OrderFilters, value: string) => setFilters(previous => ({ ...previous, [key]: value }))
  const SortIcon = descending ? ArrowDown : ArrowUp

  return <>
    <div className="page-heading"><h1>Orders</h1>{data && <BusinessDate today={data.today} />}</div>
    {error && <LoadError message={error} retry={retry} />}
    {!data && !error && <p role="status">Loading orders…</p>}
    {data && <>
      <section className="summary-grid" aria-label="Order counts">
        {summaries.map(({ label, count, stage = '', risk = '' }) => <button
          key={count} type="button" className={'summary-card summary-' + count}
          aria-pressed={filters.stage === stage && filters.risk === risk && !filters.service && !filters.search}
          onClick={() => setFilters({ ...emptyFilters, stage, risk })}
        ><span>{label}</span><strong>{data.counts[count]}</strong></button>)}
      </section>
      <section className="surface" aria-label="Order list">
        <div className="filter-bar">
          <label className="search-field">Search
            <span><Search size={17} aria-hidden="true" /><input type="search" placeholder="Reference or customer"
              value={filters.search} onChange={event => setFilter('search', event.target.value)} /></span>
          </label>
          <div className="filter-field"><label htmlFor="stage-filter">Stage</label><select id="stage-filter" value={filters.stage} onChange={event => setFilter('stage', event.target.value)}>
            <option value="">All stages</option><option value="OPEN">All open stages</option>
            {stages.map(stage => <option key={stage} value={stage}>{stageLabels[stage]}</option>)}
          </select></div>
          <div className="filter-field"><label htmlFor="risk-filter">Risk</label><select id="risk-filter" value={filters.risk} onChange={event => setFilter('risk', event.target.value)}>
            <option value="">All risk levels</option>
            {risks.map(risk => <option key={risk} value={risk}>{riskLabels[risk]}</option>)}
          </select></div>
          <div className="filter-field"><label htmlFor="service-filter">Service</label><select id="service-filter" value={filters.service} onChange={event => setFilter('service', event.target.value)}>
            <option value="">All services</option>
            {services.map(service => <option key={service} value={service}>{serviceLabels[service]}</option>)}
          </select></div>
          <button type="button" className="button" onClick={() => { setFilters(emptyFilters); setDescending(false) }}>Clear filters</button>
        </div>
        <p className="result-count" role="status">{orders.length} of {data.counts.total} orders</p>
        {orders.length ? <div className="table-scroll" role="region" aria-label="Orders table" tabIndex={0}>
          <table>
            <thead><tr><th scope="col">Reference</th><th scope="col">Customer &amp; service</th><th scope="col">Stage</th>
              <th scope="col" aria-sort={descending ? 'descending' : 'ascending'}>
                <button type="button" className="sort-button" onClick={() => setDescending(!descending)}>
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
        </div> : <p className="empty-state">No orders match these filters.</p>}
      </section>
    </>}
    {panel.reference && <OrderDetails key={panel.reference} reference={panel.reference} revision={panel.revision} close={panel.close} refresh={panel.refresh} />}
  </>
}
