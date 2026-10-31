import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authFetch } from './AuthContext'
import { API_BASE } from '../config/api'

const SiteContext = createContext(null)
const SITE_KEY = 'denick_active_site'

// Used only when the /api/sites call fails, so the portal still renders.
const FALLBACK_SITES = [
  { id: 1, name: 'CardSparky', icon: '🃏', domain: 'cardsparky.com' },
  { id: 2, name: 'CaseCipher', icon: '🔍', domain: 'casecipher.com' },
  { id: 3, name: 'Denick', icon: '🛡️', domain: 'denick.com' },
  { id: 4, name: 'SoccerBeacon', icon: '⚽', domain: 'soccerbeacon.com' },
  { id: 5, name: 'CardVaultIndex', icon: '🔐', domain: 'cardvaultindex.com' },
  { id: 6, name: 'Dark History America', icon: '📚', domain: 'darkhistoryamerica.com' },
]
const DENICK_FALLBACK = FALLBACK_SITES.find(s => s.name === 'Denick')

function loadCached() {
  try { return JSON.parse(localStorage.getItem(SITE_KEY)) ?? null }
  catch { return null }
}

export function SiteProvider({ children }) {
  const [sites, setSites] = useState([])
  const [activeSite, setActiveSiteRaw] = useState(loadCached)
  const [sitesLoaded, setSitesLoaded] = useState(false)

  const loadSites = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/sites`)

      if (!res.ok) {
        console.error('Sites API returned non-OK status:', res.status)
        setSites(FALLBACK_SITES)
        setActiveSite(DENICK_FALLBACK)
        setSitesLoaded(true)
        return
      }

      const data = await res.json()
      const list = Array.isArray(data) ? data : []
      setSites(list)
      
      // If nothing cached or cached site gone, pick first
      const cached = loadCached()
      if (list.length && (!cached || !list.find(s => s.id === cached.id))) {
        setActiveSite(list[0])
      } else if (cached) {
        // Refresh cached data with latest from server
        const fresh = list.find(s => s.id === cached.id)
        if (fresh) setActiveSite(fresh)
      }
      setSitesLoaded(true)
    } catch (err) {
      console.error('Failed to load sites:', err)
      setSites(FALLBACK_SITES)
      setActiveSite(DENICK_FALLBACK)
      setSitesLoaded(true)
    }
  }, [])

  // Load sites on mount (only once)
  useEffect(() => {
    if (!sitesLoaded) {
      loadSites()
    }
  }, [sitesLoaded, loadSites])

  function setActiveSite(site) {
    setActiveSiteRaw(site)
    localStorage.setItem(SITE_KEY, JSON.stringify(site))
  }

  return (
    <SiteContext.Provider value={{ sites, activeSite, setActiveSite, loadSites }}>
      {children}
    </SiteContext.Provider>
  )
}

export function useSite() {
  return useContext(SiteContext)
}
