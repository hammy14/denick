import { useState } from 'react'

/**
 * Custom Report Builder Component
 * Task 729: Custom Report Builder
 * 
 * Features:
 * - Select metrics for reports
 * - Choose filters
 * - Select visualization types
 * - Save custom reports
 * - Use predefined templates
 */

export default function CustomReportBuilder({ onClose }) {
  const [reportName, setReportName] = useState('')
  const [selectedMetrics, setSelectedMetrics] = useState([])
  const [selectedFilters, setSelectedFilters] = useState([])
  const [visualizationType, setVisualizationType] = useState('table')
  const [reportTemplate, setReportTemplate] = useState('blank')
  const [savedReports, setSavedReports] = useState(() => {
    const saved = localStorage.getItem('customReports')
    return saved ? JSON.parse(saved) : []
  })
  const [isPreview, setIsPreview] = useState(false)

  const availableMetrics = [
    { id: 'tasks_completed', label: 'Tasks Completed', category: 'Tasks' },
    { id: 'tasks_open', label: 'Open Tasks', category: 'Tasks' },
    { id: 'avg_completion_time', label: 'Avg Completion Time', category: 'Tasks' },
    { id: 'project_health', label: 'Project Health Score', category: 'Projects' },
    { id: 'team_velocity', label: 'Team Velocity', category: 'Performance' },
    { id: 'resource_utilization', label: 'Resource Utilization', category: 'Resources' },
    { id: 'budget_spent', label: 'Budget Spent', category: 'Budget' },
    { id: 'timeline_variance', label: 'Timeline Variance', category: 'Timeline' },
  ]

  const availableFilters = [
    { id: 'date_range', label: 'Date Range' },
    { id: 'project', label: 'Project' },
    { id: 'team_member', label: 'Team Member' },
    { id: 'status', label: 'Status' },
    { id: 'priority', label: 'Priority' },
  ]

  const visualizationTypes = [
    { id: 'table', label: 'Table', icon: '📊' },
    { id: 'chart', label: 'Chart', icon: '📈' },
    { id: 'pie', label: 'Pie Chart', icon: '🥧' },
    { id: 'timeline', label: 'Timeline', icon: '📅' },
    { id: 'heatmap', label: 'Heatmap', icon: '🔥' },
  ]

  const reportTemplates = [
    { id: 'blank', label: 'Blank Report', description: 'Start from scratch' },
    { id: 'project_summary', label: 'Project Summary', description: 'Overview of all projects' },
    { id: 'team_performance', label: 'Team Performance', description: 'Team metrics and KPIs' },
    { id: 'resource_allocation', label: 'Resource Allocation', description: 'Resource utilization' },
    { id: 'budget_analysis', label: 'Budget Analysis', description: 'Budget and spending' },
  ]

  const toggleMetric = (metricId) => {
    setSelectedMetrics(prev =>
      prev.includes(metricId)
        ? prev.filter(m => m !== metricId)
        : [...prev, metricId]
    )
  }

  const toggleFilter = (filterId) => {
    setSelectedFilters(prev =>
      prev.includes(filterId)
        ? prev.filter(f => f !== filterId)
        : [...prev, filterId]
    )
  }

  const handleSaveReport = () => {
    if (!reportName.trim()) {
      alert('Please enter a report name')
      return
    }

    const newReport = {
      id: Date.now(),
      name: reportName,
      metrics: selectedMetrics,
      filters: selectedFilters,
      visualization: visualizationType,
      createdAt: new Date().toISOString(),
    }

    const updated = [...savedReports, newReport]
    setSavedReports(updated)
    localStorage.setItem('customReports', JSON.stringify(updated))
    alert(`Report "${reportName}" saved successfully!`)
    setReportName('')
  }

  const handleLoadTemplate = (templateId) => {
    setReportTemplate(templateId)
    
    // Load template metrics
    const templates = {
      project_summary: ['tasks_completed', 'project_health', 'team_velocity'],
      team_performance: ['tasks_completed', 'team_velocity', 'resource_utilization'],
      resource_allocation: ['resource_utilization', 'budget_spent'],
      budget_analysis: ['budget_spent', 'timeline_variance'],
    }

    if (templates[templateId]) {
      setSelectedMetrics(templates[templateId])
    }
  }

  const handleDeleteReport = (reportId) => {
    const updated = savedReports.filter(r => r.id !== reportId)
    setSavedReports(updated)
    localStorage.setItem('customReports', JSON.stringify(updated))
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
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>📊 Custom Report Builder</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          {/* Left Panel - Report Configuration */}
          <div>
            {/* Report Name */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                Report Name
              </label>
              <input
                type="text"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                placeholder="Enter report name..."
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

            {/* Report Templates */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                📋 Report Templates
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {reportTemplates.map(template => (
                  <button
                    key={template.id}
                    onClick={() => handleLoadTemplate(template.id)}
                    style={{
                      textAlign: 'left',
                      padding: '0.75rem',
                      background: reportTemplate === template.id ? 'var(--blue)' : 'var(--gray-50)',
                      color: reportTemplate === template.id ? 'white' : 'var(--text-muted)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{template.label}</div>
                    <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>{template.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Visualization Type */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                📈 Visualization Type
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                {visualizationTypes.map(viz => (
                  <button
                    key={viz.id}
                    onClick={() => setVisualizationType(viz.id)}
                    style={{
                      padding: '0.75rem',
                      background: visualizationType === viz.id ? 'var(--blue)' : 'var(--gray-50)',
                      color: visualizationType === viz.id ? 'white' : 'var(--text-muted)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    {viz.icon} {viz.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setIsPreview(!isPreview)}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'var(--gray-200)',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isPreview ? '✏️ Edit' : '👁️ Preview'}
              </button>
              <button
                onClick={handleSaveReport}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: 'var(--blue)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                💾 Save Report
              </button>
            </div>
          </div>

          {/* Right Panel - Metrics & Filters */}
          <div>
            {/* Metrics Selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                📊 Select Metrics
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto' }}>
                {availableMetrics.map(metric => (
                  <label key={metric.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedMetrics.includes(metric.id)}
                      onChange={() => toggleMetric(metric.id)}
                      style={{ cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '0.8rem' }}>
                      <div style={{ fontWeight: 600 }}>{metric.label}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{metric.category}</div>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Filters Selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                🔍 Apply Filters
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {availableFilters.map(filter => (
                  <label key={filter.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedFilters.includes(filter.id)}
                      onChange={() => toggleFilter(filter.id)}
                      style={{ cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '0.8rem' }}>{filter.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Saved Reports */}
            {savedReports.length > 0 && (
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                  💾 Saved Reports ({savedReports.length})
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '150px', overflowY: 'auto' }}>
                  {savedReports.map(report => (
                    <div
                      key={report.id}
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
                      <div style={{ fontSize: '0.8rem' }}>
                        <div style={{ fontWeight: 600 }}>{report.name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {report.metrics.length} metrics · {report.visualization}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteReport(report.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--red)',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Preview Section */}
        {isPreview && (
          <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>📋 Report Preview</h3>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              <div><strong>Name:</strong> {reportName || '(Unnamed)'}</div>
              <div><strong>Visualization:</strong> {visualizationType}</div>
              <div><strong>Metrics:</strong> {selectedMetrics.length > 0 ? selectedMetrics.join(', ') : 'None selected'}</div>
              <div><strong>Filters:</strong> {selectedFilters.length > 0 ? selectedFilters.join(', ') : 'None selected'}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
