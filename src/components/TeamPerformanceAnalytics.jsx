import { useState } from 'react'

/**
 * Team Performance Analytics Component
 * Task 731: Team Performance Analytics
 * 
 * Features:
 * - Display team metrics and KPIs
 * - Individual and team productivity metrics
 * - Task completion rates
 * - Velocity trends
 * - Performance comparisons
 * - Filter by team member and time period
 */

export default function TeamPerformanceAnalytics({ onClose }) {
  const [selectedTeamMember, setSelectedTeamMember] = useState('all')
  const [timePeriod, setTimePeriod] = useState('month')
  const [sortBy, setSortBy] = useState('productivity')

  const teamMembers = [
    { id: 'all', name: 'All Team Members' },
    { id: 'john', name: 'John Smith' },
    { id: 'sarah', name: 'Sarah Johnson' },
    { id: 'mike', name: 'Mike Davis' },
    { id: 'emily', name: 'Emily Wilson' },
    { id: 'alex', name: 'Alex Brown' },
  ]

  const timePeriods = [
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    { id: 'quarter', label: 'This Quarter' },
    { id: 'year', label: 'This Year' },
  ]

  const teamMetrics = [
    {
      id: 'john',
      name: 'John Smith',
      role: 'Senior Developer',
      avatar: '👨‍💼',
      productivity: 92,
      tasksCompleted: 24,
      tasksOpen: 3,
      completionRate: 89,
      velocity: 45,
      avgCompletionTime: '2.5 days',
      qualityScore: 95,
      collaboration: 88,
    },
    {
      id: 'sarah',
      name: 'Sarah Johnson',
      role: 'Product Manager',
      avatar: '👩‍💼',
      productivity: 88,
      tasksCompleted: 18,
      tasksOpen: 5,
      completionRate: 78,
      velocity: 38,
      avgCompletionTime: '3.2 days',
      qualityScore: 92,
      collaboration: 95,
    },
    {
      id: 'mike',
      name: 'Mike Davis',
      role: 'QA Engineer',
      avatar: '👨‍🔬',
      productivity: 85,
      tasksCompleted: 32,
      tasksOpen: 2,
      completionRate: 94,
      velocity: 52,
      avgCompletionTime: '1.8 days',
      qualityScore: 98,
      collaboration: 82,
    },
    {
      id: 'emily',
      name: 'Emily Wilson',
      role: 'Designer',
      avatar: '👩‍🎨',
      productivity: 90,
      tasksCompleted: 15,
      tasksOpen: 4,
      completionRate: 79,
      velocity: 28,
      avgCompletionTime: '4.1 days',
      qualityScore: 96,
      collaboration: 91,
    },
    {
      id: 'alex',
      name: 'Alex Brown',
      role: 'Junior Developer',
      avatar: '👨‍💻',
      productivity: 78,
      tasksCompleted: 12,
      tasksOpen: 6,
      completionRate: 67,
      velocity: 22,
      avgCompletionTime: '5.3 days',
      qualityScore: 85,
      collaboration: 88,
    },
  ]

  const getDisplayMetrics = () => {
    if (selectedTeamMember === 'all') {
      return teamMetrics
    }
    return teamMetrics.filter(m => m.id === selectedTeamMember)
  }

  const getSortedMetrics = () => {
    const metrics = getDisplayMetrics()
    const sorted = [...metrics]

    switch (sortBy) {
      case 'productivity':
        return sorted.sort((a, b) => b.productivity - a.productivity)
      case 'completion':
        return sorted.sort((a, b) => b.completionRate - a.completionRate)
      case 'velocity':
        return sorted.sort((a, b) => b.velocity - a.velocity)
      case 'quality':
        return sorted.sort((a, b) => b.qualityScore - a.qualityScore)
      default:
        return sorted
    }
  }

  const displayMetrics = getSortedMetrics()

  const getTeamAverages = () => {
    const all = teamMetrics
    return {
      avgProductivity: Math.round(all.reduce((s, m) => s + m.productivity, 0) / all.length),
      avgCompletion: Math.round(all.reduce((s, m) => s + m.completionRate, 0) / all.length),
      avgVelocity: Math.round(all.reduce((s, m) => s + m.velocity, 0) / all.length),
      avgQuality: Math.round(all.reduce((s, m) => s + m.qualityScore, 0) / all.length),
    }
  }

  const teamAverages = getTeamAverages()

  const getMetricColor = (value, max = 100) => {
    const percentage = (value / max) * 100
    if (percentage >= 90) return '#10b981'
    if (percentage >= 75) return '#3b82f6'
    if (percentage >= 60) return '#f59e0b'
    return '#ef4444'
  }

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
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>👥 Team Performance Analytics</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {/* Filters */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          {/* Team Member Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Team Member
            </label>
            <select
              value={selectedTeamMember}
              onChange={(e) => setSelectedTeamMember(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.85rem',
              }}
            >
              {teamMembers.map(member => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </select>
          </div>

          {/* Time Period Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Time Period
            </label>
            <select
              value={timePeriod}
              onChange={(e) => setTimePeriod(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.85rem',
              }}
            >
              {timePeriods.map(period => (
                <option key={period.id} value={period.id}>{period.label}</option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.85rem',
              }}
            >
              <option value="productivity">Productivity</option>
              <option value="completion">Completion Rate</option>
              <option value="velocity">Velocity</option>
              <option value="quality">Quality Score</option>
            </select>
          </div>
        </div>

        {/* Team Averages */}
        {selectedTeamMember === 'all' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                AVG PRODUCTIVITY
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: getMetricColor(teamAverages.avgProductivity) }}>
                {teamAverages.avgProductivity}%
              </div>
            </div>
            <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                AVG COMPLETION RATE
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: getMetricColor(teamAverages.avgCompletion) }}>
                {teamAverages.avgCompletion}%
              </div>
            </div>
            <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                AVG VELOCITY
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: getMetricColor(teamAverages.avgVelocity, 60) }}>
                {teamAverages.avgVelocity} pts
              </div>
            </div>
            <div style={{ padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.5rem' }}>
                AVG QUALITY
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: getMetricColor(teamAverages.avgQuality) }}>
                {teamAverages.avgQuality}%
              </div>
            </div>
          </div>
        )}

        {/* Team Members Performance */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {displayMetrics.map(member => (
            <div key={member.id} style={{
              padding: '1rem',
              border: '1px solid var(--border)',
              borderRadius: 6,
              background: 'var(--gray-50)',
            }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ fontSize: '2rem' }}>{member.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{member.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{member.role}</div>
                </div>
                <div style={{
                  padding: '0.5rem 1rem',
                  background: getMetricColor(member.productivity),
                  color: 'white',
                  borderRadius: 4,
                  fontWeight: 600,
                  fontSize: '0.85rem',
                }}>
                  {member.productivity}% Productivity
                </div>
              </div>

              {/* Metrics Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Tasks Completed
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                    {member.tasksCompleted}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Open Tasks
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                    {member.tasksOpen}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Completion Rate
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: getMetricColor(member.completionRate) }}>
                    {member.completionRate}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Velocity
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: getMetricColor(member.velocity, 60) }}>
                    {member.velocity}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Quality Score
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: getMetricColor(member.qualityScore) }}>
                    {member.qualityScore}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Collaboration
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: getMetricColor(member.collaboration) }}>
                    {member.collaboration}%
                  </div>
                </div>
              </div>

              {/* Additional Info */}
              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Avg Completion Time: <strong>{member.avgCompletionTime}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
