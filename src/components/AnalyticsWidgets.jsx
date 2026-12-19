import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'
import { useSite } from '../context/SiteContext'
import { siteUrl } from '../utils/siteApi'

const API = `${API_BASE}/api`

// Helper to get health score color
const getHealthColor = (score) => {
  if (score < 30) return '#ef4444'
  if (score < 60) return '#f97316'
  if (score < 80) return '#eab308'
  return '#10b981'
}

// Health Score Widget
export function HealthScoreWidget({ projectId }) {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const { activeSite } = useSite()

  useEffect(() => {
    async function load() {
      try {
        const data = await authFetch(siteUrl('/pt/project-health', activeSite?.id))
          .then(r => r.ok ? r.json() : [])
          .catch(() => [])
        
        if (projectId) {
          const project = data.find(p => p.id === projectId)
          setHealth(project)
        } else {
          setHealth(data)
        }
      } catch {}
      setLoading(false)
    }
    load()
  }, [activeSite?.id, projectId])

  if (loading) return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>Loading health scores...</div>
  if (!health) return null

  if (Array.isArray(health)) {
    // Multiple projects
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
        {health.map(p => (
          <div key={p.id} style={{
            padding: '1rem',
            borderRadius: 8,
            border: '1px solid var(--border)',
            textAlign: 'center'
          }}>
            <div style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: getHealthColor(p.score),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 700,
              fontSize: '1.5rem',
              margin: '0 auto 0.5rem'
            }}>
              {p.score}
            </div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem' }}>{p.name}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {p.progressPct}% done
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Single project
  return (
    <div style={{
      padding: '1.5rem',
      borderRadius: 8,
      border: '1px solid var(--border)',
      textAlign: 'center'
    }}>
      <div style={{
        width: 120,
        height: 120,
        borderRadius: '50%',
        background: getHealthColor(health.score),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 700,
        fontSize: '2rem',
        margin: '0 auto 1rem'
      }}>
        {health.score}
      </div>
      <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.5rem' }}>Project Health</div>
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
        {health.progressPct}% complete · {health.activeTasks} active
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        Velocity: {health.velocityTrend > 0 ? '↑' : '↓'} {Math.abs(health.velocityTrend)}
      </div>
    </div>
  )
}

// Velocity Chart Widget
export function VelocityChartWidget() {
  const [velocity, setVelocity] = useState([])
  const [loading, setLoading] = useState(true)
  const { activeSite } = useSite()

  useEffect(() => {
    async function load() {
      try {
        // Fetch analysis data which includes velocity
        const data = await authFetch(siteUrl('/pt/analysis', activeSite?.id))
          .then(r => r.ok ? r.json() : {})
          .catch(() => ({}))
        
        setVelocity(data.velocity || [])
      } catch {}
      setLoading(false)
    }
    load()
  }, [activeSite?.id])

  if (loading) return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>Loading velocity data...</div>
  if (!velocity || velocity.length === 0) return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>No velocity data available</div>

  const maxVelocity = Math.max(...velocity.map(v => v.cnt), 1)
  const chartHeight = 150

  return (
    <div style={{ padding: '1rem' }}>
      <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '1rem' }}>Velocity Trend (Last 12 Weeks)</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: chartHeight, justifyContent: 'space-around' }}>
        {velocity.map((v, i) => {
          const height = (v.cnt / maxVelocity) * chartHeight
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
              <div style={{
                width: '100%',
                height: height || 2,
                background: 'var(--blue)',
                borderRadius: 2,
                minHeight: 2
              }} />
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.25rem', textAlign: 'center' }}>
                W{v.yw % 100}
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', textAlign: 'center' }}>
        Tasks completed per week
      </div>
    </div>
  )
}

// Task Distribution Charts
export function TaskDistributionWidget() {
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(true)
  const { activeSite } = useSite()

  useEffect(() => {
    async function load() {
      try {
        const data = await authFetch(siteUrl('/pt/analysis', activeSite?.id))
          .then(r => r.ok ? r.json() : {})
          .catch(() => ({}))
        
        setAnalysis(data)
      } catch {}
      setLoading(false)
    }
    load()
  }, [activeSite?.id])

  if (loading) return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>Loading distribution data...</div>
  if (!analysis) return null

  const renderPieChart = (data, title, colors) => {
    if (!data || data.length === 0) return null
    
    const total = data.reduce((sum, item) => sum + item.cnt, 0)
    let currentAngle = 0

    return (
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>{title}</div>
        <svg width="120" height="120" style={{ margin: '0 auto' }}>
          {data.map((item, i) => {
            const sliceAngle = (item.cnt / total) * 360
            const startAngle = currentAngle
            const endAngle = currentAngle + sliceAngle
            const color = colors[i % colors.length]

            const startRad = (startAngle * Math.PI) / 180
            const endRad = (endAngle * Math.PI) / 180
            const x1 = 60 + 50 * Math.cos(startRad)
            const y1 = 60 + 50 * Math.sin(startRad)
            const x2 = 60 + 50 * Math.cos(endRad)
            const y2 = 60 + 50 * Math.sin(endRad)
            const largeArc = sliceAngle > 180 ? 1 : 0

            const path = `M 60 60 L ${x1} ${y1} A 50 50 0 ${largeArc} 1 ${x2} ${y2} Z`

            currentAngle = endAngle
            return <path key={i} d={path} fill={color} stroke="white" strokeWidth="2" />
          })}
        </svg>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          {data.map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
              <span style={{ display: 'inline-block', width: 8, height: 8, background: colors[i % colors.length], borderRadius: 2 }} />
              <span>{item.status || item.type || item.priority || item.shirt_size}: {item.cnt}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const statusColors = ['#3b82f6', '#f97316', '#10b981', '#ef4444', '#8b5cf6']
  const typeColors = ['#3b82f6', '#f97316', '#10b981']
  const priorityColors = ['#6b7280', '#3b82f6', '#f97316', '#ef4444']
  const sizeColors = ['#3b82f6', '#8b5cf6', '#f97316', '#10b981', '#ef4444']

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1.5rem', padding: '1rem' }}>
      {analysis.tasksByStatus && renderPieChart(analysis.tasksByStatus, 'By Status', statusColors)}
      {analysis.tasksByType && renderPieChart(analysis.tasksByType, 'By Type', typeColors)}
      {analysis.tasksByPriority && renderPieChart(analysis.tasksByPriority, 'By Priority', priorityColors)}
      {analysis.tasksByShirt && renderPieChart(analysis.tasksByShirt, 'By Size', sizeColors)}
    </div>
  )
}

// Burndown Chart Widget
export function BurndownChartWidget({ projectId }) {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(false)
  }, [projectId])

  if (loading) return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>Loading burndown data...</div>

  return (
    <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
      <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '1rem' }}>Burndown Chart</div>
      <div style={{ fontSize: '0.8rem' }}>Coming soon - Burndown tracking for active projects</div>
    </div>
  )
}
