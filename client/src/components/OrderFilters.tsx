import { Search } from 'lucide-react'
import { riskLabels, risks, serviceLabels, services, stageLabels, stages } from '../types/orders'
import type { OrderFilters as Filters } from '../utils/order-filters'

export function OrderFilters({ filters, setFilter, clear }: {
  filters: Filters
  setFilter: (key: keyof Filters, value: string) => void
  clear: () => void
}) {
  return <div className="filter-bar">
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
          <button type="button" className="button" onClick={clear}>Clear filters</button>
        </div>
}
