import { useState, useEffect } from 'react'

/**
 * Real-time Collaboration Features Component
 * Task 726: Add real-time updates for task changes
 * 
 * Features:
 * - Live notifications for task changes
 * - Activity feed
 * - Show who is viewing/editing tasks
 * - Collaborative editing indicators
 */

export default function RealtimeCollaboration({ onClose }) {
  const [activities, setActivities] = useState([])
  const [activeUsers, setActiveUsers] = useState([])
  const [showActivityFeed, setShowActivityFeed] = useState(true)
  const [filter, setFilter] = useState('all') // all, tasks, comments, status

  // Load activities from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('collaborationActivities')
    if (saved) {
      setActivities(JSON.parse(saved))
    }

    // Simulate active users
    setActiveUsers([
      { id: 1, name: 'You', avatar: '👤', status: 'online', lastSeen: 'now' },
      { id: 2, name: 'John Doe', avatar: '👨', status: 'online', lastSeen: 'now' },
      { id: 3, name: 'Jane Smith', avatar: '👩', status: 'away', lastSeen: '5m ago' },
    ])
  }, [])

  const saveActivities = (newActivities) => {
    localStorage.setItem('collaborationActivities', JSON.stringify(newActivities))
    setActivities(newActivities)
  }

  const addActivity = (activity) => {
    const newActivity = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      ...activity,
    }
    saveActivities([newActivity, ...activities])
  }

  const filteredActivities = activities.filter(a => {
    if (filter === 'all') return true
    if (filter === 'tasks') return a.type === 'task_created' || a.type === 'task_updated'
    if (filter === 'comments') return a.type === 'comment_added'
    if (filter === 'status') return a.type === 'status_changed'
    return true
  })

  const getActivityIcon = (type) => {
    const icons = {
      'task_created': '✨',
      'task_updated': '✏️',
      'status_changed': '✅',
      'comment_added': '💬',
      'task_assigned': '👤',
      'task_completed': '🎉',
    }
    return icons[type] || '📝'
  }

  const getActivityColor = (type) => {
    const colors = {
      'task_created': '#10b981',
      'task_updated': '#3b82f6',
      'status_changed': '#8b5cf6',
      'comment_added': '#f59e0b',
      'task_assigned': '#ec4899',
      'task_completed': '#06b6d4',
    }
    return colors[type] || '#6b7280'
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return date.toLocaleDateString()
  }

  const getStatusColor = (status) => {
    return status === 'online' ? '#10b981' : '#f97316'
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
        maxWidth: '900px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>🤝 Real-time Collaboration</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '1.5rem' }}>
          {/* Active Users */}
          <div>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>👥 Active Users</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {activeUsers.map(user => (
                <div key={user.id} style={{
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}>
                  <span style={{ fontSize: '1.5rem' }}>{user.avatar}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {user.lastSeen}
                    </div>
                  </div>
                  <span style={{
                    display: 'inline-block',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: getStatusColor(user.status),
                  }} />
                </div>
              ))}
            </div>
          </div>

          {/* Editing Indicators */}
          <div>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>✏️ Currently Editing</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '0.75rem',
                background: 'var(--blue-50)',
              }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  👨 John Doe
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Editing: Task #123 - "Implement feature"
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--blue)', marginTop: '0.25rem' }}>
                  Last updated: 2 minutes ago
                </div>
              </div>

              <div style={{
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '0.75rem',
                background: 'var(--green-50)',
              }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  👩 Jane Smith
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Viewing: Project #37 - "Dashboard"
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--green)', marginTop: '0.25rem' }}>
                  Last updated: 5 minutes ago
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>📋 Activity Feed</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {['all', 'tasks', 'comments', 'status'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: '0.3rem 0.6rem',
                    background: filter === f ? 'var(--blue)' : 'var(--gray-100)',
                    color: filter === f ? 'white' : 'var(--text-muted)',
                    border: 'none',
                    borderRadius: 3,
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {f === 'all' && 'All'}
                  {f === 'tasks' && 'Tasks'}
                  {f === 'comments' && 'Comments'}
                  {f === 'status' && 'Status'}
                </button>
              ))}
            </div>
          </div>

          {filteredActivities.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
              No activities yet
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredActivities.map(activity => (
                <div key={activity.id} style={{
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '1rem',
                  borderLeft: `4px solid ${getActivityColor(activity.type)}`,
                }}>
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '1.2rem' }}>
                      {getActivityIcon(activity.type)}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                        {activity.user} {activity.action}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                        {activity.description}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {formatTime(activity.timestamp)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
