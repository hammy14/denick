import { useState, useEffect } from 'react'

export default function DependencyVisualization({ taskId, onClose }) {
  const [dependencies, setDependencies] = useState([])
  const [dependents, setDependents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDependencies()
  }, [taskId])

  const loadDependencies = () => {
    try {
      const allDeps = JSON.parse(localStorage.getItem('taskDependencies') || '{}')
      const tasks = JSON.parse(localStorage.getItem('taskTemplates') || '[]')
      
      // Get dependencies of this task
      const taskDeps = allDeps[taskId] || []
      setDependencies(taskDeps)

      // Get tasks that depend on this task
      const blockingTasks = []
      for (const [tId, deps] of Object.entries(allDeps)) {
        if (deps.some(d => d.taskId === taskId)) {
          blockingTasks.push({
            taskId: parseInt(tId),
            type: deps.find(d => d.taskId === taskId)?.type
          })
        }
      }
      setDependents(blockingTasks)
    } catch {}
    setLoading(false)
  }

  const getDependencyLabel = (type) => {
    const labels = {
      'blocks': '➡️ Blocks',
      'blocked_by': '⬅️ Blocked by',
      'related_to': '🔄 Related to'
    }
    return labels[type] || type
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        borderRadius: 8,
        padding: '2rem',
        maxWidth: 700,
        width: '90%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
        overflowY: 'auto'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '1.5rem', fontSize: '1.25rem' }}>
          🔗 Task Dependencies
        </h2>

        {/* Dependencies This Task Has */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--blue)' }}>
            ➡️ This Task Depends On
          </h3>
          {dependencies.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
              No dependencies
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {dependencies.map((dep, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.75rem',
                    background: 'var(--gray-50)',
                    borderLeft: '3px solid var(--blue)',
                    borderRadius: 4,
                    fontSize: '0.9rem'
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                    #{dep.taskId}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {getDependencyLabel(dep.type)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dependents */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--orange)' }}>
            ⬅️ Tasks That Depend On This
          </h3>
          {dependents.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
              No dependent tasks
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {dependents.map((dep, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.75rem',
                    background: 'var(--gray-50)',
                    borderLeft: '3px solid var(--orange)',
                    borderRadius: 4,
                    fontSize: '0.9rem'
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                    #{dep.taskId}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {getDependencyLabel(dep.type)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dependency Graph */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>
            📊 Dependency Graph
          </h3>
          <div style={{
            padding: '1rem',
            background: 'var(--gray-50)',
            borderRadius: 4,
            fontSize: '0.85rem',
            fontFamily: 'monospace',
            lineHeight: 1.6,
            color: 'var(--text-muted)'
          }}>
            {dependencies.length > 0 && (
              <>
                {dependencies.map((dep, idx) => (
                  <div key={idx}>
                    #{dep.taskId} {getDependencyLabel(dep.type)}
                  </div>
                ))}
                <div style={{ margin: '0.5rem 0' }}>↓</div>
              </>
            )}
            <div style={{ fontWeight: 600, color: 'var(--blue)' }}>
              Task #{taskId}
            </div>
            {dependents.length > 0 && (
              <>
                <div style={{ margin: '0.5rem 0' }}>↓</div>
                {dependents.map((dep, idx) => (
                  <div key={idx}>
                    #{dep.taskId} {getDependencyLabel(dep.type)}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            padding: '0.75rem',
            background: 'var(--gray-200)',
            color: 'var(--text-muted)',
            border: 'none',
            borderRadius: 4,
            fontSize: '0.95rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Close
        </button>
      </div>
    </div>
  )
}
