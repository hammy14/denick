import { useState, useEffect } from 'react'

/**
 * Task Time Tracking Component
 * Task 642: Add time tracking (start/stop timer)
 * 
 * Features:
 * - Start/stop timer button on tasks
 * - Auto-fills actual_hours
 * - Shows elapsed time on in-progress tasks
 * - Persistent timer state
 * - Time tracking history
 */

export default function TaskTimeTracking({ taskId, onClose, onTimeUpdate }) {
  const [isRunning, setIsRunning] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [totalSeconds, setTotalSeconds] = useState(0)
  const [sessions, setSessions] = useState(() => {
    const saved = localStorage.getItem(`task-${taskId}-sessions`)
    return saved ? JSON.parse(saved) : []
  })

  // Timer effect
  useEffect(() => {
    let interval
    if (isRunning) {
      interval = setInterval(() => {
        setElapsedSeconds(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isRunning])

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handleStart = () => {
    setIsRunning(true)
  }

  const handleStop = () => {
    setIsRunning(false)
    if (elapsedSeconds > 0) {
      const newSession = {
        id: Date.now(),
        startTime: new Date(Date.now() - elapsedSeconds * 1000).toISOString(),
        endTime: new Date().toISOString(),
        duration: elapsedSeconds,
      }
      const updatedSessions = [...sessions, newSession]
      setSessions(updatedSessions)
      localStorage.setItem(`task-${taskId}-sessions`, JSON.stringify(updatedSessions))
      
      const newTotal = totalSeconds + elapsedSeconds
      setTotalSeconds(newTotal)
      
      // Notify parent of time update
      if (onTimeUpdate) {
        onTimeUpdate(newTotal / 3600) // Convert to hours
      }
      
      setElapsedSeconds(0)
    }
  }

  const handleReset = () => {
    setIsRunning(false)
    setElapsedSeconds(0)
    setTotalSeconds(0)
    setSessions([])
    localStorage.removeItem(`task-${taskId}-sessions`)
  }

  const handleDeleteSession = (sessionId) => {
    const updatedSessions = sessions.filter(s => s.id !== sessionId)
    setSessions(updatedSessions)
    localStorage.setItem(`task-${taskId}-sessions`, JSON.stringify(updatedSessions))
    
    const newTotal = updatedSessions.reduce((sum, s) => sum + s.duration, 0)
    setTotalSeconds(newTotal)
  }

  const totalHours = (totalSeconds / 3600).toFixed(2)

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
        maxWidth: '600px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>⏱️ Task Time Tracking</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {/* Timer Display */}
        <div style={{
          padding: '2rem',
          background: 'var(--gray-50)',
          borderRadius: 8,
          textAlign: 'center',
          marginBottom: '1.5rem',
        }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            Current Session
          </div>
          <div style={{
            fontSize: '3rem',
            fontWeight: 700,
            fontFamily: 'monospace',
            color: isRunning ? '#ef4444' : '#3b82f6',
            marginBottom: '1rem',
          }}>
            {formatTime(elapsedSeconds)}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Total Time: <strong>{formatTime(totalSeconds)}</strong> ({totalHours} hours)
          </div>

          {/* Timer Controls */}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            {!isRunning ? (
              <button
                onClick={handleStart}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ▶️ Start
              </button>
            ) : (
              <button
                onClick={handleStop}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#ef4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ⏹️ Stop
              </button>
            )}
            <button
              onClick={handleReset}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              🔄 Reset
            </button>
          </div>
        </div>

        {/* Time Sessions */}
        {sessions.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>📋 Time Sessions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto' }}>
              {sessions.map((session, index) => (
                <div
                  key={session.id}
                  style={{
                    padding: '0.75rem',
                    background: 'var(--gray-50)',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.85rem' }}>
                    <div style={{ fontWeight: 600 }}>Session {index + 1}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(session.startTime).toLocaleTimeString()} - {new Date(session.endTime).toLocaleTimeString()}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Duration: {formatTime(session.duration)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteSession(session.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--red)',
                      cursor: 'pointer',
                      fontSize: '1rem',
                    }}
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary */}
        <div style={{
          padding: '1rem',
          background: 'var(--blue-50)',
          borderRadius: 6,
          marginBottom: '1rem',
        }}>
          <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>📊 Summary</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.85rem' }}>
            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Total Sessions</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{sessions.length}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Total Hours</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{totalHours}h</div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--gray-200)',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Close
          </button>
          <button
            onClick={() => {
              if (onTimeUpdate) {
                onTimeUpdate(parseFloat(totalHours))
              }
              onClose()
            }}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'var(--blue)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  )
}
