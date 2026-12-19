import { useState } from 'react'
import { authFetch } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import { API_BASE } from '../../config/api'

const API = `${API_BASE}/api/pt`

export default function ProjectTemplateBuilder({ onClose, onSuccess }) {
  const [step, setStep] = useState('choose') // choose, create, apply
  const [templates, setTemplates] = useState([])
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [loading, setLoading] = useState(false)
  const showToast = useToast()

  // Template creation state
  const [templateName, setTemplateName] = useState('')
  const [templateDesc, setTemplateDesc] = useState('')
  const [works, setWorks] = useState([
    { name: '', description: '', priority: 'Medium', shirt_size: 'M', tasks: [] }
  ])

  // Project creation state
  const [projectName, setProjectName] = useState('')
  const [projectDesc, setProjectDesc] = useState('')
  const [siteId, setSiteId] = useState('')

  async function loadTemplates() {
    try {
      const res = await authFetch(`${API}/templates`)
      if (res.ok) setTemplates(await res.json())
    } catch (err) { showToast('Failed to load templates', 'error') }
  }

  function addWork() {
    setWorks([...works, { name: '', description: '', priority: 'Medium', shirt_size: 'M', tasks: [] }])
  }

  function removeWork(idx) {
    setWorks(works.filter((_, i) => i !== idx))
  }

  function updateWork(idx, field, value) {
    const updated = [...works]
    updated[idx][field] = value
    setWorks(updated)
  }

  function addTaskToWork(workIdx) {
    const updated = [...works]
    updated[workIdx].tasks.push({ title: '', description: '', type: 'Enhancement', priority: 'Medium', shirt_size: 'S' })
    setWorks(updated)
  }

  function removeTaskFromWork(workIdx, taskIdx) {
    const updated = [...works]
    updated[workIdx].tasks = updated[workIdx].tasks.filter((_, i) => i !== taskIdx)
    setWorks(updated)
  }

  function updateTask(workIdx, taskIdx, field, value) {
    const updated = [...works]
    updated[workIdx].tasks[taskIdx][field] = value
    setWorks(updated)
  }

  async function saveTemplate() {
    if (!templateName.trim()) return showToast('Template name required', 'warning')
    if (!works.some(w => w.name.trim())) return showToast('At least one work item required', 'warning')

    setLoading(true)
    try {
      const res = await authFetch(`${API}/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: templateName, description: templateDesc, works })
      })
      if (res.ok) {
        showToast('Template saved', 'success')
        setStep('choose')
        loadTemplates()
        setTemplateName('')
        setTemplateDesc('')
        setWorks([{ name: '', description: '', priority: 'Medium', shirt_size: 'M', tasks: [] }])
      } else {
        showToast('Failed to save template', 'error')
      }
    } catch (err) {
      showToast('Error saving template', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function applyTemplate() {
    if (!projectName.trim()) return showToast('Project name required', 'warning')
    if (!selectedTemplate) return showToast('Select a template', 'warning')

    setLoading(true)
    try {
      const res = await authFetch(`${API}/apply-template`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: projectName,
          project_description: projectDesc,
          template_id: selectedTemplate.id,
          site_id: siteId || null
        })
      })
      if (res.ok) {
        const data = await res.json()
        showToast(`Project created with ${data.worksCreated} works and ${data.tasksCreated} tasks`, 'success')
        onSuccess?.()
        onClose?.()
      } else {
        showToast('Failed to create project', 'error')
      }
    } catch (err) {
      showToast('Error creating project', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="panel-overlay">
      <div className="panel" style={{ maxWidth: 800, maxHeight: '90vh', overflow: 'auto' }}>
        <div className="panel-header">
          <h3>Project Template Builder</h3>
          <button onClick={onClose}>✕</button>
        </div>

        <div className="panel-body">
          {step === 'choose' && (
            <div>
              <div style={{ marginBottom: '1rem' }}>
                <button className="btn-save" onClick={() => { setStep('create'); setTemplateName(''); setWorks([{ name: '', description: '', priority: 'Medium', shirt_size: 'M', tasks: [] }]) }} style={{ marginRight: '0.5rem' }}>
                  + Create Template
                </button>
                <button className="btn-save" onClick={() => { loadTemplates(); setStep('apply') }}>
                  📋 Use Template
                </button>
              </div>
            </div>
          )}

          {step === 'create' && (
            <div>
              <h4 style={{ marginBottom: '1rem' }}>Create New Template</h4>
              
              <div className="form-group">
                <label>Template Name *</label>
                <input
                  type="text"
                  className="opp-search"
                  value={templateName}
                  onChange={e => setTemplateName(e.target.value)}
                  placeholder="e.g., New Site Launch"
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="opp-search"
                  value={templateDesc}
                  onChange={e => setTemplateDesc(e.target.value)}
                  placeholder="What is this template for?"
                  rows={2}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <h5 style={{ marginBottom: '0.5rem' }}>Work Items</h5>
                {works.map((work, widx) => (
                  <div key={widx} style={{ background: '#f8fafc', padding: '1rem', borderRadius: 6, marginBottom: '0.75rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <input
                        type="text"
                        className="opp-search"
                        value={work.name}
                        onChange={e => updateWork(widx, 'name', e.target.value)}
                        placeholder="Work name (e.g., Authentication)"
                        style={{ flex: 1 }}
                      />
                      <button onClick={() => removeWork(widx)} style={{ color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem' }}>✕</button>
                    </div>

                    <textarea
                      className="opp-search"
                      value={work.description}
                      onChange={e => updateWork(widx, 'description', e.target.value)}
                      placeholder="Work description"
                      rows={2}
                      style={{ marginBottom: '0.75rem' }}
                    />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <select
                        className="opp-search"
                        value={work.priority}
                        onChange={e => updateWork(widx, 'priority', e.target.value)}
                      >
                        <option value="Low">Priority: Low</option>
                        <option value="Medium">Priority: Medium</option>
                        <option value="High">Priority: High</option>
                        <option value="Critical">Priority: Critical</option>
                      </select>
                      <select
                        className="opp-search"
                        value={work.shirt_size}
                        onChange={e => updateWork(widx, 'shirt_size', e.target.value)}
                      >
                        <option value="XS">Size: XS</option>
                        <option value="S">Size: S</option>
                        <option value="M">Size: M</option>
                        <option value="L">Size: L</option>
                        <option value="XL">Size: XL</option>
                      </select>
                    </div>

                    <div style={{ marginBottom: '0.5rem' }}>
                      <h6 style={{ marginBottom: '0.5rem', fontSize: '0.8rem' }}>Tasks ({work.tasks.length})</h6>
                      {work.tasks.map((task, tidx) => (
                        <div key={tidx} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', background: 'white', padding: '0.5rem', borderRadius: 4 }}>
                          <input
                            type="text"
                            className="opp-search"
                            value={task.title}
                            onChange={e => updateTask(widx, tidx, 'title', e.target.value)}
                            placeholder="Task title"
                            style={{ flex: 1, fontSize: '0.8rem' }}
                          />
                          <button onClick={() => removeTaskFromWork(widx, tidx)} style={{ color: 'var(--red)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.9rem' }}>✕</button>
                        </div>
                      ))}
                      <button
                        onClick={() => addTaskToWork(widx)}
                        style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 4, cursor: 'pointer' }}
                      >
                        + Add Task
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={addWork}
                  style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 4, cursor: 'pointer' }}
                >
                  + Add Work Item
                </button>
              </div>
            </div>
          )}

          {step === 'apply' && (
            <div>
              <h4 style={{ marginBottom: '1rem' }}>Create Project from Template</h4>

              <div className="form-group">
                <label>Select Template *</label>
                <select
                  className="opp-search"
                  value={selectedTemplate?.id || ''}
                  onChange={e => {
                    const t = templates.find(x => x.id === parseInt(e.target.value))
                    setSelectedTemplate(t)
                  }}
                >
                  <option value="">Choose a template...</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              {selectedTemplate && (
                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: 6, marginBottom: '1rem', fontSize: '0.85rem' }}>
                  <strong>{selectedTemplate.name}</strong>
                  {selectedTemplate.description && <p style={{ margin: '0.25rem 0 0 0', color: '#64748b' }}>{selectedTemplate.description}</p>}
                  {selectedTemplate.works && (
                    <div style={{ marginTop: '0.5rem' }}>
                      {JSON.parse(selectedTemplate.works).map((w, i) => (
                        <div key={i} style={{ fontSize: '0.8rem', color: '#64748b' }}>
                          • {w.name} ({JSON.parse(selectedTemplate.works)[i].tasks?.length || 0} tasks)
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="form-group">
                <label>Project Name *</label>
                <input
                  type="text"
                  className="opp-search"
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  placeholder="e.g., SoccerBeacon Q2 Launch"
                />
              </div>

              <div className="form-group">
                <label>Project Description</label>
                <textarea
                  className="opp-search"
                  value={projectDesc}
                  onChange={e => setProjectDesc(e.target.value)}
                  placeholder="Project details"
                  rows={2}
                />
              </div>

              <div className="form-group">
                <label>Site ID (optional)</label>
                <input
                  type="number"
                  className="opp-search"
                  value={siteId}
                  onChange={e => setSiteId(e.target.value)}
                  placeholder="e.g., 4 for SoccerBeacon"
                />
              </div>
            </div>
          )}
        </div>

        <div className="panel-footer">
          {step !== 'choose' && (
            <button className="btn-cancel" onClick={() => setStep('choose')}>Back</button>
          )}
          {step === 'create' && (
            <button className="btn-save" onClick={saveTemplate} disabled={loading}>
              {loading ? 'Saving...' : 'Save Template'}
            </button>
          )}
          {step === 'apply' && (
            <button className="btn-save" onClick={applyTemplate} disabled={loading || !selectedTemplate}>
              {loading ? 'Creating...' : 'Create Project'}
            </button>
          )}
          <button className="btn-cancel" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}
