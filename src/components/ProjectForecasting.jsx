import { useState } from 'react'

/**
 * Project Forecasting & Predictions Component
 * Task 732: Project Forecasting & Predictions
 * 
 * Features:
 * - Predict project completion dates
 * - Show confidence intervals
 * - Display risk factors
 * - Provide timeline adjustment recommendations
 * - Based on historical data and current velocity
 */

export default function ProjectForecasting({ onClose }) {
  const [selectedProject, setSelectedProject] = useState('project1')
  const [forecastMethod, setForecastMethod] = useState('velocity')

  const projects = [
    {
      id: 'project1',
      name: 'Project Tracker Dashboard',
      status: 'In Progress',
      progress: 87,
      totalTasks: 32,
      completedTasks: 28,
      openTasks: 4,
      velocity: 4.2,
      historicalVelocity: [3.8, 4.1, 4.0, 4.3, 4.2],
      dueDate: '2026-06-15',
      startDate: '2026-01-01',
      riskFactors: ['Resource constraints', 'Scope creep', 'Technical debt'],
      confidenceLevel: 85,
    },
    {
      id: 'project2',
      name: 'Mobile App Development',
      status: 'In Progress',
      progress: 65,
      totalTasks: 48,
      completedTasks: 31,
      openTasks: 17,
      velocity: 3.5,
      historicalVelocity: [3.2, 3.4, 3.6, 3.5, 3.4],
      dueDate: '2026-07-30',
      startDate: '2026-02-01',
      riskFactors: ['API integration delays', 'Testing complexity'],
      confidenceLevel: 78,
    },
    {
      id: 'project3',
      name: 'Data Analytics Platform',
      status: 'In Progress',
      progress: 45,
      totalTasks: 60,
      completedTasks: 27,
      openTasks: 33,
      velocity: 2.8,
      historicalVelocity: [2.5, 2.7, 2.9, 2.8, 2.6],
      dueDate: '2026-09-15',
      startDate: '2026-03-01',
      riskFactors: ['Complex algorithms', 'Data quality issues', 'Performance optimization'],
      confidenceLevel: 72,
    },
  ]

  const currentProject = projects.find(p => p.id === selectedProject)

  const calculateForecast = () => {
    if (!currentProject) return null

    const remainingTasks = currentProject.openTasks
    const avgVelocity = currentProject.velocity
    const weeksRemaining = Math.ceil(remainingTasks / avgVelocity)
    const daysRemaining = weeksRemaining * 7

    const today = new Date()
    const forecastDate = new Date(today.getTime() + daysRemaining * 24 * 60 * 60 * 1000)

    const dueDate = new Date(currentProject.dueDate)
    const daysUntilDue = Math.ceil((dueDate - today) / (24 * 60 * 60 * 1000))
    const variance = daysRemaining - daysUntilDue

    return {
      forecastDate,
      daysRemaining,
      weeksRemaining,
      variance,
      daysUntilDue,
      onTrack: variance <= 0,
    }
  }

  const forecast = calculateForecast()

  const getConfidenceColor = (confidence) => {
    if (confidence >= 85) return '#10b981'
    if (confidence >= 75) return '#3b82f6'
    if (confidence >= 65) return '#f59e0b'
    return '#ef4444'
  }

  const getRiskLevel = (riskFactors) => {
    if (riskFactors.length === 0) return { level: 'Low', color: '#10b981' }
    if (riskFactors.length <= 2) return { level: 'Medium', color: '#f59e0b' }
    return { level: 'High', color: '#ef4444' }
  }

  const riskLevel = getRiskLevel(currentProject?.riskFactors || [])

  const getRecommendations = () => {
    if (!forecast || !currentProject) return []

    const recommendations = []

    if (forecast.variance > 7) {
      recommendations.push({
        type: 'warning',
        text: `Project is ${forecast.variance} days behind schedule. Consider increasing team capacity or reducing scope.`,
      })
    }

    if (currentProject.riskFactors.length > 0) {
      recommendations.push({
        type: 'info',
        text: `${currentProject.riskFactors.length} risk factors identified. Mitigation strategies recommended.`,
      })
    }

    if (currentProject.velocity < 3) {
      recommendations.push({
        type: 'warning',
        text: 'Current velocity is below average. Review task complexity and team capacity.',
      })
    }

    if (currentProject.progress < 50 && forecast.daysRemaining > 60) {
      recommendations.push({
        type: 'success',
        text: 'Project has sufficient time buffer. Current pace is sustainable.',
      })
    }

    return recommendations
  }

  const recommendations = getRecommendations()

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
        maxWidth: '1200px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>🔮 Project Forecasting & Predictions</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {/* Filters */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Select Project
            </label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.85rem',
              }}
            >
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Forecast Method
            </label>
            <select
              value={forecastMethod}
              onChange={(e) => setForecastMethod(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.85rem',
              }}
            >
              <option value="velocity">Current Velocity</option>
              <option value="historical">Historical Average</option>
              <option value="optimistic">Optimistic Scenario</option>
              <option value="pessimistic">Pessimistic Scenario</option>
            </select>
          </div>
        </div>

        {currentProject && forecast && (
          <>
            {/* Key Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  FORECAST COMPLETION
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  {forecast.forecastDate.toLocaleDateString()}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {forecast.weeksRemaining} weeks, {forecast.daysRemaining} days
                </div>
              </div>

              <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  DUE DATE
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  {new Date(currentProject.dueDate).toLocaleDateString()}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {forecast.daysUntilDue} days away
                </div>
              </div>

              <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  VARIANCE
                </div>
                <div style={{
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: forecast.onTrack ? '#10b981' : '#ef4444',
                  marginBottom: '0.25rem',
                }}>
                  {forecast.variance > 0 ? '+' : ''}{forecast.variance} days
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {forecast.onTrack ? '✅ On Track' : '⚠️ Behind Schedule'}
                </div>
              </div>

              <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  CONFIDENCE
                </div>
                <div style={{
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: getConfidenceColor(currentProject.confidenceLevel),
                  marginBottom: '0.25rem',
                }}>
                  {currentProject.confidenceLevel}%
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Forecast accuracy
                </div>
              </div>
            </div>

            {/* Progress & Velocity */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              {/* Progress */}
              <div style={{ padding: '1rem', border: '1px solid var(--border)', borderRadius: 6 }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>📊 Project Progress</h3>
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                    <span>Completion</span>
                    <span style={{ fontWeight: 600 }}>{currentProject.progress}%</span>
                  </div>
                  <div style={{ width: '100%', height: 8, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      width: `${currentProject.progress}%`,
                      height: '100%',
                      background: '#3b82f6',
                      borderRadius: 4,
                    }} />
                  </div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <div>{currentProject.completedTasks} of {currentProject.totalTasks} tasks completed</div>
                  <div>{currentProject.openTasks} tasks remaining</div>
                </div>
              </div>

              {/* Velocity */}
              <div style={{ padding: '1rem', border: '1px solid var(--border)', borderRadius: 6 }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>⚡ Velocity Trend</h3>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: '60px', marginBottom: '1rem' }}>
                  {currentProject.historicalVelocity.map((v, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: `${(v / 5) * 100}%`,
                        background: i === currentProject.historicalVelocity.length - 1 ? '#3b82f6' : '#d1d5db',
                        borderRadius: 2,
                      }}
                      title={`Week ${i + 1}: ${v} tasks`}
                    />
                  ))}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <div>Current: <strong>{currentProject.velocity} tasks/week</strong></div>
                  <div>Average: <strong>{(currentProject.historicalVelocity.reduce((a, b) => a + b) / currentProject.historicalVelocity.length).toFixed(1)} tasks/week</strong></div>
                </div>
              </div>
            </div>

            {/* Risk Factors */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              {/* Risk Assessment */}
              <div style={{ padding: '1rem', border: '1px solid var(--border)', borderRadius: 6 }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>⚠️ Risk Assessment</h3>
                <div style={{
                  padding: '0.75rem',
                  background: riskLevel.color,
                  color: 'white',
                  borderRadius: 4,
                  marginBottom: '1rem',
                  fontWeight: 600,
                  textAlign: 'center',
                }}>
                  {riskLevel.level} Risk
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {currentProject.riskFactors.map((factor, i) => (
                    <div key={i} style={{ fontSize: '0.8rem', display: 'flex', gap: '0.5rem' }}>
                      <span>⚠️</span>
                      <span>{factor}</span>
                    </div>
                  ))}
                  {currentProject.riskFactors.length === 0 && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      ✅ No identified risk factors
                    </div>
                  )}
                </div>
              </div>

              {/* Confidence Intervals */}
              <div style={{ padding: '1rem', border: '1px solid var(--border)', borderRadius: 6 }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>📈 Confidence Intervals</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8rem' }}>
                  <div>
                    <div style={{ marginBottom: '0.25rem', fontWeight: 600 }}>Optimistic (90% confidence)</div>
                    <div style={{ color: 'var(--text-muted)' }}>
                      {new Date(forecast.forecastDate.getTime() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <div style={{ marginBottom: '0.25rem', fontWeight: 600 }}>Most Likely (50% confidence)</div>
                    <div style={{ color: 'var(--text-muted)' }}>
                      {forecast.forecastDate.toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <div style={{ marginBottom: '0.25rem', fontWeight: 600 }}>Pessimistic (10% confidence)</div>
                    <div style={{ color: 'var(--text-muted)' }}>
                      {new Date(forecast.forecastDate.getTime() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recommendations */}
            {recommendations.length > 0 && (
              <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>💡 Recommendations</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {recommendations.map((rec, i) => (
                    <div key={i} style={{
                      padding: '0.75rem',
                      background: 'white',
                      border: `1px solid ${rec.type === 'warning' ? '#f59e0b' : rec.type === 'success' ? '#10b981' : '#3b82f6'}`,
                      borderRadius: 4,
                      fontSize: '0.85rem',
                      display: 'flex',
                      gap: '0.5rem',
                    }}>
                      <span>{rec.type === 'warning' ? '⚠️' : rec.type === 'success' ? '✅' : 'ℹ️'}</span>
                      <span>{rec.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
