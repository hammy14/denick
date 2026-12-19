import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'

const API = `${API_BASE}/api`

export default function FilterSuggestions({ onSuggestionApply }) {
  const [suggestions, setSuggestions] = useState([])
  const [filterHistory, setFilterHistory] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [loading, setLoading] = useState(true)
  const { activeSite } = useSite()

  useEffect(() => {
    loadSuggestionsAndHistory()
  }, [activeSite?.id])

  const loadSuggestionsAndHistory = async () => {
    try {
      // Load filter history from localStorage
      const stored = localStorage.getItem(`filterHistory_${activeSite?.id}`)
      if (stored) {
        const history = JSON.parse(stored)
        setFilterHistory(history)
      }

      // Generate suggestions based on task data
      const tasks = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      const suggestions = generateSuggestions(tasks)
      setSuggestions(suggestions)
    } catch {}
    setLoading(false)
  }

  const generateSuggestions = (tasks) => {
    const suggestions = []

    // Suggestion 1: High Priority Tasks
    const highPriorityCount = tasks.filter(t => t.priority === 'High' || t.priority === 'Critical').length
    if (highPriorityCount > 0) {
      suggestions.push({
        id: 'high-priority',
        title: '🔴 High Priority Tasks',
        description: `${highPriorityCount} tasks need attention`,
        filters: { priority: ['High', 'Critical'], status: [] },
        icon: '🔴'
      })
    }

    // Suggestion 2: In Progress Tasks
    const inProgressCount = tasks.filter(t => t.status === 'In Progress').length
    if (inProgressCount > 0) {
      suggestions.push({
        id: 'in-progress',
        title: '⚙️ In Progress',
        description: `${inProgressCount} tasks currently being worked on`,
        filters: { status: ['In Progress'], priority: [] },
        icon: '⚙️'
      })
    }

    // Suggestion 3: Backlog Tasks
    const backlogCount = tasks.filter(t => t.status === 'Backlog').length
    if (backlogCount > 0) {
      suggestions.push({
        id: 'backlog',
        title: '📋 Backlog',
        description: `${backlogCount} tasks waiting to start`,
        filters: { status: ['Backlog'], priority: [] },
        icon: '📋'
      })
    }

    // Suggestion 4: Large Tasks
    const largeTaskCount = tasks.filter(t => t.shirt_size === 'L' || t.shirt_size === 'XL').length
    if (largeTaskCount > 0) {
      suggestions.push({
        id: 'large-tasks',
        title: '📦 Large Tasks',
        description: `${largeTaskCount} tasks requiring significant effort`,
        filters: { shirtSize: ['L', 'XL'], status: [] },
        icon: '📦'
      })
    }

    // Suggestion 5: Quick Wins (Small, High Priority)
    const quickWins = tasks.filter(t =>
      (t.shirt_size === 'XS' || t.shirt_size === 'S') &&
      (t.priority === 'High' || t.priority === 'Critical') &&
      t.status !== 'Done'
    ).length
    if (quickWins > 0) {
      suggestions.push({
        id: 'quick-wins',
        title: '⚡ Quick Wins',
        description: `${quickWins} small, high-priority tasks`,
        filters: { shirtSize: ['XS', 'S'], priority: ['High', 'Critical'], status: [] },
        icon: '⚡'
      })
    }

    // Suggestion 6: Completed Tasks
    const completedCount = tasks.filter(t => t.status === 'Done').length
    if (completedCount > 0) {
      suggestions.push({
        id: 'completed',
        title: '✅ Completed',
        description: `${completedCount} tasks finished`,
        filters: { status: ['Done'], priority: [] },
        icon: '✅'
      })
    }

    return suggestions
  }

  const applySuggestion = (suggestion) => {
    // Add to filter history
    const newHistory = [{
      id: Date.now(),
      title: suggestion.title,
      filters: suggestion.filters,
      appliedAt: new Date().toISOString()
    }, ...filterHistory].slice(0, 20)

    setFilterHistory(newHistory)
    localStorage.setItem(`filterHistory_${activeSite?.id}`, JSON.stringify(newHistory))

    // Apply the filter
    onSuggestionApply(suggestion.filters)
  }

  const applyHistoryItem = (item) => {
    onSuggestionApply(item.filters)
  }

  const clearHistory = () => {
    setFilterHistory([])
    localStorage.removeItem(`filterHistory_${activeSite?.id}`)
  }

  return (
    <div style={{ marginBottom: 'var(--sp-4)' }}>
      {/* Suggestions Grid */}
      <div style={{ marginBottom: 'var(--sp-3)' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--sp-2)'
        }}>
          <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>
            💡 Filter Suggestions
          </h4>
          <button
            onClick={() => setShowHistory(!showHistory)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--blue)',
              cursor: 'pointer',
              fontSize: '0.8rem',
              fontWeight: 600,
              padding: 0
            }}
          >
            {showHistory ? 'Hide' : 'Show'} History ({filterHistory.length})
          </button>
        </div>

        {/* Suggestions */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 'var(--sp-2)'
        }}>
          {suggestions.map(suggestion => (
            <button
              key={suggestion.id}
              onClick={() => applySuggestion(suggestion)}
              style={{
                padding: 'var(--sp-2)',
                borderRadius: 4,
                border: '1px solid var(--border)',
                background: 'white',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s ease',
                fontSize: '0.85rem'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--gray-50)'
                e.currentTarget.style.borderColor = 'var(--blue)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'white'
                e.currentTarget.style.borderColor = 'var(--border)'
              }}
            >
              <div style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>
                {suggestion.icon}
              </div>
              <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                {suggestion.title}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {suggestion.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Filter History */}
      {showHistory && filterHistory.length > 0 && (
        <div style={{
          padding: 'var(--sp-3)',
          background: 'var(--gray-50)',
          borderRadius: 4,
          border: '1px solid var(--border)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 'var(--sp-2)'
          }}>
            <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>
              🕐 Filter History
            </h4>
            <button
              onClick={clearHistory}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--red)',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: 600,
                padding: 0
              }}
            >
              Clear All
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
            {filterHistory.map(item => (
              <button
                key={item.id}
                onClick={() => applyHistoryItem(item)}
                style={{
                  padding: 'var(--sp-2)',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease',
                  fontSize: '0.85rem'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--blue)'
                  e.currentTarget.style.color = 'white'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'white'
                  e.currentTarget.style.color = 'inherit'
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                  {new Date(item.appliedAt).toLocaleDateString()} {new Date(item.appliedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
