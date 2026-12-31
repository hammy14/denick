import { useState, useEffect, useCallback } from 'react'

const THEME_KEY = 'denick_theme'
const MODES = ['system', 'light', 'dark']

function systemPrefersDark() {
  return typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(prefers-color-scheme: dark)').matches
}

function readMode() {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(THEME_KEY) : null
  // Respect a saved choice (light/dark/system). Otherwise default to LIGHT: the
  // admin is a "Focused Light" design and dark mode isn't audited end-to-end yet,
  // so new users land on the known-good theme rather than following the OS into
  // the under-tested dark path. System/dark remain available via the toggle.
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  return 'light'
}

// useTheme supports three modes (#2781): light, dark, and system.
// `mode` is the user's preference; `theme` is the resolved light/dark actually
// applied to <html data-theme>. In system mode we track OS changes live.
export function useTheme() {
  const [mode, setMode] = useState(readMode)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  // Keep systemDark in sync with the OS while in system mode.
  useEffect(() => {
    if (mode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = e => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [mode])

  const theme = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try { localStorage.setItem(THEME_KEY, mode) } catch { /* ignore */ }
  }, [theme, mode])

  // Cycle system → light → dark → system.
  const toggleTheme = useCallback(() => {
    setMode(m => MODES[(MODES.indexOf(m) + 1) % MODES.length])
  }, [])

  return { theme, mode, setMode, toggleTheme }
}
