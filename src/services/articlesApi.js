/**
 * Articles (blog / SEO) API. Articles are a site-scoped content type stored in
 * Denick (tex7275_Content); sites render them server-side for crawlable HTML.
 */
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
const BASE = `${API_BASE}/api`

const articlesApi = {
  getAll: async (siteId) => {
    const r = await authFetch(`${BASE}/articles?site_id=${siteId}`)
    if (!r.ok) throw new Error('Failed to fetch articles')
    return r.json()
  },
  get: async (id) => {
    const r = await authFetch(`${BASE}/articles/${id}`)
    if (!r.ok) throw new Error('Failed to fetch article')
    return r.json()
  },
  create: async (data) => {
    const r = await authFetch(`${BASE}/articles`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    })
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Failed to create article')
    return r.json()
  },
  update: async (id, data) => {
    const r = await authFetch(`${BASE}/articles/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    })
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Failed to update article')
    return r.json()
  },
  remove: async (id) => {
    const r = await authFetch(`${BASE}/articles/${id}`, { method: 'DELETE' })
    if (!r.ok) throw new Error('Failed to delete article')
    return r.json()
  },
}
export default articlesApi
