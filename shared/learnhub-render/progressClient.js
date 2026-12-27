// Learn Hub progress client (#2656) — talks to the HOST SITE's own /api/learn
// endpoints (each site stamps its own site_id server-side into the shared,
// per-(owner,site_id,key) store in tex7275_Auth). localStorage is the fast
// cache + guest store; for signed-in users it syncs with the server so progress
// persists per-account across devices. Dependency-free and SSR-safe.
//
// Usage (per site):
//   import { createProgressClient } from './learnhub-render'
//   import { API_BASE } from './config/api'
//   import { authHeaders } from './config/clientAuth'
//   export const learnProgress = createProgressClient({ apiBase: API_BASE, authHeaders })
export function createProgressClient({ apiBase = '', authHeaders = () => ({}), storageKey = 'learn_progress', streakKey = 'learn_streak' } = {}) {
  const hasWin = typeof window !== 'undefined'
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch { return d } }
  const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* quota/SSR */ } }
  const authed = () => { const h = authHeaders() || {}; return !!(h.Authorization || h.authorization) }
  const emit = () => { try { window.dispatchEvent(new Event('learn-progress')) } catch { /* ignore */ } }

  const req = (path, opts = {}) => fetch(`${apiBase}${path}`, {
    ...opts, headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(opts.headers || {}) },
  })

  function getCompleted() { return hasWin ? (read(storageKey, []) || []) : [] }
  function setCompletedLocal(arr) { writeLS(storageKey, [...new Set(arr)]) }
  function isComplete(key) { return new Set(getCompleted()).has(key) }

  function markComplete(key) {
    if (!key) return
    const set = new Set(getCompleted())
    if (!set.has(key)) { set.add(key); setCompletedLocal([...set]); emit() }
    if (authed()) req(`/api/learn/progress/${encodeURIComponent(key)}`, { method: 'POST', body: '{}' }).catch(() => {})
  }
  function unmarkComplete(key) {
    const set = new Set(getCompleted())
    if (set.has(key)) { set.delete(key); setCompletedLocal([...set]); emit() }
    if (authed()) req(`/api/learn/progress/${encodeURIComponent(key)}`, { method: 'DELETE' }).catch(() => {})
  }
  function getStreak() { const s = read(streakKey, null); return s && typeof s.count === 'number' ? s.count : 0 }

  // Pull server progress, union with local-only completions, push those up
  // (migrates guest progress on sign-in), and adopt the server streak.
  async function syncFromServer() {
    if (!authed()) return
    try {
      const [tr, pr] = await Promise.all([
        req('/api/learn/streak/touch', { method: 'POST', body: '{}' }),
        req('/api/learn/progress'),
      ])
      if (pr.ok) {
        const d = await pr.json()
        const server = new Set(Array.isArray(d.completed) ? d.completed : [])
        const local = new Set(getCompleted())
        const localOnly = [...local].filter(k => !server.has(k))
        setCompletedLocal([...server, ...local])
        if (localOnly.length) req('/api/learn/progress/bulk', { method: 'POST', body: JSON.stringify({ keys: localOnly }) }).catch(() => {})
      }
      if (tr.ok) { const t = await tr.json(); if (typeof t.streak === 'number') writeLS(streakKey, { count: t.streak, at: Date.now() }) }
      emit()
    } catch { /* offline / not critical */ }
  }

  return { getCompleted, isComplete, markComplete, unmarkComplete, getStreak, syncFromServer }
}
