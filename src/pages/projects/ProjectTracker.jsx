import React, { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { authFetch } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import useFocusTrap from '../../hooks/useFocusTrap'
import { API_BASE } from '../../config/api'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useSite } from '../../context/SiteContext'
import TaskChecklist from '../../components/TaskChecklist'
import GuidedTour from '../../components/GuidedTour'
import { SiteIcon, resolveSiteIconSrc } from '../../components/SiteIcon'
import { ALL_NAV_GROUPS, isGroupVisibleForSite } from '../../config/nav'
import { selectableIdeas, buildProjectPrompt, canCopyPrompt } from '../../utils/ideaPrompt'

// Renders children into document.body so overflow:hidden on parent containers
// doesn't clip fixed overlays.
function Portal({ children }) {
  return createPortal(children, document.body)
}

const API = `${API_BASE}/api/pt`

// Fallback list used until /pt/models responds. The endpoint unions this with
// any model values actually recorded on tasks, so new Kiro models appear
// automatically without editing this file.
const BASE_MODELS = ['Auto','Claude Opus 4.8','Claude Sonnet 4.5','Claude Sonnet 4','Claude Haiku 4.5','Deepseek 3.2','MiniMax M2.5','MiniMac M2.1','GLM 5','Qwen3 Coder Next']

function useModels() {
  const [models, setModels] = useState(BASE_MODELS)
  useEffect(() => {
    let active = true
    authFetch(`${API}/models`)
      .then(r => (r.ok ? r.json() : null))
      .then(list => { if (active && Array.isArray(list) && list.length) setModels(list) })
      .catch(() => {})
    return () => { active = false }
  }, [])
  return models
}

const SHIRT_COLORS = { XS: 'var(--green)', S: 'var(--blue)', M: 'var(--yellow)', L: 'var(--orange)', XL: 'var(--red)' }
const TYPE_ICONS   = { Enhancement: '🚀', Bug: '🐛', 'Change Request': '🔄', Chore: '🧹', Spike: '🔬' }
const STATUS_COLORS = {
  Active: 'var(--green)', 'In Progress': 'var(--blue)', 'On Hold': 'var(--yellow)', Completed: 'var(--blue)', Cancelled: 'var(--red)',
  Idea: 'var(--purple)', Backlog: 'var(--gray-400)', 'In Review': 'var(--yellow)', Blocked: 'var(--orange)', Manual: '#14b8a6', Done: 'var(--green)',
  Planning: 'var(--gray-400)', Released: 'var(--green)',
}
const PRIORITY_COLORS = { Low: 'var(--green)', Medium: 'var(--blue)', High: 'var(--orange)', Critical: 'var(--red)' }

function ShirtBadge({ size }) {
  return <span className="badge" style={{ background: `${SHIRT_COLORS[size]}22`, color: SHIRT_COLORS[size] }}>{size}</span>
}
function StatusBadge({ status }) {
  return <span className="badge" style={{ background: `${STATUS_COLORS[status]}22`, color: STATUS_COLORS[status] }}>{status}</span>
}
function PriorityBadge({ priority }) {
  return <span className="badge" style={{ background: `${PRIORITY_COLORS[priority]}22`, color: PRIORITY_COLORS[priority] }}>{priority}</span>
}

const TASK_STATUSES = ['Idea','Backlog','In Progress','Blocked','Manual','In Review','Done','Cancelled']
const EMPTY_PROJECT = { id: null, name: '', description: '', status: 'Active', site_id: '' }

const EMPTY_RELEASE = { id: null, project_id: '', version: '', name: '', description: '', release_date: '', status: 'Planning', release_notes: '' }
const EMPTY_TASK = { id: null, project_id: '', release_id: '', title: '', description: '', plan: '', done: '', type: 'Enhancement', status: 'Idea', priority: 'Medium', shirt_size: 'S', assignee: 'Eric', est_hours: '', actual_hours: '', model: 'Auto', phase: '' }

// Shared label style for the task-editor fields (#2805) — matches the Plan/Done labels.
const FIELD_LABEL = { display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }

function useApi(url) {
  const [data, setData] = useState([])
  const urlRef = useRef(url)

  const load = useCallback(async () => {
    try {
      const r = await authFetch(urlRef.current)
      if (!r.ok) { setData([]); return }
      const json = await r.json()
      setData(Array.isArray(json) ? json : [])
    } catch (err) {
      console.error(`API Error loading ${urlRef.current}:`, err)
      setData([])
    }
  }, [])

  useEffect(() => {
    urlRef.current = url
    load()
  }, [url, load])

  return [data, load]
}

// ── Inline Project Detail ─────────────────────────────────────────────────────
// Renders as an expanded row directly below the selected project row.
function ProjectDetail({ project: initialProject, onRefresh, onClose }) {
  const [project, setProject] = useState(initialProject)
  const models = useModels()
  const [editingField, setEditingField] = useState(null)
  const [tasks, setTasks] = useState([])
  const [releases, setReleases] = useState([])
  const [editingTask, setEditingTask] = useState(null)
  const [addingTask, setAddingTask] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [dragIdx, setDragIdx] = useState(null)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterSize, setFilterSize] = useState('')
  const [filterPhase, setFilterPhase] = useState('')
  const [sortColumn, setSortColumn] = useState(null)
  const [sortDirection, setSortDirection] = useState('asc')
  const [collapsedGroups, setCollapsedGroups] = useState(new Set())
  // Phase groups auto-collapsed once because they're 100% done (#2808). Tracked in
  // a ref so a group is only auto-collapsed the first time it becomes complete —
  // a later manual expand is never undone.
  const autoCollapsedRef = useRef(new Set())
  const [groupBy, setGroupBy] = useState('phase')
  const [workTasksGroup, setWorkTasksGroup] = useState(null)
  const showToast = useToast()
  const newTask = { ...EMPTY_TASK, project_id: project.id }

  async function reorderTasks(fromIdx, toIdx) {
    if (fromIdx === toIdx) return
    const reordered = [...tasks]
    const [moved] = reordered.splice(fromIdx, 1)
    reordered.splice(toIdx, 0, moved)
    setTasks(reordered)
    // Persist new sort_order for all affected tasks
    for (let i = 0; i < reordered.length; i++) {
      if (reordered[i].sort_order !== i) {
        authFetch(`${API}/tasks/${reordered[i].id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...reordered[i], sort_order: i })
        }).catch(() => {})
      }
    }
  }

  function exportToMarkdown(proj, taskList) {
    const lines = []
    lines.push(`# ${proj.name}`)
    lines.push('')
    if (proj.description) { lines.push(`> ${proj.description}`); lines.push('') }
    lines.push(`**Status:** ${proj.status} | **Size:** ${proj.shirt_size || '—'}`)
    lines.push('')
    const done = (taskList || []).filter(t => t.status === 'Done').length
    const total = (taskList || []).length
    lines.push(`**Progress:** ${done}/${total} tasks (${total ? Math.round((done/total)*100) : 0}%)`)
    lines.push('')
    lines.push('## Tasks')
    lines.push('')
    lines.push('| # | Type | Title | Status | Priority | Size | Phase |')
    lines.push('|---|------|-------|--------|----------|------|-------|')
    ;(taskList || []).forEach(t => {
      lines.push(`| ${t.id} | ${t.type} | ${t.title} | ${t.status} | ${t.priority} | ${t.shirt_size} | ${t.phase || '—'} |`)
    })
    lines.push('')
    lines.push(`---`)
    lines.push(`*Exported from Denick Admin on ${new Date().toLocaleDateString()}*`)

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${proj.name.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function saveProjectField(field, value) {
    const updated = { ...project, [field]: value }
    setEditingField(null)
    try {
      const res = await authFetch(`${API}/projects/${project.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated)
      })
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Failed to save project field:', error)
        showToast(`Failed to save: ${error.error || 'Unknown error'}`, 'error')
        return
      }
      // Update UI only after successful save
      setProject(updated)
      showToast('Project updated', 'success')
      onRefresh()
    } catch (err) {
      console.error('Error saving project field:', err)
      showToast('Failed to save project', 'error')
    }
  }

  const loadTasks = useCallback(async () => {
    try {
      const [tr, rr] = await Promise.all([
        authFetch(`${API}/tasks?project_id=${project.id}`).then(r => r.ok ? r.json() : []),
        authFetch(`${API}/releases?project_id=${project.id}`).then(r => r.ok ? r.json() : []).catch(() => []),
      ])
      setTasks(Array.isArray(tr) ? tr.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)) : [])
      setReleases(Array.isArray(rr) ? rr : [])
    } catch (err) {
      console.error('Failed to load tasks for project', project.id, err)
    }
  }, [project.id])

  useEffect(() => { loadTasks() }, [loadTasks])

  async function updateTaskField(task, field, value) {
    await authFetch(`${API}/tasks/${task.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...task, [field]: value }),
    })
    loadTasks(); onRefresh()
  }

  async function saveTask(t) {
    if (!t.title) return
    const method = t.id ? 'PUT' : 'POST'
    const url = t.id ? `${API}/tasks/${t.id}` : `${API}/tasks`
    await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(t) })
    showToast(t.id ? 'Task updated' : 'Task created', 'success')
    
    // If task was moved to a different project, close this project detail and refresh parent
    if (t.id && t.project_id !== project.id) {
      setEditingTask(null)
      setAddingTask(false)
      onRefresh()
      onClose()
    } else {
      // Otherwise just reload tasks for current project
      setEditingTask(null)
      setAddingTask(false)
      loadTasks()
      onRefresh()
    }
  }

  async function delTask(id) {
    await authFetch(`${API}/tasks/${id}`, { method: 'DELETE' })
    showToast('Task deleted', 'info')
    setConfirmDelete(null)
    loadTasks(); onRefresh()
  }

  const done = (Array.isArray(tasks) ? tasks : []).filter(t => t.status === 'Done').length
  const pct  = (Array.isArray(tasks) ? tasks.length : 0) ? Math.round((done / (Array.isArray(tasks) ? tasks.length : 1)) * 100) : 0

  // Apply filters
  const filteredTasks = (Array.isArray(tasks) ? tasks : []).filter(t => {
    if (filterStatus && t.status !== filterStatus) return false
    if (filterPriority && t.priority !== filterPriority) return false
    if (filterSize && t.shirt_size !== filterSize) return false
    if (filterPhase && t.phase !== parseInt(filterPhase)) return false
    return true
  })

  // Group tasks by phase (default) or status. Each group carries a stable key,
  // display label, and color so the header/collapse logic stays generic.
  const toPhase = t => (t.phase == null || t.phase === '' ? null : parseInt(t.phase))
  let groupedTasks
  if (groupBy === 'status') {
    groupedTasks = TASK_STATUSES.reduce((acc, status) => {
      const group = filteredTasks.filter(t => t.status === status)
      if (group.length > 0) acc.push({ key: status, label: status, color: STATUS_COLORS[status], tasks: group })
      return acc
    }, [])
  } else {
    const phases = [...new Set(filteredTasks.map(toPhase))].sort((a, b) => {
      if (a == null) return 1
      if (b == null) return -1
      return a - b
    })
    groupedTasks = phases.map(ph => ({
      key: ph == null ? 'phase-none' : `phase-${ph}`,
      label: ph == null ? 'No Phase' : `Phase ${ph}`,
      color: 'var(--blue)',
      tasks: filteredTasks.filter(t => toPhase(t) === ph),
    }))
  }

  // Default-collapse any phase group that is 100% complete (#2808). Keyed on a
  // stable string of completed-group keys so the effect is a no-op unless the
  // set of completed phases changes; the ref guard collapses each only once.
  const completedPhaseKey = groupBy === 'phase'
    ? groupedTasks.filter(g => g.tasks.length > 0 && g.tasks.every(t => t.status === 'Done')).map(g => g.key).join(',')
    : ''
  useEffect(() => {
    if (!completedPhaseKey) return
    setCollapsedGroups(prev => {
      let changed = false
      const next = new Set(prev)
      for (const k of completedPhaseKey.split(',')) {
        if (!autoCollapsedRef.current.has(k)) { next.add(k); autoCollapsedRef.current.add(k); changed = true }
      }
      return changed ? next : prev
    })
  }, [completedPhaseKey])

  // Sort tasks within each group
  const sortedGroupedTasks = groupedTasks.map(group => ({
    ...group,
    tasks: [...group.tasks].sort((a, b) => {
      if (!sortColumn) return 0
      let aVal = a[sortColumn]
      let bVal = b[sortColumn]
      
      // Handle numeric comparisons
      if (sortColumn === 'phase' || sortColumn === 'est_hours' || sortColumn === 'actual_hours') {
        aVal = parseFloat(aVal) || 0
        bVal = parseFloat(bVal) || 0
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })
  }))

  // Helper to render sortable header
  const SortableHeader = ({ label, column, width }) => {
    const isActive = sortColumn === column
    return (
      <th
        onClick={() => {
          if (sortColumn === column) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
          } else {
            setSortColumn(column)
            setSortDirection('asc')
          }
        }}
        style={{
          padding: '0.5rem 0.75rem',
          textAlign: 'left',
          fontWeight: 700,
          color: isActive ? 'var(--blue)' : 'var(--text-muted)',
          fontSize: '0.7rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          width,
          cursor: 'pointer',
          userSelect: 'none',
          background: isActive ? 'var(--blue)11' : 'var(--gray-50)',
          transition: 'all 0.2s'
        }}
        title={`Click to sort by ${label}`}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          {label}
          {isActive && <span style={{ fontSize: '0.6rem' }}>{sortDirection === 'asc' ? '↑' : '↓'}</span>}
        </span>
      </th>
    )
  }

  return (
    <tr>
      <td colSpan={7} style={{ padding: 0, background: 'var(--gray-50)', borderTop: '2px solid var(--blue)' }}>
        <div data-tour="pt-detail" style={{ padding: '1.25rem 1.5rem' }}>

          {workTasksGroup && (
            <Portal>
              <div className="panel-overlay" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={e => e.target === e.currentTarget && setWorkTasksGroup(null)}>
                <WorkTasksModal project={project} group={workTasksGroup} onClose={() => setWorkTasksGroup(null)} />
              </div>
            </Portal>
          )}

          {/* Project meta */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 80, flexShrink: 0 }}>Name</span>
                {editingField === 'name' ? (
                  <input autoFocus defaultValue={project.name}
                    onBlur={e => saveProjectField('name', e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && saveProjectField('name', e.target.value)}
                    style={{ flex: 1, maxWidth: 400, padding: '0.25rem 0.5rem', border: '1px solid var(--blue)', borderRadius: 6, fontSize: '0.9rem', background: 'var(--card)', color: 'var(--text)' }} />
                ) : (
                  <span className="cell-editable" style={{ fontSize: '1rem', fontWeight: 700 }} onClick={() => setEditingField('name')}>{project.name}</span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 80, flexShrink: 0, paddingTop: 2 }}>Description</span>
                {editingField === 'description' ? (
                  <textarea autoFocus defaultValue={project.description} rows={2}
                    onBlur={e => saveProjectField('description', e.target.value)}
                    style={{ flex: 1, maxWidth: 600, padding: '0.25rem 0.5rem', border: '1px solid var(--blue)', borderRadius: 6, fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)', resize: 'vertical', fontFamily: 'inherit' }} />
                ) : (
                  <span className="cell-editable" style={{ fontSize: '0.85rem', color: project.description ? 'var(--text)' : 'var(--text-muted)' }} onClick={() => setEditingField('description')}>
                    {project.description || 'Click to add description...'}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', width: 80, flexShrink: 0 }}>Status</span>
                <select value={project.status} onChange={e => saveProjectField('status', e.target.value)}
                  style={{ fontSize: '0.8rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 6, background: `${STATUS_COLORS[project.status]}22`, color: STATUS_COLORS[project.status], fontWeight: 600, cursor: 'pointer' }}>
                  {['Active','In Progress','On Hold','Completed','Cancelled'].map(s => <option key={s}>{s}</option>)}
                </select>
                <ShirtBadge size={project.shirt_size} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
              <button className="btn-cancel" style={{ fontSize: '0.8rem' }} onClick={() => exportToMarkdown(project, tasks)}>📄 Export</button>
              <button className="btn-cancel" style={{ fontSize: '0.8rem' }} onClick={onClose}>Close</button>
            </div>
          </div>

          {/* KPIs + progress */}
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {[
                { label: 'Total',       value: (Array.isArray(tasks) ? tasks.length : 0),                                         color: 'var(--blue)' },
                { label: 'In Progress', value: (Array.isArray(tasks) ? tasks : []).filter(t => t.status === 'In Progress').length, color: 'var(--yellow)' },
                { label: 'In Review',   value: (Array.isArray(tasks) ? tasks : []).filter(t => t.status === 'In Review').length,   color: 'var(--orange)' },
                { label: 'Done',        value: done,                                                  color: 'var(--green)' },
              ].map(k => (
                <div key={k.label} style={{ background: 'var(--card)', borderRadius: 'var(--radius)', padding: '0.4rem 0.75rem', textAlign: 'center', border: '1px solid var(--border)', minWidth: 64 }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: k.color }}>{k.value}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{k.label}</div>
                </div>
              ))}
            </div>
            <div style={{ flex: 1, minWidth: 160 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                <span>Progress</span><span>{pct}%</span>
              </div>
              <div style={{ height: 8, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)', borderRadius: 4, transition: 'width 0.6s ease' }} />
              </div>
            </div>
          </div>

          {/* Task form — only show at top when ADDING a new task */}
          {addingTask && !editingTask && (
            <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: 700 }}>
              <input placeholder="Task title *" value={newTask.title}
                onChange={e => setAddingTask(t => ({ ...newTask, ...t, title: e.target.value }))}
                style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.5rem' }}>
                {[
                  { key: 'type',       opts: ['Enhancement','Bug','Change Request','Chore','Spike'] },
                  { key: 'status',     opts: ['Idea','Backlog','In Progress','Blocked','Manual','In Review','Done','Cancelled'] },
                  { key: 'priority',   opts: ['Low','Medium','High','Critical'] },
                  { key: 'shirt_size', opts: ['XS','S','M','L','XL'] },
                  { key: 'model',      opts: models },
                ].map(f => (
                  <select key={f.key} className="opp-filter" style={{ width: '100%' }}
                    value={(addingTask && addingTask[f.key]) || newTask[f.key]}
                    onChange={e => setAddingTask(t => ({ ...newTask, ...t, [f.key]: e.target.value }))}>
                    {f.opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr', gap: '0.5rem' }}>
                <input placeholder="Assignee" value={(addingTask && addingTask.assignee) || newTask.assignee}
                  onChange={e => setAddingTask(t => ({ ...newTask, ...t, assignee: e.target.value }))}
                  style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                />
                <input type="number" min="1" max="10" placeholder="Phase" value={(addingTask && addingTask.phase) ?? ''}
                  onChange={e => setAddingTask(t => ({ ...newTask, ...t, phase: e.target.value ? parseInt(e.target.value) : null }))}
                  style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                />
                <input type="number" step="0.5" min="0" placeholder="Est. Hours" value={(addingTask && addingTask.est_hours) ?? ''}
                  onChange={e => setAddingTask(t => ({ ...newTask, ...t, est_hours: e.target.value }))}
                  style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                />
                <input type="number" step="0.5" min="0" placeholder="Actual Hours" value={(addingTask && addingTask.actual_hours) ?? ''}
                  onChange={e => setAddingTask(t => ({ ...newTask, ...t, actual_hours: e.target.value }))}
                  style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                />
                <input type="number" min="1" placeholder="Project #" value={(addingTask && addingTask.project_id) ?? project.id}
                  onChange={e => setAddingTask(t => ({ ...newTask, ...t, project_id: e.target.value ? parseInt(e.target.value) : project.id }))}
                  style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                  title="Project number for this task (defaults to current project)"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--blue)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>📋 Plan</label>
                  <textarea rows={3} placeholder="What needs to be done..."
                    value={(addingTask && addingTask.plan) ?? ''}
                    onChange={e => setAddingTask(t => ({ ...newTask, ...t, plan: e.target.value }))}
                    style={{ width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--blue)', borderRadius: 'var(--radius)', fontSize: '0.82rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>✅ Done</label>
                  <textarea rows={3} placeholder="What was actually implemented..."
                    value={(addingTask && addingTask.done) ?? ''}
                    onChange={e => setAddingTask(t => ({ ...newTask, ...t, done: e.target.value }))}
                    style={{ width: '100%', padding: '0.4rem 0.6rem', border: '1px solid var(--green)', borderRadius: 'var(--radius)', fontSize: '0.82rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button className="btn-cancel" onClick={() => setAddingTask(false)}>Cancel</button>
                <button className="btn-save" onClick={() => saveTask(addingTask || newTask)} disabled={!(addingTask && addingTask.title)}>Save Task</button>
              </div>
            </div>
          )}

          {/* Tasks header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tasks</span>
            {!addingTask && (
              <button className="btn-save" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }} onClick={() => { setEditingTask(null); setAddingTask(newTask) }}>+ Add Task</button>
            )}
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>Filter:</span>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: filterStatus ? `${STATUS_COLORS[filterStatus]}11` : 'var(--card)', color: filterStatus ? STATUS_COLORS[filterStatus] : 'var(--text)', cursor: 'pointer', fontWeight: filterStatus ? 600 : 400 }}>
              <option value="">All Statuses</option>
              {TASK_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: filterPriority ? `${PRIORITY_COLORS[filterPriority]}11` : 'var(--card)', color: filterPriority ? PRIORITY_COLORS[filterPriority] : 'var(--text)', cursor: 'pointer', fontWeight: filterPriority ? 600 : 400 }}>
              <option value="">All Priorities</option>
              {['Low','Medium','High','Critical'].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <select value={filterSize} onChange={e => setFilterSize(e.target.value)}
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: filterSize ? `${SHIRT_COLORS[filterSize]}11` : 'var(--card)', color: filterSize ? SHIRT_COLORS[filterSize] : 'var(--text)', cursor: 'pointer', fontWeight: filterSize ? 600 : 400 }}>
              <option value="">All Sizes</option>
              {['XS','S','M','L','XL'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filterPhase} onChange={e => setFilterPhase(e.target.value)}
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: filterPhase ? 'var(--blue)11' : 'var(--card)', color: filterPhase ? 'var(--blue)' : 'var(--text)', cursor: 'pointer', fontWeight: filterPhase ? 600 : 400 }}>
              <option value="">All Phases</option>
              {[1,2,3,4,5,6,7,8,9,10].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            {(filterStatus || filterPriority || filterSize || filterPhase) && (
              <button onClick={() => { setFilterStatus(''); setFilterPriority(''); setFilterSize(''); setFilterPhase('') }}
                style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: 'none', border: '1px solid var(--gray-200)', borderRadius: 4, cursor: 'pointer', color: 'var(--red)' }}>
                ✕ Clear
              </button>
            )}
            <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              Group by
              <select value={groupBy} onChange={e => { setGroupBy(e.target.value); setCollapsedGroups(new Set()); autoCollapsedRef.current = new Set() }}
                style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: 'var(--card)', color: 'var(--text)', cursor: 'pointer', fontWeight: 600 }}>
                <option value="phase">Phase</option>
                <option value="status">Status</option>
              </select>
            </label>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
              {filteredTasks.length} of {(Array.isArray(tasks) ? tasks : []).length} tasks
            </span>
          </div>

          {/* Tasks table */}
          <div style={{ marginBottom: releases.length ? '1.25rem' : 0, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', background: 'var(--gray-50)' }}>
                  <SortableHeader label="Ph" column="phase" width="4%" />
                  <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', width: '4%' }}>Type</th>
                  <SortableHeader label="ID" column="id" width="4%" />
                  <SortableHeader label="Title" column="title" width="28%" />
                  <SortableHeader label="Status" column="status" width="11%" />
                  <SortableHeader label="Priority" column="priority" width="9%" />
                  <SortableHeader label="Size" column="shirt_size" width="7%" />
                  <SortableHeader label="Assignee" column="assignee" width="10%" />
                  <SortableHeader label="Model" column="model" width="10%" />
                  <SortableHeader label="Est" column="est_hours" width="6%" />
                  <SortableHeader label="Actual" column="actual_hours" width="6%" />
                  <th style={{ padding: '0.5rem 0.75rem', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', width: '6%' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.length > 0 ? sortedGroupedTasks.map(group => (
                  <React.Fragment key={group.key}>
                    {/* Group header (phase or status) */}
                    <tr style={{ cursor: 'pointer' }} onClick={() => setCollapsedGroups(prev => { const next = new Set(prev); next.has(group.key) ? next.delete(group.key) : next.add(group.key); return next })}>
                      <td colSpan={12} style={{ padding: '0.5rem 0.75rem', background: `${group.color}11`, borderBottom: `2px solid ${group.color}44`, borderTop: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.7rem', transition: 'transform 0.2s', transform: collapsedGroups.has(group.key) ? 'rotate(-90deg)' : 'rotate(0deg)', display: 'inline-block' }}>▼</span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: group.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{group.label}</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>({group.tasks.length})</span>
                          {/* Per-status breakdown when grouped by phase (#2807): In Progress / In Review / Done,
                              each in its status color. Only shown when non-zero to avoid clutter. */}
                          {groupBy === 'phase' && ['In Progress', 'In Review', 'Done'].map(s => {
                            const n = group.tasks.filter(t => t.status === s).length
                            if (!n) return null
                            return (
                              <span key={s} title={`${n} ${s}`}
                                style={{ fontSize: '0.64rem', fontWeight: 700, color: STATUS_COLORS[s], background: `${STATUS_COLORS[s]}1e`, padding: '0.05rem 0.4rem', borderRadius: 999 }}>
                                {n} {s}
                              </span>
                            )
                          })}
                          <button
                            onClick={e => { e.stopPropagation(); setWorkTasksGroup(group) }}
                            title="Build a #work-tasks prompt for these tasks"
                            style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 600, padding: '0.15rem 0.5rem', border: `1px solid ${group.color}66`, borderRadius: 4, background: `${group.color}11`, color: group.color, cursor: 'pointer', whiteSpace: 'nowrap' }}
                          >⚡ Work Tasks</button>
                        </div>
                      </td>
                    </tr>
                    {!collapsedGroups.has(group.key) && group.tasks.map((t, idx) => (
                  <React.Fragment key={t.id}>
                  <tr
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={e => e.preventDefault()}
                    onDrop={() => { reorderTasks(dragIdx, idx); setDragIdx(null) }}
                    onDragEnd={() => setDragIdx(null)}
                    style={{ borderBottom: '1px solid var(--border)', background: dragIdx === idx ? 'var(--gray-100)' : 'var(--card)', transition: 'background 0.2s', cursor: 'grab' }}
                    onMouseEnter={e => { if (dragIdx === null) e.currentTarget.style.background = 'var(--gray-50)' }}
                    onMouseLeave={e => { if (dragIdx === null) e.currentTarget.style.background = 'var(--card)' }}
                  >                    <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: 700, color: t.phase ? 'var(--blue)' : 'var(--text-muted)' }}>{t.phase || '—'}</td>
                    <td style={{ padding: '0.5rem 0.75rem', fontSize: '1rem' }}>{TYPE_ICONS[t.type]}</td>
                    <td style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--brand)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                      onClick={() => { setAddingTask(false); setEditingTask(editingTask?.id === t.id ? null : { ...t, release_id: t.release_id ?? '' }) }}>
                      #{t.id}
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem', fontWeight: 500, color: 'var(--text)' }}>
                      <div style={{ marginBottom: '0.25rem' }}>{t.title}</div>
                      {t.plan && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.15rem', maxHeight: '2.4em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'pre-wrap', lineHeight: 1.2 }}>
                          📋 {t.plan}
                        </div>
                      )}
                      {Array.isArray(t.checklist) && t.checklist.length > 0 && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          ☑️ {t.checklist.filter(c => c.done).length}/{t.checklist.length}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>
                      <select value={t.status} onChange={e => updateTaskField(t, 'status', e.target.value)}
                        style={{ fontSize: '0.72rem', padding: '0.2rem 0.4rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: `${STATUS_COLORS[t.status]}22`, color: STATUS_COLORS[t.status], fontWeight: 600, cursor: 'pointer', width: '100%' }}>
                        {TASK_STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>
                      <ShirtBadge size={t.shirt_size} />
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {t.assignee || '—'}
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem' }}>
                      <select value={t.model || 'Auto'} onChange={e => updateTaskField(t, 'model', e.target.value)}
                        style={{ fontSize: '0.72rem', padding: '0.2rem 0.4rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: 'var(--gray-50)', cursor: 'pointer', width: '100%' }}>
                        {models.map(o => <option key={o}>{o}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {t.est_hours ? `${t.est_hours}h` : '—'}
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center', color: t.actual_hours ? 'var(--text)' : 'var(--text-muted)', fontSize: '0.8rem', fontWeight: t.actual_hours ? 600 : 400 }}>
                      {t.actual_hours ? `${t.actual_hours}h` : '—'}
                    </td>
                    <td style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center' }}>
                        <button className="row-hover-btn" style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }} onClick={() => { setAddingTask(false); setEditingTask(editingTask?.id === t.id ? null : { ...t, release_id: t.release_id ?? '' }) }}>Edit</button>
                        <button className="row-hover-btn danger" style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }} onClick={() => setConfirmDelete(t.id)}>✕</button>
                      </div>
                    </td>
                  </tr>
                  {/* Inline edit form beneath this task row */}
                  {editingTask?.id === t.id && (
                    <tr>
                      <td colSpan={12} style={{ padding: 0, background: 'var(--gray-50)', borderBottom: '2px solid var(--blue)' }}>
                        <div style={{ padding: '0.75rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: 960 }}>
                          <input placeholder="Task title *" value={editingTask.title}
                            onChange={e => setEditingTask(t => ({ ...t, title: e.target.value }))}
                            style={{ padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                          />
                          {/* Status, priority, size, assignee, model & est. hours are edited inline on the task row — not repeated here */}
                          {/* Each control is labeled so it's clear what it is (#2805). */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                            <div>
                              <label style={FIELD_LABEL}>Type</label>
                              <select className="opp-filter" style={{ width: '100%' }}
                                value={editingTask.type}
                                onChange={e => setEditingTask(t => ({ ...t, type: e.target.value }))}>
                                {['Enhancement','Bug','Change Request','Chore','Spike'].map(o => <option key={o}>{o}</option>)}
                              </select>
                            </div>
                            <div>
                              <label style={FIELD_LABEL}>Phase</label>
                              <input type="number" min="1" max="10" placeholder="Phase" value={editingTask.phase ?? ''}
                                onChange={e => setEditingTask(t => ({ ...t, phase: e.target.value ? parseInt(e.target.value) : null }))}
                                style={{ width: '100%', boxSizing: 'border-box', padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                              />
                            </div>
                            <div>
                              <label style={FIELD_LABEL}>Actual Hours</label>
                              <input type="number" step="0.5" min="0" placeholder="Actual Hours" value={editingTask.actual_hours ?? ''}
                                onChange={e => setEditingTask(t => ({ ...t, actual_hours: e.target.value }))}
                                style={{ width: '100%', boxSizing: 'border-box', padding: '0.4rem 0.6rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }}
                              />
                            </div>
                            <div>
                              <label style={{ ...FIELD_LABEL, color: 'var(--orange)' }}>Move to Project #</label>
                              <input type="number" min="1" placeholder="Move to Project #" value={editingTask.project_id ?? ''}
                                onChange={e => setEditingTask(t => ({ ...t, project_id: e.target.value ? parseInt(e.target.value) : null }))}
                                style={{ width: '100%', boxSizing: 'border-box', padding: '0.4rem 0.6rem', border: '2px solid var(--orange)', borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--orange)', fontWeight: 600 }}
                                title="Enter project number to move this task to a different project"
                              />
                            </div>
                          </div>
                          {/* Plan then Done stacked (#2806) — each spans the full (now wider) form width. */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--blue)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>📋 Plan</label>
                              <textarea rows={5} placeholder="What needs to be done..."
                                value={editingTask.plan ?? ''}
                                onChange={e => setEditingTask(t => ({ ...t, plan: e.target.value }))}
                                style={{ width: '100%', boxSizing: 'border-box', padding: '0.4rem 0.6rem', border: '1px solid var(--blue)', borderRadius: 'var(--radius)', fontSize: '0.82rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>✅ Done</label>
                              <textarea rows={5} placeholder="What was actually implemented..."
                                value={editingTask.done ?? ''}
                                onChange={e => setEditingTask(t => ({ ...t, done: e.target.value }))}
                                style={{ width: '100%', boxSizing: 'border-box', padding: '0.4rem 0.6rem', border: '1px solid var(--green)', borderRadius: 'var(--radius)', fontSize: '0.82rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }}
                              />
                            </div>
                          </div>
                          <TaskChecklist
                            checklist={editingTask.checklist}
                            onChange={cl => setEditingTask(t => ({ ...t, checklist: cl }))}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
                            <button className="btn-cancel" onClick={() => setEditingTask(null)}>Cancel</button>
                            <button className="btn-save" onClick={() => saveTask(editingTask)} disabled={!editingTask.title}>Save Task</button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                ))}
                  </React.Fragment>
                )) : (
                  <tr>
                    <td colSpan={12} style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '1rem', background: 'var(--card)', borderRadius: 'var(--radius)', border: '1px dashed var(--border)' }}>
                      No tasks yet — add one above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Releases */}
          {releases.length > 0 && (
            <>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Releases</div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {Array.isArray(releases) && releases.map(r => (
                  <div key={r.id} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem 0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--brand)' }}>{r.version}</span>
                    {r.name && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.name}</span>}
                    <StatusBadge status={r.status} />
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{Number(r.done_count ?? 0)}/{Number(r.task_count ?? 0)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete Task?"
        message="This will permanently delete this task. This cannot be undone."
        onConfirm={() => delTask(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
      </td>
    </tr>
  )
}
// Collapse a set of task ids into a compact expression the #work-tasks flow
// understands: consecutive runs become "a to b", the rest stay comma-separated.
// e.g. [1887,1888,1889,1891] -> "1887 to 1889, 1891"
function compressIds(ids) {
  const s = [...new Set(ids)].sort((a, b) => a - b)
  if (!s.length) return ''
  const parts = []
  let start = s[0], prev = s[0]
  for (let i = 1; i <= s.length; i++) {
    if (s[i] === prev + 1) { prev = s[i]; continue }
    parts.push(start === prev ? `${start}` : `${start} to ${prev}`)
    start = s[i]; prev = s[i]
  }
  return parts.join(', ')
}

// Popup opened from a phase (or status) group header. Lists that group's tasks
// with checkboxes and builds a ready-to-paste #work-tasks prompt for the
// selected ids. Copy-only — it does not start the work itself.
function WorkTasksModal({ project, group, onClose }) {
  const trapRef = useFocusTrap(true)
  const allIds = group.tasks.map(t => t.id)
  const [selected, setSelected] = useState(new Set(allIds))
  const [copied, setCopied] = useState(false)

  const toggle = id => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const allOn = selected.size === allIds.length && allIds.length > 0
  const toggleAll = () => setSelected(allOn ? new Set() : new Set(allIds))

  const chosen = allIds.filter(id => selected.has(id))
  const idExpr = compressIds(chosen)
  const promptText = idExpr ? `#work-tasks work tasks ${idExpr}` : ''

  async function copyPrompt() {
    if (!promptText) return
    try {
      await navigator.clipboard.writeText(promptText)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = promptText
      document.body.appendChild(ta)
      ta.select()
      try { document.execCommand('copy') } catch { /* ignore */ }
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      ref={trapRef}
      className="modal"
      style={{ width: 560, padding: 0, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="work-tasks-title"
    >
      <div className="modal-header">
        <h3 id="work-tasks-title">⚡ Work Tasks — {group.label}</h3>
        <button className="panel-close" onClick={onClose} aria-label="Close dialog">✕</button>
      </div>
      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto' }}>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Project #{project.id} · {project.name} — {chosen.length} of {allIds.length} selected
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', paddingBottom: '0.25rem', borderBottom: '1px solid var(--border)' }}>
          <input type="checkbox" checked={allOn} onChange={toggleAll} /> Select all
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: 260, overflowY: 'auto' }}>
          {group.tasks.map(t => (
            <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', cursor: 'pointer', padding: '0.3rem 0.4rem', borderRadius: 4, background: selected.has(t.id) ? 'var(--gray-50)' : 'transparent' }}>
              <input type="checkbox" checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
              <span style={{ fontFamily: 'monospace', color: 'var(--brand)', fontWeight: 600 }}>#{t.id}</span>
              <span style={{ flex: 1, color: 'var(--text)' }}>{t.title}</span>
              <span className="badge" style={{ background: `${STATUS_COLORS[t.status] || 'var(--gray-400)'}22`, color: STATUS_COLORS[t.status] || 'var(--gray-400)', fontSize: '0.68rem' }}>{t.status}</span>
            </label>
          ))}
        </div>
        <div className="modal-field">
          <label>Prompt preview — paste into Kiro</label>
          <textarea
            readOnly
            value={promptText}
            rows={2}
            style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.8rem', padding: '0.6rem 0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', background: 'var(--gray-50)', color: 'var(--text)', resize: 'vertical', boxSizing: 'border-box' }}
          />
          {!promptText && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>Select at least one task to build the prompt.</div>}
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn-cancel" onClick={onClose}>Close</button>
        <button className="btn-save" onClick={copyPrompt} disabled={!promptText} style={copied ? { background: 'var(--green)' } : undefined}>
          {copied ? '✓ Copied!' : '📋 Copy Prompt'}
        </button>
      </div>
    </div>
  )
}

// ── Project New/Edit Modal ────────────────────────────────────────────────────
// Builds a ready-to-paste #project-creation prompt (with explicit site) that the
// user copies into Kiro. Defaults the site to whatever the Site Selector is on.
// A site's logo: tries its brand logo (/site-logos), then the square site-icon,
// then the emoji — same resolution as the Tab Matrix in Site Management.
function SiteMark({ site, height = 18 }) {
  const slug = String(site?.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  const srcs = [slug ? `/site-logos/${slug}.svg` : null, resolveSiteIconSrc(site)].filter(Boolean)
  const [i, setI] = useState(0)
  if (i >= srcs.length) return <span style={{ fontSize: height }}>{site?.icon || '🌐'}</span>
  return <img src={srcs[i]} alt="" onError={() => setI(x => x + 1)} style={{ height, maxWidth: 90, width: 'auto', objectFit: 'contain', verticalAlign: 'middle', flexShrink: 0 }} />
}

// Logo-aware site picker (a native <select> can't render images).
function SitePicker({ sites, value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const k = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [open])
  const selected = sites.find(s => s.id === Number(value))
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button type="button" className="opp-filter" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', textAlign: 'left', cursor: 'pointer' }}>
        {selected
          ? <><SiteMark site={selected} /><span style={{ flex: 1 }}>{selected.name}</span></>
          : <span style={{ flex: 1, color: 'var(--text-muted)' }}>Select a site…</span>}
        <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div role="listbox" style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, marginTop: 2, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, boxShadow: 'var(--shadow-lg)', maxHeight: 260, overflowY: 'auto' }}>
          {sites.map(s => (
            <button key={s.id} type="button" role="option" aria-selected={s.id === Number(value)} onClick={() => { onChange(s.id); setOpen(false) }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 0.6rem', background: s.id === Number(value) ? 'rgba(59,130,246,0.08)' : 'transparent', border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left', color: 'var(--text)', fontSize: '0.85rem' }}>
              <SiteMark site={s} /><span>{s.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Copy text to the clipboard, returning whether it actually succeeded. Callers
// that gate a destructive/stateful follow-up (e.g. marking ideas "Asked") on the
// copy must check this, so a clipboard failure never reports false success.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch { return false }
  }
}

function AIProjectModal({ sites, activeSite, onClose }) {
  const trapRef = useFocusTrap(true)
  const [siteId, setSiteId] = useState(activeSite?.id ?? '')
  const [title, setTitle] = useState('')
  const [bullets, setBullets] = useState([''])
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const showToast = useToast()

  // Resume: load the selected site's saved Idea Bucket into the bullets.
  useEffect(() => {
    if (!siteId) return
    authFetch(`${API}/idea-bucket?site_id=${siteId}`)
      .then(r => (r.ok ? r.json() : []))
      .then(rows => { if (rows.length) setBullets(rows.map(x => x.text)) })
      .catch(() => {})
  }, [siteId])

  // Save the current bullets to the site's bucket so they persist across sessions.
  // Non-destructive: append only the bullets that aren't already in the bucket.
  // Existing items keep their status, impact/effort, nav context and asked history
  // (the old flow deleted and recreated the whole bucket, wiping all of that).
  async function saveToBucket() {
    if (!siteId) return
    setSaving(true)
    try {
      const existing = await authFetch(`${API}/idea-bucket?site_id=${siteId}`).then(r => (r.ok ? r.json() : []))
      const have = new Set((existing || []).map(x => String(x.text).trim().toLowerCase()))
      const lines = bullets.map(b => b.trim()).filter(Boolean)
      const toAdd = lines.filter(l => !have.has(l.toLowerCase()))
      if (toAdd.length) {
        await authFetch(`${API}/idea-bucket`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site_id: siteId, items: toAdd }) })
      }
      showToast(toAdd.length ? `Saved ${toAdd.length} new idea${toAdd.length > 1 ? 's' : ''} (existing ideas kept)` : 'Already in the bucket — nothing new to add', 'success')
    } catch { showToast('Save failed', 'error') }
    setSaving(false)
  }

  const siteName = sites.find(s => s.id === Number(siteId))?.name || ''
  const cleanBullets = bullets.map(b => b.trim()).filter(Boolean)
  const header = `#project-creation ${[siteName, title.trim()].filter(Boolean).join(' — ')}:`
  const promptText = [header, ...cleanBullets.map(b => `- ${b}`)].join('\n')
  const canCopy = !!siteName && !!title.trim() && cleanBullets.length > 0

  const updateBullet = (i, val) => setBullets(bs => bs.map((b, idx) => idx === i ? val : b))
  const addBullet = () => setBullets(bs => [...bs, ''])
  const addBulletAfter = i => setBullets(bs => [...bs.slice(0, i + 1), '', ...bs.slice(i + 1)])
  const removeBullet = i => setBullets(bs => bs.length > 1 ? bs.filter((_, idx) => idx !== i) : [''])

  async function copyPrompt() {
    const ok = await copyText(promptText)
    if (!ok) { showToast('Copy failed — select the prompt text and copy manually.', 'error'); return }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const bulletInputStyle = { flex: 1, padding: '0.5rem 0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.9rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', boxSizing: 'border-box' }

  return (
    <div
      ref={trapRef}
      className="modal"
      style={{ width: 640, padding: 0, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-project-title"
    >
      <div className="modal-header">
        <h3 id="ai-project-title">🤖 AI Project — build a prompt for Kiro</h3>
        <button className="panel-close" onClick={onClose} aria-label="Close dialog">✕</button>
      </div>
      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
        <div className="modal-field">
          <label htmlFor="ai-site">Site *</label>
          <SitePicker sites={sites} value={siteId} onChange={id => setSiteId(id)} />
        </div>
        <div className="modal-field">
          <label htmlFor="ai-title">Title *</label>
          <input id="ai-title" value={title} placeholder="e.g. Research Tab Enhancements" onChange={e => setTitle(e.target.value)} />
        </div>
        <div className="modal-field">
          <label>Bullet points *</label>
          {bullets.map((b, i) => (
            <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.4rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>•</span>
              <input
                value={b}
                placeholder={`What should this project do? (${i + 1})`}
                onChange={e => updateBullet(i, e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addBulletAfter(i) } }}
                style={bulletInputStyle}
              />
              <button className="panel-close" onClick={() => removeBullet(i)} aria-label="Remove bullet" title="Remove" style={{ flexShrink: 0 }}>✕</button>
            </div>
          ))}
          <button className="btn-cancel" onClick={addBullet} style={{ fontSize: '0.8rem', alignSelf: 'flex-start' }}>+ Add bullet</button>
        </div>
        <div className="modal-field">
          <label>Prompt preview — paste into Kiro</label>
          <textarea
            readOnly
            value={promptText}
            rows={Math.min(Math.max(cleanBullets.length + 2, 4), 16)}
            style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.8rem', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', background: 'var(--gray-50)', color: 'var(--text)', resize: 'vertical', boxSizing: 'border-box' }}
          />
          {!canCopy && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>Pick a site, add a title, and at least one bullet to enable copy.</div>}
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn-cancel" onClick={onClose}>Close</button>
        <button className="btn-cancel" onClick={saveToBucket} disabled={saving || !siteId} title="Save these bullets to the site's Idea Bucket to resume later">
          {saving ? 'Saving...' : '💾 Save'}
        </button>
        <button className="btn-save" onClick={copyPrompt} disabled={!canCopy} style={copied ? { background: 'var(--green)' } : undefined}>
          {copied ? '✓ Copied!' : '📋 Copy Prompt'}
        </button>
      </div>
    </div>
  )
}

function ProjectModal({ editing, setEditing, save, templates = [], selectedTemplate, setSelectedTemplate }) {
  const trapRef = useFocusTrap(true)
  const { sites } = useSite()

  return (
    <div
      ref={trapRef}
      className="modal"
      style={{ width: 600, padding: 0, maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
    >
      <div className="modal-header">
        <h3 id="project-modal-title">{editing.id ? 'Edit Project' : 'New Project'}</h3>
        <button className="panel-close" onClick={() => setEditing(null)} aria-label="Close dialog">✕</button>
      </div>
      <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
        <div className="modal-field">
          <label htmlFor="proj-name">Project Name *</label>
          <input id="proj-name" value={editing.name} placeholder="e.g. Affiliate Marketing Phase 2" onChange={e => setEditing(p => ({ ...p, name: e.target.value }))} />
        </div>
        <div className="modal-field">
          <label htmlFor="proj-desc">Description</label>
          <textarea id="proj-desc" rows={3} value={editing.description} placeholder="What is this project about?" onChange={e => setEditing(p => ({ ...p, description: e.target.value }))}
            style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.9rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }} />
        </div>
        <div className="modal-field">
          <label htmlFor="proj-status">Status</label>
          <select id="proj-status" className="opp-filter" style={{ width: '100%' }} value={editing.status} onChange={e => setEditing(p => ({ ...p, status: e.target.value }))}>
            {['Active','In Progress','On Hold','Completed','Cancelled'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="modal-field">
          <label htmlFor="proj-site">Site</label>
          <select id="proj-site" className="opp-filter" style={{ width: '100%' }} value={editing.site_id || ''} onChange={e => setEditing(p => ({ ...p, site_id: e.target.value ? parseInt(e.target.value) : null }))}>
            <option value="">All Sites</option>
            {sites.map(s => <option key={s.id} value={s.id}>{s.icon || '🌐'} {s.name}</option>)}
          </select>
        </div>
        {/* Template selector — only for new projects */}
        {!editing.id && templates.length > 0 && (
          <div className="modal-field">
            <label htmlFor="proj-template">Template (auto-populate tasks)</label>
            <select id="proj-template" className="opp-filter" style={{ width: '100%' }} value={selectedTemplate} onChange={e => setSelectedTemplate(e.target.value)}>
              <option value="">No template — start empty</option>
              {templates.map(t => <option key={t.id} value={t.id}>{t.icon} {t.name} — {t.description}</option>)}
            </select>
            {selectedTemplate && (
              <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', background: 'var(--gray-50)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                  Will create {templates.find(t => t.id === selectedTemplate)?.tasks.length || 0} tasks:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                  {templates.find(t => t.id === selectedTemplate)?.tasks.map((task, i) => (
                    <span key={i} className="badge" style={{ fontSize: '0.7rem', background: 'var(--gray-100)', color: 'var(--text)' }}>{task.title}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="modal-footer">
        <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
        <button className="btn-save" onClick={save} disabled={!editing.name}>Save Project</button>
      </div>
    </div>
  )
}

// ── Projects ──────────────────────────────────────────────────────────────────
function Projects({ projects: projectsProp, onReload }) {
  const { sites, activeSite } = useSite()
  const showToast = useToast()
  const [projects, reload] = projectsProp ? [projectsProp, () => {}] : useApi(`${API}/projects`)
  const [healthData, setHealthData] = useState([])
  const [editing, setEditing] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [filterStatus, setFilterStatus] = useState('')

  const [templates, setTemplates] = useState([])
  const [selectedTemplate, setSelectedTemplate] = useState('')
  const [showAIProject, setShowAIProject] = useState(false)
  // Guided "Take a Tour" of the Projects tab (#tour). Button-launched; remembers
  // once seen so the pulse hint only shows to first-timers.
  const [tourOpen, setTourOpen] = useState(false)
  const [tourSeen] = useState(() => { try { return localStorage.getItem('pt_projects_tour_seen') === '1' } catch { return false } })
  const [collapsedGroups, setCollapsedGroups] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pt_projects_collapsed')) || { Closed: true } } catch { return { Closed: true } }
  })
  const toggleGroup = g => setCollapsedGroups(prev => {
    const next = { ...prev, [g]: !prev[g] }
    try { localStorage.setItem('pt_projects_collapsed', JSON.stringify(next)) } catch { /* ignore */ }
    return next
  })

  // Fetch health scores
  useEffect(() => {
    authFetch(`${API}/project-health`)
      .then(r => r.ok ? r.json() : [])
      .then(d => setHealthData(Array.isArray(d) ? d : []))
      .catch(() => {})
  }, [])

  // Fetch templates
  useEffect(() => {
    authFetch(`${API}/starter-templates`)
      .then(r => r.ok ? r.json() : [])
      .then(d => setTemplates(Array.isArray(d) ? d : []))
      .catch(() => {})
  }, [])

  function reloadAll() { reload(); onReload?.() }

  const STATUS_ORDER = ['Active','In Progress','On Hold','Completed','Cancelled']

  const visible = (Array.isArray(projects) ? projects : [])
    .filter(p => !filterStatus || p.status === filterStatus)
    .sort((a, b) => {
      const aComp = a.status === 'Completed' || a.status === 'Cancelled'
      const bComp = b.status === 'Completed' || b.status === 'Cancelled'
      if (aComp !== bComp) return aComp ? 1 : -1
      return STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
    })

  async function save() {
    if (!editing.name) return
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `${API}/projects/${editing.id}` : `${API}/projects`
    const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    const data = await res.json()
    // Apply template if creating new project with template selected
    if (!editing.id && selectedTemplate && data.id) {
      await authFetch(`${API}/apply-starter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: data.id, template_id: selectedTemplate })
      })
    }
    setSelectedTemplate('')
    reload(); setEditing(null)
  }

  async function del(id) {
    if (!confirm('Delete project and all its tasks/releases?')) return
    await authFetch(`${API}/projects/${id}`, { method: 'DELETE' })
    reload()
    if (expandedId === id) setExpandedId(null)
  }
  // Inline status change from a collapsed row (PUT requires the full project body).
  // Bug fix (#2810): this used to call the local `reload`, which is a no-op when
  // the list is driven by the `projects` prop (the normal case) — so the write
  // succeeded server-side but the UI never refreshed and it looked like nothing
  // happened. Use reloadAll() so the parent refetches. Also toast, since moving a
  // project to Completed/Cancelled drops it into the collapsed "Closed" group.
  async function updateStatus(p, status) {
    if (status === p.status) return
    try {
      const res = await authFetch(`${API}/projects/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...p, status }) })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || `HTTP ${res.status}`)
      reloadAll()
      const closed = status === 'Completed' || status === 'Cancelled'
      showToast(closed ? `"${p.name}" → ${status} (moved to Closed)` : `"${p.name}" → ${status}`, 'success')
    } catch (err) {
      showToast(`Couldn't update status: ${err.message}`, 'error')
    }
  }

  // Group projects into Open (Active/In Progress/On Hold) and Closed
  // (Completed/Cancelled) collapsible sections. Closed starts collapsed.
  const OPEN_STATUSES = ['Active', 'In Progress', 'On Hold']
  const projectGroups = [
    { key: 'Open', color: 'var(--green)', items: visible.filter(p => OPEN_STATUSES.includes(p.status)) },
    { key: 'Closed', color: 'var(--text-muted)', items: visible.filter(p => !OPEN_STATUSES.includes(p.status)) },
  ]
  // The tour spotlights one representative row — the first Open project (or the
  // first visible one). Only that row carries the data-tour anchors (#tour).
  const firstTourId = (projectGroups.find(g => g.key === 'Open')?.items[0] || visible[0])?.id

  function renderProjectRow(p) {
    const isExpanded = expandedId === p.id
    const health = healthData.find(h => h.id === p.id)
    const tourRow = p.id === firstTourId
    return (
      <React.Fragment key={p.id}>
        <tr
          className="opp-row-clickable"
          style={{ background: isExpanded ? 'rgba(2,113,235,0.06)' : undefined }}
          onClick={() => setExpandedId(isExpanded ? null : p.id)}
        >
          <td data-tour={tourRow ? 'pt-expand' : undefined} style={{ textAlign: 'center', color: 'var(--blue)', fontSize: '0.75rem', fontWeight: 700 }}>
            {isExpanded ? '▼' : '▶'}
          </td>
          <td className="opp-name" data-tour={tourRow ? 'pt-name' : undefined} style={{ fontWeight: isExpanded ? 700 : 500 }}><span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginRight: '0.4rem' }}>#{p.id}</span>{p.name}</td>
          <td style={{ fontSize: '0.82rem' }}>{(() => { const s = sites.find(s => s.id === p.site_id); return s ? <><SiteIcon siteId={s.id} site={s} size={16} /> {s.name}</> : '—' })()}</td>
          <td data-tour={tourRow ? 'pt-status' : undefined} onClick={e => e.stopPropagation()}>
            <select
              value={p.status}
              onChange={e => updateStatus(p, e.target.value)}
              title="Change status without expanding"
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', border: '1px solid var(--gray-200)', borderRadius: 4, background: `${STATUS_COLORS[p.status]}22`, color: STATUS_COLORS[p.status], fontWeight: 600, cursor: 'pointer' }}
            >
              {['Active','In Progress','On Hold','Completed','Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </td>
          <td data-tour={tourRow ? 'pt-health' : undefined}>
            {health ? (
              <div title={`Health: ${health.score}/100 | Stale: ${health.staleTasks} | Velocity: ${health.velocityTrend >= 0 ? '+' : ''}${health.velocityTrend}`} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 800, color: 'white', background: health.score >= 80 ? 'var(--green)' : health.score >= 60 ? 'var(--yellow)' : health.score >= 40 ? 'var(--orange)' : 'var(--red)' }}>
                  {health.score}
                </div>
              </div>
            ) : (
              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>
            )}
          </td>
          <td data-tour={tourRow ? 'pt-size' : undefined}><ShirtBadge size={p.shirt_size} /></td>
          <td data-tour={tourRow ? 'pt-tasks' : undefined}>{Number(p.done_count ?? 0)}/{Number(p.task_count ?? 0)}</td>
          <td data-tour={tourRow ? 'pt-actions' : undefined} onClick={e => e.stopPropagation()}>
            <div className="row-hover-actions" style={{ opacity: 1 }}>
              <button className="row-hover-btn" onClick={() => setEditing({ ...p })}>Edit</button>
              <button className="row-hover-btn danger" onClick={() => del(p.id)}>Delete</button>
            </div>
          </td>
        </tr>
        {isExpanded && (
          <ProjectDetail
            project={p}
            onRefresh={reloadAll}
            onClose={() => setExpandedId(null)}
          />
        )}
      </React.Fragment>
    )
  }

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>📁 Projects</h3>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => setTourOpen(true)} title="Walk through how the Projects tab works"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.4rem 0.8rem', borderRadius: 8, border: `1px solid ${tourSeen ? 'var(--border)' : 'var(--brand)'}`, background: tourSeen ? 'var(--card)' : 'var(--brand-subtle, rgba(27,42,107,0.08))', color: 'var(--brand)', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
            🧭 Take a Tour
            {!tourSeen && <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--orange)' }} />}
          </button>
          <select className="opp-filter" data-tour="pt-filter" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Statuses</option>
            {['Active','In Progress','On Hold','Completed','Cancelled'].map(s => <option key={s}>{s}</option>)}
          </select>
          <button className="btn-save" data-tour="pt-new" onClick={() => setEditing({ ...EMPTY_PROJECT })}>+ New Project</button>
          <button className="btn-save" data-tour="pt-ai" style={{ background: 'var(--purple)' }} onClick={() => setShowAIProject(true)}>+ AI Project</button>
        </div>
      </div>

      <table className="opp-table">
        <thead>
          <tr>
            <th style={{ width: 28 }} />
            <th>Name</th>
            <th>Site</th>
            <th>Status</th>
            <th>Health</th>
            <th>Size</th>
            <th>Tasks</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {visible.length === 0 && (
            <tr><td colSpan={8} className="opp-empty">No projects found.</td></tr>
          )}
          {projectGroups.map(group => {
            if (!group.items.length) return null
            const isCollapsed = !!collapsedGroups[group.key]
            return (
              <React.Fragment key={group.key}>
                <tr className="pt-group-row" onClick={() => toggleGroup(group.key)} style={{ cursor: 'pointer' }}>
                  <td colSpan={8} data-tour={group.key === 'Open' ? 'pt-group' : undefined} style={{ background: 'var(--gray-50)', borderLeft: `3px solid ${group.color}`, fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', padding: '0.5rem 0.75rem' }}>
                    <span style={{ display: 'inline-block', width: 14, color: group.color }}>{isCollapsed ? '▶' : '▼'}</span>
                    {group.key} <span style={{ fontWeight: 500 }}>({group.items.length})</span>
                  </td>
                </tr>
                {!isCollapsed && group.items.map(renderProjectRow)}
              </React.Fragment>
            )
          })}
        </tbody>
      </table>

      {editing && (
        <div className="panel-overlay" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <ProjectModal editing={editing} setEditing={setEditing} save={save} templates={templates} selectedTemplate={selectedTemplate} setSelectedTemplate={setSelectedTemplate} />
        </div>
      )}

      {showAIProject && (
        <div className="panel-overlay" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={e => e.target === e.currentTarget && setShowAIProject(false)}>
          <AIProjectModal sites={sites} activeSite={activeSite} onClose={() => setShowAIProject(false)} />
        </div>
      )}

      <GuidedTour
        key={tourOpen ? 'tour-on' : 'tour-off'}
        open={tourOpen}
        onClose={() => { setTourOpen(false); if (expandedId === firstTourId) setExpandedId(null) }}
        storageKey="pt_projects_tour_seen"
        steps={[
          {
            title: 'Welcome to Projects',
            body: 'This tab is the home base for every project on the tracker. Here you create projects, watch their health, drill into tasks, and move them through their lifecycle. This quick tour walks through each part — use Next, or the ← → arrow keys.',
          },
          {
            selector: '[data-tour="pt-new"]',
            title: 'Create a project',
            body: 'Start a blank project here. You give it a name, description, site, and status; you can also apply a starter template to pre-fill a set of tasks.',
          },
          {
            selector: '[data-tour="pt-ai"]',
            title: 'Or let AI draft one',
            body: 'AI Project turns a short description into a full project with suggested tasks, sizes, and phases — a fast way to go from idea to a worked plan.',
          },
          {
            selector: '[data-tour="pt-filter"]',
            title: 'Filter by status',
            body: 'Narrow the list to a single status (Active, In Progress, On Hold, Completed, Cancelled). Leave it on “All Statuses” to see everything.',
          },
          {
            selector: '[data-tour="pt-group"]',
            title: 'Open vs Closed groups',
            body: 'Projects are grouped into Open (Active / In Progress / On Hold) and Closed (Completed / Cancelled). Click a group header to collapse or expand it — Closed starts collapsed to keep finished work out of the way.',
          },
          ...(firstTourId ? [
            {
              selector: '[data-tour="pt-name"]',
              title: 'Project name & ID',
              body: 'Each row shows the project’s #ID and name. The ID is how you reference it in #work-tasks and elsewhere.',
            },
            {
              selector: '[data-tour="pt-status"]',
              title: 'Change status inline',
              body: 'Flip a project’s status right here without opening it. Moving it to Completed or Cancelled drops it into the Closed group, and you’ll get a confirmation toast.',
            },
            {
              selector: '[data-tour="pt-health"]',
              title: 'Health score',
              body: 'An at-a-glance 0–100 score (green → red) blending progress, stale tasks, and recent velocity. Hover it for the breakdown.',
            },
            {
              selector: '[data-tour="pt-size"]',
              title: 'T-shirt size',
              body: 'The project’s overall size (XS–XL), rolled up automatically from the sizes of its tasks.',
            },
            {
              selector: '[data-tour="pt-tasks"]',
              title: 'Task progress',
              body: 'Done / total tasks for the project — the quickest read on how far along it is.',
            },
            {
              selector: '[data-tour="pt-actions"]',
              title: 'Edit or delete',
              body: 'Edit opens the project’s settings; Delete removes it and all its tasks and releases (with a confirm). These don’t expand the row.',
            },
            {
              selector: '[data-tour="pt-expand"]',
              title: 'Expand a project',
              body: 'Click anywhere on a row (this caret flips ▶/▼) to open its detail panel. Let’s open one now.',
              onEnter: () => setExpandedId(firstTourId),
              enterDelay: 180,
            },
            {
              selector: '[data-tour="pt-detail"]',
              title: 'The detail panel',
              body: 'Inside, you get the project’s tasks (grouped by phase, with inline editing), releases, idea bucket, and the ⚡ Work Tasks builder. This is where day-to-day work happens.',
              onEnter: () => setExpandedId(firstTourId),
              enterDelay: 180,
            },
          ] : [{
            title: 'Project rows',
            body: 'There are no projects for the current site yet. Create one with “+ New Project” and each row will show its status, health, size, task progress, and an expandable detail panel with tasks and releases.',
          }]),
          {
            title: 'That’s the tour',
            body: 'You can reopen this anytime with the 🧭 Take a Tour button in the header. Tip: ⌘K opens the command palette to jump around the admin quickly.',
          },
        ]}
      />
    </div>
  )
}

// ── Tasks ─────────────────────────────────────────────────────────────────────
function Tasks({ projects }) {
  const [tasks, reload] = useApi(`${API}/tasks`)
  const [releases, reloadReleases] = useApi(`${API}/releases`)
  const [editing, setEditing] = useState(null)
  const [filterProject, setFilterProject] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')
  const [selectedTasks, setSelectedTasks] = useState(new Set())
  const [bulkUpdating, setBulkUpdating] = useState(false)
  const [bulkUpdates, setBulkUpdates] = useState({ status: '', priority: '', assignee: '' })
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)
  const [taskCollapsed, setTaskCollapsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pt_tasks_collapsed')) || { Closed: true } } catch { return { Closed: true } }
  })
  const toggleTaskGroup = g => setTaskCollapsed(prev => {
    const next = { ...prev, [g]: !prev[g] }
    try { localStorage.setItem('pt_tasks_collapsed', JSON.stringify(next)) } catch { /* ignore */ }
    return next
  })
  const showToast = useToast()
  const models = useModels()

  useEffect(() => { reloadReleases() }, [reloadReleases])

  const visible = (Array.isArray(tasks) ? tasks : []).filter(t =>
    (!filterProject || String(t.project_id) === filterProject) &&
    (!filterStatus  || t.status === filterStatus) &&
    (!filterType    || t.type === filterType)
  )

  async function save() {
    if (!editing.title || !editing.project_id) return
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `${API}/tasks/${editing.id}` : `${API}/tasks`
    await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    showToast(editing.id ? 'Task updated' : 'Task created', 'success')
    reload(); setEditing(null)
  }

  async function del(id) {
    await authFetch(`${API}/tasks/${id}`, { method: 'DELETE' })
    showToast('Task deleted', 'info')
    reload()
  }

  async function bulkUpdate() {
    if (selectedTasks.size === 0) return
    const updates = {}
    if (bulkUpdates.status) updates.status = bulkUpdates.status
    if (bulkUpdates.priority) updates.priority = bulkUpdates.priority
    if (bulkUpdates.assignee) updates.assignee = bulkUpdates.assignee
    
    if (Object.keys(updates).length === 0) {
      showToast('No updates selected', 'warning')
      return
    }

    setBulkUpdating(true)
    try {
      const res = await authFetch(`${API}/tasks/bulk-update`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskIds: Array.from(selectedTasks), updates })
      })
      if (res.ok) {
        showToast(`Updated ${selectedTasks.size} tasks`, 'success')
        setSelectedTasks(new Set())
        setBulkUpdates({ status: '', priority: '', assignee: '' })
        setShowBulkConfirm(false)
        reload()
      } else {
        showToast('Failed to update tasks', 'error')
      }
    } catch (err) {
      showToast('Error updating tasks', 'error')
      console.error(err)
    } finally {
      setBulkUpdating(false)
    }
  }

  const projectRelease = (Array.isArray(releases) ? releases : []).filter(r => !editing?.project_id || String(r.project_id) === String(editing?.project_id))

  // Group tasks by status; Done + Cancelled merge into a single "Closed" group
  // that starts collapsed. Other status groups start expanded.
  const TASK_GROUP_ORDER = ['Idea', 'Backlog', 'In Progress', 'Blocked', 'Manual', 'In Review', 'Closed']
  const taskGroups = TASK_GROUP_ORDER
    .map(key => ({
      key,
      items: key === 'Closed'
        ? visible.filter(t => t.status === 'Done' || t.status === 'Cancelled')
        : visible.filter(t => t.status === key),
    }))
    .filter(g => g.items.length)

  function renderTaskRow(t) {
    return (
      <tr key={t.id}>
        <td style={{ textAlign: 'center' }}>
          <input type="checkbox" checked={selectedTasks.has(t.id)} onChange={e => {
            const newSet = new Set(selectedTasks)
            if (e.target.checked) newSet.add(t.id)
            else newSet.delete(t.id)
            setSelectedTasks(newSet)
          }} style={{ cursor: 'pointer' }} />
        </td>
        <td style={{ textAlign: 'center', fontSize: '0.75rem', fontWeight: 700, color: t.phase ? 'var(--blue)' : 'var(--text-muted)' }}>{t.phase || '—'}</td>
        <td title={t.type}>{TYPE_ICONS[t.type]}</td>
        <td>{t.title}</td>
        <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{t.project_name ?? projects.find(p => p.id === t.project_id)?.name ?? '—'}</td>
        <td><StatusBadge status={t.status} /></td>
        <td><PriorityBadge priority={t.priority} /></td>
        <td><ShirtBadge size={t.shirt_size} /></td>
        <td style={{ fontSize: '0.8rem' }}>{t.model || 'Auto'}</td>
        <td style={{ fontSize: '0.8rem' }}>{t.assignee || '—'}</td>
        <td style={{ fontSize: '0.8rem' }}>{t.est_hours ?? '—'}</td>
        <td style={{ fontSize: '0.8rem' }}>{t.actual_hours ?? '—'}</td>
        <td>
          <div className="row-hover-actions" style={{ opacity: 1 }}>
            <button className="row-hover-btn" onClick={() => setEditing({ ...t, release_id: t.release_id ?? '' })}>Edit</button>
            <button className="row-hover-btn danger" onClick={() => del(t.id)}>Delete</button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>✅ Tasks</h3>
        <button className="btn-save" onClick={() => setEditing({ ...EMPTY_TASK })}>+ New Task</button>
      </div>
      <div className="opp-toolbar">
        <select className="opp-filter" value={filterProject} onChange={e => setFilterProject(e.target.value)}>
          <option value="">All Projects</option>
          {Array.isArray(projects) && projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="opp-filter" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {TASK_STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
        <select className="opp-filter" value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          {['Enhancement','Bug','Change Request','Chore','Spike'].map(t => <option key={t}>{t}</option>)}
        </select>
      </div>

      {/* Bulk action toolbar (Task 581) */}
      {selectedTasks.size > 0 && (
        <div style={{ background: 'var(--blue)', color: 'white', padding: '0.75rem 1rem', borderRadius: 'var(--radius)', marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600 }}>📋 {selectedTasks.size} task{selectedTasks.size !== 1 ? 's' : ''} selected</span>
          <select className="opp-filter" value={bulkUpdates.status} onChange={e => setBulkUpdates(p => ({ ...p, status: e.target.value }))} style={{ background: 'white', color: 'var(--text)' }}>
            <option value="">Change Status...</option>
            {TASK_STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
          <select className="opp-filter" value={bulkUpdates.priority} onChange={e => setBulkUpdates(p => ({ ...p, priority: e.target.value }))} style={{ background: 'white', color: 'var(--text)' }}>
            <option value="">Change Priority...</option>
            {['Low','Medium','High','Critical'].map(p => <option key={p}>{p}</option>)}
          </select>
          <input type="text" placeholder="Change Assignee..." value={bulkUpdates.assignee} onChange={e => setBulkUpdates(p => ({ ...p, assignee: e.target.value }))} style={{ padding: '0.4rem 0.6rem', border: 'none', borderRadius: 4, fontSize: '0.85rem' }} />
          <button className="btn-save" onClick={() => setShowBulkConfirm(true)} disabled={!bulkUpdates.status && !bulkUpdates.priority && !bulkUpdates.assignee} style={{ marginLeft: 'auto' }}>✓ Apply</button>
          <button className="btn-cancel" onClick={() => { setSelectedTasks(new Set()); setBulkUpdates({ status: '', priority: '', assignee: '' }) }}>✕ Clear</button>
        </div>
      )}

      <table className="opp-table">
        <thead><tr><th style={{ width: '3%' }}>☑</th><th>Ph</th><th>Type</th><th>Title</th><th>Project</th><th>Status</th><th>Priority</th><th>Size</th><th>Model</th><th>Assignee</th><th>Est Hrs</th><th>Actual Hrs</th><th>Actions</th></tr></thead>
        <tbody>
          {taskGroups.map(group => {
            const isCollapsed = !!taskCollapsed[group.key]
            const color = group.key === 'Closed' ? 'var(--text-muted)' : 'var(--blue)'
            return (
              <React.Fragment key={group.key}>
                <tr className="pt-group-row" onClick={() => toggleTaskGroup(group.key)} style={{ cursor: 'pointer' }}>
                  <td colSpan={13} style={{ background: 'var(--gray-50)', borderLeft: `3px solid ${color}`, fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', padding: '0.5rem 0.75rem' }}>
                    <span style={{ display: 'inline-block', width: 14, color }}>{isCollapsed ? '▶' : '▼'}</span>
                    {group.key} <span style={{ fontWeight: 500 }}>({group.items.length})</span>
                  </td>
                </tr>
                {!isCollapsed && group.items.map(renderTaskRow)}
              </React.Fragment>
            )
          })}
          {!visible.length && <tr><td colSpan={13} className="opp-empty">No tasks found.</td></tr>}
        </tbody>
      </table>

      {/* Bulk update confirmation dialog */}
      {showBulkConfirm && (
        <div className="panel-overlay" onClick={e => e.target === e.currentTarget && setShowBulkConfirm(false)}>
          <div className="panel" style={{ maxWidth: 400 }}>
            <div className="panel-header">
              <h3>Confirm Bulk Update</h3>
              <button className="panel-close" onClick={() => setShowBulkConfirm(false)}>✕</button>
            </div>
            <div className="panel-body">
              <p>Update {selectedTasks.size} task{selectedTasks.size !== 1 ? 's' : ''} with:</p>
              <ul style={{ margin: '1rem 0', paddingLeft: '1.5rem' }}>
                {bulkUpdates.status && <li>Status: <strong>{bulkUpdates.status}</strong></li>}
                {bulkUpdates.priority && <li>Priority: <strong>{bulkUpdates.priority}</strong></li>}
                {bulkUpdates.assignee && <li>Assignee: <strong>{bulkUpdates.assignee}</strong></li>}
              </ul>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowBulkConfirm(false)} disabled={bulkUpdating}>Cancel</button>
              <button className="btn-save" onClick={bulkUpdate} disabled={bulkUpdating}>
                {bulkUpdating ? '⏳ Updating...' : '✓ Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="panel-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="panel" role="dialog" aria-modal="true" aria-labelledby="task-panel-title">
            <div className="panel-header">
              <h3 id="task-panel-title">{editing.id ? 'Edit Task' : 'New Task'}</h3>
              <button className="panel-close" onClick={() => setEditing(null)} aria-label="Close dialog">✕</button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="modal-field">
                <label>Project *</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.project_id} onChange={e => setEditing(p => ({ ...p, project_id: e.target.value, release_id: '' }))}>
                  <option value="">Select project...</option>
                  {Array.isArray(projects) && projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="modal-field">
                <label>Title *</label>
                <input value={editing.title} onChange={e => setEditing(p => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="modal-field">
                <label>Description</label>
                <input value={editing.description} onChange={e => setEditing(p => ({ ...p, description: e.target.value }))} />
              </div>
              {[
                { key: 'type',       label: 'Type',      opts: ['Enhancement','Bug','Change Request','Chore','Spike'] },
                { key: 'status',     label: 'Status',    opts: TASK_STATUSES },
                { key: 'priority',   label: 'Priority',  opts: ['Low','Medium','High','Critical'] },
                { key: 'shirt_size', label: 'Size',      opts: ['XS','S','M','L','XL'] },
                { key: 'model',      label: 'Model',     opts: models },
              ].map(f => (
                <div className="modal-field" key={f.key}>
                  <label>{f.label}</label>
                  <select className="opp-filter" style={{ width: '100%' }} value={editing[f.key]} onChange={e => setEditing(p => ({ ...p, [f.key]: e.target.value }))}>
                    {f.opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
              <div className="modal-field">
                <label>Release</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.release_id} onChange={e => setEditing(p => ({ ...p, release_id: e.target.value }))}>
                  <option value="">None</option>
                  {projectRelease.map(r => <option key={r.id} value={r.id}>{r.version} {r.name ? `— ${r.name}` : ''}</option>)}
                </select>
              </div>
              <div className="modal-field">
                <label>Assignee</label>
                <input value={editing.assignee} onChange={e => setEditing(p => ({ ...p, assignee: e.target.value }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="modal-field">
                  <label>Est. Hours</label>
                  <input type="number" step="0.5" min="0" value={editing.est_hours ?? ''} onChange={e => setEditing(p => ({ ...p, est_hours: e.target.value }))} placeholder="0.0" />
                </div>
                <div className="modal-field">
                  <label>Actual Hours</label>
                  <input type="number" step="0.5" min="0" value={editing.actual_hours ?? ''} onChange={e => setEditing(p => ({ ...p, actual_hours: e.target.value }))} placeholder="0.0" />
                </div>
              </div>
              <div className="modal-field">
                <label style={{ color: 'var(--blue)' }}>📋 Plan</label>
                <textarea rows={3} value={editing.plan ?? ''} placeholder="What needs to be done..."
                  onChange={e => setEditing(p => ({ ...p, plan: e.target.value }))}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--blue)', borderRadius: 'var(--radius)', fontSize: '0.88rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }} />
              </div>
              <div className="modal-field">
                <label style={{ color: 'var(--green)' }}>✅ Done</label>
                <textarea rows={3} value={editing.done ?? ''} placeholder="What was actually implemented..."
                  onChange={e => setEditing(p => ({ ...p, done: e.target.value }))}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--green)', borderRadius: 'var(--radius)', fontSize: '0.88rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn-save" onClick={save} disabled={!editing.title || !editing.project_id}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Releases ──────────────────────────────────────────────────────────────────
function Releases({ projects }) {
  const { activeSite } = useSite()
  const [releases, reload] = useApi(`${API}/releases${activeSite ? `?site_id=${activeSite.id}` : ''}`)
  const [editing, setEditing] = useState(null)
  const showToast = useToast()

  async function save() {
    if (!editing.version || !editing.project_id) return
    const method = editing.id ? 'PUT' : 'POST'
    const url = editing.id ? `${API}/releases/${editing.id}` : `${API}/releases`
    const res = await authFetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing) })
    if (!res.ok) { const d = await res.json().catch(() => ({})); return showToast(d.error || 'Save failed', 'error') }
    showToast(editing.id ? 'Release updated' : 'Release created', 'success')
    reload(); setEditing(null)
  }

  async function del(id) {
    if (!window.confirm('Delete this release? Tasks will be unlinked from it.')) return
    await authFetch(`${API}/releases/${id}`, { method: 'DELETE' }); reload()
  }

  function suggestNextVersion() {
    const versions = (Array.isArray(releases) ? releases : []).map(r => r.version).filter(v => /^v?\d+\.\d+/.test(v))
    if (!versions.length) return 'v1.0.0'
    // Sort by semver descending
    const sorted = versions.sort((a, b) => {
      const pa = a.replace(/^v/, '').split('.').map(Number)
      const pb = b.replace(/^v/, '').split('.').map(Number)
      for (let i = 0; i < 3; i++) { if ((pb[i] || 0) !== (pa[i] || 0)) return (pb[i] || 0) - (pa[i] || 0) }
      return 0
    })
    const latest = sorted[0].replace(/^v/, '').split('.').map(Number)
    return `v${latest[0]}.${(latest[1] || 0) + 1}.0`
  }

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>🚢 Releases</h3>
        <button className="btn-save" onClick={() => setEditing({ ...EMPTY_RELEASE, version: suggestNextVersion() })}>+ New Release</button>
      </div>
      <table className="opp-table">
        <thead><tr><th>Version</th><th>Name</th><th>Project</th><th>Status</th><th>Release Date</th><th>Tasks</th><th>Actions</th></tr></thead>
        <tbody>
          {Array.isArray(releases) && releases.map(r => (
            <tr key={r.id}>
              <td className="opp-name">{r.version}</td>
              <td>{r.name}</td>
              <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{projects.find(p => p.id === r.project_id)?.name ?? '—'}</td>
              <td><StatusBadge status={r.status} /></td>
              <td style={{ fontSize: '0.8rem' }}>{r.release_date ? new Date(r.release_date).toLocaleDateString() : '—'}</td>
              <td>{Number(r.done_count ?? 0)}/{Number(r.task_count ?? 0)}</td>
              <td>
                <div className="row-hover-actions" style={{ opacity: 1 }}>
                  <button className="row-hover-btn" onClick={() => setEditing({ ...r, release_date: r.release_date ? r.release_date.split('T')[0] : '' })}>Edit</button>
                  <button className="row-hover-btn danger" onClick={() => del(r.id)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
          {!releases.length && <tr><td colSpan={7} className="opp-empty">No releases yet.</td></tr>}
        </tbody>
      </table>

      {editing && (
        <div className="panel-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="panel" role="dialog" aria-modal="true" aria-labelledby="release-panel-title">
            <div className="panel-header">
              <h3 id="release-panel-title">{editing.id ? 'Edit Release' : 'New Release'}</h3>
              <button className="panel-close" onClick={() => setEditing(null)} aria-label="Close dialog">✕</button>
            </div>
            <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="modal-field">
                <label>Project *</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.project_id} onChange={e => setEditing(p => ({ ...p, project_id: e.target.value }))}>
                  <option value="">Select project...</option>
                  {Array.isArray(projects) && projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              {[{ key: 'version', label: 'Version *', placeholder: 'v1.0.0' }, { key: 'name', label: 'Name', placeholder: 'Release name' }, { key: 'description', label: 'Description', placeholder: '' }].map(f => (
                <div className="modal-field" key={f.key}>
                  <label>{f.label}</label>
                  <input value={editing[f.key]} placeholder={f.placeholder} onChange={e => setEditing(p => ({ ...p, [f.key]: e.target.value }))} />
                </div>
              ))}
              <div className="modal-field">
                <label>Status</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.status} onChange={e => setEditing(p => ({ ...p, status: e.target.value }))}>
                  {['Planning','In Progress','Released'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="modal-field">
                <label>Release Date</label>
                <input type="date" value={editing.release_date} onChange={e => setEditing(p => ({ ...p, release_date: e.target.value }))} />
              </div>
              <div className="modal-field">
                <label>Release Notes (markdown)</label>
                <textarea rows={5} value={editing.release_notes || ''} onChange={e => setEditing(p => ({ ...p, release_notes: e.target.value }))} placeholder={'- What changed\n- Fixes\n- Known issues'} style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.85rem', fontFamily: 'monospace', background: 'var(--card)', color: 'var(--text)', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn-save" onClick={save} disabled={!editing.version || !editing.project_id}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Ideas ──────────────────────────────────────────────────────────────────
// Per-site Idea Bucket: a persistent staging list you add to over time and turn
// into a #project-creation prompt. Separate from committed Idea-tasks.
const IDEA_STATUSES = ['New', 'Considering', 'Planned', 'Declined', 'Asked']
const IDEA_STATUS_COLOR = { New: 'var(--blue)', Considering: 'var(--orange)', Planned: 'var(--purple)', Declined: 'var(--text-muted)', Asked: 'var(--green)' }

function IdeaBucket({ activeSite }) {
  const siteId = activeSite?.id
  const siteName = activeSite?.name || ''
  const [items, setItems] = useState([])
  const [projects, setProjects] = useState([])
  const [bulk, setBulk] = useState('')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [navGroup, setNavGroup] = useState('')
  const [navItem, setNavItem] = useState('')
  const [showAsked, setShowAsked] = useState(false)
  const [sortByValue, setSortByValue] = useState(false)
  const [promoting, setPromoting] = useState(null) // { item, target, newName }
  const [selected, setSelected] = useState(() => new Set()) // chosen idea ids for the next project
  const showToast = useToast()

  // Tab / Sub-tab-or-Page options come from the active site's nav config.
  const navGroups = ALL_NAV_GROUPS.filter(g => isGroupVisibleForSite(g, activeSite))
  const navItems = navGroups.find(g => g.label === navGroup)?.items || []
  const navPath = navItems.find(i => i.label === navItem)?.path || ''
  const hdr = { 'Content-Type': 'application/json' }

  const load = useCallback(async () => {
    if (!siteId) { setItems([]); setProjects([]); return }
    try {
      const r = await authFetch(`${API}/idea-bucket?site_id=${siteId}`); setItems(r.ok ? await r.json() : [])
      const rp = await authFetch(`${API}/projects?site_id=${siteId}`); setProjects(rp.ok ? await rp.json() : [])
    } catch { setItems([]) }
  }, [siteId])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])
  // Default all current candidates to selected; keep the user's explicit picks.
  // After a copy clears the selection, the next load re-seeds it to all.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSelected(prev => (prev.size ? prev : new Set(items.filter(i => i.status !== 'Asked' && i.status !== 'Declined').map(i => i.id)))) }, [items])

  // Active = everything not yet turned into a prompt; Asked = history.
  const active = items.filter(i => i.status !== 'Asked')
  const asked = items.filter(i => i.status === 'Asked')
  const valueOf = i => (Number(i.impact) || 0) / (Number(i.effort) || 1)
  const activeSorted = sortByValue ? [...active].sort((a, b) => valueOf(b) - valueOf(a)) : active

  // Prompt candidates exclude Asked (history) and Declined (rejected). The user
  // picks which candidates go into the next one-project prompt; by default all
  // are selected (seeded below), and only selected ideas are copied + marked.
  const promptable = selectableIdeas(active)
  const isSelected = id => selected.has(id)
  const toggleSelect = id => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const selectAll = () => setSelected(new Set(promptable.map(i => i.id)))
  const selectNone = () => setSelected(new Set())
  const selectedItems = promptable.filter(i => selected.has(i.id))

  async function addBulk() {
    const lines = bulk.split('\n').map(s => s.trim()).filter(Boolean)
    if (!lines.length) return
    // Flag (don't block) lines that duplicate an existing idea (active or asked).
    const existing = new Set(items.map(i => i.text.trim().toLowerCase()))
    const dupes = lines.filter(l => existing.has(l.toLowerCase()))
    setBusy(true)
    try {
      await authFetch(`${API}/idea-bucket`, { method: 'POST', headers: hdr, body: JSON.stringify({ site_id: siteId, items: lines, nav_group: navGroup || null, nav_item: navItem || null, nav_path: navPath || null }) })
      setBulk(''); await load()
      if (dupes.length) showToast(`Added — heads up: ${dupes.length} looked like duplicate${dupes.length > 1 ? 's' : ''} of an existing idea.`, 'info')
    } catch { showToast('Failed to add ideas', 'error') }
    setBusy(false)
  }
  async function remove(id) { try { await authFetch(`${API}/idea-bucket/${id}`, { method: 'DELETE' }); await load() } catch { showToast('Remove failed', 'error') } }
  async function clearAll() {
    if (!window.confirm('Clear all ideas in this bucket?')) return
    try { await authFetch(`${API}/idea-bucket?site_id=${siteId}`, { method: 'DELETE' }); await load() } catch { showToast('Clear failed', 'error') }
  }
  async function updateMeta(id, patch) {
    try { await authFetch(`${API}/idea-bucket/${id}/meta`, { method: 'PUT', headers: hdr, body: JSON.stringify(patch) }); await load() } catch { showToast('Update failed', 'error') }
  }

  // Build a focused, ready-to-paste ONE-PROJECT request: explicit site, required
  // project title, mode, the selected source idea IDs, and each request with its
  // Tab/Sub-tab context when the idea carries navigation metadata.
  const prompt = buildProjectPrompt({ siteName, title, items: selectedItems })
  const canCopy = canCopyPrompt({ title, items: selectedItems })

  async function copyPrompt() {
    if (!title.trim()) { showToast('Add a project title first.', 'info'); return }
    if (!selectedItems.length) { showToast('Select at least one idea (Declined and already-asked are excluded).', 'info'); return }
    const ok = await copyText(prompt)
    if (!ok) { showToast('Copy failed — nothing was marked as asked. Try again.', 'error'); return }
    setCopied(true); setTimeout(() => setCopied(false), 1800)
    // Only after a confirmed copy: mark exactly the SELECTED ideas as asked
    // (site-scoped on the server; Declined/Asked are never included), then clear
    // the selection for the next batch.
    const ids = selectedItems.map(i => i.id)
    try {
      await authFetch(`${API}/idea-bucket/mark-asked`, { method: 'POST', headers: hdr, body: JSON.stringify({ ids, site_id: siteId }) })
      await load()
      setSelected(new Set())
      showToast(`Prompt copied — ${ids.length} idea${ids.length > 1 ? 's' : ''} moved to Previously asked`, 'success')
    } catch { showToast('Copied, but updating idea history failed.', 'error') }
  }

  async function doPromote() {
    if (!promoting) return
    const { item, target, newName } = promoting
    if (!target) { showToast('Pick a destination', 'error'); return }
    try {
      let projectId = target
      if (target === '__new__') {
        const name = (newName || item.text).slice(0, 120)
        const r = await authFetch(`${API}/projects`, { method: 'POST', headers: hdr, body: JSON.stringify({ name, description: item.text, status: 'Active', site_id: siteId }) })
        const d = await r.json(); if (!r.ok) throw new Error(d.error || 'project create failed'); projectId = d.id
      }
      const tr = await authFetch(`${API}/tasks`, { method: 'POST', headers: hdr, body: JSON.stringify({ project_id: projectId, title: item.text.slice(0, 255), description: item.text, type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', phase: 1 }) })
      if (!tr.ok) throw new Error((await tr.json()).error || 'task create failed')
      await authFetch(`${API}/idea-bucket/mark-asked`, { method: 'POST', headers: hdr, body: JSON.stringify({ ids: [item.id], site_id: siteId }) })
      showToast(target === '__new__' ? 'New project created from idea' : 'Idea added as a task', 'success')
      setPromoting(null); await load()
    } catch (e) { showToast(e.message || 'Promote failed', 'error') }
  }

  if (!activeSite) return null
  const ta = { width: '100%', padding: '0.6rem 0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.88rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }
  const scoreInput = { width: 42, padding: '0.15rem 0.3rem', border: '1px solid var(--gray-200)', borderRadius: 4, fontSize: '0.75rem', background: 'var(--card)', color: 'var(--text)' }

  function ItemRow({ it }) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.6rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.85rem', flexWrap: 'wrap' }}>
        {it.status !== 'Declined'
          ? <input type="checkbox" checked={isSelected(it.id)} onChange={() => toggleSelect(it.id)} title="Include this idea in the AI prompt" style={{ flexShrink: 0 }} />
          : <span style={{ width: 13, flexShrink: 0 }} title="Declined ideas are excluded from the prompt" />}
        <span style={{ flex: 1, minWidth: 160 }}>{it.text}</span>
        {it.nav_group && <span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.68rem', whiteSpace: 'nowrap' }}>{it.nav_group}{it.nav_item ? ` › ${it.nav_item}` : ''}</span>}
        <select value={it.status || 'New'} onChange={e => updateMeta(it.id, { status: e.target.value })} title="Status"
          style={{ fontSize: '0.72rem', padding: '0.1rem 0.3rem', borderRadius: 4, border: '1px solid var(--gray-200)', background: `${IDEA_STATUS_COLOR[it.status || 'New']}18`, color: IDEA_STATUS_COLOR[it.status || 'New'], fontWeight: 600 }}>
          {IDEA_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <span title="Impact 1-5" style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>I<input type="number" min="1" max="5" value={it.impact ?? ''} onChange={e => updateMeta(it.id, { impact: e.target.value })} style={scoreInput} /></span>
        <span title="Effort 1-5" style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>E<input type="number" min="1" max="5" value={it.effort ?? ''} onChange={e => updateMeta(it.id, { effort: e.target.value })} style={scoreInput} /></span>
        {it.status !== 'Planned' && (
          <button className="row-hover-btn" onClick={() => { updateMeta(it.id, { status: 'Planned' }); showToast('Sent to Roadmap → Planned', 'success') }} title="Send to the Roadmap Board (Planned column)">🗺️ Roadmap</button>
        )}
        <button className="row-hover-btn" onClick={() => setPromoting({ item: it, target: '', newName: '' })} title="Promote to a task or new project">↗ Promote</button>
        <button className="row-hover-btn danger" onClick={() => remove(it.id)} title="Remove">✕</button>
      </div>
    )
  }

  return (
    <div className="opp-section" style={{ marginBottom: '1rem' }}>
      <div className="opp-header">
        <h3>🪣 Idea Bucket <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>— {siteName} ({active.length} active{asked.length ? `, ${asked.length} asked` : ''})</span></h3>
        {items.length > 0 && <button className="btn-cancel" onClick={clearAll}>Clear</button>}
      </div>
      <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>One idea per line, then Import. Optionally tag the Tab / Page it relates to so Kiro can locate the code faster. Set status + Impact/Effort to prioritize, Promote one straight to a task, or turn the whole list into a <code>#project-creation</code> prompt (prompted bullets move to Previously asked so you don't re-ask).</p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select className="opp-filter" value={navGroup} onChange={e => { setNavGroup(e.target.value); setNavItem('') }} style={{ fontSize: '0.82rem' }} title="Tab these ideas relate to">
            <option value="">Tab… (optional)</option>
            {navGroups.map(g => <option key={g.label} value={g.label}>{g.label}</option>)}
          </select>
          <select className="opp-filter" value={navItem} onChange={e => setNavItem(e.target.value)} style={{ fontSize: '0.82rem' }} disabled={!navItems.length} title="Sub-tab or page">
            <option value="">Sub-tab / Page… (optional)</option>
            {navItems.map(i => <option key={i.key} value={i.label}>{i.label}</option>)}
          </select>
        </div>
        <textarea rows={4} value={bulk} onChange={e => setBulk(e.target.value)} placeholder={'Add dark mode toggle\nSave searches to re-run\nExport table to CSV'} style={ta} />
        <div>
          <button className="btn-save" disabled={busy || !bulk.trim()} onClick={addBulk}>
            {busy ? 'Adding...' : `Import ${bulk.split('\n').filter(l => l.trim()).length} to bucket`}
          </button>
        </div>
        {active.length > 0 && (
          <>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={sortByValue} onChange={e => setSortByValue(e.target.checked)} /> Sort by value (impact ÷ effort)
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              {activeSorted.map(it => <ItemRow key={it.id} it={it} />)}
            </div>
          </>
        )}
        {asked.length > 0 && (
          <div>
            <button className="btn-cancel" style={{ fontSize: '0.78rem' }} onClick={() => setShowAsked(s => !s)}>
              {showAsked ? '▼' : '▶'} Previously asked ({asked.length})
            </button>
            {showAsked && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.5rem' }}>
                {asked.map(it => (
                  <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.6rem', background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 6, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <span style={{ flex: 1 }}>{it.text}</span>
                    {it.nav_group && <span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.66rem' }}>{it.nav_group}{it.nav_item ? ` › ${it.nav_item}` : ''}</span>}
                    {it.asked_at && <span style={{ fontSize: '0.68rem' }}>asked {new Date(it.asked_at).toLocaleDateString()}</span>}
                    <button className="row-hover-btn" onClick={() => updateMeta(it.id, { status: 'New' })} title="Move back to active">↺</button>
                    <button className="row-hover-btn danger" onClick={() => remove(it.id)} title="Remove">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {active.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span><strong style={{ color: 'var(--text)' }}>{selectedItems.length}</strong> of {promptable.length} idea{promptable.length === 1 ? '' : 's'} selected</span>
              <button className="row-hover-btn" onClick={selectAll}>Select all</button>
              <button className="row-hover-btn" onClick={selectNone}>Select none</button>
              <span style={{ marginLeft: 'auto' }}>Mode: Create after approval</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Project title * — e.g. Research Tab Enhancements" style={{ flex: 1, minWidth: 200, padding: '0.5rem 0.75rem', border: `1px solid ${title.trim() ? 'var(--gray-200)' : 'var(--orange)'}`, borderRadius: 'var(--radius)', fontSize: '0.85rem', background: 'var(--card)', color: 'var(--text)' }} />
              <button className="btn-save" onClick={copyPrompt} disabled={!canCopy} title={!title.trim() ? 'Add a project title' : !selectedItems.length ? 'Select at least one idea' : 'Copy the one-project prompt'} style={copied ? { background: 'var(--green)' } : undefined}>{copied ? '✓ Copied!' : '📋 Copy AI prompt'}</button>
            </div>
            <textarea readOnly rows={Math.min(selectedItems.length + 6, 16)} value={prompt} style={{ ...ta, fontFamily: 'monospace', fontSize: '0.8rem', background: 'var(--gray-50)' }} />
          </div>
        )}
      </div>

      {promoting && (
        <div className="panel-overlay" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={e => e.target === e.currentTarget && setPromoting(null)}>
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header"><h3>Promote idea</h3><button className="panel-close" onClick={() => setPromoting(null)}>✕</button></div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>“{promoting.item.text}”</p>
              <div className="modal-field">
                <label>Destination</label>
                <select className="opp-filter" style={{ width: '100%' }} value={promoting.target} onChange={e => setPromoting(p => ({ ...p, target: e.target.value }))}>
                  <option value="">Choose…</option>
                  <option value="__new__">➕ New project (seeded from this idea)</option>
                  {projects.map(p => <option key={p.id} value={p.id}>Add as task to: {p.name}</option>)}
                </select>
              </div>
              {promoting.target === '__new__' && (
                <div className="modal-field">
                  <label>New project name</label>
                  <input value={promoting.newName} onChange={e => setPromoting(p => ({ ...p, newName: e.target.value }))} placeholder={promoting.item.text.slice(0, 60)} />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setPromoting(null)}>Cancel</button>
              <button className="btn-save" onClick={doPromote} disabled={!promoting.target}>Promote</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Ideas({ projects }) {
  const [tasks, reload] = useApi(`${API}/tasks?status=Idea`)
  const [releases, reloadReleases] = useApi(`${API}/releases`)
  const [bulkText, setBulkText] = useState('')
  const [bulkProject, setBulkProject] = useState('')
  const [importing, setImporting] = useState(false)
  const [editing, setEditing] = useState(null)
  const [quickIdea, setQuickIdea] = useState('')
  const [quickProject, setQuickProject] = useState('')
  const [filterSite, setFilterSite] = useState('')
  const [viewMode, setViewMode] = useState('table') // 'table' or 'kanban'
  const { sites, activeSite } = useSite()

  useEffect(() => { reloadReleases() }, [reloadReleases])

  // Filter ideas by site (via their project's site_id)
  const filteredIdeas = (Array.isArray(tasks) ? tasks : []).filter(t => {
    if (!filterSite) return true
    const proj = projects.find(p => p.id === t.project_id)
    return proj && String(proj.site_id) === filterSite
  }).sort((a, b) => {
    const scoreA = a.impact && a.effort ? a.impact / a.effort : 0
    const scoreB = b.impact && b.effort ? b.impact / b.effort : 0
    return scoreB - scoreA
  })

  async function handleQuickAdd(e) {
    e.preventDefault()
    if (!quickIdea.trim()) return
    await authFetch(`${API}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: quickIdea.trim(), project_id: quickProject || null, type: 'Enhancement', status: 'Idea', priority: 'Medium', shirt_size: 'S', assignee: '' })
    })
    setQuickIdea('')
    reload()
  }

  async function handleBulkImport() {
    const ideas = bulkText.split('\n').map(l => l.trim()).filter(Boolean)
    if (!ideas.length) return
    setImporting(true)
    await authFetch(`${API}/tasks/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ideas, project_id: bulkProject || null })
    })
    setBulkText(''); reload(); setImporting(false)
  }

  async function promoteTask(task, release_id, project_id) {
    await authFetch(`${API}/tasks/${task.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...task, status: 'Backlog', release_id: release_id || null, project_id: project_id || task.project_id })
    })
    reload()
  }

  async function del(id) {
    await authFetch(`${API}/tasks/${id}`, { method: 'DELETE' }); reload()
  }

  async function promoteToProject(task) {
    // Create a new project from the idea
    const res = await authFetch(`${API}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: task.title, description: task.description || '', status: 'Active', site_id: projects.find(p => p.id === task.project_id)?.site_id || '' })
    })
    if (!res.ok) return
    const { id: newProjectId } = await res.json()
    // Move the idea into the new project as its first task and promote to Backlog
    await authFetch(`${API}/tasks/${task.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...task, project_id: newProjectId, status: 'Backlog' })
    })
    reload()
  }

  async function save() {
    if (!editing.title) return
    await authFetch(`${API}/tasks/${editing.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editing)
    })
    setEditing(null); reload()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Quick capture */}
      <form onSubmit={handleQuickAdd} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <input
          value={quickIdea}
          onChange={e => setQuickIdea(e.target.value)}
          placeholder="Quick idea — type and hit Enter..."
          style={{ flex: 1, padding: '0.6rem 0.75rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '0.9rem', background: 'var(--card)', color: 'var(--text)' }}
        />
        <select className="opp-filter" value={quickProject} onChange={e => setQuickProject(e.target.value)} style={{ minWidth: 140 }}>
          <option value="">No project</option>
          {Array.isArray(projects) && projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="submit" className="btn-save" disabled={!quickIdea.trim()}>+ Add</button>
      </form>

      {/* Persistent per-site Idea Bucket */}
      <IdeaBucket activeSite={activeSite} />

      {/* Bulk import */}
      <div className="opp-section">
        <div className="opp-header"><h3>💡 Bulk Import Ideas</h3></div>
        <div style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Type one idea per line, then click Import.</p>
          <textarea
            rows={6}
            value={bulkText}
            onChange={e => setBulkText(e.target.value)}
            placeholder={'Add dark mode toggle to research page\neBay price lookup on card detail\nExport my cards to CSV\nPush notifications for price drops'}
            style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.88rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }}
          />
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <select className="opp-filter" value={bulkProject} onChange={e => setBulkProject(e.target.value)}>
              <option value="">No project (unassigned)</option>
              {Array.isArray(projects) && projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button className="btn-save" onClick={handleBulkImport} disabled={importing || !bulkText.trim()}>
              {importing ? 'Importing...' : `⬇️ Import ${bulkText.split('\n').filter(l => l.trim()).length} Ideas`}
            </button>
          </div>
        </div>
      </div>

      {/* Ideas list */}
      <div className="opp-section">
        <div className="opp-header">
          <h3>📝 Ideas Backlog <span style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--text-muted)' }}>({filteredIdeas.length})</span></h3>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <select className="opp-filter" value={filterSite} onChange={e => setFilterSite(e.target.value)} style={{ fontSize: '0.8rem' }}>
              <option value="">All Sites</option>
              {sites.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
            </select>
            <button onClick={() => setViewMode(v => v === 'table' ? 'kanban' : 'table')} style={{ background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.3rem 0.6rem', fontSize: '0.75rem', cursor: 'pointer', color: 'var(--text)' }}>
              {viewMode === 'table' ? '🗂️ Kanban' : '📋 Table'}
            </button>
          </div>
        </div>

        {viewMode === 'kanban' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', padding: '1rem 1.25rem' }}>
            {['Low', 'Medium', 'High', 'Critical'].map(priority => {
              const col = filteredIdeas.filter(t => t.priority === priority)
              return (
                <div key={priority} style={{ background: 'var(--gray-50)', borderRadius: 'var(--radius)', padding: '0.6rem', minHeight: 200 }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: PRIORITY_COLORS[priority], textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{priority}</span>
                    <span style={{ background: `${PRIORITY_COLORS[priority]}22`, borderRadius: 10, padding: '0.1rem 0.4rem' }}>{col.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {col.map(t => (
                      <div key={t.id} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.5rem 0.6rem', cursor: 'pointer' }} onClick={() => setEditing({ ...t, release_id: t.release_id ?? '' })}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.25rem' }}>{t.title}</div>
                        <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          <ShirtBadge size={t.shirt_size} />
                          {t.impact && t.effort && <span style={{ fontWeight: 600, color: 'var(--blue)' }}>{(t.impact/t.effort).toFixed(1)}</span>}
                        </div>
                      </div>
                    ))}
                    {!col.length && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1rem 0' }}>No ideas</div>}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
        <table className="opp-table">
          <thead><tr><th>Idea</th><th>Project</th><th>Site</th><th>Score</th><th>Priority</th><th>Size</th><th>Assign to Release</th><th>Actions</th></tr></thead>
          <tbody>
            {filteredIdeas.map(t => {
              const proj = projects.find(p => p.id === t.project_id)
              const site = proj ? sites.find(s => s.id === proj.site_id) : null
              return (
              <tr key={t.id}>
                <td style={{ fontWeight: 500 }}>{t.title}</td>
                <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{proj?.name ?? <span style={{ color: 'var(--gray-400)' }}>Unassigned</span>}</td>
                <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{site ? `${site.icon} ${site.name}` : '—'}</td>
                <td style={{ textAlign: 'center' }}>
                  {t.impact && t.effort ? (
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: (t.impact / t.effort) >= 2 ? 'var(--green)' : (t.impact / t.effort) >= 1 ? 'var(--blue)' : 'var(--text-muted)' }}>
                      {(t.impact / t.effort).toFixed(1)}
                    </span>
                  ) : <span style={{ color: 'var(--gray-400)', fontSize: '0.75rem' }}>—</span>}
                </td>
                <td><PriorityBadge priority={t.priority} /></td>
                <td><ShirtBadge size={t.shirt_size} /></td>
                <td>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <select className="opp-filter" style={{ fontSize: '0.78rem' }}
                      defaultValue=""
                      onChange={e => e.target.value && promoteTask(t, e.target.value, t.project_id)}>
                      <option value="">Move to release...</option>
                      {Array.isArray(releases) && releases.map(r => <option key={r.id} value={r.id}>{r.version} — {r.name || (Array.isArray(projects) && projects.find(p => p.id === r.project_id)?.name)}</option>)}
                    </select>
                  </div>
                </td>
                <td>
                  <div className="row-hover-actions" style={{ opacity: 1 }}>
                    <button className="row-hover-btn" onClick={() => promoteToProject(t)} title="Create a new project from this idea">📁</button>
                    <button className="row-hover-btn" onClick={() => setEditing({ ...t, release_id: t.release_id ?? '' })}>Edit</button>
                    <button className="row-hover-btn danger" onClick={() => del(t.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            )})}
            {!filteredIdeas.length && <tr><td colSpan={8} className="opp-empty">No ideas yet. Use the bulk importer above.</td></tr>}
          </tbody>
        </table>
        )}
      </div>

      {editing && (
        <div className="panel-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="modal" style={{ width: 560, padding: 0 }}>
            <div className="modal-header">
              <h3>Edit Idea</h3>
              <button className="panel-close" onClick={() => setEditing(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="modal-field">
                <label>Title *</label>
                <input value={editing.title} onChange={e => setEditing(p => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="modal-field">
                <label>Description</label>
                <textarea rows={2} value={editing.description} onChange={e => setEditing(p => ({ ...p, description: e.target.value }))}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius)', fontSize: '0.9rem', background: 'var(--card)', color: 'var(--text)', fontFamily: 'inherit', resize: 'vertical' }} />
              </div>
              <div className="modal-field">
                <label>Project</label>
                <select className="opp-filter" style={{ width: '100%' }} value={editing.project_id ?? ''} onChange={e => setEditing(p => ({ ...p, project_id: e.target.value }))}>
                  <option value="">Unassigned</option>
                  {Array.isArray(projects) && projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              {[
                { key: 'priority',   label: 'Priority',  opts: ['Low','Medium','High','Critical'] },
                { key: 'shirt_size', label: 'Size',      opts: ['XS','S','M','L','XL'] },
              ].map(f => (
                <div className="modal-field" key={f.key}>
                  <label>{f.label}</label>
                  <select className="opp-filter" style={{ width: '100%' }} value={editing[f.key]} onChange={e => setEditing(p => ({ ...p, [f.key]: e.target.value }))}>
                    {f.opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="modal-field">
                  <label>Impact (1-5)</label>
                  <input type="number" min="1" max="5" value={editing.impact || ''} onChange={e => setEditing(p => ({ ...p, impact: e.target.value ? parseInt(e.target.value) : null }))} placeholder="1=low, 5=high" />
                </div>
                <div className="modal-field">
                  <label>Effort (1-5)</label>
                  <input type="number" min="1" max="5" value={editing.effort || ''} onChange={e => setEditing(p => ({ ...p, effort: e.target.value ? parseInt(e.target.value) : null }))} placeholder="1=easy, 5=hard" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn-save" onClick={save} disabled={!editing.title}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Roadmap ──────────────────────────────────────────────────────────────────
function Roadmap({ projects }) {
  const { activeSite } = useSite()
  const siteQ = activeSite ? `?site_id=${activeSite.id}` : ''
  const [releases, reloadReleases] = useApi(`${API}/releases${siteQ}`)
  const [tasks, reloadTasks] = useApi(`${API}/tasks${siteQ}`)
  const [ideas, reloadIdeas] = useApi(`${API}/idea-bucket${siteQ}`)
  const [roadmapView, setRoadmapView] = useState('board') // 'board' | 'releases' | 'timeline'
  const loading = releases === null || tasks === null

  useEffect(() => { reloadReleases(); reloadTasks(); reloadIdeas() }, [reloadReleases, reloadTasks, reloadIdeas])

  // Filter releases and tasks to only show those belonging to projects in the current site
  const projectIds = new Set((Array.isArray(projects) ? projects : []).map(p => p.id))
  const siteReleases = (Array.isArray(releases) ? releases : []).filter(r => projectIds.has(r.project_id))
  const siteTasks = (Array.isArray(tasks) ? tasks : []).filter(t => projectIds.has(t.project_id))
  const unassigned = siteTasks.filter(t => !t.release_id && t.status !== 'Idea')

  // Board columns: Planned ideas (from the Idea Bucket) -> active projects -> done.
  const plannedIdeas = (Array.isArray(ideas) ? ideas : []).filter(i => i.status === 'Planned')
  const projList = Array.isArray(projects) ? projects : []
  const inProgressProjects = projList.filter(p => p.status === 'Active' || p.status === 'In Progress')
  const doneProjects = projList.filter(p => p.status === 'Completed')
  const currentPhase = pid => {
    const open = siteTasks.filter(t => t.project_id === pid && t.status !== 'Done' && t.phase != null)
    return open.length ? Math.min(...open.map(t => Number(t.phase))) : null
  }

  // Timeline view
  function TimelineView() {
    const dated = siteReleases.filter(r => r.release_date).sort((a, b) => new Date(a.release_date) - new Date(b.release_date))
    const undated = siteReleases.filter(r => !r.release_date)
    if (!dated.length && !undated.length) return <div className="opp-empty" style={{ padding: '2rem', textAlign: 'center' }}>No releases with dates. Add release dates to see the timeline.</div>

    return (
      <div style={{ padding: '1rem 1.5rem' }}>
        {dated.length > 0 && (
          <div style={{ position: 'relative', paddingLeft: 20 }}>
            {/* Vertical line */}
            <div style={{ position: 'absolute', left: 8, top: 0, bottom: 0, width: 2, background: 'var(--border)' }} />
            {dated.map(r => {
              const relTasks = siteTasks.filter(t => String(t.release_id) === String(r.id))
              const done = relTasks.filter(t => t.status === 'Done').length
              const pct = relTasks.length ? Math.round((done / relTasks.length) * 100) : 0
              const project = projects.find(p => p.id === r.project_id)
              const isPast = new Date(r.release_date) < new Date()
              return (
                <div key={r.id} style={{ position: 'relative', marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
                  {/* Dot */}
                  <div style={{ position: 'absolute', left: -14, top: 6, width: 12, height: 12, borderRadius: '50%', background: r.status === 'Released' ? 'var(--green)' : isPast ? 'var(--orange)' : 'var(--blue)', border: '2px solid var(--card)' }} />
                  <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <strong style={{ color: 'var(--brand)', fontSize: '0.9rem' }}>{r.version}</strong>
                        {r.name && <span style={{ fontSize: '0.82rem' }}>{r.name}</span>}
                        <StatusBadge status={r.status} />
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>📅 {new Date(r.release_date).toLocaleDateString()}</span>
                    </div>
                    {project && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>{project.name}</div>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ flex: 1, height: 6, background: 'var(--gray-100)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)', borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{done}/{relTasks.length} ({pct}%)</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {undated.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Unscheduled</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {undated.map(r => (
                <div key={r.id} style={{ background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.4rem 0.75rem', fontSize: '0.82rem' }}>
                  <strong>{r.version}</strong> {r.name && `— ${r.name}`}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Kanban board driven by what's actually used: planned ideas, active projects
  // (with phase + progress), and done projects. Releases are optional, shown as
  // the secondary "Releases" and "Timeline" views.
  function Column({ title, color, count, children }) {
    return (
      <div style={{ flex: 1, minWidth: 240, background: 'var(--gray-50)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color, padding: '0.3rem 0.5rem', borderBottom: `2px solid ${color}`, marginBottom: '0.5rem' }}>{title} ({count})</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>{children}</div>
      </div>
    )
  }
  function BoardView() {
    return (
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flexWrap: 'wrap', padding: '0 1.5rem' }}>
        <Column title="Planned (Idea Bucket)" color="var(--purple)" count={plannedIdeas.length}>
          {plannedIdeas.length === 0 && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem' }}>No planned ideas. Set an idea's status to “Planned” in the Idea Bucket.</div>}
          {plannedIdeas.map(i => (
            <div key={i.id} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.5rem 0.6rem', fontSize: '0.82rem' }}>
              <div>{i.text}</div>
              <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                {i.nav_group && <span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.66rem' }}>{i.nav_group}{i.nav_item ? ` › ${i.nav_item}` : ''}</span>}
                {(i.impact || i.effort) && <span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.66rem' }}>I{i.impact ?? '-'}/E{i.effort ?? '-'}</span>}
              </div>
            </div>
          ))}
        </Column>
        <Column title="In Progress" color="var(--blue)" count={inProgressProjects.length}>
          {inProgressProjects.length === 0 && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem' }}>No active projects.</div>}
          {inProgressProjects.map(p => {
            const total = Number(p.task_count || 0), done = Number(p.done_count || 0)
            const pct = total ? Math.round((done / total) * 100) : 0
            const ph = currentPhase(p.id)
            return (
              <div key={p.id} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.5rem 0.6rem', fontSize: '0.82rem' }}>
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div style={{ display: 'flex', gap: '0.3rem', margin: '0.3rem 0', flexWrap: 'wrap' }}>
                  <StatusBadge status={p.status} />
                  {ph != null && <span className="badge" style={{ background: 'var(--gray-100)', fontSize: '0.66rem' }}>Phase {ph}</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <div style={{ flex: 1, height: 6, background: 'var(--gray-100)', borderRadius: 3, overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)' }} /></div>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{done}/{total}</span>
                </div>
              </div>
            )
          })}
        </Column>
        <Column title="Done" color="var(--green)" count={doneProjects.length}>
          {doneProjects.length === 0 && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem' }}>No completed projects.</div>}
          {doneProjects.map(p => (
            <div key={p.id} style={{ background: 'var(--card)', border: '1px solid var(--green)', borderRadius: 6, padding: '0.5rem 0.6rem', fontSize: '0.82rem', opacity: 0.85 }}>
              <div style={{ fontWeight: 600 }}>{p.name}</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{Number(p.done_count || 0)}/{Number(p.task_count || 0)} tasks</div>
            </div>
          ))}
        </Column>
      </div>
    )
  }

  const viewBtn = (key, label) => (
    <button onClick={() => setRoadmapView(key)} style={{ padding: '0.4rem 0.8rem', background: roadmapView === key ? 'var(--blue)' : 'var(--gray-50)', color: roadmapView === key ? 'white' : 'var(--text)', border: 'none', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>{label}</button>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* View toggle */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        {viewBtn('board', '🗂️ Board')}
        {viewBtn('releases', '🚢 Releases')}
        {viewBtn('timeline', '📅 Timeline')}
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Board = planned ideas → active projects → done. Releases/Timeline are optional.</span>
      </div>

      {loading && <div className="opp-loading">Loading roadmap...</div>}

      {!loading && roadmapView === 'board' && <BoardView />}
      {!loading && roadmapView === 'timeline' && <TimelineView />}

      {!loading && roadmapView === 'releases' && (
      <>
      {siteReleases.map(r => {
        const relTasks = siteTasks.filter(t => String(t.release_id) === String(r.id))
        const done = relTasks.filter(t => t.status === 'Done').length
        const pct  = relTasks.length ? Math.round((done / relTasks.length) * 100) : 0
        const project = projects.find(p => p.id === r.project_id)
        const totalShirt = relTasks.reduce((s, t) => s + ({ XS:1, S:3, M:8, L:20, XL:40 }[t.shirt_size] ?? 3), 0)
        const shirtLabel = totalShirt <= 10 ? 'XS' : totalShirt <= 25 ? 'S' : totalShirt <= 50 ? 'M' : totalShirt <= 100 ? 'L' : 'XL'

        return (
          <div key={r.id} className="opp-section">
            <div className="opp-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <h3 style={{ color: 'var(--brand)' }}>{r.version}</h3>
                {r.name && <span style={{ fontSize: '0.9rem', color: 'var(--text)' }}>{r.name}</span>}
                {project && <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>• {project.name}</span>}
                <StatusBadge status={r.status} />
                <ShirtBadge size={shirtLabel} />
                {r.release_date && <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>📅 {new Date(r.release_date).toLocaleDateString()}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{done}/{relTasks.length} done</span>
                <div style={{ width: 100, height: 8, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)', borderRadius: 4, transition: 'width 0.6s ease' }} />
                </div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{pct}%</span>
              </div>
            </div>
            {relTasks.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem', padding: '1rem 1.5rem' }}>
                {(Array.isArray(relTasks) ? relTasks : []).map(t => (
                  <div key={t.id} style={{ background: 'var(--card)', border: `1px solid ${t.status === 'Done' ? 'var(--green)' : 'var(--border)'}`, borderRadius: 'var(--radius)', padding: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start', opacity: t.status === 'Done' ? 0.7 : 1 }}>
                    <span style={{ fontSize: '1rem', flexShrink: 0 }}>{TYPE_ICONS[t.type]}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.35rem', textDecoration: t.status === 'Done' ? 'line-through' : 'none' }}>{t.title}</div>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <StatusBadge status={t.status} />
                        <PriorityBadge priority={t.priority} />
                        <ShirtBadge size={t.shirt_size} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="opp-empty">No tasks assigned to this release yet.</div>
            )}
          </div>
        )
      })}

      {unassigned.length > 0 && (
        <div className="opp-section">
          <div className="opp-header"><h3 style={{ color: 'var(--text-muted)' }}>📥 Unassigned Tasks</h3></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem', padding: '1rem 1.5rem' }}>
            {unassigned.map(t => (
              <div key={t.id} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                <span style={{ fontSize: '1rem', flexShrink: 0 }}>{TYPE_ICONS[t.type]}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.35rem' }}>{t.title}</div>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <StatusBadge status={t.status} />
                    <ShirtBadge size={t.shirt_size} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!siteReleases.length && <div className="opp-empty" style={{ padding: '3rem', textAlign: 'center' }}>No releases yet (optional). Create one in the Releases tab, or use the Board view.</div>}
      </>
      )}
    </div>
  )
}

// ── Analysis ──────────────────────────────────────────────────────────────────
function Analysis({ siteParam = '' }) {
  const [data, setData] = useState(null)
  const [allData, setAllData] = useState(null)
  const [error, setError] = useState(null)
  const [view, setView] = useState(siteParam ? 'site' : 'all') // 'site' or 'all'
  const { sites } = useSite()

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null)
    authFetch(`${API}/analysis${siteParam}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
      .then(setData)
      .catch(e => setError(e.message || 'request failed'))
  }, [siteParam])

  // Lazy-load the heavier all-sites aggregate only when the All Sites view is
  // opened (and only once). Avoids a slow all-sites query on every mount.
  useEffect(() => {
    if (view !== 'all' || allData) return
    authFetch(`${API}/analysis`).then(r => r.ok ? r.json() : null).then(setAllData).catch(() => {})
  }, [view, allData])

  if (error && !data) return <div className="opp-empty" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Could not load analysis ({error}).</div>
  if (!data) return <div className="opp-loading">Loading analysis...</div>

  const activeData = view === 'all' ? (allData || data) : data

  function BarChart({ rows, labelKey, countKey, color }) {
    const max = Math.max(...rows.map(r => Number(r[countKey])), 1)
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {rows.map(r => (
          <div key={r[labelKey]} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ width: 110, fontSize: '0.8rem', color: 'var(--text-muted)', flexShrink: 0 }}>{r[labelKey]}</span>
            <div style={{ flex: 1, height: 20, background: 'var(--gray-100)', borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ width: `${(Number(r[countKey]) / max) * 100}%`, height: '100%', background: color, borderRadius: 10, transition: 'width 0.6s ease' }} />
            </div>
            <span style={{ width: 30, fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)', textAlign: 'right' }}>{r[countKey]}</span>
          </div>
        ))}
      </div>
    )
  }

  // Site comparison: group projects by site
  function SiteComparison() {
    if (!allData) return <div className="opp-loading">Loading all-sites comparison...</div>
    if (!allData.projectsWithShirt) return null
    const siteMap = {}
    ;(allData.projectsWithShirt || []).forEach(p => {
      const sid = p.site_id || 0
      if (!siteMap[sid]) siteMap[sid] = { projects: 0, tasks: 0, done: 0, active: 0 }
      siteMap[sid].projects++
      siteMap[sid].tasks += Number(p.task_count || 0)
      siteMap[sid].done += Number(p.done_count || 0)
      if (p.status === 'Active' || p.status === 'In Progress') siteMap[sid].active++
    })
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem' }}>
        {Object.entries(siteMap).map(([sid, stats]) => {
          const site = sites.find(s => s.id === Number(sid))
          const pct = stats.tasks ? Math.round((stats.done / stats.tasks) * 100) : 0
          return (
            <div key={sid} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem', borderTop: `3px solid ${site?.theme_color || 'var(--gray-400)'}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.6rem' }}>
                {site?.icon_path ? <img src={site.icon_path} alt="" width={18} height={18} style={{ borderRadius: 3 }} /> : <span>{site?.icon || '🌐'}</span>}
                <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{site?.name || 'Unassigned'}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', fontSize: '0.78rem', marginBottom: '0.6rem' }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Projects:</span> <strong>{stats.active}</strong> active</div>
                <div><span style={{ color: 'var(--text-muted)' }}>Total:</span> <strong>{stats.projects}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Tasks:</span> <strong>{stats.tasks}</strong></div>
                <div><span style={{ color: 'var(--text-muted)' }}>Done:</span> <strong>{stats.done}</strong></div>
              </div>
              <div style={{ height: 6, background: 'var(--gray-100)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)', borderRadius: 3 }} />
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.3rem', textAlign: 'right' }}>{pct}% complete</div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* View toggle */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button onClick={() => setView('site')} style={{ padding: '0.4rem 0.8rem', background: view === 'site' ? 'var(--blue)' : 'var(--gray-50)', color: view === 'site' ? 'white' : 'var(--text)', border: 'none', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
          📊 Current Site
        </button>
        <button onClick={() => setView('all')} style={{ padding: '0.4rem 0.8rem', background: view === 'all' ? 'var(--blue)' : 'var(--gray-50)', color: view === 'all' ? 'white' : 'var(--text)', border: 'none', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>
          🌐 All Sites
        </button>
      </div>

      {/* Site Comparison (always visible in All Sites view) */}
      {view === 'all' && (
        <div className="opp-section">
          <div className="opp-header"><h3>🏁 Site Comparison</h3></div>
          <div style={{ padding: '1rem 1.5rem' }}>
            <SiteComparison />
          </div>
        </div>
      )}

      <div className="kpi-grid">
        {[
          { label: 'Total Projects', value: (activeData.projectStats || []).reduce((s, r) => s + Number(r.cnt), 0), accent: 'var(--blue)' },
          { label: 'Total Tasks',    value: (activeData.tasksByStatus || []).reduce((s, r) => s + Number(r.cnt), 0), accent: 'var(--purple)' },
          { label: 'Done (tasks completed)', value: (activeData.tasksByStatus || []).find(r => r.status === 'Done')?.cnt ?? 0, accent: 'var(--green)' },
          // Human-estimate vs AI-actual hours, over Done+timed tasks (#2814). Data
          // from /pt/analysis hours.*; shows a dash when nothing is timed yet.
          { label: 'Human Estimate', value: activeData.hours?.totalEst ? `${activeData.hours.totalEst}h` : '—', accent: 'var(--blue)' },
          { label: 'AI Actual',      value: activeData.hours?.totalActual ? `${activeData.hours.totalActual}h` : '—', accent: 'var(--green)' },
          { label: 'AI vs Human',    value: activeData.hours?.ratio != null ? `${Math.round(activeData.hours.ratio * 100)}%` : '—', accent: 'var(--orange)' },
        ].map(k => (
          <div key={k.label} className="kpi-card">
            <div className="kpi-accent" style={{ background: k.accent }} />
            <div className="kpi-content">
              <span className="kpi-value">{k.value}</span>
              <span className="kpi-label">{k.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Estimate (human) vs Actual (AI) hours */}
      {activeData.hours?.byProject?.length > 0 && (() => {
        const h = activeData.hours
        const max = Math.max(...h.byProject.flatMap(p => [p.est, p.actual]), 1)
        return (
          <div className="opp-section">
            <div className="opp-header"><h3>⏱ Estimate vs Actual Hours</h3></div>
            <div style={{ padding: '1rem 1.5rem' }}>
              <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <div><div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Human estimate</div><div style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--blue)' }}>{h.totalEst}h</div></div>
                <div><div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>AI actual</div><div style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--green)' }}>{h.totalActual}h</div></div>
                {h.ratio != null && <div><div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>AI vs human</div><div style={{ fontWeight: 700, fontSize: '1.2rem' }}>{Math.round(h.ratio * 100)}%</div></div>}
              </div>
              {h.byProject.map(p => (
                <div key={p.project_id} style={{ marginBottom: '0.7rem' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text)', marginBottom: 3 }}>{p.name} <span style={{ color: 'var(--text-muted)' }}>· {p.tasks} done</span></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: 2 }}>
                    <span style={{ width: 46, fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>est</span>
                    <div style={{ flex: 1, height: 14, background: 'var(--gray-100)', borderRadius: 7, overflow: 'hidden' }}><div style={{ width: `${(p.est / max) * 100}%`, height: '100%', background: 'var(--blue)' }} /></div>
                    <span style={{ width: 52, textAlign: 'right', fontSize: '0.72rem', flexShrink: 0 }}>{p.est}h</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: 46, fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>actual</span>
                    <div style={{ flex: 1, height: 14, background: 'var(--gray-100)', borderRadius: 7, overflow: 'hidden' }}><div style={{ width: `${(p.actual / max) * 100}%`, height: '100%', background: 'var(--green)' }} /></div>
                    <span style={{ width: 52, textAlign: 'right', fontSize: '0.72rem', flexShrink: 0 }}>{p.actual}h</span>
                  </div>
                </div>
              ))}
              <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '0.5rem' }}>Done tasks with recorded actual time only. Estimate = human projection; actual = measured AI time.</p>
            </div>
          </div>
        )
      })()}

      <div className="home-grid">
        <div className="opp-section">
          <div className="opp-header"><h3>Tasks by Type</h3></div>
          <div style={{ padding: '1rem 1.5rem' }}>
            <BarChart rows={activeData.tasksByType || []} labelKey="type" countKey="cnt" color="var(--blue)" />
          </div>
        </div>
        <div className="opp-section">
          <div className="opp-header"><h3>Tasks by Status</h3></div>
          <div style={{ padding: '1rem 1.5rem' }}>
            <BarChart rows={activeData.tasksByStatus || []} labelKey="status" countKey="cnt" color="var(--green)" />
          </div>
        </div>
        <div className="opp-section">
          <div className="opp-header"><h3>Tasks by Priority</h3></div>
          <div style={{ padding: '1rem 1.5rem' }}>
            <BarChart rows={activeData.tasksByPriority || []} labelKey="priority" countKey="cnt" color="var(--orange)" />
          </div>
        </div>
        <div className="opp-section">
          <div className="opp-header"><h3>Tasks by Shirt Size</h3></div>
          <div style={{ padding: '1rem 1.5rem' }}>
            <BarChart rows={activeData.tasksByShirt || []} labelKey="shirt_size" countKey="cnt" color="var(--purple)" />
          </div>
        </div>
      </div>

      {/* Velocity Chart */}
      {(activeData.velocity || []).length > 0 && (
        <div className="opp-section">
          <div className="opp-header"><h3>📈 Velocity (Tasks Completed / Week)</h3></div>
          {/* Zero-filled 12-week series with a mean line + per-bar tooltips (#2816).
              The backend only returns weeks that had completions, so sparse data
              used to collapse into a flat row; filling the gaps and overlaying the
              average makes the trend readable. */}
          {(() => {
            const raw = activeData.velocity || []
            const byYw = new Map(raw.map(v => [String(v.yw), Number(v.cnt)]))
            // ISO year-week to match MySQL YEARWEEK(date, 1), plus the week's Monday.
            const isoWeek = (d) => {
              const dt = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
              const day = (dt.getUTCDay() + 6) % 7
              dt.setUTCDate(dt.getUTCDate() - day + 3) // Thursday decides the ISO year
              const firstThu = new Date(Date.UTC(dt.getUTCFullYear(), 0, 4))
              const ftDay = (firstThu.getUTCDay() + 6) % 7
              firstThu.setUTCDate(firstThu.getUTCDate() - ftDay + 3)
              const week = 1 + Math.round((dt - firstThu) / (7 * 864e5))
              return dt.getUTCFullYear() * 100 + week
            }
            const mondayOf = (d) => { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); x.setHours(0, 0, 0, 0); return x }
            const WEEKS = 12
            const base = mondayOf(new Date())
            const series = Array.from({ length: WEEKS }, (_, i) => {
              const start = new Date(base); start.setDate(start.getDate() - 7 * (WEEKS - 1 - i))
              const end = new Date(start); end.setDate(end.getDate() + 6)
              const yw = isoWeek(start)
              return { yw, cnt: byYw.get(String(yw)) || 0, start, end }
            })
            const max = Math.max(...series.map(s => s.cnt), 1)
            const avg = series.reduce((a, s) => a + s.cnt, 0) / series.length
            const fmt = d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
            return (
              <div style={{ padding: '1rem 1.5rem' }}>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: '0.35rem', height: 120 }}>
                  {/* Mean line across the plot */}
                  <div title={`Average ${avg.toFixed(1)} tasks/week`} style={{ position: 'absolute', left: 0, right: 0, bottom: `${(avg / max) * 100}%`, borderTop: '2px dashed var(--orange)', pointerEvents: 'none', zIndex: 1 }}>
                    <span style={{ position: 'absolute', right: 0, top: -14, fontSize: '0.6rem', fontWeight: 700, color: 'var(--orange)', background: 'var(--card)', padding: '0 3px' }}>avg {avg.toFixed(1)}</span>
                  </div>
                  {series.map((w, i) => (
                    <div key={i} title={`${fmt(w.start)}–${fmt(w.end)}: ${w.cnt} task${w.cnt === 1 ? '' : 's'} completed`}
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', cursor: 'default' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: w.cnt ? 'var(--text)' : 'var(--text-muted)' }}>{w.cnt}</span>
                      <div style={{ width: '100%', height: `${(w.cnt / max) * 100}%`, minHeight: 2, background: w.cnt ? 'var(--green)' : 'var(--gray-200)', borderRadius: '4px 4px 0 0', transition: 'height 0.4s ease' }} />
                      <span style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{fmt(w.start)}</span>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>Last {WEEKS} weeks · tasks completed per week · dashed line = {avg.toFixed(1)}/wk average. Hover a bar for its date range.</p>
              </div>
            )
          })()}
        </div>
      )}

      <div className="opp-section">
        <div className="opp-header"><h3>Project Shirt Sizes</h3></div>
        <table className="opp-table">
          <thead><tr><th>Project</th><th>Status</th><th>Shirt Size</th><th>Progress</th></tr></thead>
          <tbody>
            {(activeData.projectsWithShirt || []).map(p => (
              <tr key={p.id}>
                <td className="opp-name"><span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginRight: '0.4rem' }}>#{p.id}</span>{p.name}</td>
                <td><StatusBadge status={p.status} /></td>
                <td><ShirtBadge size={p.shirt_size} /></td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ flex: 1, height: 8, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${p.task_count > 0 ? (p.done_count / p.task_count) * 100 : 0}%`, height: '100%', background: 'var(--green)', borderRadius: 4 }} />
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{Number(p.done_count ?? 0)}/{Number(p.task_count ?? 0)}</span>
                  </div>
                </td>
              </tr>
            ))}
            {!(activeData.projectsWithShirt || []).length && <tr><td colSpan={4} className="opp-empty">No projects yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Weekly Digest ─────────────────────────────────────────────────────────────
function WeeklyDigest({ siteParam }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [days, setDays] = useState(7)
  const [openKpi, setOpenKpi] = useState(null) // which digest KPI's detail is expanded (#2815)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true); setError(false)
      try {
        const q = siteParam ? `${siteParam}&days=${days}` : `?days=${days}`
        const res = await authFetch(`${API}/weekly-digest${q}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const d = await res.json()
        if (!cancelled) setData(d)
      } catch { if (!cancelled) setError(true) }
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [siteParam, days])

  if (loading && !data) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Loading digest...</div>
  if (error && !data) return <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Could not load the digest. Check the connection and try again.</div>
  if (!data) return null

  const velocityChange = data.velocity.thisWeek - data.velocity.lastWeek
  const velocityPct = data.velocity.lastWeek > 0 ? Math.round((velocityChange / data.velocity.lastWeek) * 100) : 0

  return (
    <div className="opp-section">
      <div className="opp-header">
        <h3>📰 Weekly Digest</h3>
        <div style={{ display: 'flex', gap: '0.3rem' }}>
          {[7, 14, 30].map(d => (
            <button key={d} onClick={() => setDays(d)} style={{ padding: '0.3rem 0.7rem', borderRadius: 6, border: '1px solid var(--border)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, background: days === d ? 'var(--blue)' : 'var(--gray-50)', color: days === d ? '#fff' : 'var(--text)' }}>{d}d</button>
          ))}
        </div>
      </div>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>Summary of the last {data.days || days} days{loading ? ' …' : ''}</p>

      {/* Velocity KPIs */}
      {/* Clickable KPIs (#2815): each count KPI toggles its row list below; Trend
          toggles a this-week-vs-last-week comparison. All collapsed by default. */}
      {(() => {
        const KPIS = [
          { key: 'completed', label: 'Completed', value: data.velocity.thisWeek, color: 'var(--green)', sub: 'tasks this week', rows: data.completed, kind: 'shirt' },
          { key: 'lastweek', label: 'Last Week', value: data.velocity.lastWeek, color: 'var(--blue)', sub: 'tasks', rows: data.completedLastWeek || [], kind: 'shirt' },
          { key: 'trend', label: 'Trend', value: `${velocityChange >= 0 ? '+' : ''}${velocityChange}`, color: velocityChange >= 0 ? 'var(--green)' : 'var(--red)', sub: velocityPct ? `${velocityPct >= 0 ? '+' : ''}${velocityPct}%` : 'same', kind: 'trend' },
          { key: 'created', label: 'Created', value: data.created.length, color: 'var(--blue)', sub: 'new tasks', rows: data.created, kind: 'status' },
          { key: 'ideas', label: 'Ideas', value: data.ideas.length, color: 'var(--purple)', sub: 'added', rows: data.ideas, kind: 'plain' },
        ]
        const active = KPIS.find(k => k.key === openKpi)
        const TaskRow = ({ t, right }) => (
          <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.6rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '0.72rem' }}>#{t.id}</span>
            <span style={{ flex: 1 }}>{t.title}</span>
            {right}
          </div>
        )
        return (
          <>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: active ? '0.75rem' : '1.5rem', flexWrap: 'wrap' }}>
              {KPIS.map(k => {
                const isOpen = openKpi === k.key
                return (
                  <button key={k.key} type="button" onClick={() => setOpenKpi(o => o === k.key ? null : k.key)}
                    aria-expanded={isOpen}
                    title={k.kind === 'trend' ? 'Show this week vs last week' : 'Show rows'}
                    style={{ background: isOpen ? `${k.color}14` : 'var(--card)', border: `1px solid ${isOpen ? k.color : 'var(--border)'}`, borderRadius: 'var(--radius)', padding: '0.75rem 1rem', textAlign: 'center', minWidth: 96, cursor: 'pointer' }}>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: k.color }}>{k.value}</div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{k.label} <span aria-hidden="true" style={{ fontSize: '0.6rem' }}>{isOpen ? '▲' : '▼'}</span></div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{k.sub}</div>
                  </button>
                )
              })}
            </div>

            {/* Expanded detail for the open KPI */}
            {active && (
              <div style={{ marginBottom: '1.5rem', border: `1px solid ${active.color}44`, borderRadius: 'var(--radius)', padding: '0.75rem', background: `${active.color}08` }}>
                {active.kind === 'trend' ? (
                  <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-end', padding: '0.5rem 0.25rem' }}>
                    {[{ l: 'This week', v: data.velocity.thisWeek, c: 'var(--green)' }, { l: 'Last week', v: data.velocity.lastWeek, c: 'var(--blue)' }].map(b => {
                      const max = Math.max(data.velocity.thisWeek, data.velocity.lastWeek, 1)
                      return (
                        <div key={b.l} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem', minWidth: 80 }}>
                          <span style={{ fontWeight: 800, color: b.c }}>{b.v}</span>
                          <div style={{ width: 48, height: Math.round((b.v / max) * 80) + 4, background: b.c, borderRadius: '4px 4px 0 0' }} />
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{b.l}</span>
                        </div>
                      )
                    })}
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Change: <strong style={{ color: velocityChange >= 0 ? 'var(--green)' : 'var(--red)' }}>{velocityChange >= 0 ? '+' : ''}{velocityChange}</strong>{velocityPct ? ` (${velocityPct >= 0 ? '+' : ''}${velocityPct}%)` : ''}
                    </div>
                  </div>
                ) : active.rows.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: '0.25rem 0.25rem' }}>No {active.label.toLowerCase()} items in this window.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    {active.rows.map(t => (
                      <TaskRow key={t.id} t={t}
                        right={active.kind === 'shirt' ? <ShirtBadge size={t.shirt_size} /> : active.kind === 'status' ? <StatusBadge status={t.status} /> : null} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )
      })()}

      {/* Projects progressed (no KPI maps to it; shown as its own section) */}
      {data.progressed.length > 0 && (
        <div style={{ marginBottom: '1.25rem' }}>
          <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--blue)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>📁 Projects Progressed ({data.progressed.length})</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            {data.progressed.map(p => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.6rem', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 4, fontSize: '0.82rem' }}>
                <span style={{ flex: 1, fontWeight: 500 }}>{p.name}</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{p.done_count}/{p.task_count} done</span>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {data.completed.length === 0 && data.created.length === 0 && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No activity this week yet. Get to work! 💪 <span style={{ fontSize: '0.78rem' }}>Tip: click a KPI above to see its rows.</span></p>
      )}
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
const TABS = [
  { key: 'projects',      label: 'Projects',      icon: '📁' },
  { key: 'tasks',         label: 'Tasks',         icon: '✅' },
  { key: 'releases',      label: 'Releases',      icon: '🚢' },
  { key: 'ideas',         label: 'Ideas',         icon: '💡' },
  { key: 'roadmap',       label: 'Roadmap',       icon: '🗺️' },
  { key: 'analysis',      label: 'Analysis',      icon: '📊' },
  { key: 'digest',        label: 'Weekly Digest',  icon: '📰' },
]

export default function ProjectTracker() {
  const [tab, setTab] = useState('projects')
  const { activeSite } = useSite()

  const [projects, reloadProjects] = useApi(`${API}/projects${activeSite ? `?site_id=${activeSite.id}` : ''}`)
  const [showShortcuts, setShowShortcuts] = useState(false)

  // Filter projects by active site
  // If activeSite is set, filter by site_id. If projects don't have site_id, show all.
  // Debug: log what we're filtering
  const filteredProjects = Array.isArray(projects) && activeSite
    ? projects.filter(p => !p.site_id || p.site_id === activeSite.id)
    : projects
  
  // If no projects at all, show a helpful message
  if (!Array.isArray(projects) || projects.length === 0) {
    console.log('No projects found. activeSite:', activeSite, 'projects:', projects)
  }

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e) {
      // Don't trigger when typing in inputs
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return
      if (e.key === '?') { e.preventDefault(); setShowShortcuts(s => !s) }
      if (e.key === '1') setTab('projects')
      if (e.key === '2') setTab('tasks')
      if (e.key === '3') setTab('releases')
      if (e.key === '4') setTab('ideas')
      if (e.key === '5') setTab('roadmap')
      if (e.key === '6') setTab('analysis')
      if (e.key === '7') setTab('digest')
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div>
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-6)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        {TABS.map(t => (
          <button key={t.key} className={`sub-tab ${tab === t.key ? 'sub-tab-active' : ''}`} onClick={() => setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
        <button
          onClick={() => setShowShortcuts(s => !s)}
          title="Keyboard shortcuts (?)"
          style={{ marginLeft: 'auto', background: 'none', border: '1px solid var(--border)', borderRadius: 4, padding: '0.2rem 0.5rem', fontSize: '0.72rem', color: 'var(--text-muted)', cursor: 'pointer' }}
        >⌨️ ?</button>
      </nav>

      {showShortcuts && (
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem 1.25rem', marginBottom: '1rem', maxWidth: 500 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>⌨️ Keyboard Shortcuts</span>
            <button onClick={() => setShowShortcuts(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', fontSize: '0.8rem' }}>
            {[
              ['1–7', 'Switch tabs'],
              ['?', 'Toggle shortcuts'],
              ['N', 'New project (on Projects tab)'],
              ['E', 'Edit selected'],
              ['/', 'Focus search/filter'],
              ['Esc', 'Close panel/modal'],
            ].map(([key, desc]) => (
              <div key={key} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <kbd style={{ background: 'var(--gray-100)', border: '1px solid var(--border)', borderRadius: 3, padding: '0.1rem 0.4rem', fontSize: '0.72rem', fontFamily: 'monospace', fontWeight: 600 }}>{key}</kbd>
                <span style={{ color: 'var(--text-muted)' }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'projects' && <Projects projects={filteredProjects} onReload={reloadProjects} />}
      {tab === 'tasks'    && <Tasks projects={filteredProjects} />}
      {tab === 'releases' && <Releases projects={filteredProjects} />}
      {tab === 'ideas'    && <Ideas projects={filteredProjects} />}
      {tab === 'roadmap'  && <Roadmap projects={filteredProjects} />}
      {tab === 'analysis' && <Analysis siteParam={activeSite ? `?site_id=${activeSite.id}` : ''} />}
      {tab === 'digest'   && <WeeklyDigest siteParam={activeSite ? `?site_id=${activeSite.id}` : ''} />}
    </div>
  )
}
