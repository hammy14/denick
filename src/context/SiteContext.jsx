import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authFetch, useAuth } from './AuthContext'
import { API_BASE } from '../config/api'

const SiteContext = createContext(null)
const SITE_KEY = 'denick_active_site'

// Default capability set so fallback sites still render the standard modules.
const CAPS = soccer => ({ content: true, social: true, seo: true, analytics: true, monitoring: true, soccer })

// Used only when the /api/sites call fails, so the portal still renders.
const FALLBACK_SITES = [
  { id: 1, name: 'CardSparky', icon: '🃏', domain: 'cardsparky.com', capabilities: CAPS(false) },
  { id: 2, name: 'CaseCipher', icon: '🔍', domain: 'casecipher.com', capabilities: CAPS(false) },
  { id: 3, name: 'Denick', icon: '🛡️', domain: 'denick.com', capabilities: CAPS(false) },
  { id: 4, name: 'SoccerBeacon', icon: '⚽', domain: 'soccerbeacon.com', capabilities: CAPS(true) },
  { id: 5, name: 'CardVaultIndex', icon: '🔐', domain: 'cardvaultindex.com', capabilities: CAPS(false) },
  { id: 6, name: 'Dark History America', icon: '📚', domain: 'darkhistoryamerica.com', capabilities: CAPS(false) },
  { id: 9, name: 'CoachEric', icon: '🎯', domain: 'coacheric.net', capabilities: CAPS(false) },
]

function loadCached() {
  try { return JSON.parse(localStorage.getItem(SITE_KEY)) ?? null }
  catch { return null }
}

export function SiteProvider({ children }) {
  const [sites, setSites] = useState([])
  const [activeSite, setActiveSiteRaw] = useState(loadCached)
  const [sitesLoaded, setSitesLoaded] = useState(false)
  const { currentUser } = useAuth()

  const loadSites = useCallback(async () => {
    // Restrict the switcher to the user's granted sites. `allowed_sites` is an
    // array on the login payload; if absent (older session), show all for
    // backward compatibility.
    const allowed = currentUser?.allowed_sites
    const scope = l => Array.isArray(allowed) ? l.filter(s => allowed.includes(s.id)) : l
    const applyScoped = (scoped) => {
      setSites(scoped)
      const cached = loadCached()
      if (scoped.length && (!cached || !scoped.find(s => s.id === cached.id))) setActiveSite(scoped[0])
      else if (cached) { const fresh = scoped.find(s => s.id === cached.id); if (fresh) setActiveSite(fresh) }
      setSitesLoaded(true)
    }
    try {
      const res = await authFetch(`${API_BASE}/api/sites`)
      if (!res.ok) {
        console.error('Sites API returned non-OK status:', res.status)
        applyScoped(scope(FALLBACK_SITES))
        return
      }
      const data = await res.json()
      const list = Array.isArray(data) ? data : []
      applyScoped(scope(list))
    } catch (err) {
      console.error('Failed to load sites:', err)
      applyScoped(scope(FALLBACK_SITES))
    }
  }, [currentUser])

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
