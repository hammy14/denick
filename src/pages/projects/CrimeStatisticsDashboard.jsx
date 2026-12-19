/**
 * Crime Statistics Dashboard
 * 
 * Displays comprehensive crime statistics from federal APIs
 * with filtering, visualization, and export capabilities.
 */

import React, { useState, useEffect } from 'react'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import './CrimeStatisticsDashboard.css'

const API = `${API_BASE}/api/crime-stats`

export default function CrimeStatisticsDashboard() {
  // State
  const [overview, setOverview] = useState(null)
  const [trends, setTrends] = useState(null)
  const [byState, setByState] = useState(null)
  const [byType, setByType] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [filters, setFilters] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [selectedFilters, setSelectedFilters] = useState({
    year: null,
    state: null,
    crimeType: null,
  })
  const { showToast } = useToast()

  // Load data on mount and when filters change
  useEffect(() => {
    loadData()
  }, [selectedFilters])

  // Load available filters
  useEffect(() => {
    loadFilters()
  }, [])

  /**
   * Load all dashboard data
   */
  async function loadData() {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (selectedFilters.year) params.append('year', selectedFilters.year)
      if (selectedFilters.state) params.append('state', selectedFilters.state)
      if (selectedFilters.crimeType) params.append('crime_type', selectedFilters.crimeType)

      const queryString = params.toString() ? `?${params.toString()}` : ''

      // Load all data in parallel
      const [overviewRes, trendsRes, stateRes, typeRes, comparisonRes] = await Promise.all([
        fetch(`${API}/overview${queryString}`),
        fetch(`${API}/trends${queryString}`),
        fetch(`${API}/by-state${queryString}`),
        fetch(`${API}/by-type${queryString}`),
        fetch(`${API}/comparison${queryString}`),
      ])

      if (!overviewRes.ok) throw new Error('Failed to load overview')
      if (!trendsRes.ok) throw new Error('Failed to load trends')
      if (!stateRes.ok) throw new Error('Failed to load state data')
      if (!typeRes.ok) throw new Error('Failed to load type data')
      if (!comparisonRes.ok) throw new Error('Failed to load comparison')

      const [overviewData, trendsData, stateData, typeData, comparisonData] = await Promise.all([
        overviewRes.json(),
        trendsRes.json(),
        stateRes.json(),
        typeRes.json(),
        comparisonRes.json(),
      ])

      setOverview(overviewData.data)
      setTrends(trendsData.data)
      setByState(stateData.data)
      setByType(typeData.data)
      setComparison(comparisonData.data)
    } catch (err) {
      console.error('Error loading data:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Load available filters
   */
  async function loadFilters() {
    try {
      const res = await fetch(`${API}/filters`)
      if (!res.ok) throw new Error('Failed to load filters')
      const data = await res.json()
      setFilters(data.data)
    } catch (err) {
      console.error('Error loading filters:', err)
    }
  }

  /**
   * Handle filter change
   */
  function handleFilterChange(filterName, value) {
    setSelectedFilters(prev => ({
      ...prev,
      [filterName]: value || null,
    }))
  }

  /**
   * Export data to CSV
   */
  async function handleExport() {
    try {
      const params = new URLSearchParams()
      if (selectedFilters.year) params.append('year', selectedFilters.year)
      if (selectedFilters.state) params.append('state', selectedFilters.state)
      if (selectedFilters.crimeType) params.append('crime_type', selectedFilters.crimeType)

      const queryString = params.toString() ? `?${params.toString()}` : ''
      const url = `${API}/export${queryString}`

      // Trigger download
      const link = document.createElement('a')
      link.href = url
      link.download = `crime-statistics-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      showToast('Data exported successfully', 'success')
    } catch (err) {
      console.error('Error exporting data:', err)
      showToast('Failed to export data', 'error')
    }
  }

  /**
   * Render overview cards
   */
  function renderOverviewCards() {
    if (!overview) return null

    return (
      <div className="overview-cards">
        <div className="card">
          <div className="card-label">Total Crimes</div>
          <div className="card-value">{overview.totalCrimes.toLocaleString()}</div>
        </div>
        <div className="card">
          <div className="card-label">Average Rate</div>
          <div className="card-value">{overview.avgRate}</div>
          <div className="card-unit">per 100,000</div>
        </div>
        <div className="card">
          <div className="card-label">States Covered</div>
          <div className="card-value">{overview.statesCovered}</div>
        </div>
        <div className="card">
          <div className="card-label">Crime Types</div>
          <div className="card-value">{overview.crimeTypes}</div>
        </div>
        <div className="card">
          <div className="card-label">Data Range</div>
          <div className="card-value">{overview.earliestYear} - {overview.latestYear}</div>
        </div>
      </div>
    )
  }

  /**
   * Render trends table
   */
  function renderTrendsTable() {
    if (!trends || trends.length === 0) return <p>No trend data available</p>

    return (
      <div className="trends-container">
        {trends.map(series => (
          <div key={series.crimeType} className="trend-series">
            <h3>{series.crimeType}</h3>
            <table>
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Count</th>
                  <th>Avg Rate</th>
                </tr>
              </thead>
              <tbody>
                {series.data.map((row, idx) => (
                  <tr key={idx}>
                    <td>{row.year}</td>
                    <td>{row.count.toLocaleString()}</td>
                    <td>{row.avgRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    )
  }

  /**
   * Render state comparison table
   */
  function renderStateTable() {
    if (!byState || byState.length === 0) return <p>No state data available</p>

    return (
      <table className="data-table">
        <thead>
          <tr>
            <th>State</th>
            <th>Total Crimes</th>
            <th>Avg Rate</th>
            <th>Max Rate</th>
            <th>Crime Types</th>
          </tr>
        </thead>
        <tbody>
          {byState.map((state, idx) => (
            <tr key={idx}>
              <td>{state.state}</td>
              <td>{state.totalCrimes.toLocaleString()}</td>
              <td>{state.avgRate}</td>
              <td>{state.maxRate}</td>
              <td>{state.crimeTypes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  /**
   * Render crime type table
   */
  function renderTypeTable() {
    if (!byType || byType.length === 0) return <p>No crime type data available</p>

    return (
      <table className="data-table">
        <thead>
          <tr>
            <th>Crime Type</th>
            <th>Total Crimes</th>
            <th>Avg Rate</th>
            <th>Max Rate</th>
            <th>States</th>
          </tr>
        </thead>
        <tbody>
          {byType.map((type, idx) => (
            <tr key={idx}>
              <td>{type.crimeType}</td>
              <td>{type.totalCrimes.toLocaleString()}</td>
              <td>{type.avgRate}</td>
              <td>{type.maxRate}</td>
              <td>{type.states}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  /**
   * Render comparison section
   */
  function renderComparison() {
    if (!comparison) return null

    return (
      <div className="comparison-container">
        <div className="comparison-section">
          <h3>General Crime Statistics</h3>
          <div className="comparison-stats">
            <div className="stat">
              <div className="stat-label">Average Rate</div>
              <div className="stat-value">{comparison.generalCrime.avgRate}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Total Records</div>
              <div className="stat-value">{comparison.generalCrime.totalRecords.toLocaleString()}</div>
            </div>
          </div>
        </div>

        <div className="comparison-section">
          <h3>Serial Killer Data</h3>
          <div className="comparison-stats">
            <div className="stat">
              <div className="stat-label">Total Victims</div>
              <div className="stat-value">{comparison.serialKillers.totalVictims.toLocaleString()}</div>
            </div>
            <div className="stat">
              <div className="stat-label">Avg Victim Age</div>
              <div className="stat-value">{comparison.serialKillers.avgVictimAge}</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading && !overview) {
    return <div className="dashboard-loading">Loading crime statistics...</div>
  }

  return (
    <div className="crime-statistics-dashboard">
      <div className="dashboard-header">
        <h1>Crime Statistics Dashboard</h1>
        <p>Federal crime statistics from BJS and api.data.gov</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Filters */}
      <div className="dashboard-filters">
        <div className="filter-group">
          <label>Year</label>
          <select
            value={selectedFilters.year || ''}
            onChange={e => handleFilterChange('year', e.target.value)}
          >
            <option value="">All Years</option>
            {filters?.years?.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>State</label>
          <select
            value={selectedFilters.state || ''}
            onChange={e => handleFilterChange('state', e.target.value)}
          >
            <option value="">All States</option>
            {filters?.states?.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Crime Type</label>
          <select
            value={selectedFilters.crimeType || ''}
            onChange={e => handleFilterChange('crimeType', e.target.value)}
          >
            <option value="">All Types</option>
            {filters?.crimeTypes?.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <button className="btn-export" onClick={handleExport}>
          📥 Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="dashboard-tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'trends' ? 'active' : ''}`}
          onClick={() => setActiveTab('trends')}
        >
          Trends
        </button>
        <button
          className={`tab ${activeTab === 'states' ? 'active' : ''}`}
          onClick={() => setActiveTab('states')}
        >
          By State
        </button>
        <button
          className={`tab ${activeTab === 'types' ? 'active' : ''}`}
          onClick={() => setActiveTab('types')}
        >
          By Type
        </button>
        <button
          className={`tab ${activeTab === 'comparison' ? 'active' : ''}`}
          onClick={() => setActiveTab('comparison')}
        >
          Comparison
        </button>
      </div>

      {/* Tab Content */}
      <div className="dashboard-content">
        {activeTab === 'overview' && renderOverviewCards()}
        {activeTab === 'trends' && renderTrendsTable()}
        {activeTab === 'states' && renderStateTable()}
        {activeTab === 'types' && renderTypeTable()}
        {activeTab === 'comparison' && renderComparison()}
      </div>
    </div>
  )
}
