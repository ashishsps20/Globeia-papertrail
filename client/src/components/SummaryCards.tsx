import type { OrderCounts } from '../types/staff'
import { emptyFilters, type OrderFilters } from '../utils/order-filters'

const summaries: { label: string; count: keyof OrderCounts; stage?: string; risk?: string }[] = [
  { label: 'Total', count: 'total' },
  { label: 'Open', count: 'open', stage: 'OPEN' },
  { label: 'Late', count: 'late', risk: 'LATE' },
  { label: 'At risk', count: 'atRisk', risk: 'AT_RISK' },
  { label: 'On hold', count: 'onHold', stage: 'ON_HOLD' },
  { label: 'Delivered', count: 'delivered', stage: 'DELIVERED' },
]

export function SummaryCards({ counts, filters, setFilters }: {
  counts: OrderCounts
  filters: OrderFilters
  setFilters: (filters: OrderFilters) => void
}) {
  return <section className="summary-grid" aria-label="Order counts">
        {summaries.map(({ label, count, stage = '', risk = '' }) => <button
          key={count} type="button" className={'summary-card summary-' + count}
          aria-pressed={filters.stage === stage && filters.risk === risk && !filters.service && !filters.search}
          onClick={() => setFilters({ ...emptyFilters, stage, risk })}
        ><span>{label}</span><strong>{counts[count]}</strong></button>)}
      </section>
}
