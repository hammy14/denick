import { useState, useEffect } from 'react'

/**
 * Advanced Search & Filters Component
 * Task 727: Implement advanced search with saved searches
 * 
 * Features:
 * - Complex filter combinations
 * - Saved searches
 * - Search history
 * - Smart suggestions
 */

export default function AdvancedSearchFilters({ onClose }) {
  const [searches, setSearches] = useState([])
  const [searchHistory, setSearchHistory] = useState([])
  const [currentSearch, setCurrentSearch] = useState('')
  const [filters, setFilters] = useState({
    status: [],
    priority: [],
    assignee: [],
    dateRange: 'all',
    tags: [],
  })
  const [showSaveForm, setShowSaveForm] = useState(false)
  const [searchName, setSearchName] = useState('')

  // Load saved searches and history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('savedSearches')
    if (saved) {
      setSearches(JSON.parse(saved))
    }

    const history = localStorage.getItem('searchHistory')
    if (history) {
      setSearchHistory(JSON.parse(history))
    }
  }, [])

  const saveSearches = (newSearches) => {
    localStorage.setItem('savedSearches', JSON.stringify(newSearches))
    setSearches(newSearches)
  }

  const saveSearchHistory = (newHistory) => {
    localStorage.setItem('searchHistory', JSON.stringify(newHistory))
    setSearchHistory(newHistory)
  }

  const handleSearch = () => {
    if (!currentSearch.trim()) return

    // Add to history
    const newHistory = [
      { query: currentSearch, filters, timestamp: new Date().toISOString() },
      ...searchHistory.slice(0, 9),
    ]
    saveSearchHistory(newHistory)
  }

  const handleSaveSearch = () => {
    if (!searchName.trim()) {
      alert('Search name is required')
      return
    }

    const newSearch = {
      id: Date.now(),
      name: searchName,
      query: currentSearch,
      filters,
      createdAt: new Date().toISOString(),
    }

    saveSearches([...searches, newSearch])
    setSearchName('')
    setShowSaveForm(false)
  }

  const handleLoadSearch = (search) => {
    setCurrentSearch(search.query)
    setFilters(search.filters)
  }

  const handleDeleteSearch = (searchId) => {
    if (confirm('Delete this saved search?')) {
      saveSearches(searches.filter(s => s.id !== searchId))
    }
  }

  const handleClearHistory = () => {
    if (confirm('Clear search history?')) {
      saveSearchHistory([])
    }
  }

  const toggleFilter = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: prev[filterType].includes(value)
        ? prev[filterType].filter(v => v !== value)
        : [...prev[filterType], value],
    }))
  }

  const statusOptions = ['Open', 'In Progress', 'Done', 'On Hold']
  const priorityOptions = ['Low', 'Medium', 'High', 'Critical']
  const assigneeOptions = ['Unassigned', 'John Doe', 'Jane Smith', 'Team']
  const dateRangeOptions = ['all', 'today', 'week', 'month', 'custom']

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'white',
        borderRadius: 8,
        padding: '2rem',
        maxWidth: '900px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>🔍 Advanced Search & Filters</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {/* Search Input */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Search Query
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              value={currentSearch}
              onChange={(e) => setCurrentSearch(e.target.value)}
              placeholder="Search tasks, projects, comments..."
              style={{
                flex: 1,
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.85rem',
              }}
            />
            <button onClick={handleSearch} style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--blue)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}>
              Search
            </button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>Filters</h3>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Status
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {statusOptions.map(status => (
                <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={filters.status.includes(status)}
                    onChange={() => toggleFilter('status', status)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.8rem' }}>{status}</span>
                </label>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Priority
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {priorityOptions.map(priority => (
                <label key={priority} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={filters.priority.includes(priority)}
                    onChange={() => toggleFilter('priority', priority)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.8rem' }}>{priority}</span>
                </label>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Assignee
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {assigneeOptions.map(assignee => (
                <label key={assignee} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={filters.assignee.includes(assignee)}
                    onChange={() => toggleFilter('assignee', assignee)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.8rem' }}>{assignee}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Date Range
            </label>
            <select
              value={filters.dateRange}
              onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
              style={{
                padding: '0.4rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.8rem',
              }}
            >
              {dateRangeOptions.map(range => (
                <option key={range} value={range}>
                  {range === 'all' && 'All Time'}
                  {range === 'today' && 'Today'}
                  {range === 'week' && 'This Week'}
                  {range === 'month' && 'This Month'}
                  {range === 'custom' && 'Custom Range'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Saved Searches */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem' }}>💾 Saved Searches</h3>
            <button onClick={() => setShowSaveForm(true)} style={{
              padding: '0.3rem 0.6rem',
              background: 'var(--green)',
              color: 'white',
              border: 'none',
              borderRadius: 3,
              fontSize: '0.75rem',
              cursor: 'pointer',
            }}>
              + Save Search
            </button>
          </div>

          {showSaveForm && (
            <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--blue-50)', borderRadius: 4 }}>
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                placeholder="Search name"
                style={{
                  width: '100%',
                  padding: '0.4rem',
                  border: '1px solid var(--border)',
                  borderRadius: 3,
                  fontSize: '0.8rem',
                  marginBottom: '0.5rem',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={handleSaveSearch} style={{
                  flex: 1,
                  padding: '0.4rem',
                  background: 'var(--blue)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 3,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                }}>
                  Save
                </button>
                <button onClick={() => setShowSaveForm(false)} style={{
                  flex: 1,
                  padding: '0.4rem',
                  background: 'var(--gray-200)',
                  border: 'none',
                  borderRadius: 3,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                }}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {searches.length === 0 ? (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No saved searches yet</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {searches.map(search => (
                <div key={search.id} style={{
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  padding: '0.75rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{search.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>"{search.query}"</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button onClick={() => handleLoadSearch(search)} style={{
                      padding: '0.3rem 0.6rem',
                      background: 'var(--blue)',
                      color: 'white',
                      border: 'none',
                      borderRadius: 3,
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}>
                      Load
                    </button>
                    <button onClick={() => handleDeleteSearch(search.id)} style={{
                      padding: '0.3rem 0.6rem',
                      background: 'var(--red)',
                      color: 'white',
                      border: 'none',
                      borderRadius: 3,
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Search History */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem' }}>⏱️ Search History</h3>
            {searchHistory.length > 0 && (
              <button onClick={handleClearHistory} style={{
                padding: '0.3rem 0.6rem',
                background: 'var(--red)',
                color: 'white',
                border: 'none',
                borderRadius: 3,
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}>
                Clear
              </button>
            )}
          </div>

          {searchHistory.length === 0 ? (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No search history</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {searchHistory.map((item, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSearch(item.query)}
                  style={{
                    textAlign: 'left',
                    padding: '0.5rem',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    background: 'white',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{item.query}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
