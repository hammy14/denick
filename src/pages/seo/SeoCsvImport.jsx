/**
 * SEO CSV Import/Export (Task 1896)
 * Bulk import keywords from CSV, export current data
 */

import { useState, useRef } from 'react'
import { authFetch } from '../../context/AuthContext'
import { API_BASE } from '../../config/api'

const API = `${API_BASE}/api/seo`

const inputStyle = { width: '100%', padding: '0.5rem 0.75rem', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '0.9rem', background: 'var(--card)', color: 'var(--text)' }
const btnPrimary = { padding: '0.5rem 1rem', background: 'var(--brand)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }
const btnSecondary = { padding: '0.5rem 1rem', background: 'var(--card)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }

function parseCSV(text) {
  const lines = text.trim().split('\n')
  if (lines.length < 2) return { headers: [], rows: [] }
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase())
  const rows = lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
    const obj = {}
    headers.forEach((h, i) => { obj[h] = values[i] || '' })
    return obj
  })
  return { headers, rows }
}

function downloadCSV(data, filename) {
  if (!data.length) return
  const headers = Object.keys(data[0])
  const csv = [
    headers.join(','),
    ...data.map(row => headers.map(h => `"${(row[h] ?? '').toString().replace(/"/g, '""')}"`).join(','))
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function SeoCsvImport({ siteId, onImported }) {
  const [step, setStep] = useState('idle') // idle | mapping | preview | importing | done
  const [rawRows, setRawRows] = useState([])
  const [headers, setHeaders] = useState([])
  const [mapping, setMapping] = useState({})
  const [result, setResult] = useState(null)
  const fileRef = useRef(null)

  const DB_FIELDS = ['keyword', 'volume', 'difficulty', 'intent', 'page']

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const { headers: h, rows: r } = parseCSV(ev.target.result)
      setHeaders(h)
      setRawRows(r)
      // Auto-map headers that match field names
      const autoMap = {}
      DB_FIELDS.forEach(field => {
        const match = h.find(hdr => hdr === field || hdr.includes(field))
        if (match) autoMap[field] = match
      })
      setMapping(autoMap)
      setStep('mapping')
    }
    reader.readAsText(file)
  }

  function getMappedRows() {
    return rawRows.map(row => {
      const mapped = {}
      DB_FIELDS.forEach(field => {
        const sourceCol = mapping[field]
        mapped[field] = sourceCol ? (row[sourceCol] || '') : ''
      })
      return mapped
    })
  }

  async function doImport() {
    setStep('importing')
    const rows = getMappedRows().filter(r => r.keyword.trim())
    try {
      const res = await authFetch(`${API}/keywords/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site_id: siteId, rows })
      })
      if (res.ok) {
        const data = await res.json()
        setResult(data)
        setStep('done')
        onImported?.()
      }
    } catch (err) {
      console.error('Import error:', err)
      setStep('preview')
    }
  }

  async function exportKeywords() {
    try {
      const res = await authFetch(`${API}/keywords/export?site_id=${siteId}`)
      if (res.ok) {
        const data = await res.json()
        downloadCSV(data, `seo-keywords-${siteId}.csv`)
      }
    } catch (err) { console.error('Export error:', err) }
  }

  async function exportGaps() {
    try {
      const res = await authFetch(`${API}/gaps/export?site_id=${siteId}`)
      if (res.ok) {
        const data = await res.json()
        downloadCSV(data, `seo-gaps-${siteId}.csv`)
      }
    } catch (err) { console.error('Export error:', err) }
  }

  function reset() {
    setStep('idle')
    setRawRows([])
    setHeaders([])
    setMapping({})
    setResult(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h4 style={{ margin: 0, fontSize: '0.9rem' }}>Import / Export</h4>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={exportKeywords} style={btnSecondary}>Export Keywords CSV</button>
          <button onClick={exportGaps} style={btnSecondary}>Export Gaps CSV</button>
        </div>
      </div>

      {step === 'idle' && (
        <div style={{ border: '2px dashed var(--border)', borderRadius: '8px', padding: '2rem', textAlign: 'center' }}>
          <p style={{ margin: '0 0 0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Import keywords from CSV (SEMrush, Ahrefs, Search Console exports)
          </p>
          <input ref={fileRef} type="file" accept=".csv,.txt" onChange={handleFile} style={{ display: 'none' }} />
          <button onClick={() => fileRef.current?.click()} style={btnPrimary}>Choose CSV File</button>
        </div>
      )}

      {step === 'mapping' && (
        <div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            Map CSV columns to fields. Found {rawRows.length} rows.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
            {DB_FIELDS.map(field => (
              <div key={field} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, width: '70px' }}>{field}:</span>
                <select value={mapping[field] || ''} onChange={e => setMapping(m => ({ ...m, [field]: e.target.value }))} style={{ ...inputStyle, padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}>
                  <option value="">-- skip --</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => setStep('preview')} disabled={!mapping.keyword} style={{ ...btnPrimary, opacity: mapping.keyword ? 1 : 0.5 }}>Preview</button>
            <button onClick={reset} style={btnSecondary}>Cancel</button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            Preview (first 5 rows of {rawRows.length}):
          </p>
          <div className="opp-table-wrap" style={{ marginBottom: '1rem' }}>
            <table className="opp-table" style={{ fontSize: '0.75rem' }}>
              <thead><tr>{DB_FIELDS.map(f => <th key={f}>{f}</th>)}</tr></thead>
              <tbody>
                {getMappedRows().slice(0, 5).map((row, i) => (
                  <tr key={i}>{DB_FIELDS.map(f => <td key={f}>{row[f]}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={doImport} style={btnPrimary}>Import {rawRows.filter(r => r[mapping.keyword || '']?.trim()).length} Keywords</button>
            <button onClick={() => setStep('mapping')} style={btnSecondary}>Back</button>
            <button onClick={reset} style={btnSecondary}>Cancel</button>
          </div>
        </div>
      )}

      {step === 'importing' && (
        <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>Importing...</div>
      )}

      {step === 'done' && result && (
        <div style={{ padding: '1rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--green)', marginBottom: '0.5rem' }}>
            Import Complete
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {result.created} keywords created from {result.total} rows.
            {result.errors?.length > 0 && ` ${result.errors.length} errors.`}
          </p>
          <button onClick={reset} style={btnSecondary}>Import Another</button>
        </div>
      )}
    </div>
  )
}
