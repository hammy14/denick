/**
 * Comparative Crime Analysis & Benchmarking Component
 * 
 * Displays regional comparison, time period comparison, crime type comparison,
 * benchmark visualization, performance metrics, trend comparison, and reports.
 */

import React, { useState, useEffect } from 'react'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import './ComparativeAnalysis.css'

const API = `${API_BASE}/api/comparative`

export default function ComparativeAnalysis() {
  // State
  const [regions, setRegions] = useState(null)
  const [timePeriods, setTimePeriods] = useState(null)
  const [crimeTypes, setCrimeTypes] = useState(null)
  const [benchmarks, setBenchmarks] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [trends, setTrends] = useState(null)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('regions')
  const [filters, setFilters] = useState({
    regions: '',
    period1: '',
    period2: '',
    crimeTypes: '',
    state: '',
    year: '',
  })
  const { showToast } = useToast()

  /**
   * Load regional comparison
   */
  async function loadRegionalComparison() {
    if (!filters.regions) {
      showToast('Please enter regions (comma-separated)', 'warning')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('regions', filters.regions)
      if (filters.year) params.append('year', filters.year)

      const res = await fetch(`${API}/regions?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load regional comparison')

      const data = await res.json()
      setRegions(data.data)
      setActiveTab('regions')
    } catch (err) {
      console.error('Error:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Load time period comparison
   */
  async function loadTimePeriodComparison() {
    if (!filters.period1 || !filters.period2) {
      showToast('Please enter both periods', 'warning')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('period_1', filters.period1)
      params.append('period_2', filters.period2)
      if (filters.state) params.append('state', filters.state)

      const res = await fetch(`${API}/time-periods?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load time period comparison')

      const data = await res.json()
      setTimePeriods(data.data)
      setActiveTab('timePeriods')
    } catch (err) {
      console.error('Error:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Load crime type comparison
   */
  async function loadCrimeTypeComparison() {
    if (!filters.crimeTypes) {
      showToast('Please enter crime types (comma-separated)', 'warning')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('crime_types', filters.crimeTypes)
      if (filters.state) params.append('state', filters.state)
      if (filters.year) params.append('year', filters.year)

      const res = await fetch(`${API}/crime-types?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load crime type comparison')

      const data = await res.json()
      setCrimeTypes(data.data)
      setActiveTab('crimeTypes')
    } catch (err) {
      console.error('Error:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Load benchmarks
   */
  async function loadBenchmarks() {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (filters.state) params.append('state', filters.state)

      const res = await fetch(`${API}/benchmarks?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load benchmarks')

      const data = await res.json()
      setBenchmarks(data.data)
      setActiveTab('benchmarks')
    } catch (err) {
      console.error('Error:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Load metrics
   */
  async function loadMetrics() {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (filters.state) params.append('state', filters.state)

      const res = await fetch(`${API}/metrics?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load metrics')

      const data = await res.json()
      setMetrics(data.data)
      setActiveTab('metrics')
    } catch (err) {
      console.error('Error:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Load trends
   */
  async function loadTrends() {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('dimension', 'state')
      if (filters.state) params.append('state', filters.state)

      const res = await fetch(`${API}/trends?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load trends')

      const data = await res.json()
      setTrends(data.data)
      setActiveTab('trends')
    } catch (err) {
      console.error('Error:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Load report
   */
  async function loadReport() {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      params.append('report_type', 'detailed')
      if (filters.state) params.append('state', filters.state)

      const res = await fetch(`${API}/report?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load report')

      const data = await res.json()
      setReport(data.data)
      setActiveTab('report')
    } catch (err) {
      console.error('Error:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Export data
   */
  async function handleExport(format = 'csv') {
    try {
      const params = new URLSearchParams()
      params.append('format', format)
      params.append('report_type', 'detailed')

      const res = await fetch(`${API}/export?${params.toString()}`)
      if (!res.ok) throw new Error('Export failed')

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `comparative-analysis.${format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      showToast('Data exported successfully', 'success')
    } catch (err) {
      console.error('Export error:', err)
      showToast(err.message, 'error')
    }
  }

  return (
    <div className="comparative-container">
      <div className="comparative-header">
        <h1>Comparative Crime Analysis & Benchmarking</h1>
        <p>Regional comparison, time period analysis, benchmarking, and statistical testing</p>
      </div>

      {/* Filters */}
      <div className="comparative-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Regions (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g., CA,TX,NY"
              value={filters.regions}
              onChange={e => setFilters({ ...filters, regions: e.target.value })}
            />
            <button onClick={loadRegionalComparison} className="btn-secondary">
              Compare Regions
            </button>
          </div>

          <div className="filter-group">
            <label>Period 1 (Year)</label>
            <input
              type="number"
              placeholder="e.g., 2020"
              value={filters.period1}
              onChange={e => setFilters({ ...filters, period1: e.target.value })}
            />
          </div>

          <div className="filter-group">
            <label>Period 2 (Year)</label>
            <input
              type="number"
              placeholder="e.g., 2021"
              value={filters.period2}
              onChange={e => setFilters({ ...filters, period2: e.target.value })}
            />
            <button onClick={loadTimePeriodComparison} className="btn-secondary">
              Compare Periods
            </button>
          </div>
        </div>

        <div className="filter-row">
          <div className="filter-group">
            <label>Crime Types (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g., Murder,Robbery"
              value={filters.crimeTypes}
              onChange={e => setFilters({ ...filters, crimeTypes: e.target.value })}
            />
            <button onClick={loadCrimeTypeComparison} className="btn-secondary">
              Compare Crime Types
            </button>
          </div>

          <div className="filter-group">
            <label>State</label>
            <input
              type="text"
              placeholder="e.g., CA"
              value={filters.state}
              onChange={e => setFilters({ ...filters, state: e.target.value })}
            />
          </div>

          <div className="filter-group">
            <label>Year</label>
            <input
              type="number"
              placeholder="e.g., 2021"
              value={filters.year}
              onChange={e => setFilters({ ...filters, year: e.target.value })}
            />
          </div>
        </div>

        <div className="filter-actions">
          <button onClick={loadBenchmarks} className="btn-primary">
            Load Benchmarks
          </button>
          <button onClick={loadMetrics} className="btn-primary">
            Load Metrics
          </button>
          <button onClick={loadTrends} className="btn-primary">
            Load Trends
          </button>
          <button onClick={loadReport} className="btn-primary">
            Generate Report
          </button>
          <button onClick={() => handleExport('csv')} className="btn-secondary">
            Export CSV
          </button>
          <button onClick={() => handleExport('json')} className="btn-secondary">
            Export JSON
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="comparative-tabs">
        <button
          className={`tab ${activeTab === 'regions' ? 'active' : ''}`}
          onClick={() => setActiveTab('regions')}
        >
          Regions
        </button>
        <button
          className={`tab ${activeTab === 'timePeriods' ? 'active' : ''}`}
          onClick={() => setActiveTab('timePeriods')}
        >
          Time Periods
        </button>
        <button
          className={`tab ${activeTab === 'crimeTypes' ? 'active' : ''}`}
          onClick={() => setActiveTab('crimeTypes')}
        >
          Crime Types
        </button>
        <button
          className={`tab ${activeTab === 'benchmarks' ? 'active' : ''}`}
          onClick={() => setActiveTab('benchmarks')}
        >
          Benchmarks
        </button>
        <button
          className={`tab ${activeTab === 'metrics' ? 'active' : ''}`}
          onClick={() => setActiveTab('metrics')}
        >
          Metrics
        </button>
        <button
          className={`tab ${activeTab === 'trends' ? 'active' : ''}`}
          onClick={() => setActiveTab('trends')}
        >
          Trends
        </button>
        <button
          className={`tab ${activeTab === 'report' ? 'active' : ''}`}
          onClick={() => setActiveTab('report')}
        >
          Report
        </button>
      </div>

      {/* Content */}
      <div className="comparative-content">
        {loading && <div className="loading">Loading...</div>}

        {error && <div className="error">Error: {error}</div>}

        {/* Regions Tab */}
        {activeTab === 'regions' && regions && (
          <div className="regions-section">
            <h2>Regional Comparison</h2>
            <div className="comparison-grid">
              {regions.comparison &&
                regions.comparison.map((r, idx) => (
                  <div key={idx} className="comparison-card">
                    <h3>{r.region}</h3>
                    <div className="summary">
                      <p>Total Crimes: {r.summary.totalCrimes}</p>
                      <p>Avg Rate: {r.summary.avgRate}</p>
                      <p>Crime Types: {r.summary.crimeTypes}</p>
                      <p>Years: {r.summary.years}</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Time Periods Tab */}
        {activeTab === 'timePeriods' && timePeriods && (
          <div className="time-periods-section">
            <h2>Time Period Comparison</h2>
            <div className="periods-grid">
              <div className="period-card">
                <h3>Period 1: {timePeriods.period1.year}</h3>
                <p>Total Crimes: {timePeriods.period1.summary.totalCrimes}</p>
                <p>Avg Rate: {timePeriods.period1.summary.avgRate}</p>
                <p>Max Rate: {timePeriods.period1.summary.maxRate}</p>
              </div>
              <div className="period-card">
                <h3>Period 2: {timePeriods.period2.year}</h3>
                <p>Total Crimes: {timePeriods.period2.summary.totalCrimes}</p>
                <p>Avg Rate: {timePeriods.period2.summary.avgRate}</p>
                <p>Max Rate: {timePeriods.period2.summary.maxRate}</p>
              </div>
            </div>

            <div className="change-percentage">
              <h3>Overall Change: {timePeriods.changePercentage}%</h3>
            </div>

            <div className="comparison-table">
              <table>
                <thead>
                  <tr>
                    <th>Crime Type</th>
                    <th>State</th>
                    <th>Period 1</th>
                    <th>Period 2</th>
                    <th>Change %</th>
                    <th>Direction</th>
                  </tr>
                </thead>
                <tbody>
                  {timePeriods.comparison &&
                    timePeriods.comparison.slice(0, 10).map((c, idx) => (
                      <tr key={idx}>
                        <td>{c.crimeType}</td>
                        <td>{c.state}</td>
                        <td>{c[timePeriods.period1.year]}</td>
                        <td>{c[timePeriods.period2.year]}</td>
                        <td>{c.change}</td>
                        <td>{c.direction}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Crime Types Tab */}
        {activeTab === 'crimeTypes' && crimeTypes && (
          <div className="crime-types-section">
            <h2>Crime Type Comparison</h2>
            <div className="comparison-grid">
              {crimeTypes.comparison &&
                crimeTypes.comparison.map((c, idx) => (
                  <div key={idx} className="comparison-card">
                    <h3>{c.crimeType}</h3>
                    <div className="summary">
                      <p>Total Crimes: {c.summary.totalCrimes}</p>
                      <p>Avg Rate: {c.summary.avgRate}</p>
                      <p>States: {c.summary.states}</p>
                      <p>Years: {c.summary.years}</p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Benchmarks Tab */}
        {activeTab === 'benchmarks' && benchmarks && (
          <div className="benchmarks-section">
            <h2>Benchmarks</h2>
            <table className="benchmarks-table">
              <thead>
                <tr>
                  <th>Crime Type</th>
                  <th>State</th>
                  <th>Avg Rate</th>
                  <th>Q1</th>
                  <th>Median</th>
                  <th>Q3</th>
                  <th>IQR</th>
                </tr>
              </thead>
              <tbody>
                {benchmarks.benchmarks &&
                  benchmarks.benchmarks.slice(0, 15).map((b, idx) => (
                    <tr key={idx}>
                      <td>{b.crimeType}</td>
                      <td>{b.state}</td>
                      <td>{b.avgRate}</td>
                      <td>{b.q1}</td>
                      <td>{b.median}</td>
                      <td>{b.q3}</td>
                      <td>{b.iqr}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Metrics Tab */}
        {activeTab === 'metrics' && metrics && (
          <div className="metrics-section">
            <h2>Performance Metrics</h2>
            <table className="metrics-table">
              <thead>
                <tr>
                  <th>State</th>
                  <th>Crime Type</th>
                  <th>Year</th>
                  <th>Total Crimes</th>
                  <th>Avg Rate</th>
                  <th>Std Dev</th>
                  <th>Peak Rate</th>
                </tr>
              </thead>
              <tbody>
                {metrics.metrics &&
                  metrics.metrics.slice(0, 15).map((m, idx) => (
                    <tr key={idx}>
                      <td>{m.state}</td>
                      <td>{m.crimeType}</td>
                      <td>{m.year}</td>
                      <td>{m.totalCrimes}</td>
                      <td>{m.avgRate}</td>
                      <td>{m.stdDev}</td>
                      <td>{m.peakRate}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Trends Tab */}
        {activeTab === 'trends' && trends && (
          <div className="trends-section">
            <h2>Trend Analysis</h2>
            <div className="trends-grid">
              {trends.trends &&
                trends.trends.map((t, idx) => (
                  <div key={idx} className="trend-card">
                    <h3>{t.state}</h3>
                    <p>Trend: <strong>{t.trend.trend}</strong></p>
                    <p>Slope: {t.trend.slope}</p>
                    <div className="trend-data">
                      {t.data.slice(0, 5).map((d, i) => (
                        <p key={i}>
                          {d.year}: {d.avgRate}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Report Tab */}
        {activeTab === 'report' && report && (
          <div className="report-section">
            <h2>Analysis Report</h2>
            <div className="report-info">
              <p>Type: {report.type}</p>
              <p>Generated: {new Date(report.generatedAt).toLocaleString()}</p>
            </div>

            {report.overview && (
              <div className="report-overview">
                <h3>Overview</h3>
                <div className="overview-grid">
                  <div className="overview-item">
                    <p>Total Records: {report.overview.total_records}</p>
                  </div>
                  <div className="overview-item">
                    <p>States: {report.overview.states}</p>
                  </div>
                  <div className="overview-item">
                    <p>Crime Types: {report.overview.crime_types}</p>
                  </div>
                  <div className="overview-item">
                    <p>Years: {report.overview.years}</p>
                  </div>
                  <div className="overview-item">
                    <p>Avg Rate: {report.overview.avg_rate}</p>
                  </div>
                  <div className="overview-item">
                    <p>Max Rate: {report.overview.max_rate}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
