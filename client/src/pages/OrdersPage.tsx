import { useState } from 'react'
import { OrderDetails } from '../components/OrderDetails'
import { useOrderPanel } from '../hooks/useOrderPanel'
import { getOrders } from '../services/orderService'
import { OrderFilters } from '../components/OrderFilters'
import { OrderTable } from '../components/OrderTable'
import { SummaryCards } from '../components/SummaryCards'
import { useApi } from '../hooks/useApi'
import { BusinessDate, LoadError } from '../components/order-display'
import { emptyFilters, filterOrders, type OrderFilters as Filters } from '../utils/order-filters'

export function OrdersPage() {
  const panel = useOrderPanel()
  const { data, error, retry } = useApi(getOrders, panel.revision)
  const [filters, setFilters] = useState(emptyFilters)
  const [descending, setDescending] = useState(false)
  const orders = filterOrders(data?.orders ?? [], filters, descending)
  const setFilter = (key: keyof Filters, value: string) => setFilters(previous => ({ ...previous, [key]: value }))

  return <>
    <div className="page-heading"><h1>Orders</h1>{data && <BusinessDate today={data.today} />}</div>
    {error && <LoadError message={error} retry={retry} />}
    {!data && !error && <p role="status">Loading orders…</p>}
    {data && <>
      <SummaryCards counts={data.counts} filters={filters} setFilters={setFilters} />
      <section className="surface" aria-label="Order list">
        <OrderFilters filters={filters} setFilter={setFilter} clear={() => { setFilters(emptyFilters); setDescending(false) }} />
        <p className="result-count" role="status">{orders.length} of {data.counts.total} orders</p>
        <OrderTable orders={orders} descending={descending} toggleSort={() => setDescending(value => !value)} />
      </section>
    </>}
    {panel.reference && <OrderDetails key={panel.reference} reference={panel.reference} revision={panel.revision} close={panel.close} refresh={panel.refresh} />}
  </>
}
