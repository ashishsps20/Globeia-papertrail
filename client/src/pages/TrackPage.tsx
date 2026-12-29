import { ArrowRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { TrackingResponse } from '../../../shared/tracking'
import { api } from '../services/api'
import { formatDate } from '../utils/dates'

export function TrackPage() {
  const [reference, setReference] = useState('')
  const [email, setEmail] = useState('')
  const [result, setResult] = useState<TrackingResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError(null)
    setResult(null)
    try {
      setResult(await api<TrackingResponse>('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, email }),
      }))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Order lookup is temporarily unavailable.')
    } finally {
      setPending(false)
    }
  }

  return <div className="tracking-layout">
    <div className="page-heading"><h1>Track an order</h1></div>
    <p className="muted">Enter your order reference and the email you used to place the order.</p>
    <form method="post" className="surface tracking-form" onSubmit={submit} aria-busy={pending}>
      <label>Order reference
        <input required value={reference} placeholder="e.g. PT-1003" maxLength={100}
          autoComplete="off" onChange={event => setReference(event.target.value)} />
      </label>
      <label>Email address
        <input required type="email" value={email} maxLength={254}
          autoComplete="email" onChange={event => setEmail(event.target.value)} />
      </label>
      <button type="submit" className="button primary" disabled={pending}>
        {pending ? 'Checking…' : 'Check progress'} <ArrowRight size={16} aria-hidden="true" />
      </button>
    </form>
    {error && <p role="alert" className="notice notice-error">{error}</p>}
    <div aria-live="polite">
      {result && <section className="surface tracking-result" aria-labelledby="tracking-result">
        <h2 id="tracking-result">{result.reference} · {result.service}</h2>
        <p>{result.progress}</p>
        <dl className="tracking-steps">
          <div><dt>What happens next</dt><dd>{result.nextStep}</dd></div>
          {result.targetDate && <div><dt>Service target date</dt><dd>{formatDate(result.targetDate)}</dd></div>}
        </dl>
      </section>}
    </div>
  </div>
}
