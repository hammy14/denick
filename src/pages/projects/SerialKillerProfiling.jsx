/**
 * Serial Killer Pattern Recognition & Profiling Component
 * 
 * Displays behavioral patterns, victim analysis, geographic patterns,
 * temporal timeline, similarity matrix, case clustering, and risk assessment.
 */

import React, { useState, useEffect } from 'react'
import { API_BASE } from '../../config/api'
import { useToast } from '../../components/Toast'
import './SerialKillerProfiling.css'

const API = `${API_BASE}/api/serial-killer`

export default function SerialKillerProfiling() {
  // State
  const [behavioral, setBehavioral] = useState(null)
  const [victimPatterns, setVictimPatterns] = useState(null)
  const [geographic, setGeographic] = useState(null)
  const [temporal, setTemporal] = useState(null)
  const [profile, setProfile] = useState(null)
  const [riskAssessment, setRiskAssessment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('behavioral')
  const [selectedKillerId, setSelectedKillerId] = useState(null)
  const [similarCases, setSimilarCases] = useState(null)
  const { showToast } = useToast()

  // Load data on mount and when killer changes
  useEffect(() => {
    if (selectedKillerId) {
      loadData()
    }
  }, [selectedKillerId])

  /**
   * Load all analysis data
   */
  async function loadData() {
    if (!selectedKillerId) return

    setLoading(true)
    setError(null)

    try {
      const params = `?killer_id=${selectedKillerId}`

      // Load all data in parallel
      const [behavioralRes, victimRes, geoRes, tempRes, profileRes, riskRes, similarRes] = await Promise.all([
        fetch(`${API}/behavioral${params}`),
        fetch(`${API}/victim${params}`),
        fetch(`${API}/geographic${params}`),
        fetch(`${API}/temporal${params}`),
        fetch(`${API}/profile${params}`),
        fetch(`${API}/risk${params}`),
        fetch(`${API}/clusters${params}&threshold=0.6`),
      ])

      if (!behavioralRes.ok) throw new Error('Failed to load behavioral data')
      if (!victimRes.ok) throw new Error('Failed to load victim data')
      if (!geoRes.ok) throw new Error('Failed to load geographic data')
      if (!tempRes.ok) throw new Error('Failed to load temporal data')
      if (!profileRes.ok) throw new Error('Failed to load profile')
      if (!riskRes.ok) throw new Error('Failed to load risk assessment')
      if (!similarRes.ok) throw new Error('Failed to load similar cases')

      const [behavioralData, victimData, geoData, tempData, profileData, riskData, similarData] = await Promise.all([
        behavioralRes.json(),
        victimRes.json(),
        geoRes.json(),
        tempRes.json(),
        profileRes.json(),
        riskRes.json(),
        similarRes.json(),
      ])

      setBehavioral(behavioralData.data)
      setVictimPatterns(victimData.data)
      setGeographic(geoData.data)
      setTemporal(tempData.data)
      setProfile(profileData.data)
      setRiskAssessment(riskData.data)
      setSimilarCases(similarData.data)
    } catch (err) {
      console.error('Error loading data:', err)
      setError(err.message)
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  if (loading && selectedKillerId) {
    return <div className="profiling-loading">Loading profile...</div>
  }

  if (error) {
    return <div className="profiling-error">Error: {error}</div>
  }

  return (
    <div className="profiling-container">
      <div className="profiling-header">
        <h1>Serial Killer Pattern Recognition & Profiling</h1>
        <p>Behavioral analysis, victim patterns, geographic mapping, and risk assessment</p>
      </div>

      {/* Killer Selection */}
      <div className="killer-selection">
        <label>Select Killer ID:</label>
        <input
          type="number"
          placeholder="Enter killer ID"
          value={selectedKillerId || ''}
          onChange={e => setSelectedKillerId(e.target.value ? parseInt(e.target.value) : null)}
        />
        <button onClick={() => loadData()} className="btn-primary">
          Load Profile
        </button>
      </div>

      {selectedKillerId && (
        <>
          {/* Risk Assessment Banner */}
          {riskAssessment && (
            <div className={`risk-banner risk-${riskAssessment.riskLevel}`}>
              <h2>Risk Assessment: {riskAssessment.riskLevel.toUpperCase()}</h2>
              <p>Risk Score: {(riskAssessment.riskScore * 100).toFixed(1)}/100</p>
              <p>{riskAssessment.assessment}</p>
            </div>
          )}

          {/* Tabs */}
          <div className="profiling-tabs">
            <button
              className={`tab ${activeTab === 'behavioral' ? 'active' : ''}`}
              onClick={() => setActiveTab('behavioral')}
            >
              Behavioral
            </button>
            <button
              className={`tab ${activeTab === 'victim' ? 'active' : ''}`}
              onClick={() => setActiveTab('victim')}
            >
              Victim Analysis
            </button>
            <button
              className={`tab ${activeTab === 'geographic' ? 'active' : ''}`}
              onClick={() => setActiveTab('geographic')}
            >
              Geographic
            </button>
            <button
              className={`tab ${activeTab === 'temporal' ? 'active' : ''}`}
              onClick={() => setActiveTab('temporal')}
            >
              Timeline
            </button>
            <button
              className={`tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Profile
            </button>
            <button
              className={`tab ${activeTab === 'similar' ? 'active' : ''}`}
              onClick={() => setActiveTab('similar')}
            >
              Similar Cases
            </button>
          </div>

          {/* Content */}
          <div className="profiling-content">
            {/* Behavioral Tab */}
            {activeTab === 'behavioral' && behavioral && (
              <div className="behavioral-section">
                <h2>Behavioral Pattern Analysis</h2>
                {behavioral.length > 0 && (
                  <div className="behavioral-grid">
                    {behavioral.map((b, idx) => (
                      <div key={idx} className="behavioral-card">
                        <h3>{b.name}</h3>
                        <div className="behavioral-details">
                          <p><strong>Modus Operandi:</strong> {b.modusOperandi}</p>
                          <p><strong>Victim Selection:</strong> {b.victimSelection}</p>
                          <p><strong>Disposal Method:</strong> {b.disposalMethod}</p>
                          <p><strong>Organized Level:</strong> {b.organizedLevel}/10</p>
                          <p><strong>Sexual Motivation:</strong> {b.sexualMotivation ? 'Yes' : 'No'}</p>
                          <p><strong>Torture Indicators:</strong> {b.tortureIndicators ? 'Yes' : 'No'}</p>
                          <p><strong>Victim Count:</strong> {b.victimCount}</p>
                          <p><strong>Avg Victim Age:</strong> {b.avgVictimAge}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Victim Analysis Tab */}
            {activeTab === 'victim' && victimPatterns && (
              <div className="victim-section">
                <h2>Victim Selection Analysis</h2>
                <div className="victim-stats">
                  <div className="stat-card">
                    <h3>Total Victims</h3>
                    <p className="stat-value">{victimPatterns.statistics.totalVictims}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Average Age</h3>
                    <p className="stat-value">{victimPatterns.statistics.avgAge}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Age Range</h3>
                    <p className="stat-value">
                      {victimPatterns.statistics.ageRange.min}-{victimPatterns.statistics.ageRange.max}
                    </p>
                  </div>
                  <div className="stat-card">
                    <h3>Most Common Gender</h3>
                    <p className="stat-value">{victimPatterns.statistics.mostCommonGender}</p>
                  </div>
                </div>

                <div className="victim-patterns">
                  <h3>Victim Distribution</h3>
                  <div className="patterns-grid">
                    {victimPatterns.patterns && (
                      <>
                        <div className="pattern-card">
                          <h4>Age Groups</h4>
                          <ul>
                            {Object.entries(victimPatterns.patterns.ageGroups || {}).map(([group, count]) => (
                              <li key={group}>
                                {group}: {count}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="pattern-card">
                          <h4>Gender Distribution</h4>
                          <ul>
                            {victimPatterns.patterns.genderDistribution &&
                              victimPatterns.patterns.genderDistribution.map((g, idx) => (
                                <li key={idx}>
                                  {g.value}: {g.count} ({g.percentage}%)
                                </li>
                              ))}
                          </ul>
                        </div>
                        <div className="pattern-card">
                          <h4>Race Distribution</h4>
                          <ul>
                            {victimPatterns.patterns.raceDistribution &&
                              victimPatterns.patterns.raceDistribution.map((r, idx) => (
                                <li key={idx}>
                                  {r.value}: {r.count} ({r.percentage}%)
                                </li>
                              ))}
                          </ul>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="victims-list">
                  <h3>Victims</h3>
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Age</th>
                        <th>Gender</th>
                        <th>Race</th>
                        <th>Location</th>
                        <th>Date Found</th>
                      </tr>
                    </thead>
                    <tbody>
                      {victimPatterns.victims &&
                        victimPatterns.victims.slice(0, 10).map((v, idx) => (
                          <tr key={idx}>
                            <td>{v.name}</td>
                            <td>{v.age}</td>
                            <td>{v.gender}</td>
                            <td>{v.race}</td>
                            <td>{v.location}</td>
                            <td>{new Date(v.dateFound).toLocaleDateString()}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Geographic Tab */}
            {activeTab === 'geographic' && geographic && (
              <div className="geographic-section">
                <h2>Geographic Pattern Analysis</h2>
                <div className="geographic-stats">
                  <div className="stat-card">
                    <h3>Total Locations</h3>
                    <p className="stat-value">{geographic.coverage.totalLocations}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Total Victims</h3>
                    <p className="stat-value">{geographic.coverage.totalVictims}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Avg per Location</h3>
                    <p className="stat-value">{geographic.coverage.avgVictimsPerLocation}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Radius (miles)</h3>
                    <p className="stat-value">{geographic.radius}</p>
                  </div>
                </div>

                <div className="geographic-center">
                  <h3>Geographic Center</h3>
                  <p>
                    Latitude: {geographic.center.latitude}, Longitude: {geographic.center.longitude}
                  </p>
                </div>

                <div className="map-placeholder">
                  <p>Map Visualization</p>
                  <p>Center: ({geographic.center.latitude}, {geographic.center.longitude})</p>
                  <p>Radius: {geographic.radius} miles</p>
                </div>

                <div className="locations-list">
                  <h3>Crime Locations</h3>
                  <table>
                    <thead>
                      <tr>
                        <th>Location</th>
                        <th>Latitude</th>
                        <th>Longitude</th>
                        <th>Victim Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {geographic.locations &&
                        geographic.locations.map((l, idx) => (
                          <tr key={idx}>
                            <td>{l.location}</td>
                            <td>{l.latitude}</td>
                            <td>{l.longitude}</td>
                            <td>{l.victimCount}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Temporal Tab */}
            {activeTab === 'temporal' && temporal && (
              <div className="temporal-section">
                <h2>Temporal Pattern Analysis</h2>
                <div className="temporal-stats">
                  <div className="stat-card">
                    <h3>Active Years</h3>
                    <p className="stat-value">
                      {temporal.activeYears.start}-{temporal.activeYears.end}
                    </p>
                  </div>
                  <div className="stat-card">
                    <h3>Duration</h3>
                    <p className="stat-value">{temporal.activeYears.duration} years</p>
                  </div>
                  <div className="stat-card">
                    <h3>Avg Interval</h3>
                    <p className="stat-value">{temporal.intervals.avgDays} days</p>
                  </div>
                  <div className="stat-card">
                    <h3>Max Interval</h3>
                    <p className="stat-value">{temporal.intervals.maxDays} days</p>
                  </div>
                </div>

                <div className="temporal-timeline">
                  <h3>Timeline</h3>
                  <div className="timeline">
                    {temporal.timeline &&
                      temporal.timeline.slice(0, 10).map((t, idx) => (
                        <div key={idx} className="timeline-item">
                          <div className="timeline-marker"></div>
                          <div className="timeline-content">
                            <p>
                              {t.year}-{String(t.month).padStart(2, '0')}: {t.victimCount} victim(s)
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* Profile Tab */}
            {activeTab === 'profile' && profile && (
              <div className="profile-section">
                <h2>Behavioral Profile Report</h2>
                <div className="profile-grid">
                  <div className="profile-card">
                    <h3>Demographics</h3>
                    <p>Age: {profile.demographics.age}</p>
                    <p>Gender: {profile.demographics.gender}</p>
                    <p>Race: {profile.demographics.race}</p>
                    <p>Birth Place: {profile.demographics.birthPlace}</p>
                  </div>

                  <div className="profile-card">
                    <h3>Behavioral Traits</h3>
                    <p>Organized Level: {profile.behavior.organizedLevel}/10</p>
                    <p>Sexual Motivation: {profile.behavior.sexualMotivation ? 'Yes' : 'No'}</p>
                    <p>Torture Indicators: {profile.behavior.tortureIndicators ? 'Yes' : 'No'}</p>
                  </div>

                  <div className="profile-card">
                    <h3>Victim Profile</h3>
                    <p>Total Victims: {profile.victimProfile.totalVictims}</p>
                    <p>Avg Age: {profile.victimProfile.avgAge}</p>
                    <p>Most Common Gender: {profile.victimProfile.mostCommonGender}</p>
                  </div>

                  <div className="profile-card">
                    <h3>Geographic Profile</h3>
                    <p>Radius: {profile.geographicProfile.radius} miles</p>
                    <p>Total Locations: {profile.geographicProfile.coverage.totalLocations}</p>
                  </div>
                </div>

                <div className="profile-details">
                  <h3>Modus Operandi</h3>
                  <p>{profile.behavior.modusOperandi}</p>

                  <h3>Victim Selection</h3>
                  <p>{profile.behavior.victimSelection}</p>

                  <h3>Disposal Method</h3>
                  <p>{profile.behavior.disposalMethod}</p>
                </div>
              </div>
            )}

            {/* Similar Cases Tab */}
            {activeTab === 'similar' && similarCases && (
              <div className="similar-section">
                <h2>Similar Cases</h2>
                <p>Threshold: {similarCases.threshold}</p>
                <p>Similar Cases Found: {similarCases.count}</p>

                {similarCases.similar && similarCases.similar.length > 0 ? (
                  <div className="similar-grid">
                    {similarCases.similar.map((s, idx) => (
                      <div key={idx} className="similar-card">
                        <h3>
                          {s.killer1.name} ↔ {s.killer2.name}
                        </h3>
                        <p className="similarity-score">
                          Similarity: {(s.score * 100).toFixed(1)}%
                        </p>
                        <div className="similarity-factors">
                          {Object.entries(s.factors).map(([factor, score]) => (
                            <p key={factor}>
                              {factor}: +{score}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>No similar cases found above the threshold.</p>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
