import { useState, useEffect } from 'react'
import { authFetch } from '../context/AuthContext'
import { API_BASE } from '../config/api'

const API = `${API_BASE}/api`

export default function CriticalPathAnalysis() {
  const [criticalPath, setCriticalPath] = useState([])
  const [pathMetrics, setPathMetrics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyzeCriticalPath()
  }, [])

  const analyzeCriticalPath = async () => {
    try {
      const tasks = await authFetch(`${API}/pt/tasks`)
        .then(r => r.ok ? r.json() : [])
        .catch(() => [])

      const dependencies = JSON.parse(localStorage.getItem('taskDependencies') || '{}')

      // Find root tasks (tasks with no dependencies)
      const rootTasks = tasks.filter(t => {
        const deps = dependencies[t.id] || []
        return deps.length === 0 && t.status !== 'Done'
      })

      // Calculate critical path using depth-first search
      const paths = []
      
      const dfs = (taskId, currentPath, visited) => {
        if (visited.has(taskId)) return
        visited.add(taskId)
        currentPath.push(taskId)

        // Find tasks that depend on this task
        let hasChildren = false
        for (const [depTaskId, deps] of Object.entries(dependencies)) {
          if (deps.some(d => d.taskId === taskId && d.type === 'blocks')) {
            hasChildren = true
            dfs(parseInt(depTaskId), [...currentPath], new Set(visited))
          }
        }

        if (!hasChildren) {
          paths.push(currentPath)
        }
      }

      // Start from root tasks
      rootTasks.forEach(task => {
        dfs(task.id, [], new Set())
      })

      // Find longest path (critical path)
      const longestPath = paths.length > 0 
        ? paths.reduce((max, path) => path.length > max.length ? path : max)
        : []

      // Calculate metrics
      const metrics = {
        totalTasks: tasks.length,
        completedTasks: tasks.filter(t => t.status === 'Done').length,
        pathLength: longestPath.length,
        pathDuration: longestPath.length, // Simplified: 1 day per task
        criticalTasks: longestPath.length
      }

      setCriticalPath(longestPath)
      setPathMetrics(metrics)
    } catch {}
    setLoading(false)
  }

  if (loading) {
    return <div style={{ padding: '1rem', color: 'var(--text-muted)' }}>Analyzing critical path...</div>
  }

  return (
    <div style={{ padding: '1rem' }}>
      {/* Metrics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        <div style={{
          padding: '1rem',
          background: 'var(--gray-50)',
          borderRadius: 4,
          borderLeft: '3px solid var(--blue)'
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
            Critical Path Length
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--blue)' }}>
            {pathMetrics?.pathLength || 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            tasks in critical path
          </div>
        </div>

        <div style={{
          padding: '1rem',
          background: 'var(--gray-50)',
          borderRadius: 4,
          borderLeft: '3px solid var(--orange)'
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
            Project Progress
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--orange)' }}>
            {pathMetrics ? Math.round((pathMetrics.completedTasks / pathMetrics.totalTasks) * 100) : 0}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {pathMetrics?.completedTasks || 0}/{pathMetrics?.totalTasks || 0} tasks done
          </div>
        </div>
      </div>

      {/* Critical Path */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          🎯 Critical Path
        </div>
        {criticalPath.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            No critical path identified
          </div>
        ) : (
          <div style={{
            padding: '1rem',
            background: 'var(--gray-50)',
            borderRadius: 4,
            fontSize: '0.85rem',
            fontFamily: 'monospace',
            lineHeight: 1.8
          }}>
            {criticalPath.map((taskId, idx) => (
              <div key={idx}>
                <span style={{ fontWeight: 600, color: 'var(--blue)' }}>#{taskId}</span>
                {idx < criticalPath.length - 1 && (
                  <span style={{ color: 'var(--text-muted)', margin: '0 0.5rem' }}>↓</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recommendations */}
      <div>
        <div style={{
          fontSize: '0.95rem',
          fontWeight: 600,
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          💡 Recommendations
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {criticalPath.length > 0 && (
            <>
              <div style={{
                padding: '0.75rem',
                background: '#dcfce7',
                borderLeft: '3px solid #10b981',
                borderRadius: 4,
                fontSize: '0.85rem'
              }}>
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                  Focus on Critical Path
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Prioritize the {criticalPath.length} tasks in the critical path to minimize project delay
                </div>
              </div>
              <div style={{
                padding: '0.75rem',
                background: '#dbeafe',
                borderLeft: '3px solid #3b82f6',
                borderRadius: 4,
                fontSize: '0.85rem'
              }}>
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                  Parallel Execution
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Tasks not on the critical path can be executed in parallel to optimize timeline
                </div>
              </div>
            </>
          )}
          {pathMetrics && pathMetrics.completedTasks < pathMetrics.totalTasks && (
            <div style={{
              padding: '0.75rem',
              background: '#fef3c7',
              borderLeft: '3px solid #f97316',
              borderRadius: 4,
              fontSize: '0.85rem'
            }}>
              <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                Remaining Work
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {pathMetrics.totalTasks - pathMetrics.completedTasks} tasks remaining to complete project
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
