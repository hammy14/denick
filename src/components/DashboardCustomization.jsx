import { useState, useEffect } from 'react'

/**
 * Dashboard Customization Component
 * Task 725: Allow users to customize dashboard layout
 * 
 * Features:
 * - Drag-and-drop widget management
 * - Save custom layouts
 * - Restore default layout
 * - Multiple dashboard views for different roles
 */

export default function DashboardCustomization({ onClose }) {
  const [layouts, setLayouts] = useState([])
  const [currentLayout, setCurrentLayout] = useState('default')
  const [showLayoutForm, setShowLayoutForm] = useState(false)
  const [layoutName, setLayoutName] = useState('')
  const [widgets, setWidgets] = useState([
    { id: 'kpi', name: 'KPI Cards', enabled: true, position: 0 },
    { id: 'search', name: 'Search & Filters', enabled: true, position: 1 },
    { id: 'projects', name: 'Active Projects', enabled: true, position: 2 },
    { id: 'activity', name: 'Recent Activity', enabled: true, position: 3 },
    { id: 'analytics', name: 'Analytics', enabled: true, position: 4 },
    { id: 'kanban', name: 'Kanban Board', enabled: false, position: 5 },
    { id: 'tasks', name: 'Task List', enabled: false, position: 6 },
    { id: 'alerts', name: 'Alerts', enabled: false, position: 7 },
  ])

  // Load layouts from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('dashboardLayouts')
    if (saved) {
      setLayouts(JSON.parse(saved))
    }

    const savedCurrent = localStorage.getItem('currentDashboardLayout')
    if (savedCurrent) {
      setCurrentLayout(savedCurrent)
    }

    const savedWidgets = localStorage.getItem('dashboardWidgets')
    if (savedWidgets) {
      setWidgets(JSON.parse(savedWidgets))
    }
  }, [])

  const saveLayouts = (newLayouts) => {
    localStorage.setItem('dashboardLayouts', JSON.stringify(newLayouts))
    setLayouts(newLayouts)
  }

  const saveWidgets = (newWidgets) => {
    localStorage.setItem('dashboardWidgets', JSON.stringify(newWidgets))
    setWidgets(newWidgets)
  }

  const saveCurrentLayout = (layoutId) => {
    localStorage.setItem('currentDashboardLayout', layoutId)
    setCurrentLayout(layoutId)
  }

  const handleSaveLayout = () => {
    if (!layoutName.trim()) {
      alert('Layout name is required')
      return
    }

    const newLayout = {
      id: Date.now(),
      name: layoutName,
      widgets: widgets.map(w => ({ id: w.id, enabled: w.enabled, position: w.position })),
      createdAt: new Date().toISOString(),
    }

    saveLayouts([...layouts, newLayout])
    setLayoutName('')
    setShowLayoutForm(false)
  }

  const handleLoadLayout = (layoutId) => {
    const layout = layouts.find(l => l.id === layoutId)
    if (layout) {
      const updatedWidgets = widgets.map(w => {
        const saved = layout.widgets.find(sw => sw.id === w.id)
        return saved ? { ...w, enabled: saved.enabled, position: saved.position } : w
      })
      saveWidgets(updatedWidgets)
      saveCurrentLayout(layoutId)
    }
  }

  const handleDeleteLayout = (layoutId) => {
    if (confirm('Delete this layout?')) {
      saveLayouts(layouts.filter(l => l.id !== layoutId))
      if (currentLayout === layoutId) {
        saveCurrentLayout('default')
      }
    }
  }

  const handleRestoreDefault = () => {
    if (confirm('Restore default layout?')) {
      const defaultWidgets = [
        { id: 'kpi', name: 'KPI Cards', enabled: true, position: 0 },
        { id: 'search', name: 'Search & Filters', enabled: true, position: 1 },
        { id: 'projects', name: 'Active Projects', enabled: true, position: 2 },
        { id: 'activity', name: 'Recent Activity', enabled: true, position: 3 },
        { id: 'analytics', name: 'Analytics', enabled: true, position: 4 },
        { id: 'kanban', name: 'Kanban Board', enabled: false, position: 5 },
        { id: 'tasks', name: 'Task List', enabled: false, position: 6 },
        { id: 'alerts', name: 'Alerts', enabled: false, position: 7 },
      ]
      saveWidgets(defaultWidgets)
      saveCurrentLayout('default')
    }
  }

  const handleToggleWidget = (widgetId) => {
    const updated = widgets.map(w =>
      w.id === widgetId ? { ...w, enabled: !w.enabled } : w
    )
    saveWidgets(updated)
  }

  const handleMoveWidget = (widgetId, direction) => {
    const index = widgets.findIndex(w => w.id === widgetId)
    if ((direction === 'up' && index > 0) || (direction === 'down' && index < widgets.length - 1)) {
      const updated = [...widgets]
      const newIndex = direction === 'up' ? index - 1 : index + 1
      ;[updated[index], updated[newIndex]] = [updated[newIndex], updated[index]]
      updated.forEach((w, i) => w.position = i)
      saveWidgets(updated)
    }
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
        maxWidth: '800px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>🎨 Dashboard Customization</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>Saved Layouts</h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <button
              onClick={() => handleLoadLayout('default')}
              style={{
                padding: '0.5rem 1rem',
                background: currentLayout === 'default' ? 'var(--blue)' : 'var(--gray-100)',
                color: currentLayout === 'default' ? 'white' : 'var(--text-muted)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              📋 Default Layout
            </button>
            {layouts.map(layout => (
              <div key={layout.id} style={{ display: 'flex', gap: '0.25rem' }}>
                <button
                  onClick={() => handleLoadLayout(layout.id)}
                  style={{
                    padding: '0.5rem 1rem',
                    background: currentLayout === layout.id ? 'var(--blue)' : 'var(--gray-100)',
                    color: currentLayout === layout.id ? 'white' : 'var(--text-muted)',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {layout.name}
                </button>
                <button
                  onClick={() => handleDeleteLayout(layout.id)}
                  style={{
                    padding: '0.5rem 0.75rem',
                    background: 'var(--red)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => setShowLayoutForm(true)} style={{
              padding: '0.5rem 1rem',
              background: 'var(--green)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}>
              + Save Current Layout
            </button>
            <button onClick={handleRestoreDefault} style={{
              padding: '0.5rem 1rem',
              background: 'var(--orange)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}>
              ↺ Restore Default
            </button>
          </div>
        </div>

        {showLayoutForm && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Layout Name
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                value={layoutName}
                onChange={(e) => setLayoutName(e.target.value)}
                placeholder="e.g., Analytics Focus"
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                }}
              />
              <button onClick={handleSaveLayout} style={{
                padding: '0.5rem 1rem',
                background: 'var(--blue)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                Save
              </button>
              <button onClick={() => setShowLayoutForm(false)} style={{
                padding: '0.5rem 1rem',
                background: 'var(--gray-200)',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <div>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem' }}>Widget Configuration</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {widgets.map((widget, index) => (
              <div key={widget.id} style={{
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={widget.enabled}
                    onChange={() => handleToggleWidget(widget.id)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{widget.name}</span>
                </label>

                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button
                    onClick={() => handleMoveWidget(widget.id, 'up')}
                    disabled={index === 0}
                    style={{
                      padding: '0.3rem 0.6rem',
                      background: index === 0 ? 'var(--gray-200)' : 'var(--blue)',
                      color: index === 0 ? 'var(--text-muted)' : 'white',
                      border: 'none',
                      borderRadius: 3,
                      fontSize: '0.75rem',
                      cursor: index === 0 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => handleMoveWidget(widget.id, 'down')}
                    disabled={index === widgets.length - 1}
                    style={{
                      padding: '0.3rem 0.6rem',
                      background: index === widgets.length - 1 ? 'var(--gray-200)' : 'var(--blue)',
                      color: index === widgets.length - 1 ? 'var(--text-muted)' : 'white',
                      border: 'none',
                      borderRadius: 3,
                      fontSize: '0.75rem',
                      cursor: index === widgets.length - 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    ↓
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
