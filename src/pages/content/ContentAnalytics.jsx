import { useState, useEffect } from 'react'
import { announcementsApi, tipsApi, auditLogApi } from '../../services/contentManagementApi'

function fcur(n) { return '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
function fnum(n) { return Number(n ?? 0).toLocaleString() }

export default function ContentAnalytics() {
  const [announcements, setAnnouncements] = useState([])
  const [tips, setTips] = useState([])
  const [auditLog, setAuditLog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [timeRange, setTimeRange] = useState('all') // 'all', '7d', '30d', '90d'

  useEffect(() => {
    loadAnalytics()
  }, [timeRange])

  async function loadAnalytics() {
    try {
      setLoading(true)
      setError(null)

      const [announcementsData, tipsData, auditData] = await Promise.all([
        announcementsApi.getAll({ includeDeleted: false }),
        tipsApi.getAll({ includeDeleted: false }),
        auditLogApi.getAll({ limit: 1000 })
      ])

      setAnnouncements(announcementsData || [])
      setTips(tipsData || [])
      setAuditLog(auditData || [])
    } catch (err) {
      console.error('Failed to load analytics:', err)
      setError('Failed to load analytics. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function getDateRange() {
    const now = new Date()
    const start = new Date()
    
    switch (timeRange) {
      case '7d':
        start.setDate(now.getDate() - 7)
        break
      case '30d':
        start.setDate(now.getDate() - 30)
        break
      case '90d':
        start.setDate(now.getDate() - 90)
        break
      default:
        return null
    }
    return start
  }

  function filterByDateRange(items, dateField) {
    const range = getDateRange()
    if (!range) return items
    return items.filter(item => {
      const date = new Date(item[dateField])
      return date >= range
    })
  }

  // Calculate statistics
  const filteredAnnouncements = filterByDateRange(announcements, 'created_at')
  const filteredTips = filterByDateRange(tips, 'created_at')
  const filteredAuditLog = filterByDateRange(auditLog, 'created_at')

  const announcementStats = {
    total: filteredAnnouncements.length,
    pinned: filteredAnnouncements.filter(a => a.is_pinned).length,
    byPriority: {
      low: filteredAnnouncements.filter(a => a.priority === 'Low').length,
      normal: filteredAnnouncements.filter(a => a.priority === 'Normal').length,
      high: filteredAnnouncements.filter(a => a.priority === 'High').length,
      critical: filteredAnnouncements.filter(a => a.priority === 'Critical').length
    },
    byAudience: {
      all: filteredAnnouncements.filter(a => a.target_audience === 'All').length,
      admin: filteredAnnouncements.filter(a => a.target_audience === 'Admin').length,
      user: filteredAnnouncements.filter(a => a.target_audience === 'User').length,
      guest: filteredAnnouncements.filter(a => a.target_audience === 'Guest').length
    }
  }

  const tipStats = {
    total: filteredTips.length,
    featured: filteredTips.filter(t => t.is_featured).length,
    byCategory: {},
    byDifficulty: {
      beginner: filteredTips.filter(t => t.difficulty === 'Beginner').length,
      intermediate: filteredTips.filter(t => t.difficulty === 'Intermediate').length,
      advanced: filteredTips.filter(t => t.difficulty === 'Advanced').length
    }
  }

  // Count by category
  filteredTips.forEach(tip => {
    const cat = tip.category || 'General'
    tipStats.byCategory[cat] = (tipStats.byCategory[cat] || 0) + 1
  })

  // Activity stats
  const activityStats = {
    created: filteredAuditLog.filter(a => a.action.includes('created')).length,
    updated: filteredAuditLog.filter(a => a.action.includes('updated')).length,
    deleted: filteredAuditLog.filter(a => a.action.includes('deleted')).length,
    restored: filteredAuditLog.filter(a => a.action.includes('restored')).length
  }

  // Most active creators
  const creatorMap = {}
  filteredAuditLog.forEach(log => {
    if (log.changed_by) {
      creatorMap[log.changed_by] = (creatorMap[log.changed_by] || 0) + 1
    }
  })
  const topCreators = Object.entries(creatorMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  // Recent activity
  const recentActivity = filteredAuditLog.slice(0, 10)

  const KpiCard = ({ label, value, accent = 'var(--blue)', subtext = '' }) => (
    <div style={{
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      padding: '1rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    }}>
      <div style={{
        width: '4px',
        height: '60px',
        background: accent,
        borderRadius: '2px'
      }} />
      <div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>
          {label}
        </div>
        <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text)' }}>
          {value}
        </div>
        {subtext && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            {subtext}
          </div>
        )}
      </div>
    </div>
  )

  if (loading) return <div className="opp-empty">⏳ Loading analytics...</div>
  if (error) return <div className="opp-error">⚠️ {error}</div>

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>📊 Content Analytics Dashboard</h3>
        <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
          {['all', '7d', '30d', '90d'].map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              style={{
                padding: '0.4rem 0.8rem',
                background: timeRange === range ? 'var(--brand)' : 'var(--card)',
                color: timeRange === range ? 'white' : 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
                transition: 'all 0.2s'
              }}
            >
              {range === 'all' ? 'All Time' : range}
            </button>
          ))}
        </div>
      </div>

      {/* Overview KPIs */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
        <h4 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700 }}>📈 Overview</h4>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '1rem'
        }}>
          <KpiCard label="Total Announcements" value={fnum(announcementStats.total)} accent="var(--blue)" />
          <KpiCard label="Pinned Announcements" value={fnum(announcementStats.pinned)} accent="var(--orange)" />
          <KpiCard label="Total Tips" value={fnum(tipStats.total)} accent="var(--green)" />
          <KpiCard label="Featured Tips" value={fnum(tipStats.featured)} accent="var(--purple)" />
        </div>
      </div>

      {/* Announcements Breakdown */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
        <h4 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700 }}>📢 Announcements Breakdown</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {/* By Priority */}
          <div style={{ background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
            <h5 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem' }}>By Priority</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {Object.entries(announcementStats.byPriority).map(([priority, count]) => (
                <div key={priority} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', textTransform: 'capitalize' }}>{priority}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: '100px',
                      height: '6px',
                      background: 'var(--gray-200)',
                      borderRadius: '3px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${announcementStats.total > 0 ? (count / announcementStats.total) * 100 : 0}%`,
                        height: '100%',
                        background: priority === 'critical' ? 'var(--red)' : priority === 'high' ? 'var(--orange)' : 'var(--blue)',
                        transition: 'width 0.3s'
                      }} />
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, minWidth: '30px', textAlign: 'right' }}>{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* By Audience */}
          <div style={{ background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
            <h5 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem' }}>By Audience</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {Object.entries(announcementStats.byAudience).map(([audience, count]) => (
                <div key={audience} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', textTransform: 'capitalize' }}>{audience}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: '100px',
                      height: '6px',
                      background: 'var(--gray-200)',
                      borderRadius: '3px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${announcementStats.total > 0 ? (count / announcementStats.total) * 100 : 0}%`,
                        height: '100%',
                        background: 'var(--green)',
                        transition: 'width 0.3s'
                      }} />
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, minWidth: '30px', textAlign: 'right' }}>{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tips Breakdown */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
        <h4 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700 }}>💡 Tips Breakdown</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {/* By Category */}
          <div style={{ background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
            <h5 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem' }}>By Category</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {Object.entries(tipStats.byCategory).map(([category, count]) => (
                <div key={category} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem' }}>{category}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: '100px',
                      height: '6px',
                      background: 'var(--gray-200)',
                      borderRadius: '3px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${tipStats.total > 0 ? (count / tipStats.total) * 100 : 0}%`,
                        height: '100%',
                        background: 'var(--purple)',
                        transition: 'width 0.3s'
                      }} />
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, minWidth: '30px', textAlign: 'right' }}>{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* By Difficulty */}
          <div style={{ background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
            <h5 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem' }}>By Difficulty</h5>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {Object.entries(tipStats.byDifficulty).map(([difficulty, count]) => (
                <div key={difficulty} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', textTransform: 'capitalize' }}>{difficulty}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: '100px',
                      height: '6px',
                      background: 'var(--gray-200)',
                      borderRadius: '3px',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${tipStats.total > 0 ? (count / tipStats.total) * 100 : 0}%`,
                        height: '100%',
                        background: difficulty === 'Beginner' ? 'var(--green)' : difficulty === 'Intermediate' ? 'var(--orange)' : 'var(--red)',
                        transition: 'width 0.3s'
                      }} />
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, minWidth: '30px', textAlign: 'right' }}>{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Activity Stats */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
        <h4 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700 }}>🔄 Activity</h4>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem'
        }}>
          <KpiCard label="Created" value={fnum(activityStats.created)} accent="var(--green)" />
          <KpiCard label="Updated" value={fnum(activityStats.updated)} accent="var(--blue)" />
          <KpiCard label="Deleted" value={fnum(activityStats.deleted)} accent="var(--red)" />
          <KpiCard label="Restored" value={fnum(activityStats.restored)} accent="var(--purple)" />
        </div>
      </div>

      {/* Top Contributors */}
      {topCreators.length > 0 && (
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
          <h4 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700 }}>👥 Top Contributors</h4>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem'
          }}>
            {topCreators.map(([creator, count], idx) => (
              <div key={creator} style={{
                background: 'var(--gray-50)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  background: ['var(--blue)', 'var(--green)', 'var(--orange)', 'var(--purple)', 'var(--red)'][idx],
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '0.9rem'
                }}>
                  {idx + 1}
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{creator}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{count} actions</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity Log */}
      {recentActivity.length > 0 && (
        <div style={{ padding: '1.5rem' }}>
          <h4 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 700 }}>📝 Recent Activity</h4>
          <div style={{
            background: 'var(--gray-50)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            overflow: 'hidden'
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: 700 }}>Type</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: 700 }}>Action</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: 700 }}>By</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: 700 }}>Time</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((log, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        background: log.entity_type === 'announcement' ? 'rgba(2,113,235,0.1)' : 'rgba(76,175,80,0.1)',
                        color: log.entity_type === 'announcement' ? 'var(--blue)' : 'var(--green)',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '3px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        textTransform: 'capitalize'
                      }}>
                        {log.entity_type}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', textTransform: 'capitalize' }}>
                      {log.action.replace(/_/g, ' ')}
                    </td>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)' }}>
                      {log.changed_by || '—'}
                    </td>
                    <td style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
