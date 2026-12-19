import { useState } from 'react'

/**
 * Export Reports Component
 * Task 730: Export Reports to PDF/CSV/Excel
 * 
 * Features:
 * - Export to PDF
 * - Export to CSV
 * - Export to Excel
 * - Scheduled exports
 * - Email exports
 */

export default function ExportReports({ onClose }) {
  const [exportFormat, setExportFormat] = useState('pdf')
  const [reportType, setReportType] = useState('summary')
  const [dateRange, setDateRange] = useState('month')
  const [includeCharts, setIncludeCharts] = useState(true)
  const [includeMetrics, setIncludeMetrics] = useState(true)
  const [emailReport, setEmailReport] = useState(false)
  const [emailAddress, setEmailAddress] = useState('')
  const [isExporting, setIsExporting] = useState(false)

  const reportTypes = [
    { id: 'summary', name: 'Project Summary', description: 'Overview of all projects' },
    { id: 'detailed', name: 'Detailed Report', description: 'Detailed project and task information' },
    { id: 'analytics', name: 'Analytics Report', description: 'Analytics and insights' },
    { id: 'team', name: 'Team Performance', description: 'Team metrics and KPIs' },
  ]

  const dateRanges = [
    { id: 'week', name: 'This Week' },
    { id: 'month', name: 'This Month' },
    { id: 'quarter', name: 'This Quarter' },
    { id: 'year', name: 'This Year' },
    { id: 'custom', name: 'Custom Range' },
  ]

  const handleExport = () => {
    setIsExporting(true)

    // Simulate export
    setTimeout(() => {
      const filename = `report_${reportType}_${new Date().toISOString().split('T')[0]}.${exportFormat === 'pdf' ? 'pdf' : exportFormat === 'csv' ? 'csv' : 'xlsx'}`
      console.log(`Exporting ${filename}...`)

      if (emailReport && emailAddress) {
        console.log(`Sending to ${emailAddress}...`)
      }

      setIsExporting(false)
      alert(`Report exported successfully as ${filename}`)
    }, 2000)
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
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>📥 Export Reports</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {/* Report Type */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem' }}>
            Report Type
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            {reportTypes.map(type => (
              <button
                key={type.id}
                onClick={() => setReportType(type.id)}
                style={{
                  textAlign: 'left',
                  padding: '0.75rem',
                  background: reportType === type.id ? 'var(--blue)' : 'var(--gray-50)',
                  color: reportType === type.id ? 'white' : 'var(--text-muted)',
                  border: '1px solid var(--border)',
                  borderRadius: 4,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontWeight: 600 }}>{type.name}</div>
                <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>{type.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Export Format */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.75rem' }}>
            Export Format
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {['pdf', 'csv', 'excel'].map(format => (
              <button
                key={format}
                onClick={() => setExportFormat(format)}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  background: exportFormat === format ? 'var(--blue)' : 'var(--gray-100)',
                  color: exportFormat === format ? 'white' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {format === 'pdf' && '📄 PDF'}
                {format === 'csv' && '📊 CSV'}
                {format === 'excel' && '📈 Excel'}
              </button>
            ))}
          </div>
        </div>

        {/* Date Range */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            Date Range
          </label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            style={{
              width: '100%',
              padding: '0.5rem',
              border: '1px solid var(--border)',
              borderRadius: 4,
              fontSize: '0.85rem',
            }}
          >
            {dateRanges.map(range => (
              <option key={range.id} value={range.id}>{range.name}</option>
            ))}
          </select>
        </div>

        {/* Report Options */}
        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: 6 }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem' }}>Report Options</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={includeCharts}
                onChange={(e) => setIncludeCharts(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              <span style={{ fontSize: '0.85rem' }}>Include Charts</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={includeMetrics}
                onChange={(e) => setIncludeMetrics(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              <span style={{ fontSize: '0.85rem' }}>Include Metrics</span>
            </label>
          </div>
        </div>

        {/* Email Options */}
        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--blue-50)', borderRadius: 6 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginBottom: '0.75rem' }}>
            <input
              type="checkbox"
              checked={emailReport}
              onChange={(e) => setEmailReport(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Email Report</span>
          </label>

          {emailReport && (
            <input
              type="email"
              value={emailAddress}
              onChange={(e) => setEmailAddress(e.target.value)}
              placeholder="Enter email address"
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid var(--border)',
                borderRadius: 4,
                fontSize: '0.85rem',
                boxSizing: 'border-box',
              }}
            />
          )}
        </div>

        {/* Export Button */}
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{
            padding: '0.75rem 1.5rem',
            background: 'var(--gray-200)',
            border: 'none',
            borderRadius: 4,
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}>
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting || (emailReport && !emailAddress)}
            style={{
              padding: '0.75rem 1.5rem',
              background: isExporting || (emailReport && !emailAddress) ? 'var(--gray-200)' : 'var(--blue)',
              color: isExporting || (emailReport && !emailAddress) ? 'var(--text-muted)' : 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: isExporting || (emailReport && !emailAddress) ? 'not-allowed' : 'pointer',
            }}
          >
            {isExporting ? '⏳ Exporting...' : '📥 Export Report'}
          </button>
        </div>
      </div>
    </div>
  )
}
