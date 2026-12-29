import { Link } from 'react-router-dom'
import { serviceLabels } from '../../../shared/orders'
import type { WorklistResponse } from '../../../shared/staff'
import { useApi } from '../hooks/useApi'
import { BusinessDate, LoadError, StageBadge } from '../components/order-display'
import { OrderDetails } from '../components/OrderDetails'
import { useOrderPanel } from '../hooks/useOrderPanel'

export function WorklistPage() {
  const panel = useOrderPanel()
  const { data, error, retry } = useApi<WorklistResponse>('/api/worklist', panel.revision)
  return <>
    <div className="page-heading"><h1>Today’s worklist</h1>{data && <BusinessDate today={data.today} />}</div>
    {error && <LoadError message={error} retry={retry} />}
    {!data && !error && <p role="status">Loading worklist…</p>}
    {data && <>
      <details className="selection-guide">
        <summary>How we pick these orders</summary>
        <p>We rank open orders by the earlier of the service due date and the customer’s requested date. For ties, issued orders come first, then the longest time in stage, then the reference. Holds can need follow-up. Each possible duplicate keeps its own place. The list takes up to {data.limit} orders.</p>
      </details>
      <section className="surface" aria-label="Worklist">
        <p className="result-count worklist-count" role="status">{data.entries.length} of {data.openCount} open orders</p>
        {!data.entries.length ? <p className="empty-state">No open orders to work on.</p> :
          <div className="table-scroll" role="region" aria-label="Ranked orders table" tabIndex={0}>
            <table>
              <thead><tr>
                <th scope="col">Rank</th><th scope="col">Order</th><th scope="col">Stage</th>
                <th scope="col">Why it’s here</th><th scope="col">Suggested action</th><th scope="col">Details</th>
              </tr></thead>
              <tbody>{data.entries.map(({ order, reason, nextAction }, index) => <tr key={order.reference}>
                <td>{index + 1}</td>
                <th scope="row"><span className="reference">{order.reference}</span><div>{order.customerName}</div>
                  <div className="muted font-normal">{serviceLabels[order.service]}</div></th>
                <td><StageBadge stage={order.stage} /></td>
                <td>{reason}</td><td>{nextAction}</td>
                <td><Link className="details-link" aria-label={'View ' + order.reference}
                  to={'?order=' + encodeURIComponent(order.reference)}>View order</Link></td>
              </tr>)}</tbody>
            </table>
          </div>}
      </section>
    </>}
    {panel.reference && <OrderDetails key={panel.reference} reference={panel.reference} revision={panel.revision} close={panel.close} refresh={panel.refresh} />}
  </>
}
