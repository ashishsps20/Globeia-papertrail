import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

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
