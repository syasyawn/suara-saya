import {useCallback, useEffect, useRef, useState} from 'react'
import { API } from '../context/api'

export default function ConnectionStatus() {
  const [state, setState] = useState('Checking')
  const active = useRef(null)
  const [details, setDetails] = useState(false)
  const dismiss = useRef(null)
  const check = useCallback(async (manual = false) => {
    active.current?.abort()
    if (!navigator.onLine) {
      setState('Offline')
      return
    }
    if (manual) setState('Checking')
    const request = new AbortController()
    active.current = request
    let ok = false
    try {
      const response = await fetch(API + '/api/health', {
        cache:'no-store', signal:AbortSignal.any([request.signal, AbortSignal.timeout(4000)])
      })
      ok = response.ok && (await response.json()).status === 'ok'
    } catch { /* Keep the board available while the server is unreachable. */ }
    if (!request.signal.aborted) setState(ok ? 'Online' : 'Offline')
  }, [])

  function explain() {
    check(true)
    setDetails(true)
    clearTimeout(dismiss.current)
    dismiss.current = setTimeout(() => setDetails(false), 3500)
  }

  useEffect(() => {
    const refresh = () => check()
    const events = ['online','offline','focus']
    events.forEach(event => window.addEventListener(event, refresh))
    const timer = setInterval(refresh, 20000)
    refresh()
    return () => {
      events.forEach(event => window.removeEventListener(event, refresh))
      clearInterval(timer)
      clearTimeout(dismiss.current)
      active.current?.abort()
    }
  }, [check])

  return <button type="button" className="board-connection" data-status={state}
    title="Check connection to Suara Saya" onClick={explain}>
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      {state === 'Offline'
        ? <path d="M3 3l18 18M2 8q1-1 3-2m5-1q7-1 12 3M5.5 12q2.5-2 5.5-2m5 1l2.5 1M9 16q3-2 6 0M12 20h.01"/>
        : <path d="M2 8q10-8 20 0M5.5 12q6.5-5 13 0M9 16q3-2 6 0M12 20h.01"/>}
    </svg>
    <span aria-live="polite">{state}</span>
    {details && <span className="connection-detail" role="status">
      {state === 'Checking' ? 'Checking connection…' : state === 'Online'
        ? 'Connected to Suara Saya' : 'Server unavailable. You can still use the board.'}
    </span>}
  </button>
}
