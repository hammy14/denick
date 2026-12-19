import { useState, useEffect } from 'react'

export default function TemplateLibrary({ onTemplateSelect, onClose }) {
  const [templates, setTemplates] = useState([])
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = () => {
    try {
      const stored = localStorage.getItem('taskTemplates')
      if (stored) {
        setTemplates(JSON.parse(stored))
      }
    } catch {}
    setLoading(false)
  }

  const deleteTemplate = (id) => {
    const updated = templates.filter(t => t.id !== id)
    setTemplates(updated)
    localStorage.setItem('taskTemplates', JSON.stringify(updated))
    setSelectedTemplate(null)
  }

  const useTemplate = (template) => {
    // Increment usage count
    const updated = templates.map(t => 
      t.id === template.id 
        ? { ...t, usageCount: (t.usageCount || 0) + 1 }
        : t
    )
    setTemplates(updated)
    localStorage.setItem('taskTemplates', JSON.stringify(updated))

    if (onTemplateSelect) {
      onTemplateSelect(template)
    }
    onClose()
  }

  const filteredTemplates = templates.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.description.toLowerCase().includes(searchTerm.toLowerCase())
  )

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
        maxWidth: 800,
        width: '90%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)'
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.25rem' }}>
          📚 Task Template Library
        </h2>

        {/* Search */}
        <input
          type="text"
          placeholder="Search task templates..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '0.75rem',
            borderRadius: 4,
            border: '1px solid var(--border)',
            fontSize: '0.95rem',
            fontFamily: 'inherit',
            boxSizing: 'border-box',
            marginBottom: '1rem'
          }}
        />

        {/* Templates Grid */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          marginBottom: '1rem',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '1rem'
        }}>
          {filteredTemplates.length === 0 ? (
            <div style={{
              gridColumn: '1 / -1',
              textAlign: 'center',
              color: 'var(--text-muted)',
              padding: '2rem'
            }}>
              {templates.length === 0 ? 'No task templates created yet' : 'No task templates match your search'}
            </div>
          ) : (
            filteredTemplates.map(template => (
              <div
                key={template.id}
                onClick={() => setSelectedTemplate(template)}
                style={{
                  padding: '1rem',
                  borderRadius: 4,
                  border: selectedTemplate?.id === template.id ? '2px solid var(--blue)' : '1px solid var(--border)',
                  background: selectedTemplate?.id === template.id ? 'var(--blue)' : 'var(--gray-50)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  marginBottom: '0.5rem',
                  color: selectedTemplate?.id === template.id ? 'white' : 'var(--text-dark)'
                }}>
                  {template.name}
                </div>
                <div style={{
                  fontSize: '0.8rem',
                  color: selectedTemplate?.id === template.id ? 'rgba(255,255,255,0.8)' : 'var(--text-muted)',
                  marginBottom: '0.5rem',
                  lineHeight: 1.4
                }}>
                  {template.description}
                </div>
                <div style={{
                  display: 'flex',
                  gap: '0.5rem',
                  fontSize: '0.7rem',
                  flexWrap: 'wrap'
                }}>
                  <span style={{
                    background: selectedTemplate?.id === template.id ? 'rgba(255,255,255,0.3)' : 'var(--blue)',
                    color: selectedTemplate?.id === template.id ? 'white' : 'white',
                    padding: '0.2rem 0.4rem',
                    borderRadius: 2
                  }}>
                    {template.data.type}
                  </span>
                  <span style={{
                    background: selectedTemplate?.id === template.id ? 'rgba(255,255,255,0.3)' : 'var(--orange)',
                    color: 'white',
                    padding: '0.2rem 0.4rem',
                    borderRadius: 2
                  }}>
                    {template.data.priority}
                  </span>
                  <span style={{
                    background: selectedTemplate?.id === template.id ? 'rgba(255,255,255,0.3)' : 'var(--gray-300)',
                    color: selectedTemplate?.id === template.id ? 'white' : 'var(--text-muted)',
                    padding: '0.2rem 0.4rem',
                    borderRadius: 2,
                    marginLeft: 'auto'
                  }}>
                    Used {template.usageCount || 0}x
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Selected Template Details */}
        {selectedTemplate && (
          <div style={{
            padding: '1rem',
            background: 'var(--gray-50)',
            borderRadius: 4,
            marginBottom: '1rem',
            borderLeft: '3px solid var(--blue)'
          }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              Preview:
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <div><strong>Title:</strong> {selectedTemplate.data.title || '(empty)'}</div>
              <div><strong>Description:</strong> {selectedTemplate.data.description || '(empty)'}</div>
              <div><strong>Type:</strong> {selectedTemplate.data.type}</div>
              <div><strong>Priority:</strong> {selectedTemplate.data.priority}</div>
              <div><strong>Size:</strong> {selectedTemplate.data.shirt_size}</div>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => selectedTemplate && useTemplate(selectedTemplate)}
            disabled={!selectedTemplate}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'var(--green)',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '0.95rem',
              fontWeight: 600,
              cursor: selectedTemplate ? 'pointer' : 'not-allowed',
              opacity: selectedTemplate ? 1 : 0.6
            }}
          >
            ✅ Use Template
          </button>
          {selectedTemplate && (
            <button
              onClick={() => deleteTemplate(selectedTemplate.id)}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--red)',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                fontSize: '0.95rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              🗑️ Delete
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              flex: 1,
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
    </div>
  )
}
