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
  // Default to following the OS; migrate legacy explicit light/dark values as-is.
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
  return 'system'
}

// useTheme supports three modes (#2781): light, dark, and system (default).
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
