import { createContext, useContext, useState } from 'react'
import { API_BASE } from '../config/api'

const AuthContext = createContext(null)
const SESSION_KEY = 'cs_session'
const API = `${API_BASE}/api/auth`

function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)) ?? null }
  catch { return null }
}

// Read a non-httpOnly cookie (used for the CSRF double-submit token).
function readCookie(name) {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return m ? decodeURIComponent(m[1]) : null
}

// Authenticated fetch. Auth travels via the httpOnly cookie (credentials:
// 'include'); no JWT is stored in localStorage (XSS-safe). State-changing
// requests include the CSRF token from the readable companion cookie.
export function authFetch(url, options = {}) {
  const headers = { ...(options.headers ?? {}) }
  const method = (options.method ?? 'GET').toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = readCookie('denick_csrf')
    if (csrf) headers['X-CSRF-Token'] = csrf
  }
  return fetch(url, { ...options, headers, credentials: 'include' }).then(res => {
    // If the session expired, drop local state and return to login.
    if (res.status === 401 && localStorage.getItem(SESSION_KEY)) {
      localStorage.removeItem(SESSION_KEY)
      window.location.reload()
    }
    return res
  })
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(loadSession)
  const [users, setUsers] = useState([])

  // Persist only the (non-sensitive) user profile for immediate render on
  // reload. The auth token lives solely in the httpOnly cookie.
  function saveSession(user) {
    const { token: _t, csrfToken: _c, ...profile } = user
    setCurrentUser(profile)
    localStorage.setItem(SESSION_KEY, JSON.stringify(profile))
  }

  async function login(email, password) {
    try {
      const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) return { error: data.error }
      saveSession(data)
      return { success: true }
    } catch {
      return { error: 'Cannot connect to server' }
    }
  }

  function logout() {
    // Clear the server-side httpOnly cookie (best-effort), then local state.
    authFetch(`${API}/logout`, { method: 'POST' }).catch(() => {})
    setCurrentUser(null)
    localStorage.removeItem(SESSION_KEY)
  }

  async function loadUsers() {
    try {
      const res = await authFetch(`${API}/users`)
      const data = await res.json()
      setUsers(data)
      return data
    } catch { return [] }
  }

  async function addUser(user) {
    await authFetch(`${API}/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(user) })
    await loadUsers()
  }

  async function updateUser(id, changes) {
    await authFetch(`${API}/users/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes) })
    if (currentUser?.id === id) {
      saveSession({ ...currentUser, ...changes })
    }
    await loadUsers()
  }

  async function removeUser(id) {
    await authFetch(`${API}/users/${id}`, { method: 'DELETE' })
    await loadUsers()
  }

  return (
    <AuthContext.Provider value={{ currentUser, users, login, logout, loadUsers, addUser, updateUser, removeUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
