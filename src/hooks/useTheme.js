import { useState, useEffect } from 'react'

const THEME_KEY = 'denick_theme'

export function useTheme() {
  const [theme, setThemeRaw] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved) return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  function toggleTheme() {
    setThemeRaw(t => t === 'dark' ? 'light' : 'dark')
  }

  return { theme, toggleTheme }
}
