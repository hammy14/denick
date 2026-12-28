// Toast + optimistic-UI helpers (#2766) for the kit. Module-level store (no
// provider wiring needed) + a <ToastHost/> mounted once in the layout. Mutating
// actions can apply optimistically and roll back + toast on failure.
import { useState, useEffect } from 'react'

let _id = 0
const _toasts = []
const _subs = new Set()
const emit = () => _subs.forEach(fn => fn([..._toasts]))

export function toast({ tone = 'ok', message, action, timeout = 4000 } = {}) {
  const id = ++_id
  _toasts.push({ id, tone, message, action })
  emit()
  if (timeout) setTimeout(() => dismiss(id), timeout)
  return id
}
export function dismiss(id) {
  const i = _toasts.findIndex(t => t.id === id)
  if (i >= 0) { _toasts.splice(i, 1); emit() }
}

export function useToasts() {
  const [list, setList] = useState([..._toasts])
  useEffect(() => { _subs.add(setList); return () => { _subs.delete(setList) } }, [])
  return list
}

export function ToastHost() {
  const list = useToasts()
  if (!list.length) return null
  return (
    <div aria-live="polite" style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 10000, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 360 }}>
      {list.map(t => (
        <div key={t.id} className={`ui-toast ui-toast--${t.tone === 'error' || t.tone === 'err' ? 'err' : 'ok'}`} role="status">
          <span className="ui-toast__i" aria-hidden="true">{t.tone === 'error' || t.tone === 'err' ? '✕' : '✓'}</span>
          <span>{t.message}</span>
          {t.action && <span className="ui-toast__act" role="button" tabIndex={0}
            onClick={() => { t.action.onClick?.(); dismiss(t.id) }}
            onKeyDown={e => { if (e.key === 'Enter') { t.action.onClick?.(); dismiss(t.id) } }}>{t.action.label}</span>}
        </div>
      ))}
    </div>
  )
}

// Optimistic mutation: apply the local change immediately, run the request, and
// roll back + toast on failure. Returns the request result (or throws).
export async function optimistic({ apply, revert, request, success = 'Saved', error = 'Something went wrong — reverted' }) {
  if (apply) apply()
  try {
    const res = await request()
    toast({ tone: 'ok', message: success })
    return res
  } catch (e) {
    if (revert) revert()
    toast({ tone: 'err', message: error })
    throw e
  }
}
