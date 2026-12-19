import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'

const API = `${API_BASE}/api`

export default function AdvancedFilters({ onFiltersChange, projectId }) {
  const [filters, setFilters] = useState({
    status: [],
    priority: [],
    type: [],
    shirtSize: [],
    assignee: [],
    dateRange: 'all' // all, today, week, month, custom
  })
  const [assignees, setAssignees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const { activeSite } = useSite()

  useEffect(() => {
    loadAssignees()
  }, [activeSite?.id])

  const loadAssignees = async () => {
    try {
      const data = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      // Extract unique assignees
      const uniqueAssignees = [...new Set(data.map(t => t.assignee).filter(Boolean))]
      setAssignees(uniqueAssignees)
    } catch {}
    setLoading(false)
  }

  const statusOptions = ['Backlog', 'In Progress', 'Blocked', 'Manual', 'In Review', 'Done', 'Cancelled']
  const priorityOptions = ['Low', 'Medium', 'High', 'Critical']
  const typeOptions = ['Bug', 'Feature', 'Enhancement', 'Documentation', 'Refactor']
  const shirtSizeOptions = ['XS', 'S', 'M', 'L', 'XL']

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => {
      const updated = { ...prev }
      if (Array.isArray(updated[filterType])) {
        if (updated[filterType].includes(value)) {
          updated[filterType] = updated[filterType].filter(v => v !== value)
        } else {
          updated[filterType] = [...updated[filterType], value]
        }
      } else {
        updated[filterType] = value
      }
      onFiltersChange(updated)
      return updated
    })
  }

  const clearAllFilters = () => {
    const cleared = {
      status: [],
      priority: [],
      type: [],
      shirtSize: [],
      assignee: [],
      dateRange: 'all'
    }
    setFilters(cleared)
    onFiltersChange(cleared)
  }

  const activeFilterCount = [
    ...filters.status,
    ...filters.priority,
    ...filters.type,
    ...filters.shirtSize,
    ...filters.assignee
  ].length + (filters.dateRange !== 'all' ? 1 : 0)

  return (
    <div style={{ marginBottom: 'var(--sp-4)' }}>
      {/* Filter Toggle Button */}
      <button
        onClick={() => setShowAdvanced(!showAdvanced)}
        style={{
          padding: '0.5rem 1rem',
          borderRadius: 4,
          border: '1px solid var(--border)',
          background: showAdvanced ? 'var(--blue)' : 'white',
          color: showAdvanced ? 'white' : 'var(--text-dark)',
          fontSize: '0.85rem',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          transition: 'all 0.2s ease'
        }}
      >
        🔍 Advanced Filters
        {activeFilterCount > 0 && (
          <span style={{
            background: 'var(--orange)',
            color: 'white',
            padding: '0.1rem 0.4rem',
            borderRadius: 2,
            fontSize: '0.7rem',
            fontWeight: 700
          }}>
            {activeFilterCount}
          </span>
        )}
      </button>

      {/* Advanced Filters Panel */}
      {showAdvanced && (
        <div style={{
          marginTop: 'var(--sp-3)',
          padding: 'var(--sp-3)',
          background: 'var(--gray-50)',
          borderRadius: 4,
          border: '1px solid var(--border)'
        }}>
          {/* Status Filter */}
          <div style={{ marginBottom: 'var(--sp-3)' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Status
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {statusOptions.map(status => (
                <button
                  key={status}
                  onClick={() => handleFilterChange('status', status)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: filters.status.includes(status) ? 'var(--blue)' : 'white',
                    color: filters.status.includes(status) ? 'white' : 'var(--text-muted)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Priority Filter */}
          <div style={{ marginBottom: 'var(--sp-3)' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Priority
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {priorityOptions.map(priority => (
                <button
                  key={priority}
                  onClick={() => handleFilterChange('priority', priority)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: filters.priority.includes(priority) ? 'var(--orange)' : 'white',
                    color: filters.priority.includes(priority) ? 'white' : 'var(--text-muted)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {priority}
                </button>
              ))}
            </div>
          </div>

          {/* Type Filter */}
          <div style={{ marginBottom: 'var(--sp-3)' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Type
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {typeOptions.map(type => (
                <button
                  key={type}
                  onClick={() => handleFilterChange('type', type)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: filters.type.includes(type) ? 'var(--green)' : 'white',
                    color: filters.type.includes(type) ? 'white' : 'var(--text-muted)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Shirt Size Filter */}
          <div style={{ marginBottom: 'var(--sp-3)' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Shirt Size
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {shirtSizeOptions.map(size => (
                <button
                  key={size}
                  onClick={() => handleFilterChange('shirtSize', size)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: filters.shirtSize.includes(size) ? 'var(--purple)' : 'white',
                    color: filters.shirtSize.includes(size) ? 'white' : 'var(--text-muted)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Assignee Filter */}
          {assignees.length > 0 && (
            <div style={{ marginBottom: 'var(--sp-3)' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                Assignee
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {assignees.map(assignee => (
                  <button
                    key={assignee}
                    onClick={() => handleFilterChange('assignee', assignee)}
                    style={{
                      padding: '0.4rem 0.8rem',
                      borderRadius: 4,
                      border: '1px solid var(--border)',
                      background: filters.assignee.includes(assignee) ? 'var(--blue)' : 'white',
                      color: filters.assignee.includes(assignee) ? 'white' : 'var(--text-muted)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {assignee}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Date Range Filter */}
          <div style={{ marginBottom: 'var(--sp-3)' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Date Range
            </label>
            <select
              value={filters.dateRange}
              onChange={(e) => handleFilterChange('dateRange', e.target.value)}
              style={{
                padding: '0.5rem 0.75rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                fontSize: '0.85rem',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>

          {/* Clear Filters Button */}
          {activeFilterCount > 0 && (
            <button
              onClick={clearAllFilters}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: 4,
                border: 'none',
                background: 'var(--red)',
                color: 'white',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              Clear All Filters
            </button>
          )}
        </div>
      )}
    </div>
  )
}
