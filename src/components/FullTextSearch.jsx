import { useState, useEffect, useRef } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'

const API = `${API_BASE}/api`

export default function FullTextSearch({ onSearchResults, placeholder = 'Search tasks...' }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [results, setResults] = useState([])
  const [showResults, setShowResults] = useState(false)
  const [loading, setLoading] = useState(false)
  const [searchHistory, setSearchHistory] = useState([])
  const searchRef = useRef(null)
  const { activeSite } = useSite()

  useEffect(() => {
    // Load search history from localStorage
    const stored = localStorage.getItem(`searchHistory_${activeSite?.id}`)
    if (stored) {
      setSearchHistory(JSON.parse(stored))
    }
  }, [activeSite?.id])

  useEffect(() => {
    // Close results when clicking outside
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowResults(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const performSearch = async (query) => {
    if (!query.trim()) {
      setResults([])
      return
    }

    setLoading(true)
    try {
      const tasks = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      // Full-text search across multiple fields
      const searchLower = query.toLowerCase()
      const filtered = tasks.filter(task => {
        const searchableText = `
          ${task.id}
          ${task.title}
          ${task.description || ''}
          ${task.status}
          ${task.priority}
          ${task.type}
          ${task.assignee || ''}
        `.toLowerCase()

        return searchableText.includes(searchLower)
      })

      // Score results by relevance
      const scored = filtered.map(task => {
        let score = 0
        const searchLower = query.toLowerCase()

        // Exact ID match
        if (task.id.toString() === query) score += 100
        // Title match
        if (task.title.toLowerCase().includes(searchLower)) score += 50
        // Description match
        if (task.description?.toLowerCase().includes(searchLower)) score += 25
        // Other fields
        if (task.status.toLowerCase().includes(searchLower)) score += 10
        if (task.priority.toLowerCase().includes(searchLower)) score += 10

        return { ...task, relevanceScore: score }
      })

      // Sort by relevance
      const sorted = scored.sort((a, b) => b.relevanceScore - a.relevanceScore)
      setResults(sorted.slice(0, 10)) // Limit to 10 results

      // Add to search history
      if (!searchHistory.includes(query)) {
        const updated = [query, ...searchHistory].slice(0, 10)
        setSearchHistory(updated)
        localStorage.setItem(`searchHistory_${activeSite?.id}`, JSON.stringify(updated))
      }
    } catch {}
    setLoading(false)
  }

  const handleSearch = (e) => {
    const value = e.target.value
    setSearchTerm(value)
    performSearch(value)
    setShowResults(true)
  }

  const handleResultClick = (task) => {
    onSearchResults([task])
    setShowResults(false)
    setSearchTerm('')
  }

  const handleHistoryClick = (term) => {
    setSearchTerm(term)
    performSearch(term)
  }

  const clearHistory = () => {
    setSearchHistory([])
    localStorage.removeItem(`searchHistory_${activeSite?.id}`)
  }

  return (
    <div style={{ position: 'relative', marginBottom: 'var(--sp-4)' }} ref={searchRef}>
      {/* Search Input */}
      <div style={{ position: 'relative' }}>
        <input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={handleSearch}
          onFocus={() => setShowResults(true)}
          style={{
            width: '100%',
            padding: '0.75rem 2.5rem 0.75rem 0.75rem',
            borderRadius: 4,
            border: '1px solid var(--border)',
            fontSize: '0.95rem',
            fontFamily: 'inherit',
            boxSizing: 'border-box',
            transition: 'all 0.2s ease'
          }}
        />
        <span style={{
          position: 'absolute',
          right: '0.75rem',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--text-muted)',
          fontSize: '1rem'
        }}>
          {loading ? '⏳' : '🔍'}
        </span>
      </div>

      {/* Results Dropdown */}
      {showResults && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: '0.5rem',
          background: 'white',
          borderRadius: 4,
          border: '1px solid var(--border)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          zIndex: 100,
          maxHeight: 400,
          overflowY: 'auto'
        }}>
          {/* Search Results */}
          {searchTerm && results.length > 0 && (
            <div>
              <div style={{
                padding: 'var(--sp-2) var(--sp-3)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                borderBottom: '1px solid var(--border)'
              }}>
                Search Results ({results.length})
              </div>
              {results.map(task => (
                <button
                  key={task.id}
                  onClick={() => handleResultClick(task)}
                  style={{
                    width: '100%',
                    padding: 'var(--sp-2) var(--sp-3)',
                    border: 'none',
                    background: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--border)',
                    transition: 'background 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'var(--gray-50)'}
                  onMouseLeave={(e) => e.target.style.background = 'none'}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                      #{task.id} {task.title}
                    </div>
                    <span style={{
                      background: 'var(--blue)',
                      color: 'white',
                      padding: '0.2rem 0.4rem',
                      borderRadius: 2,
                      fontSize: '0.7rem',
                      fontWeight: 600
                    }}>
                      {task.priority}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {task.status} · {task.type}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Search History */}
          {!searchTerm && searchHistory.length > 0 && (
            <div>
              <div style={{
                padding: 'var(--sp-2) var(--sp-3)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>Recent Searches</span>
                <button
                  onClick={clearHistory}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--red)',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    padding: 0
                  }}
                >
                  Clear
                </button>
              </div>
              {searchHistory.map((term, idx) => (
                <button
                  key={idx}
                  onClick={() => handleHistoryClick(term)}
                  style={{
                    width: '100%',
                    padding: 'var(--sp-2) var(--sp-3)',
                    border: 'none',
                    background: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--border)',
                    fontSize: '0.85rem',
                    color: 'var(--text-muted)',
                    transition: 'background 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.target.style.background = 'var(--gray-50)'}
                  onMouseLeave={(e) => e.target.style.background = 'none'}
                >
                  🕐 {term}
                </button>
              ))}
            </div>
          )}

          {/* No Results */}
          {searchTerm && results.length === 0 && !loading && (
            <div style={{
              padding: 'var(--sp-3)',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.85rem'
            }}>
              No tasks found matching "{searchTerm}"
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div style={{
              padding: 'var(--sp-3)',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.85rem'
            }}>
              Searching...
            </div>
          )}
        </div>
      )}
    </div>
  )
}
