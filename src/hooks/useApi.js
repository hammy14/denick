import { useState, useEffect, useCallback } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

/**
 * Shared data-fetching hook for authenticated GET endpoints.
 * Standardizes loading / error / retry across data pages (task 2108).
 *
 * @param {string} path - API path (e.g. '/api/monitoring/metrics') or full URL
 * @param {object} opts
 * @param {boolean} opts.auto - fetch on mount (default true)
 * @param {Array} opts.deps - extra deps that trigger a refetch
 * @returns {{ data, loading, error, reload, setData }}
 */
export function useApi(path, { auto = true, deps = [] } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(auto)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const url = path.startsWith('http') ? path : `${API_BASE}${path}`
      const res = await authFetch(url)
      if (!res.ok) {
        // 401 is handled globally by authFetch (session expiry → login).
        throw new Error(res.status === 401 ? 'Your session expired.' : `Request failed (HTTP ${res.status})`)
      }
      const json = await res.json()
      setData(json)
      return json
    } catch (e) {
      setError(e?.message || 'Could not reach the server.')
      return null
    } finally {
      setLoading(false)
    }
  }, [path])

  useEffect(() => {
    // Fetch-on-mount (and when deps change). reload() manages its own
    // loading/error state; this is the intended data-fetch pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (auto) reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, reload, ...deps])

  return { data, loading, error, reload, setData }
}

export default useApi
