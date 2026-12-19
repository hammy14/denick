/**
 * Crime Heatmap Component
 * 
 * Interactive geographic heatmap visualization of crime data
 * with real-time updates, filtering, and spatial analysis.
 */

import React, { useState, useEffect, useRef } from 'react'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import HeatmapWebSocket from '../../services/heatmapWebSocket'
import './CrimeHeatmap.css'

const API = `${API_BASE}/api/heatmap`

export default function CrimeHeatmap() {
  // State
  const [heatmapData, setHeatmapData] = useState(null)
  const [hotspots, setHotspots] = useState(null)
  const [clusters, setClusters] = useState(null)
  const [density, setDensity] = useState(null)
  const [filters, setFilters] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('heatmap')
  const [selectedFilters, setSelectedFilters] = useState({
    year: null,
    state: null,
    crimeType: null,
  })
  const [mapCenter, setMapCenter] = useState({ lat: 39.8283, lng: -98.5795 }) // US center
  const [mapZoom, setMapZoom] = useState(4)
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [showSearch, setShowSearch] = useState(false)
  const [realTimeEnabled, setRealTimeEnabled] = useState(false)
  const [wsStatus, setWsStatus] = useState('disconnected')

  const mapContainer = useRef(null)
  const map = useRef(null)
  const wsRef = useRef(null)
  const { showToast } = useToast()

  // Initialize map
  useEffect(() => {
    initializeMap()
  }, [])

  // Load data on mount and when filters change
  useEffect(() => {
    loadData()
  }, [selectedFilters])

  // Load available filters
  useEffect(() => {
    loadFilters()
  }, [])

  // Handle real-time updates
  useEffect(() => {
    if (realTimeEnabled) {
      connectWebSocket()
    } else {
      disconnectWebSocket()
    }

    return () => {
      disconnectWebSocket()
    }
  }, [realTimeEnabled])

  /**
   * Initialize map
   */
  function initializeMap() {
    // This would use Leaflet or Mapbox in production
    // For now, we'll create a simple canvas-based visualization
    if (mapContainer.current) {
      mapContainer.current.innerHTML = '<div class="map-placeholder">Map visualization would render here</div>'
    }
  }

  /**
   * Load all heatmap data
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
      const [heatmapRes, hotspotsRes, clustersRes, densityRes] = await Promise.all([
        fetch(`${API}/data${queryString}`),
        fetch(`${API}/hotspots${queryString}`),
        fetch(`${API}/clusters${queryString}`),
        fetch(`${API}/density${queryString}`),
      ])

      if (!heatmapRes.ok) throw new Error('Failed to load heatmap data')
      if (!hotspotsRes.ok) throw new Error('Failed to load hotspots')
      if (!clustersRes.ok) throw new Error('Failed to load clusters')
      if (!densityRes.ok) throw new Error('Failed to load density')

      const [heatmapDataRes, hotspotsDataRes, clustersDataRes, densityDataRes] = await Promise.all([
        heatmapRes.json(),
        hotspotsRes.json(),
        clustersRes.json(),
        densityRes.json(),
      ])

      setHeatmapData(heatmapDataRes.data)
      setHotspots(hotspotsDataRes.data)
      setClusters(clustersDataRes.data)
      setDensity(densityDataRes.data)

      // Update map center if we have data
      if (heatmapDataRes.data?.center) {
        setMapCenter(heatmapDataRes.data.center)
      }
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
   * Connect to WebSocket for real-time updates
   */
  function connectWebSocket() {
    try {
      wsRef.current = new HeatmapWebSocket()

      wsRef.current.on('connect', () => {
        setWsStatus('connected')
        showToast('Real-time updates connected', 'success')
      })

      wsRef.current.on('disconnect', () => {
        setWsStatus('disconnected')
      })

      wsRef.current.on('error', (error) => {
        setWsStatus('error')
        showToast('WebSocket error: ' + error.message, 'error')
      })

      wsRef.current.on('message', (data) => {
        if (data.type === 'heatmap-update') {
          // Update heatmap with new data
          setHeatmapData(prev => ({
            ...prev,
            points: [...(prev?.points || []), ...data.data.points],
            timestamp: new Date().toISOString(),
          }))
        }
      })

      wsRef.current.connect().catch(err => {
        console.error('WebSocket connection failed:', err)
        setWsStatus('error')
      })
    } catch (err) {
      console.error('Error connecting WebSocket:', err)
      setWsStatus('error')
    }
  }

  /**
   * Disconnect WebSocket
   */
  function disconnectWebSocket() {
    if (wsRef.current) {
      wsRef.current.disconnect()
      wsRef.current = null
    }
    setWsStatus('disconnected')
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
   * Search for locations
   */
  async function handleSearch(query) {
    if (query.length < 2) {
      setSearchResults([])
      return
    }

    try {
      const res = await fetch(`${API}/search?q=${encodeURIComponent(query)}`)
      if (!res.ok) throw new Error('Search failed')
      const data = await res.json()
      setSearchResults(data.data || [])
    } catch (err) {
      console.error('Search error:', err)
      showToast('Search failed', 'error')
    }
  }

  /**
   * Get nearby crime data
   */
  async function getNearbyData(lat, lng) {
    try {
      const res = await fetch(`${API}/nearby?lat=${lat}&lng=${lng}&radius=10`)
      if (!res.ok) throw new Error('Failed to get nearby data')
      const data = await res.json()
      setSelectedLocation(data.data)
    } catch (err) {
      console.error('Error getting nearby data:', err)
      showToast('Failed to get nearby data', 'error')
    }
  }

  /**
   * Export heatmap data
   */
  async function handleExport() {
    try {
      const params = new URLSearchParams()
      if (selectedFilters.year) params.append('year', selectedFilters.year)
      if (selectedFilters.state) params.append('state', selectedFilters.state)
      if (selectedFilters.crimeType) params.append('crime_type', selectedFilters.crimeType)

      const queryString = params.toString() ? `?${params.toString()}` : ''
      const url = `${API}/export/geojson${queryString}`

      const link = document.createElement('a')
      link.href = url
      link.download = `heatmap-data-${new Date().toISOString().split('T')[0]}.geojson`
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
   * Render heatmap visualization
   */
  function renderHeatmapVisualization() {
    if (!heatmapData) return <p>No heatmap data available</p>

    return (
      <div className="heatmap-visualization">
        <div ref={mapContainer} className="map-container"></div>

        <div className="heatmap-legend">
          <h4>Intensity Scale</h4>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#0000ff' }}></div>
            <span>Low (0.0 - 0.2)</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#00ff00' }}></div>
            <span>Medium (0.2 - 0.5)</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#ffff00' }}></div>
            <span>High (0.5 - 0.8)</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#ff0000' }}></div>
            <span>Critical (0.8 - 1.0)</span>
          </div>
        </div>

        <div className="heatmap-stats">
          <h4>Statistics</h4>
          <div className="stat-row">
            <span>Points:</span>
            <strong>{heatmapData.stats?.pointCount || 0}</strong>
          </div>
          <div className="stat-row">
            <span>Avg Intensity:</span>
            <strong>{heatmapData.stats?.avgIntensity || 0}</strong>
          </div>
          <div className="stat-row">
            <span>Max Rate:</span>
            <strong>{heatmapData.stats?.maxRate || 0}</strong>
          </div>
        </div>
      </div>
    )
  }

  /**
   * Render hotspots table
   */
  function renderHotspotsTable() {
    if (!hotspots || hotspots.length === 0) return <p>No hotspots data available</p>

    return (
      <table className="data-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Location</th>
            <th>Crime Rate</th>
            <th>Crime Count</th>
            <th>Risk Level</th>
          </tr>
        </thead>
        <tbody>
          {hotspots.slice(0, 50).map((spot, idx) => (
            <tr key={idx} onClick={() => getNearbyData(spot.latitude, spot.longitude)}>
              <td>{spot.rank}</td>
              <td>{spot.location}</td>
              <td>{spot.crimeRate}</td>
              <td>{spot.crimeCount.toLocaleString()}</td>
              <td>
                <span className={`risk-badge risk-${spot.riskLevel.toLowerCase()}`}>
                  {spot.riskLevel}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  /**
   * Render clusters
   */
  function renderClusters() {
    if (!clusters || clusters.length === 0) return <p>No cluster data available</p>

    return (
      <div className="clusters-grid">
        {clusters.map((cluster, idx) => (
          <div key={idx} className="cluster-card">
            <h4>Cluster {cluster.clusterId + 1}</h4>
            <div className="cluster-info">
              <div className="info-row">
                <span>Points:</span>
                <strong>{cluster.points}</strong>
              </div>
              <div className="info-row">
                <span>Avg Crime Rate:</span>
                <strong>{cluster.avgCrimeRate}</strong>
              </div>
              <div className="info-row">
                <span>Max Crime Rate:</span>
                <strong>{cluster.maxCrimeRate}</strong>
              </div>
              <div className="info-row">
                <span>Center:</span>
                <strong>{cluster.center.lat.toFixed(2)}, {cluster.center.lng.toFixed(2)}</strong>
              </div>
            </div>
            <div className="cluster-locations">
              <h5>Top Locations:</h5>
              <ul>
                {cluster.locations.map((loc, i) => (
                  <li key={i}>{loc}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    )
  }

  /**
   * Render density table
   */
  function renderDensityTable() {
    if (!density || density.length === 0) return <p>No density data available</p>

    return (
      <table className="data-table">
        <thead>
          <tr>
            <th>State</th>
            <th>County</th>
            <th>Avg Rate</th>
            <th>Total Crimes</th>
            <th>Density Level</th>
          </tr>
        </thead>
        <tbody>
          {density.slice(0, 50).map((row, idx) => (
            <tr key={idx}>
              <td>{row.state}</td>
              <td>{row.county}</td>
              <td>{row.avgRate}</td>
              <td>{row.totalCrimes.toLocaleString()}</td>
              <td>
                <span className={`density-badge density-${row.densityLevel.toLowerCase().replace(' ', '-')}`}>
                  {row.densityLevel}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  }

  /**
   * Render selected location details
   */
  function renderLocationDetails() {
    if (!selectedLocation) return null

    return (
      <div className="location-details">
        <h3>Nearby Crime Data</h3>
        <div className="location-info">
          <p><strong>Center:</strong> {selectedLocation.center.lat.toFixed(4)}, {selectedLocation.center.lng.toFixed(4)}</p>
          <p><strong>Radius:</strong> {selectedLocation.radius} km</p>
          <p><strong>Locations Found:</strong> {selectedLocation.data.length}</p>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Location</th>
              <th>Crime Rate</th>
              <th>Distance (km)</th>
              <th>Crime Type</th>
            </tr>
          </thead>
          <tbody>
            {selectedLocation.data.map((item, idx) => (
              <tr key={idx}>
                <td>{item.location}</td>
                <td>{item.crimeRate}</td>
                <td>{item.distance}</td>
                <td>{item.crimeType}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  if (loading && !heatmapData) {
    return <div className="heatmap-loading">Loading crime heatmap...</div>
  }

  return (
    <div className="crime-heatmap">
      <div className="heatmap-header">
        <h1>Geographic Crime Heatmap</h1>
        <p>Real-time crime data visualization with spatial analysis</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Filters */}
      <div className="heatmap-filters">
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

        <div className="filter-group">
          <label>Search Location</label>
          <div className="search-box">
            <input
              type="text"
              placeholder="Search by state or county..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value)
                handleSearch(e.target.value)
              }}
              onFocus={() => setShowSearch(true)}
            />
            {showSearch && searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map((result, idx) => (
                  <div
                    key={idx}
                    className="search-result"
                    onClick={() => {
                      getNearbyData(result.latitude, result.longitude)
                      setSearchQuery('')
                      setShowSearch(false)
                    }}
                  >
                    {result.county}, {result.state}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button className="btn-export" onClick={handleExport}>
          📥 Export GeoJSON
        </button>

        <div className="realtime-toggle">
          <label>
            <input
              type="checkbox"
              checked={realTimeEnabled}
              onChange={e => setRealTimeEnabled(e.target.checked)}
            />
            Real-time Updates
          </label>
          <span className={`ws-status ws-${wsStatus}`}>{wsStatus}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="heatmap-tabs">
        <button
          className={`tab ${activeTab === 'heatmap' ? 'active' : ''}`}
          onClick={() => setActiveTab('heatmap')}
        >
          Heatmap
        </button>
        <button
          className={`tab ${activeTab === 'hotspots' ? 'active' : ''}`}
          onClick={() => setActiveTab('hotspots')}
        >
          Hotspots
        </button>
        <button
          className={`tab ${activeTab === 'clusters' ? 'active' : ''}`}
          onClick={() => setActiveTab('clusters')}
        >
          Clusters
        </button>
        <button
          className={`tab ${activeTab === 'density' ? 'active' : ''}`}
          onClick={() => setActiveTab('density')}
        >
          Density
        </button>
      </div>

      {/* Tab Content */}
      <div className="heatmap-content">
        {activeTab === 'heatmap' && renderHeatmapVisualization()}
        {activeTab === 'hotspots' && renderHotspotsTable()}
        {activeTab === 'clusters' && renderClusters()}
        {activeTab === 'density' && renderDensityTable()}
      </div>

      {/* Location Details */}
      {selectedLocation && renderLocationDetails()}
    </div>
  )
}
