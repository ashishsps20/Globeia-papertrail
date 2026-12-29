import { X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { canResumeTo, nextNormalStage, type ActionRequest } from '../shared/actions'
import { normalStages, serviceLabels, stageLabels } from '../shared/orders'
import type { OrderDetailsResponse } from '../shared/staff'
import { api, ApiError, useApi } from './api'
import { formatDate, LoadError, OrderWarnings, RiskBadge, StageBadge } from './order-display'

const operatorKey = 'papertrail.operator'
const eventLabels = { ADVANCE: 'Advanced', HOLD: 'Placed on hold', RESUME: 'Resumed' }
const auditTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC',
})

function storedOperator() {
  try { return localStorage.getItem(operatorKey) ?? '' }
  catch { return '' }
}

export function useOrderPanel() {
  const [params, setParams] = useSearchParams()
  const [revision, setRevision] = useState(0)
  const reference = params.get('order')
  const close = () => {
    const updated = new URLSearchParams(params)
    updated.delete('order')
    setParams(updated, { replace: true })
  }
  return { reference, revision, close, refresh: () => setRevision(value => value + 1) }
}

export function OrderDetails({ reference, revision, close, refresh }: {
  reference: string
  revision: number
  close: () => void
  refresh: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const path = '/api/orders/' + encodeURIComponent(reference)
  const { data, error, pending, retry } = useApi<OrderDetailsResponse>(path, revision)
  const [operator, setOperator] = useState(storedOperator)
  const [holdForm, setHoldForm] = useState(false)
  const [reason, setReason] = useState('')
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)
  const [message, setMessage] = useState<{ text: string; error?: boolean; conflict?: boolean } | null>(null)

  useEffect(() => {
    const element = dialog.current
    const previousFocus = document.activeElement
    element?.showModal()
    return () => {
      element?.close()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [])

  const order = data?.order
  const next = order && nextNormalStage(order.stage)
  const resumeStage = order?.stage === 'ON_HOLD' && canResumeTo(order.heldFrom) ? order.heldFrom : null
  const progressStage = order?.stage === 'ON_HOLD' ? order.heldFrom : order?.stage
  const progressIndex = normalStages.findIndex(stage => stage === progressStage)
  const canHold = order && order.stage !== 'ON_HOLD' && order.stage !== 'DELIVERED'
  const unavailable = pending || sending || Boolean(error) || Boolean(message?.conflict)

  async function apply(action: ActionRequest['action']) {
    if (!order || inFlight.current || unavailable) return
    const name = operator.trim()
    if (!name || (action === 'HOLD' && !reason.trim())) {
      setMessage({ text: !name ? 'Enter an operator name.' : 'Enter a reason for the hold.', error: true })
      return
    }
    const fields = { operator: name, version: order.version }
    const body: ActionRequest = action === 'HOLD' ? { ...fields, action, reason: reason.trim() } : { ...fields, action }
    inFlight.current = true
    setSending(true)
    setMessage(null)
    try {
      const result = await api<{ stage: typeof order.stage }>(path + '/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      try { localStorage.setItem(operatorKey, name) } catch { /* Storage is optional. */ }
      setOperator(name)
      setHoldForm(false)
      setReason('')
      setMessage({ text: result.stage === 'ON_HOLD' ? 'Order placed on hold.' : 'Current stage is ' + stageLabels[result.stage] + '.' })
      refresh()
    } catch (failure) {
      setMessage({
        text: failure instanceof Error ? failure.message : 'The change could not be saved.',
        error: true,
        conflict: failure instanceof ApiError && failure.status === 409,
      })
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  function submitHold(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void apply('HOLD')
  }

  return <dialog ref={dialog} className="order-dialog" aria-labelledby="details-title" onCancel={event => {
    event.preventDefault()
    if (!inFlight.current) close()
  }}>
    <div className="dialog-header">
      <div><h2 id="details-title">{order?.reference ?? reference}</h2>
        {order && <p className="muted">{order.customerName} · {serviceLabels[order.service]}</p>}</div>
      <button className="button icon-button" type="button" aria-label="Close details" onClick={close} disabled={sending}>
        <X size={19} aria-hidden="true" />
      </button>
    </div>
    <div className="dialog-body">
      {error && <LoadError message={error} retry={retry} />}
      {!data && !error && <p role="status">Loading order details…</p>}
      {order && data && <>
        <div className="badge-row"><StageBadge stage={order.stage} /><RiskBadge order={order} /></div>
        <ol className="stage-progress" aria-label="Stage progress">
          {normalStages.map((stage, index) => <li key={stage}
            className={index <= progressIndex ? 'reached' : undefined}
            aria-current={index === progressIndex ? 'step' : undefined}
          >{stageLabels[stage]}</li>)}
        </ol>
        <dl className="detail-grid">
          <div><dt>Received</dt><dd>{formatDate(order.receivedOn)}</dd></div>
          <div><dt>Working days in stage</dt><dd>{order.workingDaysInStage} since {formatDate(order.stageSince)}</dd></div>
          <div><dt>Service due</dt><dd>{formatDate(order.dueOn)}</dd></div>
          <div><dt>Customer needs it by</dt><dd>{order.neededBy ? formatDate(order.neededBy) : 'No date provided'}</dd></div>
        </dl>
        {order.stage === 'ON_HOLD' && <div className="hold-info">
          <strong>Current hold{order.heldFrom ? ' · From ' + stageLabels[order.heldFrom] : ''}</strong>
          <p>{order.holdReason ?? 'No reason was recorded at import.'}</p>
        </div>}
        <OrderWarnings order={order} />
        {(next || canHold || resumeStage || message) && <section className="detail-section" aria-labelledby="actions-heading">
          <h3 id="actions-heading">Update stage</h3>
          {message && <div className={'notice' + (message.error ? ' notice-error' : '')} role={message.error ? 'alert' : 'status'}>
            <p>{message.text}</p>
            {message.conflict && <button className="button" type="button" onClick={() => { setMessage(null); refresh() }}>Refresh details</button>}
          </div>}
          {(next || canHold || resumeStage) && <label>Operator name
            <input value={operator} maxLength={100} onChange={event => setOperator(event.target.value)} autoComplete="off" />
          </label>}
          <div className="action-row">
            {next && !holdForm && <button type="button" className="button primary" disabled={unavailable} onClick={() => void apply('ADVANCE')}>Move to {stageLabels[next]}</button>}
            {canHold && !holdForm && <button type="button" className="button" disabled={unavailable} onClick={() => setHoldForm(true)}>Put on hold</button>}
            {resumeStage && <button type="button" className="button primary" disabled={unavailable} onClick={() => void apply('RESUME')}>Resume {stageLabels[resumeStage]}</button>}
            {sending && <span role="status">Saving…</span>}
          </div>
          {holdForm && <form onSubmit={submitHold} className="hold-form">
            <label>Hold reason<textarea value={reason} required maxLength={500} rows={3} onChange={event => setReason(event.target.value)} /></label>
            <div className="action-row">
              <button className="button primary" type="submit" disabled={unavailable}>Save hold</button>
              <button className="button" type="button" disabled={sending} onClick={() => setHoldForm(false)}>Cancel</button>
            </div>
          </form>}
        </section>}
        <section className="detail-section" aria-labelledby="history-heading">
          <h3 id="history-heading">Order history</h3>
          <p className="muted time-note">Audit times are actual UTC times. Stage ages use the simulated business date.</p>
          {!data.history.length ? <p>No changes recorded since import.</p> :
            <ol className="timeline">{data.history.map(event => <li key={event.id}>
              <strong>{eventLabels[event.action]} · {stageLabels[event.previousStage]} → {stageLabels[event.nextStage]}</strong>
              <div>{event.operator} · <time dateTime={event.occurredAt}>{auditTime.format(new Date(event.occurredAt))} UTC</time></div>
              {event.reason && <p>{event.reason}</p>}
            </li>)}</ol>}
        </section>
      </>}
    </div>
  </dialog>
}
