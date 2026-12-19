/**
 * Victim Demographics Analysis Component
 * 
 * Comprehensive analysis tool for victim demographic data
 * with statistical analysis, trends, and comparisons.
 */

import React, { useState, useEffect } from 'react'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import './VictimDemographicsAnalysis.css'

const API = `${API_BASE}/api/demographics`

export default function VictimDemographicsAnalysis() {
  // State
  const [overview, setOverview] = useState(null)
  const [byAge, setByAge] = useState(null)
  const [byGender, setByGender] = useState(null)
  const [byRace, setByRace] = useState(null)
  const [byCrimeType, setByCrimeType] = useState(null)
  const [byState, setByState] = useState(null)
  const [trends, setTrends] = useState(null)
  const [statistics, setStatistics] = useState(null)
  const [filters, setFilters] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [selectedFilters, setSelectedFilters] = useState({
    year: null,
    state: null,
    crimeType: null,
  })
  const [comparisonMode, setComparisonMode] = useState(false)
  const [comparisonGroup1, setComparisonGroup1] = useState(null)
  const [comparisonGroup2, setComparisonGroup2] = useState(null)
  const [comparisonResult, setComparisonResult] = useState(null)
  const [statisticalDimension, setStatisticalDimension] = useState('age')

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
   * Load all demographics data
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
      const [overviewRes, ageRes, genderRes, raceRes, crimeRes, stateRes, trendsRes, statsRes] = await Promise.all([
        fetch(`${API}/overview${queryString}`),
        fetch(`${API}/by-age${queryString}`),
        fetch(`${API}/by-gender${queryString}`),
        fetch(`${API}/by-race${queryString}`),
        fetch(`${API}/by-crime-type${queryString}`),
        fetch(`${API}/by-state${queryString}`),
        fetch(`${API}/trends${queryString}`),
        fetch(`${API}/statistics?dimension=${statisticalDimension}`),
      ])

      if (!overviewRes.ok) throw new Error('Failed to load overview')
      if (!ageRes.ok) throw new Error('Failed to load age data')
      if (!genderRes.ok) throw new Error('Failed to load gender data')
      if (!raceRes.ok) throw new Error('Failed to load race data')
      if (!crimeRes.ok) throw new Error('Failed to load crime type data')
      if (!stateRes.ok) throw new Error('Failed to load state data')
      if (!trendsRes.ok) throw new Error('Failed to load trends')
      if (!statsRes.ok) throw new Error('Failed to load statistics')

      const [overviewData, ageData, genderData, raceData, crimeData, stateData, trendsData, statsData] = await Promise.all([
        overviewRes.json(),
        ageRes.json(),
        genderRes.json(),
        raceRes.json(),
        crimeRes.json(),
        stateRes.json(),
        trendsRes.json(),
        statsRes.json(),
      ])

      setOverview(overviewData.data)
      setByAge(ageData.data)
      setByGender(genderData.data)
      setByRace(raceData.data)
      setByCrimeType(crimeData.data)
      setByState(stateData.data)
      setTrends(trendsData.data)
      setStatistics(statsData.data)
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
   * Compare two demographic groups
   */
  async function handleComparison() {
    if (!comparisonGroup1 || !comparisonGroup2) {
      showToast('Please select two groups to compare', 'error')
      return
    }

    try {
      const res = await fetch(`${API}/compare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group1: comparisonGroup1,
          group2: comparisonGroup2,
          dimension: 'age',
        }),
      })

      if (!res.ok) throw new Error('Comparison failed')
      const data = await res.json()
      setComparisonResult(data.data)
      showToast('Comparison completed', 'success')
    } catch (err) {
      console.error('Error comparing groups:', err)
      showToast('Failed to compare groups', 'error')
    }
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

      const link = document.createElement('a')
      link.href = url
      link.download = `demographics-${new Date().toISOString().split('T')[0]}.csv`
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
          <div className="card-label">Total Victims</div>
          <div className="card-value">{overview.totalVictims.toLocaleString()}</div>
        </div>
        <div className="card">
          <div className="card-label">Average Age</div>
          <div className="card-value">{overview.avgAge}</div>
          <div className="card-unit">years</div>
        </div>
        <div className="card">
          <div className="card-label">Age Range</div>
          <div className="card-value">{overview.minAge} - {overview.maxAge}</div>
        </div>
        <div className="card">
          <div className="card-label">Gender Types</div>
          <div className="card-value">{overview.genderTypes}</div>
        </div>
        <div className="card">
          <div className="card-label">Race Types</div>
          <div className="card-value">{overview.raceTypes}</div>
        </div>
        <div className="card">
          <div className="card-label">Crime Types</div>
          <div className="card-value">{overview.crimeTypes}</div>
        </div>
      </div>
    )
  }

  /**
   * Render age distribution
   */
  function renderAgeDistribution() {
    if (!byAge || byAge.length === 0) return <p>No age data available</p>

    return (
      <div className="distribution-container">
        <h3>Victim Distribution by Age Group</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Age Group</th>
              <th>Count</th>
              <th>Percentage</th>
              <th>Avg Age</th>
            </tr>
          </thead>
          <tbody>
            {byAge.map((item, idx) => (
              <tr key={idx}>
                <td>{item.ageGroup}</td>
                <td>{item.count.toLocaleString()}</td>
                <td>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${item.percentage}%` }}></div>
                    <span className="progress-label">{item.percentage}%</span>
                  </div>
                </td>
                <td>{item.avgAge}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  /**
   * Render gender distribution
   */
  function renderGenderDistribution() {
    if (!byGender || byGender.length === 0) return <p>No gender data available</p>

    return (
      <div className="distribution-container">
        <h3>Victim Distribution by Gender</h3>
        <div className="gender-grid">
          {byGender.map((item, idx) => (
            <div key={idx} className="gender-card">
              <h4>{item.gender}</h4>
              <div className="stat">
                <span className="stat-label">Count</span>
                <span className="stat-value">{item.count.toLocaleString()}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Percentage</span>
                <span className="stat-value">{item.percentage}%</span>
              </div>
              <div className="stat">
                <span className="stat-label">Avg Age</span>
                <span className="stat-value">{item.avgAge}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Age Range</span>
                <span className="stat-value">{item.minAge} - {item.maxAge}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  /**
   * Render race distribution
   */
  function renderRaceDistribution() {
    if (!byRace || byRace.length === 0) return <p>No race data available</p>

    return (
      <div className="distribution-container">
        <h3>Victim Distribution by Race/Ethnicity</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Race/Ethnicity</th>
              <th>Count</th>
              <th>Percentage</th>
              <th>Avg Age</th>
              <th>States</th>
            </tr>
          </thead>
          <tbody>
            {byRace.map((item, idx) => (
              <tr key={idx}>
                <td>{item.race}</td>
                <td>{item.count.toLocaleString()}</td>
                <td>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${item.percentage}%` }}></div>
                    <span className="progress-label">{item.percentage}%</span>
                  </div>
                </td>
                <td>{item.avgAge}</td>
                <td>{item.states}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  /**
   * Render crime type distribution
   */
  function renderCrimeTypeDistribution() {
    if (!byCrimeType || byCrimeType.length === 0) return <p>No crime type data available</p>

    return (
      <div className="distribution-container">
        <h3>Victim Distribution by Crime Type</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Crime Type</th>
              <th>Count</th>
              <th>Percentage</th>
              <th>Avg Age</th>
            </tr>
          </thead>
          <tbody>
            {byCrimeType.slice(0, 20).map((item, idx) => (
              <tr key={idx}>
                <td>{item.crimeType}</td>
                <td>{item.count.toLocaleString()}</td>
                <td>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${item.percentage}%` }}></div>
                    <span className="progress-label">{item.percentage}%</span>
                  </div>
                </td>
                <td>{item.avgAge}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  /**
   * Render statistical analysis
   */
  function renderStatisticalAnalysis() {
    if (!statistics) return <p>No statistical data available</p>

    const stats = statistics.statistics

    return (
      <div className="statistics-container">
        <h3>Statistical Analysis - {statistics.dimension}</h3>
        
        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-label">Count</span>
            <span className="stat-value">{stats.count}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Mean</span>
            <span className="stat-value">{stats.mean}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Median</span>
            <span className="stat-value">{stats.median}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Std Dev</span>
            <span className="stat-value">{stats.stdDev}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Min</span>
            <span className="stat-value">{stats.min}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Max</span>
            <span className="stat-value">{stats.max}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Q1</span>
            <span className="stat-value">{stats.q1}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Q3</span>
            <span className="stat-value">{stats.q3}</span>
          </div>
        </div>

        <div className="frequency-distribution">
          <h4>Frequency Distribution</h4>
          <table className="data-table">
            <thead>
              <tr>
                <th>Bin</th>
                <th>Count</th>
                <th>Percentage</th>
              </tr>
            </thead>
            <tbody>
              {statistics.frequency.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.bin}</td>
                  <td>{item.count}</td>
                  <td>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${item.percentage}%` }}></div>
                      <span className="progress-label">{item.percentage}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  /**
   * Render trends
   */
  function renderTrends() {
    if (!trends || trends.length === 0) return <p>No trend data available</p>

    return (
      <div className="trends-container">
        <h3>Demographic Trends Over Time</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Year</th>
              <th>Count</th>
              <th>Avg Age</th>
              <th>Gender Types</th>
              <th>Race Types</th>
            </tr>
          </thead>
          <tbody>
            {trends.map((item, idx) => (
              <tr key={idx}>
                <td>{item.year}</td>
                <td>{item.count.toLocaleString()}</td>
                <td>{item.avgAge}</td>
                <td>{item.genderTypes}</td>
                <td>{item.raceTypes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  /**
   * Render comparison results
   */
  function renderComparisonResults() {
    if (!comparisonResult) return null

    const comp = comparisonResult.comparison

    return (
      <div className="comparison-results">
        <h3>Comparison: {comparisonResult.group1} vs {comparisonResult.group2}</h3>
        
        <div className="comparison-grid">
          <div className="comparison-section">
            <h4>{comparisonResult.group1}</h4>
            <div className="stat-row">
              <span>Mean:</span>
              <strong>{comp.distribution1.mean}</strong>
            </div>
            <div className="stat-row">
              <span>Std Dev:</span>
              <strong>{comp.distribution1.stdDev}</strong>
            </div>
            <div className="stat-row">
              <span>Count:</span>
              <strong>{comp.distribution1.count}</strong>
            </div>
          </div>

          <div className="comparison-section">
            <h4>{comparisonResult.group2}</h4>
            <div className="stat-row">
              <span>Mean:</span>
              <strong>{comp.distribution2.mean}</strong>
            </div>
            <div className="stat-row">
              <span>Std Dev:</span>
              <strong>{comp.distribution2.stdDev}</strong>
            </div>
            <div className="stat-row">
              <span>Count:</span>
              <strong>{comp.distribution2.count}</strong>
            </div>
          </div>

          <div className="comparison-section">
            <h4>Analysis</h4>
            <div className="stat-row">
              <span>Mean Difference:</span>
              <strong>{comp.meanDifference}</strong>
            </div>
            <div className="stat-row">
              <span>T-Statistic:</span>
              <strong>{comp.tStatistic}</strong>
            </div>
            <div className="stat-row">
              <span>Correlation:</span>
              <strong>{comp.correlation}</strong>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading && !overview) {
    return <div className="demographics-loading">Loading demographics analysis...</div>
  }

  return (
    <div className="victim-demographics-analysis">
      <div className="analysis-header">
        <h1>Victim Demographics Analysis</h1>
        <p>Comprehensive analysis of victim demographic patterns and trends</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Filters */}
      <div className="analysis-filters">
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
      <div className="analysis-tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'age' ? 'active' : ''}`}
          onClick={() => setActiveTab('age')}
        >
          By Age
        </button>
        <button
          className={`tab ${activeTab === 'gender' ? 'active' : ''}`}
          onClick={() => setActiveTab('gender')}
        >
          By Gender
        </button>
        <button
          className={`tab ${activeTab === 'race' ? 'active' : ''}`}
          onClick={() => setActiveTab('race')}
        >
          By Race
        </button>
        <button
          className={`tab ${activeTab === 'crime' ? 'active' : ''}`}
          onClick={() => setActiveTab('crime')}
        >
          By Crime Type
        </button>
        <button
          className={`tab ${activeTab === 'statistics' ? 'active' : ''}`}
          onClick={() => setActiveTab('statistics')}
        >
          Statistics
        </button>
        <button
          className={`tab ${activeTab === 'trends' ? 'active' : ''}`}
          onClick={() => setActiveTab('trends')}
        >
          Trends
        </button>
      </div>

      {/* Tab Content */}
      <div className="analysis-content">
        {activeTab === 'overview' && renderOverviewCards()}
        {activeTab === 'age' && renderAgeDistribution()}
        {activeTab === 'gender' && renderGenderDistribution()}
        {activeTab === 'race' && renderRaceDistribution()}
        {activeTab === 'crime' && renderCrimeTypeDistribution()}
        {activeTab === 'statistics' && renderStatisticalAnalysis()}
        {activeTab === 'trends' && renderTrends()}
      </div>

      {/* Comparison Tool */}
      <div className="comparison-tool">
        <h2>Demographic Comparison Tool</h2>
        <div className="comparison-controls">
          <div className="control-group">
            <label>Group 1</label>
            <select
              value={comparisonGroup1 || ''}
              onChange={e => setComparisonGroup1(e.target.value)}
            >
              <option value="">Select group...</option>
              {byAge?.map(item => (
                <option key={item.ageGroup} value={item.ageGroup}>{item.ageGroup}</option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>Group 2</label>
            <select
              value={comparisonGroup2 || ''}
              onChange={e => setComparisonGroup2(e.target.value)}
            >
              <option value="">Select group...</option>
              {byAge?.map(item => (
                <option key={item.ageGroup} value={item.ageGroup}>{item.ageGroup}</option>
              ))}
            </select>
          </div>

          <button className="btn-compare" onClick={handleComparison}>
            Compare
          </button>
        </div>

        {renderComparisonResults()}
      </div>
    </div>
  )
}
