// Data layer for the Learn Hub render package: fetch CMS content for a site with
// caching + fail-soft so the hub stays fast and never white-screens if Denick is
// briefly unreachable. Stale-while-revalidate: serve the cached payload immediately
// and refresh in the background; on a failed fetch, keep the last-good payload.
const TTL_MS = 10 * 60 * 1000
const memCache = new Map() // key -> { at, data }

const read = (key) => {
  if (memCache.has(key)) return memCache.get(key)
  try { const raw = localStorage.getItem(key); if (raw) return JSON.parse(raw) } catch { /* ignore */ }
  return null
}
const write = (key, entry) => {
  memCache.set(key, entry)
  try { localStorage.setItem(key, JSON.stringify(entry)) } catch { /* quota/SSR — ignore */ }
}

async function fetchJson(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`learn fetch ${res.status}`)
  return res.json()
}

// Returns { data, stale } immediately from cache when available and refreshes in
// the background; otherwise awaits the network. onUpdate(data) fires when a
// background refresh brings newer data.
export async function fetchLearnHub(apiBase, siteId, { onUpdate } = {}) {
  const key = `learnhub:${siteId}`
  const url = `${apiBase}/api/content/learn/${siteId}`
  const cached = read(key)
  const fresh = cached && (Date.now() - cached.at) < TTL_MS

  const revalidate = () => fetchJson(url)
    .then(data => { write(key, { at: Date.now(), data }); if (onUpdate) onUpdate(data); return data })
    .catch(() => null) // fail-soft: keep last-good

  if (cached) { if (!fresh) revalidate(); return { data: cached.data, stale: !fresh } }
  // No cache: await network, fall back to an empty shape on failure.
  const data = await revalidate()
  return { data: data || { siteId, articles: [], paths: [] }, stale: false }
}

export async function fetchLearnArticle(apiBase, siteId, slug) {
  const key = `learnhub:${siteId}:a:${slug}`
  const url = `${apiBase}/api/content/learn/${siteId}/articles/${encodeURIComponent(slug)}`
  try {
    const data = await fetchJson(url)
    write(key, { at: Date.now(), data })
    return data
  } catch {
    const cached = read(key)
    if (cached?.data) return cached.data
    return { error: 'unavailable' }
  }
}

export async function fetchLearnPath(apiBase, siteId, slug) {
  try { return await fetchJson(`${apiBase}/api/content/learn/${siteId}/paths/${encodeURIComponent(slug)}`) }
  catch { return { error: 'unavailable' } }
}
