import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

/**
 * Task Notifications & Reminders Component
 * Phase 7 Task 720: Alert users of task changes
 * 
 * Features:
 * - Send notifications for task events
 * - Support email and in-app notifications
 * - Customize notification preferences
 * - View notification history
 */

export default function TaskNotifications({ onClose }) {
  const [notifications, setNotifications] = useState([])
  const [preferences, setPreferences] = useState({
    taskAssignment: true,
    deadlineApproaching: true,
    taskOverdue: true,
    statusChange: true,
    mentions: true,
    comments: true,
    emailNotifications: true,
    inAppNotifications: true,
    deadlineWarningDays: 3,
  })
  const [showPreferences, setShowPreferences] = useState(false)
  const [filter, setFilter] = useState('all') // all, unread, read

  // Load notifications and preferences from localStorage
  useEffect(() => {
    const savedNotifications = localStorage.getItem('taskNotifications')
    if (savedNotifications) {
      setNotifications(JSON.parse(savedNotifications))
    }

    const savedPreferences = localStorage.getItem('notificationPreferences')
    if (savedPreferences) {
      setPreferences(JSON.parse(savedPreferences))
    }
  }, [])

  const savePreferences = (prefs) => {
    localStorage.setItem('notificationPreferences', JSON.stringify(prefs))
    setPreferences(prefs)
  }

  const saveNotifications = (notifs) => {
    localStorage.setItem('taskNotifications', JSON.stringify(notifs))
    setNotifications(notifs)
  }

  const addNotification = (notification) => {
    const newNotification = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      read: false,
      ...notification,
    }
    saveNotifications([newNotification, ...notifications])
  }

  const markAsRead = (notificationId) => {
    const updated = notifications.map(n =>
      n.id === notificationId ? { ...n, read: true } : n
    )
    saveNotifications(updated)
  }

  const markAllAsRead = () => {
    const updated = notifications.map(n => ({ ...n, read: true }))
    saveNotifications(updated)
  }

  const deleteNotification = (notificationId) => {
    saveNotifications(notifications.filter(n => n.id !== notificationId))
  }

  const clearAllNotifications = () => {
    if (confirm('Clear all notifications?')) {
      saveNotifications([])
    }
  }

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.read
    if (filter === 'read') return n.read
    return true
  })

  const getNotificationIcon = (type) => {
    const icons = {
      'task_assigned': '📋',
      'deadline_approaching': '⏰',
      'task_overdue': '🔴',
      'status_changed': '✅',
      'mentioned': '👤',
      'comment': '💬',
    }
    return icons[type] || '📢'
  }

  const getNotificationColor = (type) => {
    const colors = {
      'task_assigned': '#3b82f6',
      'deadline_approaching': '#f97316',
      'task_overdue': '#ef4444',
      'status_changed': '#10b981',
      'mentioned': '#8b5cf6',
      'comment': '#06b6d4',
    }
    return colors[type] || '#6b7280'
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  const unreadCount = notifications.filter(n => !n.read).length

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
        maxWidth: '700px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>
            🔔 Task Notifications
            {unreadCount > 0 && (
              <span style={{
                display: 'inline-block',
                marginLeft: '0.5rem',
                padding: '0.2rem 0.5rem',
                background: 'var(--red)',
                color: 'white',
                borderRadius: 12,
                fontSize: '0.75rem',
                fontWeight: 600,
              }}>
                {unreadCount}
              </span>
            )}
          </h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {!showPreferences ? (
          <>
            <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {['all', 'unread', 'read'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    background: filter === f ? 'var(--blue)' : 'var(--gray-100)',
                    color: filter === f ? 'white' : 'var(--text-muted)',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {f === 'all' && 'All'}
                  {f === 'unread' && `Unread (${unreadCount})`}
                  {f === 'read' && 'Read'}
                </button>
              ))}
              <button onClick={() => setShowPreferences(true)} style={{
                padding: '0.4rem 0.8rem',
                background: 'var(--gray-100)',
                color: 'var(--text-muted)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                marginLeft: 'auto',
              }}>
                ⚙️ Preferences
              </button>
            </div>

            {filteredNotifications.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              </p>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                  {filteredNotifications.map(notif => (
                    <div key={notif.id} style={{
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '1rem',
                      background: notif.read ? 'white' : 'var(--blue-50)',
                      borderLeft: `4px solid ${getNotificationColor(notif.type)}`,
                      opacity: notif.read ? 0.7 : 1,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', gap: '0.75rem', flex: 1 }}>
                          <span style={{ fontSize: '1.2rem' }}>
                            {getNotificationIcon(notif.type)}
                          </span>
                          <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.95rem' }}>
                              {notif.title}
                            </h4>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {notif.message}
                            </p>
                          </div>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: '0.5rem' }}>
                          {formatTime(notif.timestamp)}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {!notif.read && (
                          <button onClick={() => markAsRead(notif.id)} style={{
                            padding: '0.3rem 0.6rem',
                            background: 'var(--blue)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 3,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}>
                            Mark as Read
                          </button>
                        )}
                        <button onClick={() => deleteNotification(notif.id)} style={{
                          padding: '0.3rem 0.6rem',
                          background: 'var(--red)',
                          color: 'white',
                          border: 'none',
                          borderRadius: 3,
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} style={{
                    padding: '0.4rem 0.8rem',
                    background: 'var(--blue)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    marginRight: '0.5rem',
                  }}>
                    Mark All as Read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button onClick={clearAllNotifications} style={{
                    padding: '0.4rem 0.8rem',
                    background: 'var(--red)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}>
                    Clear All
                  </button>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>Notification Preferences</h3>

            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>Event Types</h4>
              {[
                { key: 'taskAssignment', label: 'Task Assignment' },
                { key: 'deadlineApproaching', label: 'Deadline Approaching' },
                { key: 'taskOverdue', label: 'Task Overdue' },
                { key: 'statusChange', label: 'Status Change' },
                { key: 'mentions', label: 'Mentions' },
                { key: 'comments', label: 'Comments' },
              ].map(event => (
                <label key={event.key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={preferences[event.key]}
                    onChange={(e) => savePreferences({ ...preferences, [event.key]: e.target.checked })}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.85rem' }}>{event.label}</span>
                </label>
              ))}
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>Notification Channels</h4>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={preferences.emailNotifications}
                  onChange={(e) => savePreferences({ ...preferences, emailNotifications: e.target.checked })}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.85rem' }}>Email Notifications</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={preferences.inAppNotifications}
                  onChange={(e) => savePreferences({ ...preferences, inAppNotifications: e.target.checked })}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.85rem' }}>In-App Notifications</span>
              </label>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                Deadline Warning (days before)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={preferences.deadlineWarningDays}
                onChange={(e) => savePreferences({ ...preferences, deadlineWarningDays: parseInt(e.target.value) || 3 })}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowPreferences(false)} style={{
                padding: '0.5rem 1rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}>
                Back
              </button>
              <button onClick={() => {
                setShowPreferences(false)
              }} style={{
                padding: '0.5rem 1rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
