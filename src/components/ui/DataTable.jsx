// DataTable (#2771-2776) — the kit's power table: sortable + sticky headers,
// row selection + bulk actions, inline-edit cells, CSV export, pagination, and a
// filter bar with persisted saved views. Composable + token-themed; pages adopt
// it incrementally.
//
// columns: [{ key, label, sortable?, editable?, options?(for inline select),
//             render?(row), accessor?(row)->sortable value }]
// filters: [{ key, label, options:[{value,label}], accessor?(row)->value }]
import { useState, useMemo, useEffect } from 'react'
import { Button } from './kit.jsx'

const val = (col, row) => col.accessor ? col.accessor(row) : row[col.key]

function toCsv(columns, rows) {
  const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const head = columns.map(c => esc(c.label)).join(',')
  const body = rows.map(r => columns.map(c => esc(val(c, r))).join(',')).join('\n')
  return `${head}\n${body}`
}

export function DataTable({
  columns = [], rows = [], rowKey = (r, i) => i,
  selectable = false, bulkActions = [], pageSize = 20,
  csv = null, onEdit = null, filters = [], storageKey = null,
}) {
  const [sortKey, setSortKey] = useState(null)
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(() => new Set())
  const [fvals, setFvals] = useState({})
  const [views, setViews] = useState(() => { try { return storageKey ? JSON.parse(localStorage.getItem('dt_views_' + storageKey) || '[]') : [] } catch { return [] } })

  // Filtering
  const filtered = useMemo(() => rows.filter(r => filters.every(f => {
    const v = fvals[f.key]
    if (!v || v === '__all') return true
    const rv = f.accessor ? f.accessor(r) : r[f.key]
    return String(rv) === String(v)
  })), [rows, filters, fvals])

  // Sorting
  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    const col = columns.find(c => c.key === sortKey)
    if (!col) return filtered
    const dir = sortDir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const av = val(col, a), bv = val(col, b)
      if (av == null) return 1; if (bv == null) return -1
      return (av > bv ? 1 : av < bv ? -1 : 0) * dir
    })
  }, [filtered, sortKey, sortDir, columns])

  // Pagination
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const curPage = Math.min(page, pages - 1)
  const pageRows = sorted.slice(curPage * pageSize, curPage * pageSize + pageSize)
  useEffect(() => { setPage(0) }, [fvals, sortKey, sortDir])

  const toggleSort = (c) => {
    if (!c.sortable) return
    if (sortKey === c.key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(c.key); setSortDir('asc') }
  }
  const allOnPageSelected = pageRows.length > 0 && pageRows.every((r, i) => selected.has(rowKey(r, i)))
  const toggleAll = () => setSelected(prev => {
    const n = new Set(prev)
    if (allOnPageSelected) pageRows.forEach((r, i) => n.delete(rowKey(r, i)))
    else pageRows.forEach((r, i) => n.add(rowKey(r, i)))
    return n
  })
  const toggleOne = (k) => setSelected(prev => { const n = new Set(prev); n.has(k) ? n.delete(k) : n.add(k); return n })
  const selectedRows = sorted.filter((r, i) => selected.has(rowKey(r, i)))

  const saveView = () => {
    const name = window.prompt('Name this view:')
    if (!name) return
    const v = { name, fvals, sortKey, sortDir }
    const next = [...views.filter(x => x.name !== name), v]
    setViews(next)
    try { if (storageKey) localStorage.setItem('dt_views_' + storageKey, JSON.stringify(next)) } catch { /* ignore */ }
  }
  const applyView = (v) => { setFvals(v.fvals || {}); setSortKey(v.sortKey || null); setSortDir(v.sortDir || 'asc') }

  const thSort = (c) => ({ cursor: c.sortable ? 'pointer' : 'default', userSelect: 'none', position: 'sticky', top: 0, background: 'var(--ui-card)', zIndex: 1 })
  const chip = (on) => ({ fontSize: 12, padding: '5px 10px', borderRadius: 999, border: '1px solid var(--ui-border)', background: on ? 'var(--ui-brand)' : 'var(--ui-card)', color: on ? 'var(--ui-brand-ink)' : 'var(--ui-text)', cursor: 'pointer' })

  return (
    <div>
      {/* Filters + saved views */}
      {(filters.length > 0 || csv) && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
          {filters.map(f => (
            <select key={f.key} value={fvals[f.key] || '__all'} onChange={e => setFvals(v => ({ ...v, [f.key]: e.target.value }))}
              className="ui-input" style={{ width: 'auto', padding: '6px 10px' }} aria-label={f.label}>
              <option value="__all">{f.label}: All</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
          {views.map(v => <button key={v.name} onClick={() => applyView(v)} style={chip(false)}>{v.name}</button>)}
          {storageKey && <button onClick={saveView} style={chip(false)}>+ Save view</button>}
          {csv && <Button variant="ghost" onClick={() => {
            const blob = new Blob([toCsv(columns, sorted)], { type: 'text/csv' })
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (csv.filename || 'export') + '.csv'; a.click(); URL.revokeObjectURL(a.href)
          }} style={{ marginLeft: 'auto' }}>Export CSV</Button>}
        </div>
      )}

      {/* Bulk action bar */}
      {selectable && selected.size > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--ui-info-bg)', color: 'var(--ui-info)', borderRadius: 8, padding: '8px 12px', marginBottom: 8, fontSize: 12.5 }}>
          <strong>{selected.size} selected</strong>
          {bulkActions.map(a => <Button key={a.label} variant="ghost" onClick={() => a.onRun(selectedRows, () => setSelected(new Set()))}>{a.label}</Button>)}
          <span role="button" tabIndex={0} onClick={() => setSelected(new Set())} onKeyDown={e => e.key === 'Enter' && setSelected(new Set())} style={{ marginLeft: 'auto', cursor: 'pointer' }}>Clear</span>
        </div>
      )}

      <div style={{ maxHeight: 520, overflow: 'auto' }}>
        <table className="ui-table">
          <thead>
            <tr>
              {selectable && <th style={{ position: 'sticky', top: 0, background: 'var(--ui-card)', width: 32 }}><input type="checkbox" checked={allOnPageSelected} onChange={toggleAll} aria-label="Select all" /></th>}
              {columns.map(c => (
                <th key={c.key} style={thSort(c)} onClick={() => toggleSort(c)} aria-sort={sortKey === c.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.label}{c.sortable && <span style={{ fontSize: 9, marginLeft: 4, opacity: sortKey === c.key ? 1 : 0.3 }}>{sortKey === c.key ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r, i) => {
              const k = rowKey(r, i)
              return (
                <tr key={k}>
                  {selectable && <td><input type="checkbox" checked={selected.has(k)} onChange={() => toggleOne(k)} aria-label="Select row" /></td>}
                  {columns.map(c => (
                    <td key={c.key}>
                      {c.editable && onEdit
                        ? <select className="ui-input" style={{ width: 'auto', padding: '2px 6px', fontSize: 12 }} value={val(c, r)} onChange={e => onEdit(r, c.key, e.target.value)}>
                            {(c.options || []).map(o => <option key={o} value={o}>{o}</option>)}
                          </select>
                        : (c.render ? c.render(r) : val(c, r))}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 2px', fontSize: 12, color: 'var(--ui-muted)' }}>
          <span>Showing {curPage * pageSize + 1}–{Math.min((curPage + 1) * pageSize, sorted.length)} of {sorted.length}</span>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={curPage === 0} style={chip(false)}>‹</button>
            {Array.from({ length: pages }).slice(0, 7).map((_, i) => <button key={i} onClick={() => setPage(i)} style={chip(i === curPage)}>{i + 1}</button>)}
            <button onClick={() => setPage(p => Math.min(pages - 1, p + 1))} disabled={curPage >= pages - 1} style={chip(false)}>›</button>
          </span>
        </div>
      )}
    </div>
  )
}

export default DataTable
