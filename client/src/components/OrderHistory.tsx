import { stageLabels } from '../types/orders'
import type { OrderDetailsResponse } from '../types/staff'

const eventLabels = { ADVANCE: 'Advanced', HOLD: 'Placed on hold', RESUME: 'Resumed' }
const auditTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC',
})

export function OrderHistory({ history }: { history: OrderDetailsResponse['history'] }) {
  return <section className="detail-section" aria-labelledby="history-heading">
    <h3 id="history-heading">Order history</h3>
    <p className="muted time-note">Audit times are actual UTC times. Stage ages use the simulated business date.</p>
    {!history.length ? <p>No changes recorded since import.</p> :
      <ol className="timeline">{history.map(event => <li key={event.id}>
        <strong>{eventLabels[event.action]} · {stageLabels[event.previousStage]} → {stageLabels[event.nextStage]}</strong>
        <div>{event.operator} · <time dateTime={event.occurredAt}>{auditTime.format(new Date(event.occurredAt))} UTC</time></div>
        {event.reason && <p>{event.reason}</p>}
      </li>)}</ol>}
  </section>
}
