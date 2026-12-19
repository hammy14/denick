/**
 * Crime Prediction & Trend Analysis Component
 * 
 * Displays crime trend forecasts with confidence bands, anomaly detection,
 * seasonal decomposition, model comparison, and export functionality.
 */

import React, { useState, useEffect } from 'react'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import './CrimePredictionAnalysis.css'

const API = `${API_BASE}/api/crime-prediction`

export default function CrimePredictionAnalysis() {
  // State
  const [forecast, setForecast] = useState(null)
  const [anomalies, setAnomalies] = useState(null)
  const [seasonality, setSeasonality] = useState(null)
  const [trends, setTrends] = useState(null)
  const [models, setModels] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('forecast')
  const [selectedFilters, setSelectedFilters] = useState({
    state: null,
    crimeType: null,
  })
  const [confidence, setConfidence] = useState(0.95)
  const { showToast } = useToast()

  // Load data on mount and when filters change
  useEffect(() => {
    loadData()
  }, [selectedFilters])

  /**
   * Load all analysis data
   */
  async function loadData() {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      if (selectedFilters.state) params.append('state', selectedFilters.state)
      if (selectedFilters.crimeType) params.append('crime_type', selectedFilters.crimeType)

      const queryString = params.toString() ? `?${params.toString()}` : ''

      // Load all data in parallel
      const [forecastRes, anomaliesRes, seasonalityRes, trendsRes, modelsRes] = await Promise.all([
        fetch(`${API}/forecast${queryString}`),
        fetch(`${API}/anomalies${queryString}`),
        fetch(`${API}/seasonality${queryString}`),
        fetch(`${API}/trends${queryString}`),
        fetch(`${API}/models`),
      ])

      if (!forecastRes.ok) throw new Error('Failed to load forecast')
      if (!anomaliesRes.ok) throw new Error('Failed to load anomalies')
      if (!seasonalityRes.ok) throw new Error('Failed to load seasonality')
      if (!trendsRes.ok) throw new Error('Failed to load trends')
      if (!modelsRes.ok) throw new Error('Failed to load models')

      const [forecastData, anomaliesData, seasonalityData, trendsData, modelsData] = await Promise.all([
        forecastRes.json(),
        anomaliesRes.json(),
        seasonalityRes.json(),
        trendsRes.json(),
        modelsRes.json(),
      ])

      setForecast(forecastData.data)
      setAnomalies(anomaliesData.data)
      setSeasonality(seasonalityData.data)
      setTrends(trendsData.data)
      setModels(modelsData.data)
    } catch (err) {
      console.error('Error loading data:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Handle filter changes
   */
  function handleFilterChange(key, value) {
    setSelectedFilters(prev => ({
      ...prev,
      [key]: value || null,
    }))
  }

  /**
   * Export forecast data
   */
  async function handleExport(format = 'csv') {
    try {
      const params = new URLSearchParams()
      if (selectedFilters.state) params.append('state', selectedFilters.state)
      if (selectedFilters.crimeType) params.append('crime_type', selectedFilters.crimeType)
      params.append('format', format)

      const res = await fetch(`${API}/export?${params.toString()}`)
      if (!res.ok) throw new Error('Export failed')

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `crime-forecast.${format}`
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

  /**
   * Train new model
   */
  async function handleTrainModel() {
    try {
      const res = await fetch(`${API}/train`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelType: 'exponential-smoothing',
          filters: selectedFilters,
        }),
      })

      if (!res.ok) throw new Error('Model training failed')

      const data = await res.json()
      showToast('Model training initiated', 'success')
      loadData()
    } catch (err) {
      console.error('Training error:', err)
      showToast(err.message, 'error')
    }
  }

  if (loading) {
    return <div className="crime-prediction-loading">Loading analysis...</div>
  }

  if (error) {
    return <div className="crime-prediction-error">Error: {error}</div>
  }

  return (
    <div className="crime-prediction-container">
      <div className="crime-prediction-header">
        <h1>Crime Prediction & Trend Analysis</h1>
        <p>Time-series forecasting, anomaly detection, and seasonal analysis</p>
      </div>

      {/* Filters */}
      <div className="crime-prediction-filters">
        <div className="filter-group">
          <label>State</label>
          <input
            type="text"
            placeholder="Enter state"
            value={selectedFilters.state || ''}
            onChange={e => handleFilterChange('state', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Crime Type</label>
          <input
            type="text"
            placeholder="Enter crime type"
            value={selectedFilters.crimeType || ''}
            onChange={e => handleFilterChange('crimeType', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Confidence Level</label>
          <select value={confidence} onChange={e => setConfidence(parseFloat(e.target.value))}>
            <option value={0.9}>90%</option>
            <option value={0.95}>95%</option>
            <option value={0.99}>99%</option>
          </select>
        </div>

        <div className="filter-actions">
          <button onClick={() => loadData()} className="btn-primary">
            Refresh
          </button>
          <button onClick={() => handleExport('csv')} className="btn-secondary">
            Export CSV
          </button>
          <button onClick={() => handleExport('json')} className="btn-secondary">
            Export JSON
          </button>
          <button onClick={handleTrainModel} className="btn-secondary">
            Train Model
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="crime-prediction-tabs">
        <button
          className={`tab ${activeTab === 'forecast' ? 'active' : ''}`}
          onClick={() => setActiveTab('forecast')}
        >
          Forecast
        </button>
        <button
          className={`tab ${activeTab === 'anomalies' ? 'active' : ''}`}
          onClick={() => setActiveTab('anomalies')}
        >
          Anomalies
        </button>
        <button
          className={`tab ${activeTab === 'seasonality' ? 'active' : ''}`}
          onClick={() => setActiveTab('seasonality')}
        >
          Seasonality
        </button>
        <button
          className={`tab ${activeTab === 'trends' ? 'active' : ''}`}
          onClick={() => setActiveTab('trends')}
        >
          Trends
        </button>
        <button
          className={`tab ${activeTab === 'models' ? 'active' : ''}`}
          onClick={() => setActiveTab('models')}
        >
          Models
        </button>
      </div>

      {/* Content */}
      <div className="crime-prediction-content">
        {/* Forecast Tab */}
        {activeTab === 'forecast' && forecast && (
          <div className="forecast-section">
            <h2>Crime Trend Forecast</h2>
            <div className="forecast-info">
              <p>Model Type: {forecast.modelType}</p>
              <p>Confidence: {(forecast.confidence * 100).toFixed(0)}%</p>
              <p>Generated: {new Date(forecast.generatedAt).toLocaleDateString()}</p>
            </div>

            <div className="forecast-chart">
              <div className="chart-placeholder">
                <p>Forecast Chart Visualization</p>
                <div className="forecast-data">
                  {forecast.forecast && forecast.forecast.slice(0, 5).map((f, idx) => (
                    <div key={idx} className="forecast-item">
                      <span>Period {f.period}: {f.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {forecast.trend && (
              <div className="forecast-trend">
                <h3>Trend Analysis</h3>
                <div className="trend-info">
                  <p>Direction: <strong>{forecast.trend.direction}</strong></p>
                  <p>Change: <strong>{forecast.trend.percentChange}%</strong></p>
                  <p>From: {forecast.trend.firstValue} → To: {forecast.trend.lastValue}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Anomalies Tab */}
        {activeTab === 'anomalies' && anomalies && (
          <div className="anomalies-section">
            <h2>Anomaly Detection</h2>
            <div className="anomalies-stats">
              <div className="stat-card">
                <h3>Anomalies Found</h3>
                <p className="stat-value">{anomalies.count}</p>
              </div>
              <div className="stat-card">
                <h3>Percentage</h3>
                <p className="stat-value">{anomalies.percentage}%</p>
              </div>
              <div className="stat-card">
                <h3>Mean</h3>
                <p className="stat-value">{anomalies.statistics.mean}</p>
              </div>
              <div className="stat-card">
                <h3>Std Dev</h3>
                <p className="stat-value">{anomalies.statistics.stdDev}</p>
              </div>
            </div>

            <div className="anomalies-list">
              <h3>Top Anomalies</h3>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Crime Type</th>
                    <th>Rate</th>
                    <th>Z-Score</th>
                    <th>Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.anomalies && anomalies.anomalies.slice(0, 10).map((a, idx) => (
                    <tr key={idx}>
                      <td>{a.id}</td>
                      <td>{a.crime_type}</td>
                      <td>{a.rate}</td>
                      <td>{a.zScore.toFixed(2)}</td>
                      <td>{a.severity.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Seasonality Tab */}
        {activeTab === 'seasonality' && seasonality && (
          <div className="seasonality-section">
            <h2>Seasonal Decomposition</h2>
            <div className="seasonality-strength">
              <p>Seasonality Strength: <strong>{seasonality.seasonalityStrength}</strong></p>
            </div>

            <div className="seasonality-grid">
              <div className="seasonality-card">
                <h3>Peak Seasons</h3>
                <ul>
                  {seasonality.peakSeasons && seasonality.peakSeasons.map((s, idx) => (
                    <li key={idx}>
                      Month {s.month}: {s.seasonalIndex} ({s.avgRate})
                    </li>
                  ))}
                </ul>
              </div>

              <div className="seasonality-card">
                <h3>Low Seasons</h3>
                <ul>
                  {seasonality.lowSeasons && seasonality.lowSeasons.map((s, idx) => (
                    <li key={idx}>
                      Month {s.month}: {s.seasonalIndex} ({s.avgRate})
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="seasonality-chart">
              <h3>Seasonal Indices</h3>
              <div className="chart-placeholder">
                <p>Seasonal Pattern Visualization</p>
              </div>
            </div>
          </div>
        )}

        {/* Trends Tab */}
        {activeTab === 'trends' && trends && (
          <div className="trends-section">
            <h2>Trend Strength Analysis</h2>
            <div className="trends-stats">
              <div className="stat-card">
                <h3>Trend</h3>
                <p className="stat-value">{trends.trend}</p>
              </div>
              <div className="stat-card">
                <h3>Slope</h3>
                <p className="stat-value">{trends.slope}</p>
              </div>
              <div className="stat-card">
                <h3>R-Squared</h3>
                <p className="stat-value">{trends.rSquared}</p>
              </div>
              <div className="stat-card">
                <h3>Strength</h3>
                <p className="stat-value">{trends.strength}</p>
              </div>
            </div>

            <div className="trends-details">
              <p>Year Range: {trends.yearRange}</p>
              <p>Data Points: {trends.dataPoints}</p>
              <p>Intercept: {trends.intercept}</p>
            </div>
          </div>
        )}

        {/* Models Tab */}
        {activeTab === 'models' && models && (
          <div className="models-section">
            <h2>Prediction Models</h2>
            <table className="models-table">
              <thead>
                <tr>
                  <th>Model ID</th>
                  <th>Type</th>
                  <th>Accuracy</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1 Score</th>
                  <th>RMSE</th>
                  <th>MAE</th>
                </tr>
              </thead>
              <tbody>
                {models.map((m, idx) => (
                  <tr key={idx}>
                    <td>{m.id}</td>
                    <td>{m.modelType}</td>
                    <td>{m.accuracy}</td>
                    <td>{m.precision}</td>
                    <td>{m.recall}</td>
                    <td>{m.f1Score}</td>
                    <td>{m.rmse}</td>
                    <td>{m.mae}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
